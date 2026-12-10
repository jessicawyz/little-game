import './style.css';
import { ANIMALS, AREAS, DECORATIONS, ERAS, FOODS, type Species } from './content';
import { addHearts, advanceTime, bondName, completeRequest, createState, DAY_SECONDS, decorate, discover, feed, GROVE_CAP, inviteToGrove, isUnlocked, loadGame, play, saveGame, season, startFamily, travel, type Result, type State } from './simulation';
import { World } from './world';
import { WildAudio } from './audio';
import { Raycaster, Vector2 } from 'three';

type Panel = '' | 'wildex' | 'journal' | 'atlas' | 'stone' | 'decorate' | 'photo' | 'settings' | 'guide' | 'gathering';
const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = '<canvas id="world" aria-label="Wildtime interactive 3D wildlife world"></canvas><div id="ui"></div><div id="notifications" role="status" aria-live="polite"></div>';
const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const ui = document.querySelector<HTMLDivElement>('#ui')!;
const notifications = document.querySelector<HTMLDivElement>('#notifications')!;
let state = createState();
let started = false, panel: Panel = '', selected = '', feeding = false, playing = false, playCount = 0;
let decoration = 'nest', wildexFilter = 'all', toastTimer = 0, lastHUD = '', lastAutoSave = 0;
let playMode: 'fireflies' | 'echo' = 'fireflies', echoReady = false;
const noteNames = ['Amber', 'Fern', 'Lilac'];
const echoPattern = () => [state.day % 3, (state.day + 2) % 3, (state.day + 1) % 3];
let photoPreview = '';
let viewfinder = '';
const keys = new Set<string>();
const audio = new WildAudio();
let saveExists = false;
let world: World;
const SAVE_KEY = 'wildtime-save-v1';

function notify(message: string, error = false) {
  clearTimeout(toastTimer);
  notifications.innerHTML = `<div data-testid="toast" class="toast ${error ? 'error' : ''}"><span>${error ? '!' : '✧'}</span>${escape(message)}</div>`;
  toastTimer = window.setTimeout(() => { notifications.innerHTML = ''; }, 6000);
}
function escape(value: string) { return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!)); }
const foodName = (id: string) => FOODS.find(f => f.id === id)!.name;
const speciesById = (id: string) => ANIMALS.find(a => a.id === id)!;
const areaInfo = () => AREAS.find(a => a.id === state.area)!;
const eraInfo = () => ERAS.find(e => e.id === state.era)!;
const hearts = (value: number, large = false) => `<span class="hearts ${large ? 'large' : ''}" aria-label="${value.toFixed(1)} out of 10 hearts">${Array.from({ length: 10 }, (_, i) => `<span class="${value >= i + 1 ? 'filled' : value > i ? 'partial' : ''}">♥</span>`).join('')}</span>`;

const icons: Record<string, string> = {
  wildex: '<path d="M4 4c4-1 6 0 8 2 2-2 4-3 8-2v15c-4-1-6 0-8 1-2-1-4-2-8-1V4Z"/><path d="M12 6v14"/>',
  journal: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3M3 7h3M3 12h3M3 17h3"/>',
  atlas: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2V5Z"/><path d="M9 3v16M15 5v16"/>',
  photo: '<path d="M4 7h4l2-3h4l2 3h4v13H4V7Z"/><circle cx="12" cy="13" r="4"/>',
  stone: '<path d="m7 21-2-7 2-9 5-3 5 3 2 9-2 7H7Z"/><path d="m12 7-3 5 3 5 3-5-3-5Z"/>',
  settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
  save: '<path d="M4 3h14l3 3v15H3V3h1Z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/>',
  guide: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 0-1 1-1 2M12 17v.1"/>',
  decorate: '<path d="m4 20 4-1 12-12-3-3L5 16l-1 4Z"/><path d="m14 7 3 3"/>',
};
const icon = (id: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id] ?? icons.guide}</svg>`;
function navButton(id: Panel, name: string, hotkey: string) {
  return `<button class="nav-button ${panel === id ? 'active' : ''}" data-action="panel" data-value="${id}" aria-label="${name}">${icon(id)}<span>${name}</span><kbd>${hotkey}</kbd></button>`;
}
function resultToast(outcome: Result) { notify(outcome.message, !outcome.ok); if (outcome.ok) audio.chime(); render(); }

try {
  const saved = localStorage.getItem(SAVE_KEY);
  if (saved) { state = loadGame(saved); saveExists = true; }
} catch (error) {
  notify(`Your saved trail could not be opened: ${error instanceof Error ? error.message : 'storage unavailable'}. Start a new trail to keep wandering.`, true);
}
try {
  world = new World(canvas);
} catch (error) {
  app.innerHTML = `<main class="fatal"><p class="eyebrow">WILDTIME</p><h1>A little more light is needed.</h1><p>WebGL 2 could not start. Enable graphics acceleration in your browser and reload.</p><pre>${escape(error instanceof Error ? error.message : String(error))}</pre></main>`;
  throw error;
}

function titleScreen() {
  return `<div class="title-shade"></div>
    <header class="title-top"><a class="brand" href="./" aria-label="Wildtime">w<span>✧</span></a><span class="edition">A GENTLE ADVENTURE THROUGH THE AGES</span><span class="build-badge">A world to wander</span></header>
    <main class="title-copy"><p class="eyebrow"><span class="tiny-line"></span> FOLLOW YOUR WILD</p><h1>Small moments.<br>Wild <em>connections.</em></h1>
    <p class="title-description">A quiet world. A curious little light.<br>And a thousand reasons to stay a little longer.</p>
    <button class="primary start-button" data-action="begin">${saveExists ? 'Continue wandering' : 'Begin wandering'} <span aria-hidden="true">↗</span></button>
    ${saveExists ? '<button class="text-button" data-action="new">Start a fresh trail</button>' : '<p class="title-hint">No rush. No wrong turns. Just a little wonder.</p>'}
    <div class="title-features"><span>EXPLORE <i>the ages</i></span><b>·</b><span>BEFRIEND <i>the wild</i></span><b>·</b><span>GROW <i>together</i></span></div></main>
    <div class="scene-caption"><span class="caption-dot"></span><span>DEWDROP MEADOW<small>EVERGREEN ERA · THE BEGINNING OF SOMETHING</small></span></div>
    <footer class="title-footer"><span>W I L D T I M E</span><span>A little closer to the wild.</span><span>Made for taking your time <b>✧</b></span></footer>`;
}

function render() {
  if (!started) { ui.innerHTML = titleScreen(); return; }
  const area = areaInfo();
  const dayProgress = Math.round(state.hour / 24 * 100);
  const near = world.nearestSpecies(state);
  const population = state.grove.length;
  const phase = state.hour < 6 || state.hour > 19 ? 'Moonlit' : state.hour < 10 ? 'Morning' : state.hour < 16 ? 'Afternoon' : 'Golden hour';
  ui.innerHTML = `
    <header class="game-header"><div class="location"><span class="brand">w<span>✧</span></span><div class="location-rule"></div><div><p class="eyebrow">${eraInfo().name.toUpperCase()} ERA <span class="live-dot"></span></p><h1 data-testid="area-name">${area.name}</h1><p class="area-subtitle">${area.subtitle}</p></div></div>
    <div class="header-right"><div class="time-card"><span class="weather-icon">${state.weather === 'rain' ? '☂' : state.weather === 'snow' ? '❄' : state.weather === 'mist' ? '≋' : phase === 'Moonlit' ? '☾' : '☀'}</span><div><strong>${season(state.day)} <span>· Day ${state.day}</span></strong><small>${phase} · ${String(Math.floor(state.hour)).padStart(2, '0')}:${String(Math.floor(state.hour % 1 * 60)).padStart(2, '0')} · ${state.weather}</small><div class="time-track"><i style="width:${dayProgress}%"></i></div></div></div><button class="icon-button" data-action="save" aria-label="Save" title="Save">${icon('save')}</button><button class="icon-button" data-action="panel" data-value="settings" aria-label="Settings">${icon('settings')}</button></div></header>
    <div class="era-ribbon"><span>✧</span> ${state.area === 'underwater' ? 'BENEATH THE SURFACE' : state.riding ? `WANDERING WITH ${speciesById(state.riding).name.toUpperCase()}` : state.sneaking ? 'SOFT FOOTSTEPS, OPEN HEART' : 'LET CURIOSITY LEAD'} <span>✧</span></div>
    <aside class="field-note"><p class="eyebrow">YOUR LITTLE JOURNEY</p><h2>${state.gathering ? 'Together, we bloom.' : population ? 'A place to belong.' : state.discovered.length ? 'A friendship is unfolding.' : 'Say a small hello.'}</h2><p>${state.gathering ? 'The Grand Gathering fills the Grove with light. Every kindness brought you here.' : population ? `${population} of ${GROVE_CAP} companions settled in your Grove. Make room for a little more wonder.` : state.discovered.length ? `${state.discovered.length} wild souls met. Offer a favorite treat, share a game, and let trust grow with each new dawn.` : 'There are gentle souls all around you. Walk softly, gather a treat, and see who comes closer.'}</p><div class="journey-progress"><i style="width:${Math.max(4, state.discovered.length / ANIMALS.length * 100)}%"></i></div><small>${state.discovered.length} / ${ANIMALS.length} SOULS DISCOVERED <span>✧</span></small></aside>
    ${!panel && !selected ? `<aside class="nearby"><div class="section-label"><span>NEARBY WONDERS</span><span>${near.length} ${near.length === 1 ? 'soul' : 'souls'}</span></div><div class="nearby-list">${near.map(a => `<button class="animal-chip" data-action="meet" data-value="${a.id}" aria-label="Meet ${a.name}"><span class="animal-dot" style="--animal:${a.color}">${animalGlyph(a)}</span><span><strong>${a.name}</strong><small>${bondName(state.bonds[a.id].hearts)} <span class="mini-heart">♥</span> ${state.bonds[a.id].hearts.toFixed(1)}</small></span><span class="chip-arrow">↗</span></button>`).join('') || `<p class="empty-note">Quiet for now. Rare souls appear after a Kindred bond and three explored areas.</p>`}</div><button class="gather-button" data-action="forage"><span>✿</span> Gather nearby <kbd>F</kbd></button>${state.riding ? '<button class="soft-button" data-action="dismount">Dismount</button>' : ''}</aside>` : ''}
    <div class="compass" aria-hidden="true"><span>N</span><div>✧</div><small>${state.swimming ? 'SWIMMING' : 'WANDERING'}</small></div>
    <div class="bottom-bar"><div class="movement-hint"><div class="key-cluster"><kbd>W</kbd><span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span></div><span>Wander<small><kbd>SHIFT</kbd> sneak · drag to look</small></span></div><nav class="main-nav" aria-label="Adventure tools">${navButton('wildex', 'Wildex', '1')}${navButton('journal', 'Journal', '2')}${navButton('atlas', 'Atlas', '3')}${navButton('stone', 'Time Stone', '4')}${state.area === 'grove' ? navButton('decorate', 'Decorate', '5') : ''}${navButton('photo', 'Photo', 'P')}</nav><button class="guide-button" data-action="panel" data-value="guide" aria-label="Field guide">${icon('guide')}<span>Field guide</span></button></div>
    <div class="quality-label"><span class="live-dot"></span><span data-testid="quality">${state.settings.quality}</span><span>${state.swimming ? '∞ breath · wisp magic' : 'a softer kind of adventure'}</span></div>
    ${state.area === 'grove' && !panel && !selected ? `<button class="gathering-invite" data-action="panel" data-value="gathering" aria-label="Grand Gathering">✧ <span>Grand Gathering</span> ↗</button>` : ''}
    ${selected ? animalPanel() : ''}${panel ? panelContent() : ''}`;
  if (panel === 'photo' && photoPreview) {
    const img = document.querySelector<HTMLImageElement>('#photo-preview');
    if (img) img.src = photoPreview;
  }
}

function animalGlyph(a: Species) {
  return ({ rabbit: '♧', fox: '◇', deer: '⋎', bird: '⌁', turtle: '◉', squirrel: '❦', bear: '♧', feline: '◇', otter: '≈', fish: '⋈', seal: '≈', longneck: '⌁', horned: '⋎', frog: '◉' })[a.body];
}

function animalPanel() {
  const animal = speciesById(selected), bond = state.bonds[selected];
  const founder = state.grove.find(a => a.id === `${animal.id}-founder`);
  return `<section class="panel animal-panel ${playing ? 'playing' : ''}" aria-label="${animal.name} interaction"><div class="panel-top"><span class="eyebrow">A MOMENT TOGETHER</span><button class="close-button" data-action="back" aria-label="Leave interaction">×</button></div>
    <div class="animal-portrait" style="--animal:${animal.color};--accent:${animal.accent}"><span>${animalGlyph(animal)}</span><i>✧</i><div class="quick-wheel" role="group" aria-label="Interaction wheel"><div class="orbit-path"></div><button class="orbit-button orbit-a" data-action="treat" aria-label="Quick treat" title="Offer a treat">❦</button><button class="orbit-button orbit-b" data-action="play" aria-label="Quick play" title="Play together">✧</button><button class="orbit-button orbit-c" data-action="invite" aria-label="Quick invite" title="Invite to Grove">⌂</button></div><small>${animal.rarity.toUpperCase()} · ${animal.era === 'past' ? 'ANCIENT' : animal.era === 'future' ? 'STARBLOOM' : 'EVERGREEN'}</small></div>
    <div class="animal-heading"><h2>${animal.name}</h2><span class="bond-tag">${bondName(bond.hearts)}</span></div><p class="panel-description">${animal.description}</p>
    ${hearts(bond.hearts, true)}<div class="bond-caption"><span>A BOND IN BLOOM</span><strong>${bond.hearts.toFixed(1)} / 10</strong></div>
    ${playing ? `<div class="mini-game"><div class="game-tabs"><button data-action="firefly-mode" class="${playMode === 'fireflies' ? 'chosen' : ''}">Firefly chase</button><button data-action="echo-mode" class="${playMode === 'echo' ? 'chosen' : ''}">Echo song</button></div>
    ${playMode === 'fireflies' ? `<p class="eyebrow">CATCH THE FIREFLIES</p><h3>Follow the little light.</h3><p>Catch three sparks as they drift through the glade.</p><div class="play-field"><button data-testid="play-target" class="play-target pos-${playCount}" data-action="spark" aria-label="Catch firefly">✧</button></div>` :
    `<p class="eyebrow">ECHO THE MELODY</p><h3>A song to remember.</h3><p>${echoReady ? 'Tap the notes in the order you remember.' : 'Remember these three notes, then echo them back.'}</p>
    ${echoReady ? `<div class="note-keys">${noteNames.map((name, i) => `<button class="note note-${i}" data-action="note" data-value="${i}" aria-label="Play ${name} note"><span>♪</span>${name}</button>`).join('')}</div>` : `<p class="echo-pattern" data-testid="echo-pattern">${echoPattern().map(n => noteNames[n]).join(' · ')}</p><button class="soft-button" data-action="echo-start">Remember the melody</button>`}`}
    <div class="spark-progress">${[0, 1, 2].map(n => `<span class="${n < playCount ? 'caught' : ''}">✦</span>`).join('')}</div></div>` :
    `<div class="wheel-actions"><button data-action="treat" class="wheel-action" aria-label="Offer a treat"><span>❦</span><div><strong>Offer a treat</strong><small>Kindness, one little bite at a time</small></div><b>↗</b></button>
    ${feeding ? `<div class="food-grid">${FOODS.map(f => `<button data-action="feed" data-value="${f.id}" data-testid="feed-${f.id}" title="${f.description}"><i style="background:${f.color}"></i><span>${f.name}<small>${state.inventory[f.id] ?? 0} in satchel</small></span>${state.discovered.includes(animal.id) && f.id === animal.favorite ? '<b>♥</b>' : ''}</button>`).join('')}</div>` : ''}
    <button data-action="play" class="wheel-action" aria-label="Play together"><span>✧</span><div><strong>Play together</strong><small>A little joy goes a long way</small></div><b>↗</b></button>
    <button data-action="invite" class="wheel-action ${bond.hearts < 10 ? 'muted' : ''}" aria-label="Invite to Grove"><span>⌂</span><div><strong>Invite to Grove</strong><small>${founder ? 'Already a part of your little haven' : bond.hearts >= 10 ? 'Ten hearts. A place to belong.' : 'A Kindred bond unlocks at 10 hearts'}</small></div><b>${founder ? '✓' : '↗'}</b></button>
    ${animal.rideable ? '<button data-action="ride" class="wheel-action" aria-label="Ride together"><span>↝</span><div><strong>Ride together</strong><small>Explore side by side · needs 7 hearts</small></div><b>↗</b></button>' : ''}
    ${founder && state.area === 'grove' ? '<button data-action="family" class="wheel-action" aria-label="Start a family"><span>♡</span><div><strong>Start a family</strong><small>Two companions, a nest, a little patience</small></div><b>↗</b></button><button data-action="release" class="text-button release-button">Return to the wild</button>' : ''}
    </div>`}<button class="panel-back" data-action="back" aria-label="Back to wandering">← <span>Back to wandering</span></button></section>`;
}

function panelShell(label: string, title: string, description: string, content: string, wide = false) {
  return `<section class="panel ${wide ? 'wide-panel' : ''} ${panel === 'photo' ? 'photo-panel' : ''}" aria-label="${title}"><div class="panel-top"><span class="eyebrow">${label}</span><button class="close-button" data-action="close" aria-label="Close panel">×</button></div><h2 class="panel-title">${title}</h2><p class="panel-description">${description}</p>${content}</section>`;
}

function panelContent(): string {
  switch (panel) {
    case 'wildex': {
      const animals = ANIMALS.filter(a => wildexFilter === 'all' || a.era === wildexFilter);
      return panelShell('THE WILD, A LITTLE CLOSER', 'Your Wildex', `Every soul has a story. ${state.discovered.length} of ${ANIMALS.length} discovered.`, `
        <div class="filter-tabs">${[{ id: 'all', name: 'All souls' }, ...ERAS].map(e => `<button class="${wildexFilter === e.id ? 'chosen' : ''}" data-action="filter" data-value="${e.id}">${e.name}</button>`).join('')}</div>
        <div class="wildex-grid">${animals.map(a => {
          const known = state.discovered.includes(a.id);
          return `<article class="wildex-card ${known ? 'known' : ''}"><div class="wildex-art" style="--animal:${a.color}">${animalGlyph(a)}<span>${a.rarity === 'legendary' ? '✧' : a.era === 'past' ? '◴' : ''}</span></div><div><small>${a.rarity.toUpperCase()}</small><h3>${a.name}</h3><p>${AREAS.find(area => area.id === a.area)!.short} · ${bondName(state.bonds[a.id].hearts)}</p>${known ? `<span class="favorite">♥ ${foodName(a.favorite)}</span>` : `<span class="favorite muted">${isUnlocked(state, a) ? 'Waiting to meet you' : a.rarity === 'legendary' ? '15 dawns · 5 Kindred · all eras' : '3 areas · 1 Kindred'}</span>`}</div></article>`;
        }).join('')}</div>`, true);
    }
    case 'journal':
      return panelShell('SMALL WISHES, BIG HEARTS', 'Request Journal', 'A little kindness can change a whole day. Fresh wishes arrive at every dawn.', `
        <div class="journal-day"><span>✿</span> ${season(state.day)} · Day ${state.day}<small>${state.requests.filter(r => r.completed).length} / 3 fulfilled</small></div>
        <div class="requests">${state.requests.map(r => `<article class="request-card ${r.completed ? 'completed' : ''}"><div class="request-animal"><span style="--animal:${speciesById(r.species).color}" class="animal-dot">${animalGlyph(speciesById(r.species))}</span><div><small>${speciesById(r.species).name}</small><h3>${r.title}</h3></div><span class="request-heart">♡</span></div><p>${r.description}</p><div class="request-need"><span>${foodName(r.food)}</span><strong>${Math.min(state.inventory[r.food] ?? 0, r.quantity)} / ${r.quantity}</strong></div><button class="${r.completed ? 'soft-button' : 'primary'}" data-action="request" data-value="${r.id}" data-testid="request-${r.id}" ${r.completed ? 'disabled' : ''}>${r.completed ? 'Wish fulfilled ✓' : 'Share these treats'} <span>+${r.reward} ♥</span></button></article>`).join('')}</div>`);
    case 'atlas':
      return panelShell('WHERE SHALL WE WANDER?', 'The living atlas', 'Six quiet corners of the wild. Each holds something worth finding.', `
        <div class="atlas-grid">${AREAS.map(a => `<button class="area-card ${a.id === state.area ? 'chosen' : ''}" data-action="travel" data-value="${a.id}" data-testid="travel-${a.id}" style="--area:${a.color}"><span class="area-illustration">${a.icon}<i>✧</i></span><strong>${a.name}</strong><small>${state.visited.includes(a.id) ? a.id === state.area ? 'YOU ARE HERE' : 'A FAMILIAR PATH' : 'A NEW LITTLE ADVENTURE'}</small></button>`).join('')}</div><p class="footnote">Paths also open at the meadow's edges. Press T near a Time Stone to cross the ages.</p>`, true);
    case 'stone':
      return panelShell('THE WILD REMEMBERS', 'A stone out of time.', 'The same sky. A different beginning. Carry your friendships across the ages.', `
        <div class="stone-art"><span>◇</span><i>✧</i></div><div class="era-options">${ERAS.map(e => `<button class="era-option ${e.id === state.era ? 'chosen' : ''}" data-action="era" data-value="${e.id}" aria-label="${e.name} · ${e.subtitle}"><span style="background:${e.color}">${e.id === 'past' ? '◴' : e.id === 'present' ? '✿' : '✧'}</span><div><strong>${e.name}</strong><small>${e.subtitle} · ${e.id === 'past' ? 'Giants beneath the ferns' : e.id === 'present' ? 'A familiar kind of wonder' : 'Life in a new light'}</small></div><b>${e.id === state.era ? '✓' : '↗'}</b></button>`).join('')}</div>`);
    case 'decorate':
      return panelShell('MAKE A LITTLE HAVEN', 'A Grove of your own.', 'Choose something lovely, then a clear patch. Mossy nests welcome new little lives.', `
        <div class="decoration-options">${DECORATIONS.map(d => `<button class="${decoration === d.id ? 'chosen' : ''}" data-action="decoration" data-value="${d.id}" aria-label="${d.name}"><span style="color:${d.color}">${d.icon}</span><div><strong>${d.name}</strong><small>${d.description}</small></div></button>`).join('')}</div><div class="placement-grid" aria-label="Grove placement grid">${Array.from({ length: 25 }, (_, i) => {
          const x = i % 5, z = Math.floor(i / 5), placed = state.decorations.find(d => d.x === x && d.z === z);
          return `<button data-action="place" data-value="${x},${z}" data-testid="placement-${x}-${z}" aria-label="Patch ${x + 1}, ${z + 1}${placed ? ': ' + placed.id : ''}">${placed ? DECORATIONS.find(d => d.id === placed.id)!.icon : '+'}</button>`;
        }).join('')}</div><p class="footnote">Right-click a filled patch to clear it. ${state.decorations.length} / 25 patches planted.</p>`);
    case 'photo':
      return panelShell('KEEP A LITTLE WONDER', 'A moment, forever.', 'Your viewfinder is the world. Drag to frame your memory, then capture it.', `
        <div class="photo-frame">${viewfinder ? `<img id="viewfinder-image" src="${viewfinder}" alt="Your current 3D view" />` : ''}<div class="viewfinder-corner a"></div><div class="viewfinder-corner b"></div><span>WILDTIME · ${areaInfo().short.toUpperCase()}</span></div><button class="primary capture-button" data-action="capture" aria-label="Capture memory">${icon('photo')} Capture memory <span>↗</span></button>
        ${photoPreview ? '<img id="photo-preview" class="photo-preview" alt="Your latest captured Wildtime memory" /><a class="download-link" id="download-memory" download="wildtime-memory.png">Download memory ↗</a>' : ''}
        <div class="memories"><p class="eyebrow">YOUR KEEPSAKES <span>${state.photos.length} / 24</span></p>${state.photos.slice(-4).reverse().map(p => `<p><span>✧</span> ${AREAS.find(a => a.id === p.area)!.name}<small>Day ${p.day} · ${ERAS.find(e => e.id === p.era)!.name}</small></p>`).join('') || '<p class="empty-note">Some moments ask you to stay.</p>'}</div>`);
    case 'settings':
      return panelShell('FIND YOUR OWN PACE', 'Little adjustments.', 'A world that feels right for you.', `
        <div class="setting-row"><div><h3>Sounds of the wild</h3><p>A soft, generative ambient soundscape.</p></div><button class="pill-toggle ${state.settings.sound ? 'on' : ''}" data-action="sound">${state.settings.sound ? 'Sound off' : 'Sound on'}</button></div>
        <label class="volume-label">Volume <input type="range" min="0" max="1" step="0.05" value="${state.settings.volume}" id="volume" /></label>
        <div class="setting-row"><div><h3>Visual quality</h3><p>Medium keeps the wild light on its feet.</p></div><button class="soft-button" data-action="quality">${state.settings.quality}</button></div>
        <div class="setting-row"><div><h3>Gentler motion</h3><p>Still the idle sway and wisp bobbing.</p></div><button class="soft-button" data-action="motion">${state.settings.reducedMotion ? 'Enabled' : 'Disabled'}</button></div>
        <div class="setting-row"><div><h3>A quiet rest</h3><p>Settle into the next morning.</p></div><button class="soft-button" data-action="rest">Rest until dawn</button></div>
        <div class="save-note">${icon('save')}<p>Your trail saves every 30 seconds, when traveling, and with Save. This trail stays in this browser.</p></div><button class="primary" data-action="export">Export trail ↗</button><label class="import-label soft-button">Import trail <input id="import-save" type="file" accept=".json,application/json" /></label><p class="footnote">Escape closes a panel. Time rests while you browse.</p>`);
    case 'guide':
      return panelShell('A FEW GENTLE POINTERS', 'Leave only kindness.', 'You are a wisp: a little light with a lot of curiosity. There is no hurry here.', `
        <div class="guide-entries"><article><span>01</span><div><h3>Follow your feet.</h3><p>WASD or arrows to wander. Shift to sneak. Drag the scene to orbit your camera. At the edges, follow the path to another area. Wisps swim without needing air.</p></div></article>
        <article><span>02</span><div><h3>Offer a small hello.</h3><p>F gathers wild treats; each patch regrows at dawn. E greets the nearest animal. Click a nearby soul to approach it. Favorite treats and a firefly game grow hearts once a day. Rest in Settings for a fresh dawn.</p></div></article>
        <article><span>03</span><div><h3>Let trust take its time.</h3><p>1 heart: Acquainted. 4: Companion. 7: Devoted, and large friends will carry you. 10: Kindred, ready to move to your Grove. Common bonds bloom in 3–5 days; legendary bonds take 15–25.</p></div></article>
        <article><span>04</span><div><h3>Grow a little haven.</h3><p>Use the Atlas to visit Home Grove. Decorate a mossy nest, settle two companions, and invite a Kindred soul to start a family. Eggs hatch and little ones arrive after two days, then grow for three. The Grove shelters ${GROVE_CAP} souls.</p></div></article>
        <article><span>05</span><div><h3>Wonder across the ages.</h3><p>The Time Stone opens Rootwild, Evergreen, and Starbloom. Rare souls need one Kindred and three areas. Legendaries awaken after 15 dawns, five Kindred, five areas, and all three eras. A Grand Gathering celebrates those same five Kindred in the Grove.</p></div></article></div>`);
    case 'gathering': {
      const count = Object.values(state.bonds).filter(b => b.hearts >= 10).length;
      return panelShell('EVERY KINDNESS LED HERE', 'The Grand Gathering', 'Not an ending. A beautiful beginning.', `
        <div class="gathering-art">✧<span>❦</span>✧</div><h3 class="gathering-title">${state.gathering ? 'Together, we bloom.' : 'A circle of belonging.'}</h3><p class="gathering-copy">Five Kindred bonds bring the wild together. All the small moments, all the gentle steps — they become something extraordinary.</p>
        <div class="gathering-count">${Math.min(count, 5)} <span>/ 5 Kindred souls</span></div><button class="primary" data-action="gathering" aria-label="${state.gathering ? 'Celebrate again' : 'Light the Gathering'}">${state.gathering ? 'Celebrate again' : 'Light the Gathering'} <span>✧</span></button><p class="footnote">${count >= 5 ? 'The Grove is ready for its brightest evening.' : `${5 - count} more Kindred ${5 - count === 1 ? 'bond' : 'bonds'} will complete your circle.`}</p>`);
    }
    default: return '';
  }
}

function forage() {
  const nearest = Math.round(state.player.x / 5) + ',' + Math.round(state.player.z / 5);
  const key = `${state.area}/${state.era}/${nearest}`;
  if (state.forageDays[key] === state.day) { notify('This little patch needs a new dawn to bloom again.', true); return; }
  state.forageDays[key] = state.day;
  const available = state.area === 'underwater' || state.area === 'coast' ? ['kelp', 'nectar', 'seed'] : state.area === 'mountains' ? ['crystal', 'clover', 'seed'] : ['berry', 'clover', 'apple', 'mushroom', 'seed', 'nectar'];
  for (const id of available) state.inventory[id] = (state.inventory[id] ?? 0) + 2;
  state.stats.foraged += available.length * 2;
  notify(`Gathered ${available.map(id => `2 ${foodName(id).toLowerCase()}`).join(' · ')}`);
  audio.chime();
  render();
}

function meet(id: string) {
  const animal = speciesById(id);
  if (!animal || !isUnlocked(state, animal)) { notify('This soul is still hidden in the wild.', true); return; }
  const view = world.animals.find(a => a.species.id === id);
  if (!view) return;
  discover(state, id);
  state.player.x = view.base.x + 1.5;
  state.player.z = view.base.z + 2;
  selected = id; feeding = false; playing = false; panel = '';
  render();
}
function save(silent = false) {
  try { localStorage.setItem(SAVE_KEY, saveGame(state)); saveExists = true; if (!silent) notify('Your trail is safe. A little wonder, kept.'); }
  catch (error) { notify(`Trail could not be saved: ${error instanceof Error ? error.message : 'storage full'}. Export your trail from Settings.`, true); }
}
function go(area: string, era: string) {
  const outcome = travel(state, area, era);
  if (outcome.ok) { panel = ''; selected = ''; keys.clear(); save(true); }
  resultToast(outcome);
}
function openPanel(value: Panel) {
  selected = ''; playing = false; panel = panel === value ? '' : value; keys.clear();
  if (value === 'photo') { photoPreview = ''; viewfinder = world.capture(); }
  render();
}
async function setSound() {
  try { await audio.setEnabled(state.settings.sound, state.settings.volume); }
  catch (error) { state.settings.sound = false; notify(`Sound could not start: ${error instanceof Error ? error.message : String(error)}`, true); render(); }
}

ui.addEventListener('click', event => {
  const button = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!button || button.hasAttribute('disabled')) return;
  const action = button.dataset.action!, value = button.dataset.value ?? '';
  switch (action) {
    case 'begin': started = true; void setSound(); render(); break;
    case 'new':
      if (!button.dataset.confirm) { button.dataset.confirm = 'yes'; button.textContent = 'Replace saved trail? Click again to begin.'; break; }
      state = createState(); started = true; save(); render(); break;
    case 'panel': openPanel(value as Panel); break;
    case 'close': panel = ''; render(); break;
    case 'back': selected = ''; playing = false; feeding = false; render(); break;
    case 'save': save(); break;
    case 'forage': forage(); break;
    case 'meet': meet(value); break;
    case 'treat': feeding = !feeding; render(); break;
    case 'feed': feeding = false; resultToast(feed(state, selected, value)); break;
    case 'play': playing = true; feeding = false; playCount = 0; playMode = 'fireflies'; render(); break;
    case 'firefly-mode': playMode = 'fireflies'; playCount = 0; render(); break;
    case 'echo-mode': playMode = 'echo'; echoReady = false; playCount = 0; render(); break;
    case 'echo-start': echoReady = true; render(); break;
    case 'note':
      audio.chime();
      if (Number(value) !== echoPattern()[playCount]) {
        playCount = 0; echoReady = false; notify('A different little tune. Listen closely and try again.'); render(); break;
      }
      playCount++;
      if (playCount >= 3) { playing = false; resultToast(play(state, selected, 1)); } else render();
      break;
    case 'spark':
      playCount++; audio.chime();
      if (playCount >= 3) { playing = false; resultToast(play(state, selected, 1)); } else render();
      break;
    case 'invite': resultToast(inviteToGrove(state, selected)); break;
    case 'family': resultToast(startFamily(state, selected)); break;
    case 'release': {
      const others = state.grove.filter(a => a.species !== selected);
      if (others.length !== state.grove.length) { state.grove = others; notify('A gentle farewell. Your bond remains, wherever the path leads.'); selected = ''; render(); }
      break;
    }
    case 'ride':
      if (state.bonds[selected].hearts < 7) { notify('A Devoted bond of seven hearts opens this path.', true); break; }
      state.riding = selected; selected = ''; notify('Two souls, one wandering path.'); render(); break;
    case 'dismount': state.riding = ''; render(); break;
    case 'request': resultToast(completeRequest(state, value)); break;
    case 'filter': wildexFilter = value; render(); break;
    case 'travel': go(value, state.era); break;
    case 'era': go(state.area, value); break;
    case 'decoration': decoration = value; render(); break;
    case 'place': {
      const [x, z] = value.split(',').map(Number);
      resultToast(decorate(state, decoration, x, z)); break;
    }
    case 'capture': {
      if (state.photos.length >= 24) { notify('Your keepsake album is full. Download your memories before starting a fresh trail.', true); break; }
      photoPreview = world.capture();
      state.photos.push({ id: `memory-${Date.now()}`, day: state.day, area: state.area, era: state.era });
      notify('A little wonder, kept forever.'); audio.chime(); render();
      const link = document.querySelector<HTMLAnchorElement>('#download-memory');
      if (link) link.href = photoPreview;
      save(true); break;
    }
    case 'sound': state.settings.sound = !state.settings.sound; void setSound(); render(); break;
    case 'quality': state.settings.quality = state.settings.quality === 'Medium' ? 'High' : 'Medium'; render(); break;
    case 'motion': state.settings.reducedMotion = !state.settings.reducedMotion; render(); break;
    case 'rest': advanceTime(state, 24 - state.hour + 7); notify('A fresh dawn. New wishes. New little beginnings.'); save(true); render(); break;
    case 'export': {
      const url = URL.createObjectURL(new Blob([saveGame(state)], { type: 'application/json' }));
      const link = document.createElement('a'); link.href = url; link.download = 'wildtime-trail.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000); break;
    }
    case 'gathering':
      if (Object.values(state.bonds).filter(b => b.hearts >= 10).length < 5) { notify('Five Kindred bonds will bring this circle together.', true); break; }
      state.gathering = true; state.hour = 18.5; audio.chime(); save(true); notify('Every kindness led here. Together, we bloom.'); render(); break;
  }
});
ui.addEventListener('contextmenu', event => {
  const patch = (event.target as HTMLElement).closest<HTMLElement>('[data-action="place"]');
  if (!patch) return;
  event.preventDefault();
  const [x, z] = patch.dataset.value!.split(',').map(Number);
  state.decorations = state.decorations.filter(d => d.x !== x || d.z !== z);
  render();
});
ui.addEventListener('input', event => {
  const input = event.target as HTMLInputElement;
  if (input.id === 'volume') { state.settings.volume = Number(input.value); void setSound(); }
});
ui.addEventListener('change', async event => {
  const input = event.target as HTMLInputElement;
  if (input.id !== 'import-save' || !input.files?.[0]) return;
  try {
    const loaded = loadGame(await input.files[0].text());
    state = loaded; selected = ''; panel = ''; save(); render();
  } catch (error) { notify(`Trail could not be imported: ${error instanceof Error ? error.message : String(error)}`, true); }
});

window.addEventListener('keydown', event => {
  if ((event.target as HTMLElement).matches('input, textarea, select')) return;
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  keys.add(key);
  if (event.repeat || !started) return;
  if (key === 'escape') { selected = ''; panel = ''; playing = false; render(); }
  else if (key === 'f' && !panel && !selected) forage();
  else if (key === 'e' && !panel && !selected) {
    const animal = world.nearestSpecies(state)[0];
    if (animal) meet(animal.id);
  } else if (key === 't') openPanel('stone');
  else if (key === 'p') openPanel('photo');
  else if ({ '1': 'wildex', '2': 'journal', '3': 'atlas', '4': 'stone', '5': 'decorate' }[key]) {
    if (key !== '5' || state.area === 'grove') openPanel(({ '1': 'wildex', '2': 'journal', '3': 'atlas', '4': 'stone', '5': 'decorate' } as Record<string, Panel>)[key]);
  }
});
window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());
window.addEventListener('pagehide', () => { if (started) save(true); });
let dragX = 0, dragged = false, down = false;
canvas.addEventListener('pointerdown', event => { down = true; dragX = event.clientX; dragged = false; canvas.setPointerCapture(event.pointerId); });
canvas.addEventListener('pointermove', event => {
  if (down && Math.abs(event.clientX - dragX) > 2) { world.orbit += (event.clientX - dragX) * 0.006; dragX = event.clientX; dragged = true; }
});
canvas.addEventListener('pointerup', event => {
  down = false;
  if (dragged && panel === 'photo') {
    requestAnimationFrame(() => {
      viewfinder = world.capture();
      const image = document.querySelector<HTMLImageElement>('#viewfinder-image');
      if (image) image.src = viewfinder;
    });
  }
  if (dragged || !started || panel || selected) return;
  const rect = canvas.getBoundingClientRect();
  const mouse = { x: (event.clientX - rect.left) / rect.width * 2 - 1, y: -(event.clientY - rect.top) / rect.height * 2 + 1 };
  const ray = new Raycaster();
  ray.setFromCamera(new Vector2(mouse.x, mouse.y), world.camera);
  const hit = ray.intersectObjects(world.fauna.children, true)[0];
  if (hit) {
    const animal = world.animals.find(a => a.object === hit.object || a.object.getObjectById(hit.object.id));
    if (animal) meet(animal.species.id);
  }
});

if (import.meta.env.DEV && new URLSearchParams(location.search).get('test') === '1') {
  void import('./test-hooks').then(({ installTestHooks }) => installTestHooks(() => state, render, (area, era) => {
    const outcome = travel(state, area, era);
    if (!outcome.ok) throw new Error(outcome.message);
    world.rebuild(state); render();
  }, () => world.fps, () => ({ ...world.getMetrics(), animals: world.animals.length })));
}

render();
let previousTime = performance.now(), hudElapsed = 0;
function frame(now: number) {
  const elapsed = (now - previousTime) / 1000;
  const delta = Math.min(elapsed, 0.1);
  previousTime = now;
  if (started && !panel && !selected && !document.hidden) {
    advanceTime(state, delta * 24 / DAY_SECONDS);
    lastAutoSave += delta;
    if (lastAutoSave >= 30) { save(true); lastAutoSave = 0; }
  }
  world.update(state, elapsed, keys, started && !panel && !selected, selected);
  if (started && !panel && !selected && (Math.abs(state.player.x) >= 25.8 || Math.abs(state.player.z) >= 25.8)) {
    const index = AREAS.findIndex(a => a.id === state.area);
    const direction = state.player.x > 25 || state.player.z < -25 ? 1 : -1;
    go(AREAS[(index + direction + AREAS.length) % AREAS.length].id, state.era);
  }
  hudElapsed += delta;
  if (started && hudElapsed > 0.5) {
    hudElapsed = 0;
    const key = `${state.day}/${Math.floor(state.hour * 12)}/${state.sneaking}/${state.swimming}/${state.weather}/${state.riding}`;
    if (lastHUD !== key && !panel && !selected) { lastHUD = key; render(); }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
