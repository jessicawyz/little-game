import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ANIMALS, DECORATIONS, type Species } from './content';
import { buildAnimal, buildForage, forageMaterial, type AnimalRig } from './field-models';
import { COAST_WATER, foragePatches, groundHeight, ICE_HOLLOW, ICE_TRACKS, ICE_WATER, isIceAge, isSwimming, landmarksIn, regionInfo, regionLimit, type ForagePatch, type Point } from './habitats';
import { forageKey, season, wildlifeUnlocks, type State } from './simulation';
import { coastalSwimmer, poseAnimal, wildlifeIntent, type Activity } from './wildlife';

const sphere = new THREE.IcosahedronGeometry(1, 1);
const distantSphere = new THREE.IcosahedronGeometry(1, 0);
const smooth = new THREE.SphereGeometry(1, 8, 6);
const cone = new THREE.ConeGeometry(1, 1, 7);
const cylinder = new THREE.CylinderGeometry(1, 1, 1, 8);
const torus = new THREE.TorusGeometry(1, 0.1, 6, 24);
const mats = new Map<string, THREE.MeshLambertMaterial>();
const batchedMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const animalHomes = [[-4, 1], [1, -3], [6, 0], [-7, -4], [6, 6], [-6, 7], [11, -9], [-11, 2], [8, 11]];

function animalGround(state: State, species: Species, x: number, z: number, lift: number) {
  const ground = groundHeight(state, x, z);
  if (state.area !== 'coast') return ground + lift;
  if (coastalSwimmer(species)) {
    const waterline = COAST_WATER.height - species.size * (species.detail === 'porpoise' ? 0.95 : species.form === 'weasel' ? .3 : .54);
    return Math.max(ground, waterline + lift * (species.detail === 'porpoise' ? .46 : .19));
  }
  return Math.max(ground, COAST_WATER.height - (species.habit === 'wade' ? .23 : 0)) + lift;
}

function material(color: string, emissive = false) {
  const key = `${color}-${emissive}`;
  if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color, emissive: emissive ? color : '#000000', emissiveIntensity: emissive ? 0.35 : 0, flatShading: true }));
  return mats.get(key)!;
}
function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, color: string, scale: [number, number, number], position: [number, number, number], glowing = false) {
  const m = new THREE.Mesh(geometry, material(color, glowing));
  m.scale.set(...scale);
  m.position.set(...position);
  parent.add(m);
  return m;
}
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function batchMeshes(root: THREE.Group) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const parts: THREE.BufferGeometry[] = [];
  const remove: THREE.Mesh[] = [];
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh) return;
    const source = object.geometry;
    const geometry = source.index ? source.toNonIndexed() : source.clone();
    geometry.applyMatrix4(inverse.clone().multiply(object.matrixWorld));
    const count = geometry.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    const mat = Array.isArray(object.material) ? object.material[0] : object.material;
    const tint = mat instanceof THREE.MeshLambertMaterial ? mat.color : new THREE.Color('#ffffff');
    const existing = geometry.getAttribute('color');
    for (let i = 0; i < count; i++) {
      colors.set(existing ? [existing.getX(i) * tint.r, existing.getY(i) * tint.g, existing.getZ(i) * tint.b] : [tint.r, tint.g, tint.b], i * 3);
    }
    for (const key of Object.keys(geometry.attributes)) if (!['position', 'normal'].includes(key)) geometry.deleteAttribute(key);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(geometry);
    remove.push(object);
  });
  if (!parts.length) return;
  const merged = mergeGeometries(parts);
  if (!merged) throw new Error('Procedural geometry could not be batched');
  merged.userData.disposable = true;
  root.add(new THREE.Mesh(merged, batchedMaterial));
  for (const object of remove) {
    if (object.geometry.userData.disposable) object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const mat of materials) if (mat.userData.disposable) mat.dispose();
    object.removeFromParent();
  }
  for (const geometry of parts) geometry.dispose();
}

interface AnimalView {
  id: string;
  object: THREE.Group;
  species: Species;
  home: Point;
  position: Point;
  phase: number;
  anchored: boolean;
  resident: boolean;
  activity: Activity;
  lift: number;
  yaw: number;
  rig?: AnimalRig;
}
type Action = { kind: 'gather'; patch: ForagePatch; color: string } |
  { kind: 'feed' | 'refuse' | 'play'; animal: string; color: string };
export class World {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 170);
  root = new THREE.Group();
  fauna = new THREE.Group();
  player = new THREE.Group();
  animals: AnimalView[] = [];
  fps = 60;
  orbit = 0.1;
  private rain: THREE.Points;
  private fireflies: THREE.Points;
  private sun = new THREE.DirectionalLight('#fff0cb', 2);
  private ambient = new THREE.HemisphereLight('#fff6de', '#748b65', 2.5);
  private clock = 0;
  private frameCount = 0;
  private frameTime = 0;
  private color = new THREE.Color();
  private target = new THREE.Vector3();
  private lastKey = '';
  private lastQuality = '';
  private sceneSignature = '';
  private patches: ForagePatch[] = [];
  private patchesByFood = new Map<string, { mesh: THREE.InstancedMesh; patches: ForagePatch[] }>();
  private produceModels = new Map<string, THREE.BufferGeometry>();
  private lastForageDay = 0;
  private portraits = new Map<string, string>();
  private approachId = '';
  private mountId = '';
  private wings: THREE.Mesh[] = [];
  private effect = new THREE.Group();
  private effectColor = new THREE.MeshBasicMaterial();
  private action?: Action & { started: number };
  private selectionRing: THREE.Mesh;
  private gameSpark: THREE.Group;
  private cameraShift = new THREE.Vector2();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setClearColor('#c9ded8');
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ReinhardToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.sun.position.set(-15, 25, 8);
    this.scene.add(this.root, this.fauna, this.player, this.sun, this.ambient, this.effect);
    mesh(this.player, smooth, '#fff0b0', [0.22, 0.32, 0.22], [0, 1.12, 0], true);
    mesh(this.player, cone, '#e5d7a4', [0.14, 0.45, 0.14], [0, 0.85, 0]).rotation.z = Math.PI;
    for (const side of [-1, 1]) this.wings.push(mesh(this.player, sphere, '#e1e9be', [0.28, 0.06, 0.12], [side * 0.23, 1.1, -0.05]));
    const ring = mesh(this.player, torus, '#f4e3a8', [0.5, 0.5, 0.5], [0, 0.1, 0], true);
    ring.rotation.x = Math.PI / 2;
    this.rain = this.particles(400, '#d4e5e3', 0.06, 32);
    this.fireflies = this.particles(50, '#f1dda4', 0.085, 28);
    this.selectionRing = new THREE.Mesh(torus, new THREE.MeshBasicMaterial({ color: '#fff1b1' }));
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.scale.set(0.95, 0.95, 0.05);
    this.selectionRing.visible = false;
    this.gameSpark = new THREE.Group();
    this.gameSpark.name = 'firefly-game-target';
    mesh(this.gameSpark, smooth, '#fff3ac', [0.28, 0.28, 0.28], [0, 0, 0], true);
    mesh(this.gameSpark, torus, '#e7cd74', [0.48, 0.48, 0.48], [0, 0, 0], true);
    this.gameSpark.visible = false;
    this.scene.add(this.rain, this.fireflies, this.selectionRing, this.gameSpark);
    for (let i = 0; i < 5; i++) this.effect.add(new THREE.Mesh(distantSphere, this.effectColor));
    this.effect.visible = false;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  private particles(count: number, color: string, size: number, spread: number) {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) positions.set([(hash(i * 3) - 0.5) * spread, hash(i * 3 + 1) * 14, (hash(i * 3 + 2) - 0.5) * spread], i * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return new THREE.Points(geometry, new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.65, depthWrite: false }));
  }

  resize() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
  }

  private clear(group: THREE.Object3D) {
    for (const child of [...group.children]) {
      child.traverse(object => {
        if (object instanceof THREE.Mesh) {
          if (object.geometry.userData.disposable) object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const mat of materials) if (mat.userData.disposable) mat.dispose();
          if (object instanceof THREE.InstancedMesh) object.dispose();
          if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose();
        }
      });
      group.remove(child);
    }
  }

  rebuild(state: State) {
    this.clear(this.root);
    this.lastKey = this.sceneKey(state);
    this.action = undefined;
    this.effect.visible = false;
    const area = regionInfo(state);
    const ice = isIceAge(state);
    const underwater = state.area === 'underwater';
    const height = (x: number, z: number) => groundHeight(state, x, z);
    const groundColor = new THREE.Color(ice ? area.color : underwater ? state.era === 'future' ? '#86a4b8' : '#71a39e' : state.era === 'past' ? '#9aab77' : state.era === 'future' ? '#9ba6a2' : area.color);
    const terrainSize = ice ? 112 : 90;
    const detail = ice ? 56 : 36;
    const geo = new THREE.PlaneGeometry(terrainSize, terrainSize, detail, detail);
    geo.rotateX(-Math.PI / 2);
    geo.userData.disposable = true;
    const positions = geo.getAttribute('position');
    const colors = new Float32Array(positions.count * 3);
    const sand = new THREE.Color(ice ? '#93a9a9' : underwater ? '#a4bca7' : '#c4b789');
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), z = positions.getZ(i);
      positions.setY(i, height(x, z));
      const path = (ice ? Math.abs(x - Math.sin(z * 0.07) * 3) < 2.3 || (x > 0 && Math.abs(z - 8) < 2.5) ||
        (x > 0 && x < 17 && Math.abs(z + 4 + x * 0.5) < 1.65)
        : Math.abs(x - Math.sin(z * 0.11) * 4) < 1.8) || Math.hypot(x - 9, z + 6) < 3.1;
      this.color.copy(path ? sand : groundColor).multiplyScalar(0.91 + hash(i) * 0.17);
      colors.set([this.color.r, this.color.g, this.color.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const terrainMat = material('#ffffff').clone();
    terrainMat.vertexColors = true;
    terrainMat.userData.disposable = true;
    const terrain = new THREE.Mesh(geo, terrainMat);
    this.root.add(terrain);
    const treeColor = state.era === 'future' ? '#b1acc2' : state.era === 'past' ? '#6d966f' : state.area === 'forest' ? '#6a8968' : '#92a674';
    const autumn = season(state.day) === 'Autumn';
    const winter = season(state.day) === 'Winter';
    for (let i = 0; i < (ice ? 60 : 38); i++) {
      const angle = i * 2.399;
      const radius = (ice ? 22 : 15) + hash(i + 100) * (ice ? 32 : 19);
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      if (ice ? Math.abs(x) < 6 || Math.abs(z - 8) < 5 || Math.hypot(x - ICE_HOLLOW.x, z - ICE_HOLLOW.z) < 5 || Math.hypot(x - ICE_WATER.x, z - ICE_WATER.z) < 9
        : radius < 27 && z > 7 && x > -10) continue;
      const tree = new THREE.Group();
      tree.position.set(x, height(x, z), z);
      this.root.add(tree);
      if (ice) {
        if (i % 5 === 0) {
          mesh(tree, cylinder, '#777c78', [0.17, 4, 0.17], [0, 2, 0]);
          for (let j = 0; j < 3; j++) {
            mesh(tree, cone, '#627e78', [1.33 - j * 0.25, 2.4 - j * 0.25, 1.33 - j * 0.25], [0, 1.6 + j * 1.1, 0]);
            mesh(tree, cone, '#d8e5e3', [0.92 - j * 0.23, 1.55, 0.92 - j * 0.23], [0, 2.05 + j * 1.05, 0]);
          }
        } else {
          const peak = 1.6 + hash(i + 3) * 3.4;
          mesh(tree, distantSphere, '#889da9', [1.6 + hash(i) * 2.4, peak, 2.4], [0, 0.9, 0]);
          mesh(tree, distantSphere, '#dfe9e9', [1.32 + hash(i) * 1.55, peak * 0.43, 1.8], [0, peak * 0.65, 0]);
        }
        continue;
      }
      if (state.area === 'mountains') {
        mesh(tree, sphere, winter ? '#dbddd3' : '#a9a998', [1.5 + hash(i) * 2, 2 + hash(i + 3) * 3, 1.5], [0, 1, 0]);
        if (i % 3) continue;
      }
      if (underwater) {
        for (let j = 0; j < 3; j++) {
          const kelp = mesh(tree, sphere, i % 2 ? '#829f8f' : '#b5a1b0', [0.15, 1.1 + hash(i + j) * 1.8, 0.3], [(j - 1) * 0.5, 1.2, 0]);
          kelp.rotation.z = (j - 1) * 0.25;
        }
      } else if (state.era === 'future' && state.area !== 'grove') {
        const spire = 2 + hash(i) * 4;
        mesh(tree, cone, '#b7a6cb', [1.05, spire, 1.05], [0, spire / 2, 0]).rotation.z = hash(i + 4) * 0.45;
        mesh(tree, distantSphere, '#d8ccd9', [0.75, 1.1, 0.6], [0.85, 0.9, 0.2]);
      } else if (state.era === 'past' && state.area !== 'grove') {
        mesh(tree, cylinder, '#77745d', [0.23, 3.5, 0.24], [0, 1.75, 0]);
        for (let j = 0; j < 5; j++) {
          const frond = mesh(tree, distantSphere, j % 2 ? '#9ca873' : '#6d966f',
            [0.38, 0.19, 1.7], [Math.sin(j * 1.26) * 1.1, 3.45, Math.cos(j * 1.26) * 1.1]);
          frond.rotation.set(0.18, j * 1.26, 0);
        }
      } else {
        const height = 3 + hash(i * 4) * 2.5;
        mesh(tree, cylinder, '#8e8067', [0.23, height, 0.24], [0, height / 2, 0]);
        for (let j = 0; j < 3; j++) {
          mesh(tree, radius > 23 ? distantSphere : sphere, winter ? '#cbd3bd' : autumn ? ['#bea16e', '#c29c77', '#a8a16c'][j] : treeColor,
            [2.4 - j * 0.25, 1.8, 2 - j * 0.2], [(j - 1) * 0.8, height + j * 0.65, (j % 2) * 0.5]);
        }
      }
    }
    for (let i = 0; i < 18; i++) {
      const angle = i * 1.37, radius = 12 + hash(i + 55) * 18;
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      if (!ice || Math.hypot(x - ICE_WATER.x, z - ICE_WATER.z) > 8)
        mesh(this.root, sphere, ice ? '#c6d0cf' : '#a8aa91', [0.5 + hash(i), 0.35 + hash(i + 1) * 0.7, 0.65], [x, height(x, z) + 0.2, z]);
    }
    this.patches = foragePatches(state);
    this.patchesByFood.clear();
    for (const { x, z, food } of this.patches) {
      mesh(this.root, distantSphere, food === 'crystal' ? '#738c97' : underwater ? '#8d8b98' : '#787c60',
        [0.49, 0.075, 0.43], [x, height(x, z) + 0.03, z]);
    }
    for (const food of new Set(this.patches.map(patch => patch.food))) {
      let model = this.produceModels.get(food);
      if (!model) { model = buildForage(food); this.produceModels.set(food, model); }
      const patches = this.patches.filter(patch => patch.food === food);
      const group = new THREE.InstancedMesh(model, forageMaterial, patches.length);
      group.frustumCulled = false;
      group.name = `forage-${food}`;
      this.patchesByFood.set(food, { mesh: group, patches });
      this.root.add(group);
    }
    this.refreshProduce(state);
    // Flower meadows are instanced so density does not multiply draw calls.
    for (const flowerColor of ice ? ['#8d8462', '#c7b582'] : ['#e7d5a5', '#d2a7b3', '#dcdcc5']) {
      const flower = new THREE.InstancedMesh(distantSphere, material(flowerColor), 100);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 100; i++) {
        const spread = ice ? 78 : 45;
        const x = (hash(i * 2 + flowerColor.length) - 0.5) * spread;
        const z = (hash(i * 2 + 99) - 0.5) * spread;
        dummy.position.set(x, height(x, z) + 0.12, z);
        dummy.scale.set(ice ? 0.15 : 0.07, ice ? 0.3 : 0.14, ice ? 0.12 : 0.07);
        dummy.updateMatrix();
        flower.setMatrixAt(i, dummy.matrix);
      }
      flower.computeBoundingSphere();
      this.root.add(flower);
    }
    if (ice || ['coast', 'grove', 'meadow'].includes(state.area)) {
      const waterGeo = new THREE.CircleGeometry(ice ? ICE_WATER.radius : state.area === 'coast' ? COAST_WATER.radius : 4.8, 48);
      waterGeo.userData.disposable = true;
      const water = new THREE.Mesh(waterGeo, material(ice ? '#739da9' : '#86b4ac'));
      water.rotation.x = -Math.PI / 2;
      const waterSite = ice ? ICE_WATER : state.area === 'coast' ? COAST_WATER : { x: -12, z: -7, height: .075 };
      water.position.set(waterSite.x, waterSite.height, waterSite.z);
      this.root.add(water);
      for (let i = 0; i < 3; i++) {
        const ripple = mesh(this.root, torus, '#c2d2b2', [1.1 + i * 0.5, 0.013, 1.1 + i * 0.5], [water.position.x + i, water.position.y + 0.025, water.position.z + i * 0.7]);
        ripple.rotation.x = Math.PI / 2;
        ripple.scale.set(1 + i * 0.3, 1 + i * 0.3, 0.12);
      }
    }
    if (ice) this.buildIceLandmarks(state);
    const stone = new THREE.Group();
    stone.position.set(9, height(9, -6), -6);
    this.root.add(stone);
    mesh(stone, cylinder, '#a5aa98', [1.8, 0.25, 1.8], [0, 0.15, 0]);
    for (const side of [-1, 1]) mesh(stone, sphere, '#afb19d', [0.52, 1.5, 0.7], [side * 1.2, 1.4, 0]);
    mesh(stone, sphere, '#c3c0a9', [1.65, 0.5, 0.72], [0, 2.65, 0]);
    mesh(stone, torus, '#d2c7a2', [0.82, 0.82, 0.82], [0, 1.5, 0.25], true);
    mesh(stone, sphere, '#d3e2ca', [0.22, 0.4, 0.22], [0, 1.5, 0.27], true);
    if (state.area === 'grove') for (const decoration of state.decorations) {
      const config = DECORATIONS.find(d => d.id === decoration.id)!;
      const x = (decoration.x - 2) * 2.5, z = (decoration.z - 2) * 2.5 - 2;
      const y = height(x, z);
      if (decoration.id === 'nest') {
        const nest = mesh(this.root, torus, config.color, [0.85, 0.85, 0.85], [x, y + 0.16, z]);
        nest.rotation.x = Math.PI / 2;
        mesh(this.root, sphere, '#adb17d', [0.75, 0.11, 0.75], [x, y + 0.1, z]);
      } else if (decoration.id === 'crystals') {
        for (let i = 0; i < 3; i++) mesh(this.root, cone, config.color, [0.2, 0.8 + i * 0.2, 0.2], [x + i * 0.28, y + 0.5, z], true);
      } else if (decoration.id === 'pond') {
        mesh(this.root, cylinder, config.color, [1.05, 0.06, 1.05], [x, y + 0.06, z]);
      } else if (decoration.id === 'log') {
        mesh(this.root, cylinder, config.color, [0.32, 2, 0.32], [x, y + 0.33, z]).rotation.z = Math.PI / 2;
      } else {
        for (let i = 0; i < 8; i++) mesh(this.root, sphere, config.color, [0.18, 0.3, 0.18], [x + Math.sin(i * 2.4) * 0.7, y + 0.25, z + Math.cos(i * 2.4) * 0.7]);
      }
    }
    batchMeshes(this.root);
    this.rebuildAnimals(state);
    this.camera.position.set(state.player.x + 12, height(state.player.x, state.player.z) + 13, state.player.z + 18);
  }

  private buildIceLandmarks(state: State) {
    const place = (shape: THREE.BufferGeometry, color: string, scale: [number, number, number], x: number, z: number, y = 0) =>
      mesh(this.root, shape, color, scale, [x, groundHeight(state, x, z) + y, z]);
    for (const { x, z } of ICE_TRACKS) {
      place(smooth, '#788f96', [0.42, 0.035, 0.58], x, z, 0.03).rotation.y = 0.22;
      place(distantSphere, '#8197a0', [0.21, 0.03, 0.29], x + 0.95, z + 0.2, 0.03);
    }
    for (const side of [-1, 1]) {
      place(sphere, '#738794', [2.1, 3.3, 2], ICE_HOLLOW.x + side * 3, ICE_HOLLOW.z, 2).rotation.z = side * 0.18;
      place(distantSphere, '#d5e2e9', [1.55, 0.65, 1.65], ICE_HOLLOW.x + side * 3, ICE_HOLLOW.z, 4.4);
    }
    place(sphere, '#8299a6', [4.8, 1.1, 2.4], ICE_HOLLOW.x, ICE_HOLLOW.z - 0.4, 4.8);
    place(distantSphere, '#d6e2e9', [4, 0.65, 1.9], ICE_HOLLOW.x, ICE_HOLLOW.z - 0.4, 5.5);
    for (const { x, z, id } of landmarksIn(state)) {
      if (id === 'mammoth-tracks') continue;
      const marker = place(torus, '#d2ba7b', [0.52, 0.52, 0.2], x + 1.6, z, 0.95);
      place(distantSphere, '#718994', [0.3, 0.46, 0.3], x + 1.6, z, 0.29);
      marker.rotation.y = Math.PI / 6;
    }
    for (const exit of [{ x: 0, z: -41 }, { x: 41, z: 8 }]) {
      for (const side of [-1, 1]) {
        const x = exit.x + (exit.x ? 0 : side * 3), z = exit.z + (exit.x ? side * 3 : 0);
        place(cone, '#acccdc', [0.65, 3.2, 0.65], x, z, 1.6).rotation.z = side * 0.18;
      }
    }
  }

  refreshProduce(state: State) {
    this.lastForageDay = state.day;
    const dummy = new THREE.Object3D();
    for (const { mesh, patches } of this.patchesByFood.values()) {
      let visible = 0;
      for (const patch of patches) {
        if (state.forageDays[forageKey(state, patch)] === state.day) continue;
        dummy.position.set(patch.x, groundHeight(state, patch.x, patch.z) + .04, patch.z);
        dummy.rotation.y = patch.id * 1.58;
        dummy.scale.setScalar(.92 + hash(patch.id) * .3);
        dummy.updateMatrix();
        mesh.setMatrixAt(visible++, dummy.matrix);
      }
      mesh.count = visible;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  nearestPatch(state: State) {
    return this.nearestPoint(state.player, this.patches, 4.5, p => state.forageDays[forageKey(state, p)] !== state.day);
  }

  nearestLandmark(state: State) {
    return this.nearestPoint(state.player, landmarksIn(state), 5.5);
  }

  private nearestPoint<T extends Point>(origin: Point, points: T[], radius: number, usable = (_point: T) => true) {
    let best: T | undefined;
    for (const point of points) {
      const distance = Math.hypot(origin.x - point.x, origin.z - point.z);
      if (distance <= radius && usable(point)) { best = point; radius = distance; }
    }
    return best;
  }

  private sceneKey(state: State) {
    return `${state.area}/${state.era}/${season(state.day)}/${state.area === 'grove' ? JSON.stringify(state.decorations) : ''}`;
  }

  private faunaKey(state: State) {
    const { rare, legendary } = wildlifeUnlocks(state);
    return `${state.area === 'grove' ? JSON.stringify(state.grove) : ''}/${rare}/${legendary}`;
  }

  private rebuildAnimals(state: State) {
    this.clear(this.fauna);
    this.animals = [];
    this.sceneSignature = this.faunaKey(state);
    const residents = state.area === 'grove' ? state.grove : [];
    const available = wildlifeUnlocks(state);
    const wild = ANIMALS.filter(a => a.area === state.area && a.era === state.era &&
      (a.rarity === 'common' || available[a.rarity]) && !residents.some(r => r.species === a.id));
    const entries: { id: string; species: Species; baby?: boolean; egg?: boolean; expecting?: boolean; home?: Point; resident?: boolean }[] = [
      ...residents.map(a => ({ id: a.id, species: ANIMALS.find(s => s.id === a.species)!, baby: a.stage === 'baby', egg: a.stage === 'egg', expecting: a.stage === 'expecting', resident: true })),
      ...wild.map((species, i) => ({ id: species.id, species, home: residents.length ? { x: Math.sin(i * 1.9) * 13, z: -13 + Math.cos(i * 1.9) * 4 } : undefined })),
    ];
    if (isIceAge(state)) {
      const mammoth = entries.find(entry => entry.id === 'woolly-mammoth')!;
      mammoth.home = { x: -2, z: 0.5 };
      entries.push({ ...mammoth, id: 'woolly-mammoth-2', home: { x: -11, z: -2.8 } },
        { ...mammoth, id: 'woolly-mammoth-3', home: { x: 6.2, z: -4.8 } });
      const lynx = entries.find(entry => entry.id === 'sabre-lynx');
      if (lynx) lynx.home = { x: 15, z: -8 };
      const rhino = entries.find(entry => entry.id === 'woolly-rhino')!;
      rhino.home = { x: 7, z: 0 };
      const homes: Record<string, Point> = { 'cave-bear': { x: 15, z: -13 }, 'steppe-bison': { x: -17, z: 3 }, 'giant-deer': { x: 8, z: -17 } };
      for (const entry of entries) if (homes[entry.id]) entry.home = homes[entry.id];
    }
    entries.forEach((entry, i) => {
      const object = entry.egg || entry.expecting ? new THREE.Group() : buildAnimal(entry.species, true);
      if (entry.egg || entry.expecting) mesh(object, smooth, entry.egg ? '#e5d9bb' : '#a9b88c', [0.32, entry.egg ? 0.46 : 0.18, 0.32], [0, entry.egg ? 0.46 : 0.18, 0]);
      if (entry.baby) object.scale.multiplyScalar(0.5);
      let [x, z] = animalHomes[i] ?? [Math.cos(i * 2.4) * 11.5, Math.sin(i * 2.4) * 10.5];
      if (state.area === 'coast') {
        if (entry.species.id === 'harbor-porpoise') [x, z] = [-13, -6];
        else if (coastalSwimmer(entry.species)) [x, z] = [-8 - i % 3 * 2.4, -3 + i * 1.35];
        else if (entry.species.habit === 'wade' || entry.species.habit === 'scuttle') [x, z] = [2, -8 + i * 1.5];
        else if (entry.species.habit === 'bask') [x, z] = [7, -8 + i * 2.4];
      }
      const nest = state.area === 'grove' && (entry.egg || entry.baby || entry.expecting) ? state.decorations.find(d => d.id === 'nest') : null;
      if (nest) {
        x = (nest.x - 2) * 2.5 + Math.sin(i * 2.4) * 0.35;
        z = (nest.z - 2) * 2.5 - 2 + Math.cos(i * 2.4) * 0.35;
      }
      const home = entry.home ?? { x, z };
      const yaw = Math.sin(i * 2.4) * 0.8;
      object.position.set(home.x, animalGround(state, entry.species, home.x, home.z, 0), home.z);
      object.rotation.y = yaw;
      this.fauna.add(object);
      this.animals.push({ id: entry.id, object, species: entry.species, home, position: { ...home }, phase: i * 1.7, yaw, lift: 0, rig: object.userData.rig,
        resident: !!entry.resident, anchored: !!(entry.egg || entry.expecting || (entry.baby && nest)), activity: 'resting' });
    });
  }

  animal(id: string) { return this.animals.find(a => a.id === id); }

  distance(state: State, animal: AnimalView) { return Math.hypot(state.player.x - animal.position.x, state.player.z - animal.position.z); }

  inReach(state: State, animal: AnimalView) { return this.distance(state, animal) <= 4.2; }

  nearestAnimals(state: State) {
    return this.animals.filter(a => this.distance(state, a) <= 24).sort((a, b) => this.distance(state, a) - this.distance(state, b))
      .filter((a, i, all) => all.findIndex(b => b.species.id === a.species.id) === i);
  }

  approach(id: string) { this.approachId = id; }
  mount(id: string) { this.mountId = id; }
  hitGameSpark(ray: THREE.Raycaster) { return this.gameSpark.visible && ray.intersectObjects(this.gameSpark.children).length > 0; }
  perform(action: Action) {
    this.action = { ...action, started: this.clock };
    this.effectColor.color.set(action.color);
  }

  portrait(species: Species): string {
    const saved = this.portraits.get(species.id);
    if (saved) return saved;
    const width = 320, height = 160;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Unable to draw a Wildtime portrait');
    const stage = new THREE.Scene();
    stage.background = new THREE.Color(species.accent).lerp(new THREE.Color('#eeeee0'), 0.7);
    const animal = buildAnimal(species);
    const bounds = new THREE.Box3().setFromObject(animal).getBoundingSphere(new THREE.Sphere());
    const camera = new THREE.PerspectiveCamera(33, width / height, 0.1, 80);
    camera.position.copy(bounds.center).add(new THREE.Vector3(0.78, 0.32, 0.54).multiplyScalar(bounds.radius * 3.2));
    camera.lookAt(bounds.center);
    const key = new THREE.DirectionalLight('#fff1db', 2.8);
    key.position.set(-3, 7, 6);
    stage.add(animal, key, new THREE.HemisphereLight('#fff8e4', '#927f73', 1.8));
    const target = new THREE.WebGLRenderTarget(width, height, { colorSpace: THREE.SRGBColorSpace });
    const previous = this.renderer.getRenderTarget();
    const pixels = new Uint8Array(width * height * 4);
    try {
      this.renderer.setRenderTarget(target);
      this.renderer.render(stage, camera);
      this.renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    } finally {
      this.renderer.setRenderTarget(previous);
      target.dispose();
      this.clear(stage);
    }
    const image = context.createImageData(width, height);
    const stride = width * 4;
    for (let row = 0; row < height; row++) image.data.set(pixels.subarray(row * stride, (row + 1) * stride), (height - row - 1) * stride);
    context.putImageData(image, 0, 0);
    const portrait = canvas.toDataURL('image/png');
    this.portraits.set(species.id, portrait);
    return portrait;
  }

  update(state: State, delta: number, keys: Set<string>, active: boolean, selected: string, holding: boolean, firefly: number) {
    const dt = Math.min(delta, 0.1);
    this.clock += dt;
    this.frameCount++;
    this.frameTime += delta;
    if (this.frameTime >= 1) { this.fps = this.frameCount / this.frameTime; this.frameTime = 0; this.frameCount = 0; }
    if (this.lastKey !== this.sceneKey(state)) this.rebuild(state);
    if (this.sceneSignature !== this.faunaKey(state)) this.rebuildAnimals(state);
    if (this.lastForageDay !== state.day) this.refreshProduce(state);
    if (this.lastQuality !== state.settings.quality) {
      this.lastQuality = state.settings.quality;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, state.settings.quality === 'High' ? 1.5 : 1));
      this.resize();
    }
    state.sneaking = active && keys.has('shift');
    const oldX = state.player.x, oldZ = state.player.z;
    const focus = this.animal(selected);
    if (active) {
      let x = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
      let z = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
      if (x || z) this.approach('');
      const approach = focus?.id === this.approachId ? focus : undefined;
      if (approach) {
        if (this.distance(state, approach) > 3.15) {
          x = approach.position.x - oldX;
          z = approach.position.z - oldZ;
        } else this.approach('');
      }
      if (x || z) {
        const length = Math.hypot(x, z), limit = regionLimit(state);
        x /= length; z /= length;
        const speed = state.riding ? 8 : state.sneaking ? 1.8 : state.swimming ? 3.4 : approach ? 5.8 : 4.8;
        state.player.x = THREE.MathUtils.clamp(oldX + x * dt * speed, -limit, limit);
        state.player.z = THREE.MathUtils.clamp(oldZ + z * dt * speed, -limit, limit);
        state.player.yaw = Math.atan2(x, z);
      }
    }
    state.stats.distance += Math.hypot(state.player.x - oldX, state.player.z - oldZ);
    state.swimming = isSwimming(state, state.player);
    const reduced = state.settings.reducedMotion;
    const moving = oldX !== state.player.x || oldZ !== state.player.z;
    const playerGround = groundHeight(state, state.player.x, state.player.z);
    const float = state.swimming ? (state.area === 'underwater' ? playerGround + 0.3 : isIceAge(state) ? ICE_WATER.height : COAST_WATER.height) : playerGround;
    const action = this.action && this.clock - this.action.started < 1.35 ? this.action : undefined;
    const pulse = action && !reduced ? Math.sin((this.clock - action.started) / 1.35 * Math.PI) : 0;
    this.player.position.set(state.player.x, float + (reduced ? 0 : Math.sin(this.clock * (moving ? 8 : 2.8)) * 0.06 + pulse * (action?.kind === 'play' ? 0.5 : 0.16)), state.player.z);
    const actionTarget = action && action.kind !== 'gather' ? this.animal(action.animal) : undefined;
    const facing = actionTarget?.position ?? (action?.kind === 'gather' ? action.patch : undefined);
    const yaw = facing && !moving ? Math.atan2(facing.x - state.player.x, facing.z - state.player.z) : state.player.yaw;
    this.player.rotation.y += Math.atan2(Math.sin(yaw - this.player.rotation.y), Math.cos(yaw - this.player.rotation.y)) * 0.16;
    this.player.rotation.x = reduced ? 0 : (moving ? 0.12 : 0) + pulse * 0.24;
    this.wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * (0.22 + (reduced ? 0 : Math.sin(this.clock * (moving ? 15 : 5)) * 0.34)); });
    const framed = focus && this.distance(state, focus) < 10 ? focus.position : state.player;
    this.target.set((state.player.x + framed.x) / 2, float + 0.5, (state.player.z + framed.z) / 2);
    const angle = this.orbit;
    const offsetX = 12 * Math.cos(angle) + 18 * Math.sin(angle);
    const offsetZ = 18 * Math.cos(angle) - 12 * Math.sin(angle);
    this.camera.position.lerp(new THREE.Vector3(this.target.x + offsetX, this.target.y + 13, this.target.z + offsetZ), 1 - Math.exp(-dt * 4));
    this.camera.lookAt(this.target);
    const { innerWidth: width, innerHeight: height } = window;
    const shiftX = focus && width > 600 ? Math.min(75, width * 0.09) : 0;
    const shiftY = focus && width <= 600 ? height * 0.15 : 0;
    this.cameraShift.x = THREE.MathUtils.lerp(this.cameraShift.x, shiftX, dt * 6);
    this.cameraShift.y = THREE.MathUtils.lerp(this.cameraShift.y, shiftY, dt * 6);
    this.camera.setViewOffset(width, height, this.cameraShift.x, this.cameraShift.y, width, height);
    const daylight = Math.max(0.28, Math.sin((state.hour - 6) / 24 * Math.PI * 2) * 0.7 + 0.45);
    const area = regionInfo(state);
    this.color.set(state.area === 'underwater' ? '#79b5bb' : area.sky).multiplyScalar(daylight);
    if (state.era === 'future') this.color.lerp(new THREE.Color('#b6acc8'), 0.28);
    this.scene.background = this.color.clone();
    this.scene.fog = new THREE.Fog(this.color, state.weather === 'mist' ? 17 : 30, state.weather === 'mist' ? 48 : 82);
    this.ambient.intensity = 1.5 + daylight;
    this.sun.intensity = daylight * (state.weather === 'rain' ? 0.9 : 2);
    const rider = state.riding && (this.animals.find(a => a.id === this.mountId && a.species.id === state.riding)
      ?? this.animals.find(a => a.species.id === state.riding));
    for (const animal of this.animals) {
      if (animal === rider) {
        animal.position.x = state.player.x;
        animal.position.z = state.player.z;
        animal.object.position.copy(this.player.position);
        animal.object.position.y = float;
        animal.object.rotation.x = animal.object.rotation.z = 0;
        animal.object.rotation.y = state.player.yaw;
        if (animal.rig) poseAnimal(animal.rig, animal.species, 'traveling', this.clock + animal.phase, moving, reduced);
        this.player.position.y += animal.species.size * 1.2;
      } else {
        let walking = false;
        const reacting = actionTarget === animal;
        const stay = holding && focus === animal && this.inReach(state, animal);
        if (active && !animal.anchored && !reacting && !stay) {
          const intent = wildlifeIntent(animal.species, animal.home, animal.position, animal.phase, state, animal.resident, state.bonds[animal.species.id].hearts);
          const dx = intent.x - animal.position.x, dz = intent.z - animal.position.z;
          const distance = Math.hypot(dx, dz);
          walking = distance > 0.2;
          animal.activity = walking && ['grazing', 'drinking', 'resting', 'perching'].includes(intent.activity) &&
            (animal.species.id === 'woolly-mammoth' || intent.activity !== 'grazing') ? 'traveling' : intent.activity;
          animal.lift += (intent.lift - animal.lift) * Math.min(1, dt * 2);
          if (walking) {
            const step = Math.min(distance, dt * intent.speed) / distance;
            animal.position.x += dx * step;
            animal.position.z += dz * step;
            const angle = Math.atan2(dx, dz) - animal.yaw + (intent.activity === 'scuttling' ? Math.PI / 2 : 0);
            animal.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 5);
          } else if (animal.activity === 'drinking') {
            const angle = Math.atan2(ICE_WATER.x - animal.position.x, ICE_WATER.z - animal.position.z) - animal.yaw;
            animal.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 3);
          }
        } else if (reacting) {
          animal.yaw = Math.atan2(state.player.x - animal.position.x, state.player.z - animal.position.z);
        }
        const reaction = reacting && action?.kind !== 'gather' ? action?.kind : undefined;
        const pose = animal.rig ? poseAnimal(animal.rig, animal.species, animal.activity, this.clock + animal.phase,
          walking, reduced, reaction, pulse) : undefined;
        const { x, z } = animal.position;
        animal.object.position.set(x, animalGround(state, animal.species, x, z, animal.lift) + (pose?.lift ?? 0) + (reaction === 'play' ? pulse * 0.54 : 0), z);
        animal.object.rotation.x = pose?.pitch ?? 0;
        animal.object.rotation.y = animal.yaw;
        animal.object.rotation.z = pose?.roll ?? 0;
      }
    }
    this.selectionRing.visible = !!focus;
    if (focus) {
      const size = Math.max(0.65, focus.species.size * 0.76);
      this.selectionRing.scale.set(size, size, 0.045);
      const { x, z } = focus.position;
      const surface = groundHeight(state, x, z);
      this.selectionRing.position.set(x, (state.area === 'coast' ? Math.max(surface, COAST_WATER.height) : surface) + 0.08, z);
    }
    this.gameSpark.visible = firefly >= 0 && !!focus && this.inReach(state, focus);
    if (this.gameSpark.visible && focus) {
      const angle = firefly * 2.1;
      const y = Math.max(this.player.position.y, focus.object.position.y);
      this.gameSpark.position.set((state.player.x + focus.position.x) / 2 + 1.5 * Math.cos(angle), y + 1.9 + (reduced ? 0 : Math.sin(this.clock * 3.5) * 0.29),
        (state.player.z + focus.position.z) / 2 + 1.5 * Math.sin(angle));
      this.gameSpark.quaternion.copy(this.camera.quaternion);
    }
    this.effect.visible = !!action && (action.kind === 'gather' || !!actionTarget);
    if (action && this.effect.visible) {
      const t = Math.min(1, (this.clock - action.started) / 1.2);
      const start = action.kind === 'gather' ? action.patch : state.player;
      const end = action.kind === 'gather' ? state.player : actionTarget!.position;
      const startY = action.kind === 'gather' ? groundHeight(state, start.x, start.z) + 0.48 : this.player.position.y + 1.05;
      const endY = action.kind === 'gather' ? this.player.position.y + 0.9 : actionTarget!.object.position.y + actionTarget!.species.size;
      for (let i = 0; i < this.effect.children.length; i++) {
        const spark = this.effect.children[i];
        const progress = reduced ? 0.78 : Math.max(0, t - i * 0.07);
        const angle = i * 2.4 + (reduced ? 0 : t * 5);
        spark.position.set(THREE.MathUtils.lerp(start.x, end.x, progress) + Math.cos(angle) * 0.29,
          THREE.MathUtils.lerp(startY, endY, progress) + (reduced ? 0.3 : Math.sin(progress * Math.PI) * 0.9),
          THREE.MathUtils.lerp(start.z, end.z, progress) + Math.sin(angle) * 0.29);
        spark.scale.setScalar((i ? 0.08 : 0.19) * (1 - t * 0.6));
      }
    }
    const wet = state.weather === 'rain' || state.weather === 'snow';
    this.rain.visible = wet && state.area !== 'underwater';
    if (this.rain.visible) {
      this.rain.position.set(state.player.x, playerGround, state.player.z);
      const positions = this.rain.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < positions.count; i++) {
        let y = positions.getY(i) - dt * (state.weather === 'snow' ? 1.5 : 12);
        if (y < 0) y += 14;
        positions.setY(i, y);
      }
      positions.needsUpdate = true;
    }
    this.fireflies.rotation.y = this.clock * 0.018;
    this.fireflies.visible = state.hour > 17 || state.hour < 7 || state.area === 'forest' || state.era === 'future' || state.area === 'underwater' || state.gathering;
    this.renderer.render(this.scene, this.camera);
  }

  capture(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }
  getMetrics() { return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, geometries: this.renderer.info.memory.geometries, textures: this.renderer.info.memory.textures }; }
}
