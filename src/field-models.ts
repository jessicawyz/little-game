import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Species } from './content';

const polyhedron = (detail: number) => {
  const geometry = new THREE.IcosahedronGeometry(1, detail);
  geometry.deleteAttribute('uv');
  const indexed = mergeVertices(geometry);
  geometry.dispose();
  return indexed;
};
const round = polyhedron(1);
const facet = polyhedron(0);
const smooth = new THREE.SphereGeometry(1, 9, 6);
const compact = new THREE.SphereGeometry(1, 7, 4);
const cone = new THREE.ConeGeometry(1, 1, 7);
const prism = new THREE.CylinderGeometry(0.62, 1, 1, 6);
const box = new THREE.BoxGeometry(2, 2, 2);
const ring = new THREE.TorusGeometry(1, 0.15, 5, 14);
const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const articulatedMaterial = material.clone();
articulatedMaterial.onBeforeCompile = shader => {
  // All vertices are rigidly attached to one joint; don't sample three unused matrices.
  shader.vertexShader = shader.vertexShader
    .replace('#include <skinbase_vertex>', 'mat4 joint = getBoneMatrix(skinIndex.x);')
    .replace('#include <skinnormal_vertex>', 'objectNormal = (bindMatrixInverse * joint * bindMatrix * vec4(objectNormal, 0.0)).xyz;')
    .replace('#include <skinning_vertex>', 'transformed = (bindMatrixInverse * joint * bindMatrix * vec4(transformed, 1.0)).xyz;');
};
type XYZ = [number, number, number];
type Shape = THREE.BufferGeometry;
type Pigment = string | THREE.Color;
const v = (xyz: XYZ) => new THREE.Vector3(...xyz);
const pigments = new Map<string, THREE.MeshLambertMaterial>();

function add(part: THREE.Object3D, shape: Shape, pigment: Pigment, position: XYZ, scale: XYZ, rotation: XYZ = [0, 0, 0]) {
  const key = typeof pigment === 'string' ? pigment : `#${pigment.getHexString()}`;
  let tint = pigments.get(key);
  if (!tint) { tint = new THREE.MeshLambertMaterial({ color: key }); pigments.set(key, tint); }
  const detail = (shape === smooth || shape === round) && scale.filter(n => n < .15).length >= 2;
  const mesh = new THREE.Mesh(detail ? Math.max(...scale) <= .16 ? facet : compact : shape, tint);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  part.add(mesh);
  return mesh;
}

function limb(part: THREE.Object3D, pigment: Pigment, from: XYZ, to: XYZ, width: number, tapered = false) {
  const start = v(from), end = v(to);
  const offset = end.clone().sub(start);
  const center = start.lerp(end, 0.5);
  const shape = add(part, tapered ? cone : round, pigment, [center.x, center.y, center.z], [width, offset.length() * (tapered ? 1 : 0.64), width]);
  shape.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), offset.normalize());
}

function bend(part: THREE.Object3D, pigment: Pigment, points: XYZ[], radius: number) {
  const path = new THREE.CatmullRomCurve3(points.map(v));
  const tube = new THREE.TubeGeometry(path, 6, radius, 5, false);
  tube.userData.temporary = true;
  add(part, tube, pigment, [0, 0, 0], [1, 1, 1]);
}

function bake(root: THREE.Group, slots?: Map<THREE.Object3D, number>) {
  root.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    const geometry = node.geometry.clone();
    geometry.applyMatrix4(node.matrixWorld);
    for (const key of Object.keys(geometry.attributes)) if (!['position', 'normal'].includes(key)) geometry.deleteAttribute(key);
    const count = geometry.getAttribute('position').count;
    const rgb = new Float32Array(count * 3);
    const { r, g, b } = (node.material as THREE.MeshLambertMaterial).color;
    for (let i = 0; i < count; i++) { rgb[i * 3] = r; rgb[i * 3 + 1] = g; rgb[i * 3 + 2] = b; }
    geometry.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    if (slots) {
      const ids = new Uint16Array(count * 4), weights = new Float32Array(count * 4);
      const slot = slots.get(node.parent!) ?? 0;
      for (let i = 0; i < count; i++) { ids[i * 4] = slot; weights[i * 4] = 1; }
      geometry.setAttribute('skinIndex', new THREE.BufferAttribute(ids, 4));
      geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
    }
    if (node.geometry.userData.temporary) node.geometry.dispose();
    parts.push(geometry);
  });
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  if (!geometry) throw new Error('Unable to bake a field model');
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export interface AnimalRig {
  head?: THREE.Bone;
  tail?: THREE.Bone;
  legs: THREE.Bone[];
  wings: THREE.Bone[];
  arms: THREE.Bone[];
  mantle?: THREE.Bone;
}

export function buildAnimal(species: Species, animated = false) {
  const { id, form, detail, color, accent, size, anatomy: [w, h, l] } = species;
  const light = new THREE.Color(color).lerp(new THREE.Color('#eee0c9'), 0.52);
  const dark = new THREE.Color(color).multiplyScalar(0.56);
  const ink = '#302a30', ivory = '#f0dfb6';
  const model = new THREE.Group();
  const art = new THREE.Group();
  const anchors: { name: string; group: THREE.Group }[] = [];
  const part = (name: string, position: XYZ) => {
    const group = new THREE.Group();
    group.position.set(...position);
    art.add(group);
    anchors.push({ name, group });
    return group;
  };
  const eyes = (p: THREE.Group, width: number, height: number, z: number, radius = .049, iris: Pigment = ink) => {
    for (const side of [-1, 1]) {
      add(p, smooth, iris, [side * width, height, z], [radius, radius, radius * .85]);
      add(p, facet, '#fff3d1', [side * width * 1.04, height + radius * .39, z + radius * .66], [radius * .29, radius * .29, radius * .24]);
    }
  };
  const snout = (p: THREE.Group, width: number, y: number, z: number, length: number, pig: Pigment = light) => {
    add(p, round, pig, [0, y, z], [width, width * .73, length]);
    add(p, facet, ink, [0, y + .015, z + length * .87], [width * .48, width * .31, width * .3]);
  };
  const torso = (y: number, x = w, sy = h * .5, sz = l) => add(art, round, color, [0, y, 0], [x, sy, sz]);
  const feet = (top: number, stride: number, radius: number, hoof = false, lowFront = false) => {
    for (const front of [-1, 1]) for (const side of [-1, 1]) {
      const pivot = top * (lowFront && front === 1 ? .72 : 1);
      const leg = part('leg', [side * w * .69, pivot, front * l * stride]);
      const reach = front === -1 && form === 'hare' ? .23 : .07;
      limb(leg, color, [0, .06, 0], [side * .025, -pivot * .85, reach], radius);
      add(leg, hoof ? box : round, hoof ? dark : color, [side * .02, -pivot + radius * .58, reach + radius * .48], [radius * .85, radius * .58, radius * 1.42]);
      if (detail === 'sloth' || detail === 'spines' || detail === 'cave-bear') for (let j = -1; j <= 1; j++)
        limb(leg, ivory, [j * radius * .45, -pivot + radius * .5, radius], [j * radius * .48, -pivot + radius * .35, radius * 2], radius * .16, true);
    }
  };
  const ears = (p: THREE.Group, width: number, length: number, tor = false) => {
    for (const side of [-1, 1]) {
      const z = tor ? -.045 : -.065;
      add(p, tor ? cone : round, color, [side * width, length * .72, z], [width * .44, tor ? length * 1.45 : length, width * .42], [0, 0, -side * .22]);
      add(p, detail === 'quartz' ? prism : facet, detail === 'winter-coat' || detail === 'long-ears' ? dark : accent,
        [side * width * 1.15, length * (detail === 'winter-coat' || detail === 'long-ears' ? 1.25 : .8), z + width * .22],
        [width * .26, length * .56, width * .22], [0, 0, -side * .22]);
    }
  };
  const wings = (y: number, z: number, breadth: number, length: number, kind: 'flight' | 'paddle' | 'membrane' | 'insect') => {
    for (const side of [-1, 1]) {
      const wing = part('wing', [side * w * .74, y, z]);
      if (kind === 'flight') {
        const spread = detail === 'puffin' || detail === 'finch' || detail === 'robin' ? .63 : 1;
        const span = breadth * spread;
        add(wing, round, color, [side * span * .37, -.07, -.09], [span * .59, .095, length * .62], [0, -side * .18, side * .19]);
        for (let j = 0; j < 4; j++) {
          const x = span * (.58 + j * .12);
          limb(wing, j % 2 || detail === 'thunder' ? accent : dark, [side * x * .7, 0, length * .25],
            [side * x, -.06 + j * .021, -length * (.45 + j * .10)], .08 + .014 * j);
        }
      } else if (kind === 'paddle') {
        add(wing, round, color, [side * breadth * .36, -.09, -.11], [breadth * .64, .072, length * .49], [0, -side * .32, -side * .20]);
        if (detail === 'wing-fins') for (let j = 0; j < 3; j++)
          limb(wing, accent, [side * .16, 0, .1 - j * .11], [side * breadth * (1 - j * .18), -.06, -.09 - j * .21], .063);
      } else {
        add(wing, kind === 'insect' && detail === 'moth' ? facet : round, accent, [side * breadth * .5, .03, .14],
          [breadth * .69, .052, length * .75], [0, side * .31, side * .19]);
        add(wing, kind === 'membrane' ? facet : round, color, [side * breadth * .39, -.035, -.22], [breadth * .56, .045, length * .59], [0, -side * .51, 0]);
        for (let j = 0; j < 3; j++) add(wing, facet, j ? dark : ivory, [side * breadth * (.43 + j * .18), .076, .19 - j * .13], [.078, .025, .064]);
        if (detail === 'moth') limb(wing, accent, [side * .28, 0, -.2], [side * breadth * .8, -.09, -length * 1.45], .078, true);
      }
    }
  };

  if (['hare', 'canid', 'cat', 'hoof', 'bear', 'weasel', 'rodent', 'elephant', 'rhino'].includes(form)) {
    const y = h * (form === 'hare' || form === 'rodent' || form === 'weasel' ? .87 : 1.02);
    const equine = detail === 'unicorn';
    const head = part('head', [0, y + h * (equine ? .74 : .37), l * (equine ? .79 : .64)]);
    const tail = part('tail', [0, y + .05, -l * .74]);
    torso(y);
    const muzzle = w * (form === 'elephant' || form === 'rhino' ? .64 : .72);
    add(head, round, color, [0, 0, 0], [muzzle * .92, muzzle * .95, muzzle * (form === 'canid' || equine ? 1.15 : .9)]);
    const legWidth = w * (form === 'hoof' ? .25 : form === 'elephant' || form === 'bear' || form === 'rhino' ? .42 : .33);
    feet(y * .83, .52, legWidth, form === 'hoof' || form === 'rhino', form === 'hare');
    if (equine) {
      limb(art, color, [0, y, l * .43], [0, head.position.y - .05, head.position.z - .05], muzzle * .81);
      add(head, round, color, [0, -.15, .24], [muzzle * .84, .27, .37], [.55, 0, 0]);
      add(head, round, light, [0, -.31, .47], [muzzle * .85, .14, .20]);
      for (const side of [-1, 1]) add(head, facet, dark, [side * muzzle * .56, -.28, .59], [.043, .035, .03]);
      for (let j = 0; j < 5; j++)
        add(art, facet, j % 2 ? accent : light, [0, y + .17 + j * .16, l * .29 + j * .065], [.14, .19, .19], [.44, 0, 0]);
      bend(tail, accent, [[0, 0, 0], [-.08, -.18, -.40], [.10, -.62, -.54], [.13, -.84, -.78]], .11);
    } else snout(head, muzzle * .66, -muzzle * .31, muzzle * .74, muzzle * (form === 'canid' || form === 'rhino' ? 1 : .58));
    eyes(head, muzzle * .67, muzzle * .19, muzzle * .72, muzzle * .155);
    if (form === 'hare') {
      ears(head, w * .52, detail === 'long-ears' ? .64 : detail === 'winter-coat' ? .42 : .49);
      add(tail, round, detail === 'cottontail' ? ivory : light, [0, 0, -.1], [w * .36, w * .34, w * .38]);
    } else if (form === 'canid' || form === 'cat' || form === 'weasel' || form === 'rodent') {
      const tall = form === 'canid' || form === 'rodent' && detail === 'squirrel';
      ears(head, w * .57, tall ? w * .73 : w * .4, tall || detail === 'lynx');
      const length = detail === 'lynx' || detail === 'stripe' || detail === 'spines' ? .24 : l * (form === 'weasel' ? 1.03 : 1.17);
      const count = detail === 'three-tails' ? 3 : 1;
      const thick = form === 'canid' && detail !== 'wolf' || detail === 'squirrel';
      for (let i = 0; i < count; i++) {
        const angle = (i - (count - 1) / 2) * .46;
        const mid = detail === 'squirrel' ? length * .71 : -.13;
        add(tail, round, color, [Math.sin(angle) * length, mid, -length * .5],
          [w * (thick ? .57 : .31), w * (thick ? .7 : .29), length * .62], [detail === 'squirrel' ? .72 : -.17, angle, 0]);
        add(tail, facet, detail === 'lynx' ? dark : light, [Math.sin(angle) * length * 1.29, mid * 1.35, -length * .96], [w * .31, w * .3, length * .22]);
      }
    } else if (form === 'elephant') {
      const mammoth = detail === 'mammoth';
      add(art, round, color, [0, y + .37, mammoth ? l * .36 : l * .09], [w * .86, h * (mammoth ? .52 : .4), l * .62]);
      const trunk = muzzle;
      bend(head, color, [[0, -.02, trunk * .81], [0, -.47, trunk * 1.16], [0, -.83, trunk * 1.34], [0, -.91, trunk * 1.87]], trunk * .29);
      for (const side of [-1, 1]) {
        add(head, round, dark, [side * w * .56, .03, -.02], [w * .34, w * .42, w * .15], [0, .23 * side, -.6 * side]);
        bend(head, ivory, [[side * .18, -.25, trunk], [side * .32, -.44, trunk + .32],
          [side * (mammoth ? .27 : .42), -.41, trunk + .67], [side * (mammoth ? .16 : .43), mammoth ? -.12 : -.30, trunk + .8]], mammoth ? .053 : .067);
      }
      limb(tail, dark, [0, 0, 0], [0, -.47, -.31], .052);
    } else if (form === 'rhino') {
      ears(head, w * .52, .24);
      add(art, round, dark, [0, y + .4, .33], [w * .78, .37, l * .58]);
      limb(head, dark, [0, -.17, muzzle * 1.48], [0, .43, muzzle * 1.81], .13, true);
      limb(head, dark, [0, .02, muzzle * .82], [0, .36, muzzle * .94], .087, true);
      limb(tail, dark, [0, .01, 0], [0, -.46, -.27], .061);
    } else {
      ears(head, w * .48, form === 'bear' ? .18 : .25);
      if (!equine) limb(tail, dark, [0, 0, 0], [0, -.11, -l * .30], w * .16);
    }

    if (detail === 'palm-antlers' || detail === 'antlers' || detail === 'ibex' || detail === 'chamois' || detail === 'bison' || detail === 'unicorn') {
      const giant = id === 'giant-deer', reach = giant ? 1.12 : detail === 'antlers' ? .88 : .63;
      for (const side of detail === 'unicorn' ? [0] : [-1, 1]) {
        if (detail === 'unicorn') {
          limb(head, accent, [0, .22, .21], [0, .83, .42], .105, true);
          for (let j = 0; j < 4; j++) add(head, ring, '#f8e3b2', [0, .29 + j * .12, .235 + j * .045], [.1 - j * .016, .1 - j * .016, .032], [1.3, 0, 0]);
        } else if (detail === 'palm-antlers' || detail === 'antlers') {
          bend(head, accent, [[side * .16, .24, 0], [side * reach * .51, .55, -.11], [side * reach * .89, .78, -.19]], .055);
          if (detail === 'palm-antlers') add(head, facet, accent, [side * reach * .77, .67, -.17], [reach * .46, .18, .12], [0, side * .32, side * .32]);
          for (let j = 0; j < 4; j++) limb(head, accent, [side * reach * (.42 + j * .15), .54 + j * .06, -.16],
            [side * reach * (.43 + j * .19), .73 + j * .08, -.27], giant ? .075 : .045, true);
        } else if (detail === 'bison') {
          bend(head, ivory, [[side * .29, .21, -.04], [side * .55, .19, -.13], [side * .64, .38, -.21]], .083);
        } else {
          const length = detail === 'chamois' ? .39 : .82;
          bend(head, dark, [[side * .17, .22, -.05], [side * .27, .25 + length * .64, -.24], [side * .33, .23 + length * .62, -length * .91]], .06);
          if (detail === 'chamois') add(head, facet, dark, [side * .19, .0, .22], [.092, .099, .19]);
        }
      }
      if (detail === 'bison') {
        add(art, round, dark, [0, y + h * .32, l * .38], [w * 1.08, h * .68, l * .57]);
        add(head, round, dark, [0, -.27, .04], [.25, .35, .23]);
      }
      if (id === 'fallow-deer') for (const side of [-1, 1]) for (let j = 0; j < 5; j++)
        add(art, facet, ivory, [side * w * (.87 + .08 * (j % 2)), y + .19 - j % 2 * .1, .32 - j * .15], [.048, .068, .065]);
    }
    if (detail === 'petals' || detail === 'quartz' || detail === 'constellation') {
      for (let j = 0; j < 6; j++) {
        const a = (j - 2.5) * .37;
        const height = form === 'hoof' ? .37 : .24;
        add(head, detail === 'petals' ? round : detail === 'quartz' ? prism : facet, accent,
          [Math.sin(a) * (.36 + height), height + Math.cos(a) * .25, -.06],
          [detail === 'constellation' ? .05 : .11, height * (.72 + j % 2 * .23), .09], [0, 0, -a]);
      }
    }
    if (detail === 'kite' || detail === 'griffin') {
      wings(y + .24, .1, detail === 'kite' ? .92 : 1.09, .76, detail === 'kite' ? 'membrane' : 'flight');
      if (detail === 'griffin') limb(head, '#c39c62', [0, -.03, .27], [0, -.07, .70], .18, true);
    }
    if (detail === 'spines' && form === 'rodent' || detail === 'boar' || detail === 'mirror') {
      for (let j = 0; j < 11; j++) {
        const a = (j % 3 - 1) * .48, z = (j / 11 - .5) * l * 1.65;
        add(art, detail === 'mirror' ? prism : cone, j % 2 ? accent : dark, [Math.sin(a) * w * .85, y + h * .48, z],
          [w * .17, detail === 'mirror' ? .30 : .24, .09], [.37, j * .51, -a]);
      }
      if (detail === 'boar') for (const side of [-1, 1]) limb(head, ivory, [side * .16, -.13, .28], [side * .21, .025, .38], .053, true);
    }
    if (detail === 'sabers' || detail === 'lynx' || detail === 'stripe' || detail === 'marten' || detail === 'cave-bear' || detail === 'sloth' || detail === 'marmot') {
      for (const side of [-1, 1]) {
        if (detail === 'sabers') limb(head, ivory, [side * .17, -.14, .51], [side * .16, -.39, .58], .056, true);
        if (detail === 'stripe') add(head, round, ivory, [side * .14, .04, .19], [.11, .13, .24], [0, -side * .17, 0]);
        if (detail === 'lynx') limb(head, dark, [side * .19, .19, -.01], [side * .26, .42, -.04], .033, true);
        if (detail === 'marmot') add(head, facet, ivory, [side * .057, -.123, .25], [.039, .066, .036]);
      }
      if (detail === 'marten') add(art, round, accent, [0, y - .08, l * .62], [w * .75, .22, .25]);
      if (detail === 'cave-bear' && id === 'cave-bear') add(head, round, color, [0, .16, .03], [muzzle * .83, .31, muzzle * .93]);
      if (detail === 'sloth') add(art, round, light, [0, y + .03, l * .52], [w * .55, h * .5, .31], [-.5, 0, 0]);
    }
  } else if (form === 'bird') {
    const head = part('head', [0, h * 1.81, l * .45]);
    const tail = part('tail', [0, h * 1.05, -l * .66]);
    torso(h * 1.14, w, h * .84, l * .88);
    add(head, round, color, [0, 0, 0], [w * .76, h * .53, l * .49]);
    const long = detail === 'probe' || detail === 'tern' || detail === 'crest';
    const short = detail === 'finch' || detail === 'puffin';
    const raptor = ['eagle', 'owl', 'vulture', 'heart-mask', 'thunder', 'phoenix', 'petals'].includes(detail);
    const bill = detail === 'puffin' || detail === 'probe' || detail === 'tern' ? '#d89362' : detail === 'crest' ? '#59555a' : '#c7a46b';
    const z = l * .39;
    limb(head, bill, [0, -.05, z], [0, -.07, z + (long ? .49 : short ? .27 : .20)], detail === 'puffin' ? .17 : long ? .055 : .102, true);
    if (raptor) limb(head, bill, [0, -.06, z + .13], [0, -.19, z + .19], .061, true);
    if (detail === 'puffin') add(head, facet, '#c59f6a', [0, -.045, z + .15], [.067, .14, .125]);
    const mask = ['heart-mask', 'owl', 'puffin', 'robin', 'petals'].includes(detail);
    if (mask) for (const side of [-1, 1])
      add(head, round, accent, [side * w * .29, -.035, l * .38], [w * .47, h * .39, .11], [0, side * .31, side * .25]);
    if (detail === 'owl') ears(head, w * .48, .26, true);
    eyes(head, w * (mask ? .41 : .62), .035, l * (mask ? .52 : .34), detail === 'owl' ? .065 : .052, detail === 'owl' ? '#795325' : ink);
    if (detail === 'tern' || detail === 'crest' || detail === 'eagle' || detail === 'vulture') {
      add(head, round, detail === 'eagle' ? '#a28652' : detail === 'vulture' ? accent : dark,
        [0, h * .35, -.065], [w * .69, .11, l * .40]);
      if (detail === 'vulture') limb(head, dark, [0, -.14, z + .02], [0, -.33, z + .04], .065, true);
    }
    if (detail === 'crest' || detail === 'dove' || detail === 'robin' || detail === 'eagle' || detail === 'phoenix') {
      add(art, round, detail === 'crest' ? '#ba5557' : detail === 'dove' ? '#ede5cf' : accent, [0, h * (detail === 'crest' ? .68 : 1.30), l * .48],
        [w * .68, h * .49, l * .44]);
    }
    const span = detail === 'eagle' || detail === 'thunder' || detail === 'vulture' ? 1.22 : .89;
    wings(h * 1.14, .03, span, l, 'flight');
    const count = detail === 'phoenix' || detail === 'thunder' ? 5 : 3;
    for (let j = 0; j < count; j++) {
      const spread = j - (count - 1) / 2;
      const length = detail === 'phoenix' ? 1.15 : detail === 'vulture' || detail === 'tern' ? .63 + (detail === 'tern' ? 1 : -1) * Math.abs(spread) * .16 : .32 + (detail === 'crest' ? .15 : 0);
      limb(tail, detail === 'phoenix' ? accent : color, [spread * .065, 0, 0], [spread * (detail === 'phoenix' ? .21 : .12), -.08, -length], .097);
    }
    for (const side of [-1, 1]) {
      const leg = part('leg', [side * w * .48, h * .71, .05]);
      limb(leg, detail === 'puffin' || detail === 'probe' ? '#ca896d' : '#a08a63', [0, .03, 0], [0, -h * .62, .045], long ? .038 : .051);
      for (let j = -1; j <= 1; j++) limb(leg, bill, [0, -h * .62, .025], [j * .078, -h * .67, .15], .027);
    }
    if (detail === 'petals') for (let j = 0; j < 9; j++) {
      const angle = j * Math.PI * 2 / 9;
      add(head, facet, accent, [Math.sin(angle) * w * .86, Math.cos(angle) * h * .66, l * .24], [.12, .19, .075], [0, 0, -angle]);
    }
  } else if (['shell', 'lizard', 'longneck', 'runner', 'armored', 'horned', 'frog'].includes(form)) {
    const small = form === 'lizard' || form === 'frog' || form === 'shell';
    const y = h * (small ? .72 : 1.12);
    const pygmy = form === 'armored' && detail === 'plates';
    const height = form === 'longneck' ? y + 1.08 : detail === 'diplodocus' ? y + .24 : form === 'runner' ? y + .44 : y + (pygmy ? -.19 : .12);
    const head = part('head', [0, height, l * (detail === 'diplodocus' ? 1.52 : .8)]);
    const tail = part('tail', [0, y, -l * .74]);
    torso(y, w, h * (form === 'shell' ? .45 : .52), l);
    if (form === 'longneck' || form === 'runner' || detail === 'diplodocus') {
      const z = head.position.z - .07;
      const start: XYZ = [0, y, l * .45], end: XYZ = [0, height, z];
      if (detail === 'diplodocus' && form === 'lizard') bend(art, color, [start, [0, y + .18, l * .93], [0, height, z + .14]], w * .30);
      else limb(art, color, start, end, w * (form === 'runner' ? .54 : .38));
    }
    let headWidth = w * (form === 'longneck' ? .45 : form === 'frog' || detail === 'flat-shell' ? .86 : .64);
    if (detail === 'brow-crests' || detail === 'duckbill') headWidth *= 1.18;
    add(head, detail === 'flat-shell' ? box : round, color, [0, 0, .03], [headWidth, headWidth * .74, headWidth * 1.25]);
    const jaw = detail === 'duckbill' || detail === 'flat-shell' ? box : round;
    add(head, jaw, light, [0, -headWidth * .29, headWidth * .90], [headWidth * .85, headWidth * .27, headWidth * .71]);
    eyes(head, headWidth * .84, headWidth * .41, headWidth * .79, headWidth * .23);
    if (form === 'runner') {
      for (const side of [-1, 1]) {
        const leg = part('leg', [side * w * .75, y * .90, -.25 * l]);
        limb(leg, color, [0, 0, -.08], [0, -y * .53, .11], w * .42);
        limb(leg, color, [0, -y * .42, .1], [0, -y * .88, -.04], w * .20);
        for (let j = -1; j <= 1; j++) limb(leg, dark, [0, -y * .86, -.05], [j * .11, -y * .88, .24], w * .10);
        const arm = part('arm', [side * w * .85, y + .02, .52 * l]);
        limb(arm, color, [0, .03, -.09], [side * .055, -y * .31, .26], w * .21);
        for (let j = -1; j <= 1; j++) limb(arm, dark, [side * .049, -y * .26, .23], [side * .055 + j * .057, -y * .37, .34], .027, true);
      }
    } else feet(y * .82, .55, w * (form === 'frog' ? .30 : .37), false, form === 'frog');

    if (form === 'shell') {
      const flat = detail === 'flat-shell' || detail === 'flippers';
      add(art, flat && detail === 'flat-shell' ? box : round, accent, [0, y + .12, -.11], [w * 1.23, h * (flat ? .43 : .75), l * 1.18]);
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3;
        add(art, detail === 'star-shell' ? cone : prism, color, [Math.sin(a) * w * .64, y + h * (flat ? .46 : .70), Math.cos(a) * l * .68 - .1],
          [w * .35, detail === 'star-shell' ? .20 : .075, l * .26]);
      }
      if (detail === 'flippers' || detail === 'star-shell') wings(y, .24, .66, .62, 'paddle');
      if (detail === 'shell-spikes') for (const side of [-1, 1]) for (let j = 0; j < 3; j++)
        limb(head, dark, [side * .14, -.02, -.21 + j * .11], [side * .28, .055, -.25 + j * .11], .063, true);
    }
    if (form !== 'frog') {
      const long = form === 'longneck' ? l * 1.59 : form === 'runner' || form === 'lizard' ? l * 1.28 : detail === 'club' || detail === 'plates' ? l * 1.22 : l * .56;
      limb(tail, color, [0, 0, 0], [0, -.13, -long * .64], w * (form === 'runner' ? .56 : .37));
      limb(tail, color, [0, -.13, -long * .55], [0, -.22, -long], w * .22, true);
      if (detail === 'club') add(tail, round, accent, [0, -.18, -long], [.28, .18, .24]);
      if (detail === 'plates') for (const side of [-1, 1]) for (let j = 0; j < 2; j++)
        limb(tail, ivory, [side * .07, -.12, -long * (.63 + j * .22)], [side * .33, .03, -long * (.68 + j * .21)], .071, true);
    }
    if (detail === 'frill') {
      add(head, round, accent, [0, .28, -.15], [w * .96, h * .59, .13], [-.27, 0, 0]);
      for (const side of [-1, 1]) limb(head, ivory, [side * .24, .19, .17], [side * .30, .46, .61], .126, true);
      limb(head, ivory, [0, .03, .43], [0, .24, .53], .094, true);
    }
    if (['plates', 'club', 'basilisk', 'feathers', 'salamander', 'dragon'].includes(detail)) {
      const count = detail === 'club' ? 14 : detail === 'plates' ? 12 : 7;
      for (let j = 0; j < count; j++) {
        const side = j % 2 ? -1 : 1, a = (j + 1) / (count + 1);
        const height = detail === 'plates' ? .19 + Math.sin(a * Math.PI) * .57 : detail === 'club' ? .13 : .23;
        add(art, detail === 'plates' ? facet : detail === 'club' ? prism : cone, accent,
          [side * w * (detail === 'club' ? .53 : .28), y + h * .39 + height * .33, l * (.85 - a * 1.7)],
          [detail === 'plates' ? .066 : .1, height, detail === 'plates' ? .24 : .12], [.11, 0, side * .12]);
      }
      if (detail === 'dragon') wings(y + .13, -.04, .68, .47, 'membrane');
      if (detail === 'basilisk') add(head, facet, accent, [0, .31, -.15], [.08, .41, .26], [-.32, 0, 0]);
      if (detail === 'salamander') for (const side of [-1, 1]) for (let j = 0; j < 3; j++)
        limb(head, accent, [side * .14, .07, -.07 - j * .09], [side * (.35 - j * .02), .24, -.13 - j * .1], .054, true);
    }
    if (detail === 'dome') add(head, smooth, accent, [0, .19, -.02], [headWidth * .98, .24, headWidth * 1.2]);
    if (detail === 'brow-crests') for (const side of [-1, 1]) add(head, cone, accent, [side * headWidth * .64, .17, .12], [.079, .21, .13], [-.4, 0, 0]);
    if (detail === 'beak') limb(head, dark, [0, -.09, .12], [0, -.13, .42], .13, true);
    if (detail === 'toad' || detail === 'toe-pads') for (let j = 0; j < 8; j++) {
      const a = j * 2.4;
      add(art, facet, detail === 'toad' ? accent : light, [Math.cos(a) * w * .78, y + .12 + j % 2 * .08, Math.sin(a) * l * .8], [.061, .057, .074]);
    }
  } else if (['paddler', 'fish', 'ray', 'eel'].includes(form)) {
    const y = .55 + h * .4;
    const marineHead = detail === 'diplodocus' ? 1.31 : detail === 'toothy' ? .56 : .7;
    const head = part('head', [0, y + (detail === 'hippocamp' ? .54 : 0), l * marineHead]);
    const tail = part('tail', [0, y, -l * .73]);
    const vertebrate = form !== 'ray';
    torso(y, w, h, l);
    if (detail === 'diplodocus') bend(art, color, [[0, y, l * .64], [0, y + .08, l], [0, y + .05, l * 1.47]], w * .28);
    if (detail === 'hippocamp') limb(art, color, [0, y, .08], [0, y + .58, l * .54], w * .65);
    if (vertebrate) {
      const blunt = detail === 'porpoise' || detail === 'earless' || detail === 'hippocamp';
      const jaw = w * (detail === 'toothy' ? .91 : detail === 'diplodocus' ? .55 : .83);
      add(head, round, color, [0, 0, .13], [jaw, h * .67, l * (blunt ? .43 : .52)]);
      add(head, round, light, [0, -h * .29, .16], [jaw * .87, h * .39, l * .52]);
      eyes(head, jaw * .85, h * .11, l * .45, detail === 'torpedo' ? .104 : jaw * .20);
      if (detail === 'toothy') for (const side of [-1, 1]) for (let j = 0; j < 4; j++)
        limb(head, ivory, [side * jaw * .72, -.03, .18 + j * .12], [side * jaw * .68, -.115, .19 + j * .12], .031, true);
    } else {
      add(head, facet, light, [0, -.045, .115], [w * .27, h * .44, .24]);
      eyes(head, w * .23, .088, .105, .056);
    }
    if (form === 'ray') {
      wings(y, .03, w * 1.62, l * 1.36, 'membrane');
      bend(tail, dark, [[0, 0, .1], [0, -.09, -.58], [-.12, -.18, -1.23], [.06, -.16, -1.72]], .044);
    } else if (form === 'eel') {
      bend(tail, color, [[0, 0, .06], [.17, -.1, -.48], [detail === 'hippocamp' ? .28 : -.16, -.42, -.91], [.02, -.21, -1.33]], w * .63);
      for (let j = 0; j < 6; j++) {
        const z = l * (.51 - j * .22), side = j % 2 ? 1 : -1;
        add(j < 4 ? art : tail, detail === 'kelp' ? round : prism, accent, [side * (w * .61 + .08), (j < 4 ? y : 0) + .19, (j < 4 ? z : z + l * .74) - .14],
          [.082, .33 + j % 2 * .12, .15], [.43, .21, side * -.65]);
      }
      wings(y, .16, .39, .45, 'paddle');
    } else {
      if (form === 'paddler' && !['porpoise', 'earless', 'wing-fins'].includes(detail))
        for (const side of [-1, 1]) {
          const rear = part('wing', [side * w * .65, y - .13, -l * .58]);
          add(rear, round, color, [side * .34, -.11, -.12], [.46, .075, .245], [0, -side * .47, 0]);
        }
      wings(y - .10, .19, form === 'paddler' ? .68 : .48, .55, 'paddle');
      const horizontal = detail === 'porpoise' || detail === 'earless' || detail === 'wing-fins';
      limb(tail, color, [0, 0, .15], [0, -.04, -.43], w * .47);
      for (const side of [-1, 1]) limb(tail, accent, [0, -.035, -.34], [horizontal ? side * .40 : 0, horizontal ? 0 : side * (detail === 'torpedo' && side === -1 ? .63 : .44), -.63], .135, true);
      if (form === 'fish' || detail === 'porpoise') limb(art, accent, [0, y + h * .61, .11], [0, y + h + .29, -.27], .17, true);
      if (detail === 'lantern' || detail === 'armor' || detail === 'earless') for (const side of [-1, 1]) for (let j = 0; j < 5; j++)
        add(art, facet, detail === 'lantern' ? '#f3d8a2' : dark, [side * w * .88, y + (detail === 'earless' ? .1 : -.15), l * (.56 - j * .23)], [.056, .063, .074]);
    }
  } else if (form === 'mollusk') {
    const y = .72, ammonite = detail === 'ammonite', octopus = detail === 'octopus';
    const mantle = part('mantle', [0, y, -.15]);
    add(mantle, round, color, [0, 0, -.19], [w * (ammonite ? .61 : 1), h * .89, l * (octopus ? .84 : .67)]);
    if (ammonite) {
      for (let i = 0; i < 13; i++) {
        const a = i * .47, r = .08 + i * .035;
        add(mantle, round, i % 2 ? color : accent, [0, Math.sin(a) * r + .12, Math.cos(a) * r - .32], [w * (.52 + i * .042), .095 + a * .021, .09 + a * .023], [-a, 0, 0]);
      }
    } else if (!octopus) wings(y, -l * .56, w * 1.13, l * .66, 'paddle');
    const head = part('head', [0, y - .035, .21]);
    add(head, round, color, [0, 0, .01], [w * .66, .23, .27]);
    eyes(head, w * .59, .05, .19, .066);
    for (let j = 0; j < (ammonite ? 6 : octopus ? 8 : 10); j++) {
      const a = j * 2.4, s = Math.sin(a), c = Math.cos(a);
      const length = detail === 'nebula' && j >= 8 ? 1.07 : octopus ? .72 : .47;
      const arm = part('arm', [s * w * .51, y - .13 + c * .13, .29]);
      bend(arm, j % 2 ? color : accent, [[0, 0, 0], [s * length * .61, c * .19 - .08, .21],
        [s * length, c * .25 - .17, length * .6], [s * length * .83, c * .15 - .16, length]], octopus ? .072 : .043);
    }
  } else if (form === 'jelly') {
    const bell = part('mantle', [0, 1.02, 0]);
    add(bell, smooth, color, [0, .17, 0], [w, h, l]);
    add(bell, ring, accent, [0, -.01, 0], [w * .93, l * .93, .05], [Math.PI / 2, 0, 0]);
    if (detail === 'four-rings') for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      add(bell, ring, accent, [Math.sin(a) * .24, .33, Math.cos(a) * .24], [.127, .13, .03], [Math.PI / 2, 0, 0]);
    } else for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      add(bell, round, accent, [Math.cos(a) * w * .67, -.16, Math.sin(a) * l * .69], [.31, .24, .31]);
    }
    for (let j = 0; j < (detail === 'four-rings' ? 10 : 7); j++) {
      const a = j * 2.4, length = detail === 'bells' ? 1.01 + j % 2 * .18 : .49;
      const arm = part('arm', [Math.sin(a) * w * .73, 1.03, Math.cos(a) * l * .73]);
      bend(arm, j % 2 ? color : accent, [[0, 0, 0], [.11, -length * .32, -.12], [-.08, -length * .67, .075], [.08, -length, 0]], detail === 'bells' ? .041 : .022);
    }
  } else if (form === 'crab') {
    const y = .55;
    torso(y);
    const eye = part('head', [0, y + .13, l * .68]);
    for (const side of [-1, 1]) {
      limb(eye, color, [side * .16, 0, -.05], [side * .23, .25, .13], .046);
      add(eye, smooth, ink, [side * .23, .25, .125], [.076, .076, .076]);
      for (let j = 0; j < 4; j++) {
        const leg = part('leg', [side * w * .79, y - .04, l * (.6 - j * .39)]);
        limb(leg, color, [0, 0, 0], [side * .35, -.03, .09], .066);
        limb(leg, accent, [side * .33, -.015, .10], [side * .44, -.45, .14], .053, true);
      }
      const claw = part('arm', [side * .47, y, l * .54]);
      const big = side === 1 ? 1.4 : .88;
      limb(claw, color, [0, 0, 0], [side * .22, .15, .28], .091);
      add(claw, prism, accent, [side * .23, .17, .41], [.21 * big, .35 * big, .19], [1.12, 0, 0]);
      for (const prong of [-1, 1]) limb(claw, accent, [side * .24 + prong * .09 * big, .15, .48], [side * .24 + prong * .12 * big, .20, .76 * big], .080 * big, true);
    }
  } else {
    const y = .7;
    const head = part('head', [0, y, l * .8]);
    torso(y, w, h * .53, l);
    add(head, round, dark, [0, 0, 0], [.14, .12, .14]);
    eyes(head, .103, .046, .093, .04);
    wings(y, .015, detail === 'moth' ? .93 : .71, detail === 'moth' ? .63 : .57, 'insect');
    for (const side of [-1, 1]) {
      limb(head, dark, [side * .07, .065, .05], [side * .19, .22, .24], .017);
      add(head, facet, accent, [side * .19, .22, .24], [.051, .06, .065]);
    }
  }

  const slots = animated ? new Map(anchors.map(({ group }, i) => [group, i + 1])) : undefined;
  const geometry = bake(art, slots);
  geometry.userData.disposable = true;
  if (animated) {
    const mesh = new THREE.SkinnedMesh(geometry, articulatedMaterial);
    const root = new THREE.Bone();
    const parts: AnimalRig = { legs: [], wings: [], arms: [] };
    const bones = anchors.map(({ name, group }) => {
      const bone = new THREE.Bone();
      bone.name = name;
      bone.position.copy(group.position);
      root.add(bone);
      if (name === 'head' || name === 'tail' || name === 'mantle') parts[name] = bone;
      else if (name === 'leg') parts.legs.push(bone);
      else if (name === 'wing') parts.wings.push(bone);
      else if (name === 'arm') parts.arms.push(bone);
      return bone;
    });
    mesh.add(root);
    mesh.bind(new THREE.Skeleton([root, ...bones]));
    mesh.boundingSphere = geometry.boundingSphere!.clone();
    mesh.boundingSphere.radius *= 1.6;
    model.add(mesh);
    model.userData.rig = parts;
  } else model.add(new THREE.Mesh(geometry, material));
  model.name = id;
  model.scale.setScalar(size);
  return model;
}

export const forageMaterial = material;

export function buildForage(food: string): THREE.BufferGeometry {
  const root = new THREE.Group();
  const green = '#62834c', leaf = '#8dad62', stem = '#786041';
  const blade = (from: XYZ, to: XYZ, width: number, tint = leaf) => limb(root, tint, from, to, width);
  switch (food) {
    case 'berry':
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4;
        const x = Math.sin(a) * .27, z = Math.cos(a) * .26, y = .39 + j % 3 * .13;
        blade([0, .05, 0], [x, y, z], .042, green);
        add(root, smooth, j % 2 ? '#9c456d' : '#b75976', [x, y, z], [.13, .12, .13]);
        add(root, facet, '#ce8aa2', [x-.041, y+.061, z+.068], [.039, .031, .029]);
        blade([x * .32, .22, z * .22], [x * 1.76, .26, z * 1.56], .116);
      }
      break;
    case 'clover':
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * .27, z = (j % 2 ? -1 : 1) * .1, y = .39 + j % 2 * .25;
        blade([0, .024, 0], [x, y, z], .029, green);
        for (let i = 0; i < 3; i++) {
          const a = i * Math.PI * 2 / 3;
          add(root, round, j % 2 ? '#8fb065' : '#79a459', [x + Math.sin(a) * .14, y, z + Math.cos(a) * .14], [.107, .039, .16], [.12, a, 0]);
          add(root, facet, '#aec985', [x + Math.sin(a) * .095, y + .033, z + Math.cos(a) * .095], [.045, .016, .062], [0, a, 0]);
        }
      }
      break;
    case 'apple':
      bend(root, stem, [[0,.02,0],[-.1,.22,0],[-.08,.72,.02],[.05,1.05,-.08]], .068);
      for (const side of [-1, 1]) {
        const x = side * .43, y = side === 1 ? .70 : .91;
        blade([0, y + .08, 0], [x, y + .18, .025], .051, stem);
        add(root, smooth, side === 1 ? '#e9af55' : '#c8784d', [x, y, .07], [.205, .185, .20]);
        add(root, round, '#e9bd71', [x-.064, y+.076, .132], [.134, .11, .12]);
        blade([x, y + .185, .064], [x + side * .22, y + .27, .14], .077, green);
      }
      add(root, round, green, [0, .99, -.13], [.38, .18, .35]);
      break;
    case 'mushroom':
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * .33, z = j % 2 ? -.15 : .13, y = j % 2 ? .75 : .48;
        limb(root, '#ded3c0', [x, .03, z], [x, y, z], .086);
        add(root, smooth, '#bea3c8', [x, y, z], [.22, .10, .22]);
        add(root, round, '#9a76a6', [x, y + .075, z], [.234, .14, .231]);
        for (let i = 0; i < 3; i++) add(root, facet, '#e3cde4', [x + Math.sin(i * 2.4) * .12, y + .166, z + Math.cos(i * 2.4) * .11], [.045, .032, .056]);
      }
      break;
    case 'kelp':
      for (let j = 0; j < 4; j++) {
        const a = j * 2.4, x = Math.sin(a), z = Math.cos(a), h = 1 + j % 2 * .28;
        bend(root, '#456f61', [[0, .02, 0], [x * .15, h * .31, z * .14], [x * .27, h * .70, z * .26], [x * .20, h, z * .30]], .045);
        for (let i = 1; i < 4; i++) blade([x * .18, h * i / 4, z * .22],
          [x * (.43 + i * .02), h * (i / 4 + .27), z * (.42 - i * .03)], .092, i % 2 ? '#6b9980' : '#82ad86');
      }
      break;
    case 'nectar':
      for (const side of [-1, 1]) {
        const x = side * .34, y = side === -1 ? .91 : .68;
        blade([0,.02,0], [x,y,0], .044, green);
        blade([x * .3,.26,0], [side * .49,.48,.04], .083);
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 2 / 5;
          add(root, round, i % 2 ? '#e9c375' : '#f4d391', [x + Math.cos(a) * .16, y + .048, Math.sin(a) * .167], [.113,.057,.15], [0, -a, .23]);
        }
        add(root, smooth, '#cc884a', [x,y + .061,0], [.12,.087,.12]);
      }
      break;
    case 'seed':
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * .19, z = (j % 2 - .5) * .22, y = .69 + j % 3 * .16;
        blade([x * .25,.01,z], [x,y,z], .032, '#8b7850');
        for (let i = 0; i < 5; i++) {
          const side = i % 2 ? -1 : 1;
          add(root, facet, i % 2 ? '#b48a51' : '#e0c282', [x + side * .053, y - i * .066, z], [.065,.103,.043], [.13,0,-side * .43]);
        }
      }
      break;
    case 'crystal':
      for (let j = 0; j < 5; j++) {
        const x = Math.sin(j * 2.4) * .27, z = Math.cos(j * 2.4) * .26, height = .44 + j % 3 * .23;
        add(root, prism, j % 2 ? '#879dbd' : '#b4d0df', [x, height * .42, z], [.142,height,.142], [-z, j * .51, -x]);
        add(root, cone, '#d8eced', [x * 1.42, height * .93, z * 1.42], [.119,.22,.119], [-z, j * .51, -x]);
      }
      break;
    default: throw new Error(`Unknown forage model: ${food}`);
  }
  return bake(root);
}
