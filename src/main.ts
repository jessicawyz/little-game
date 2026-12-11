import './style.css';
import { ANIMALS, AREAS, DECORATIONS, ERAS, FOODS, type Species } from './content';
import { advanceTime, bondName, completeRequest, createState, DAY_SECONDS, decorate, discover, feed, foodReaction, gather, GROVE_CAP, inviteToGrove, isUnlocked, loadGame, play, recordObservation, saveGame, season, startFamily, travel, type Result, type State } from './simulation';
import { iceExit, isIceAge, landmarksIn, regionInfo } from './habitats';
import { FOSSIL_CHAPTERS } from './fauna-catalog';
import { ACTIVITY_LABELS } from './wildlife';
import { fieldPattern, gameFor } from './field-games';
import { World } from './world';
import { WildAudio } from './audio';
import { Raycaster, Vector2, Vector3 } from 'three';

type Panel = '' | 'wildex' | 'journal' | 'atlas' | 'stone' | 'decorate' | 'photo' | 'settings' | 'guide' | 'gathering';
const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = '<canvas id="world" aria-label="Wildtime interactive 3D wildlife world"></canvas><div id="ui"></div><div id="notifications" role="status" aria-live="polite"></div>';
const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const ui = document.querySelector<HTMLDivElement>('#ui')!;
const notifications = document.querySelector<HTMLDivElement>('#notifications')!;
let state = createState();
let started = false, panel: Panel = '', selected = '', feeding = false, playing = false, playCount = 0;
let decoration = 'nest', wildexFilter = 'all', toastTimer = 0, lastHUD = '', lastAutoSave = 0;
let lastNearby: string | undefined, nextCall = 0;
let playMode: 'field' | 'fireflies' | 'echo' = 'field', echoReady = false, echoDay = 1;
let fieldReady = false, fieldSignal = 0, fieldDay = 1;
const noteNames = ['Amber', 'Fern', 'Lilac'];
const echoPattern = () => [echoDay % 3, (echoDay + 2) % 3, (echoDay + 1) % 3];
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
const areaInfo = () => regionInfo(state);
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
    <div class="scene-caption"><span class="caption-dot"></span><span>${areaInfo().name.toUpperCase()}<small>${eraInfo().name.toUpperCase()} ERA · THE BEGINNING OF SOMETHING</small></span></div>
    <footer class="title-footer"><span>W I L D T I M E</span><span>A little closer to the wild.</span><span>Made for taking your time <b>✧</b></span></footer>`;
}

function clockMarkup() {
  const phase = state.hour < 6 || state.hour > 19 ? 'Moonlit' : state.hour < 10 ? 'Morning' : state.hour < 16 ? 'Afternoon' : 'Golden hour';
  const icon = { rain: '☂', snow: '❄', mist: '≋', clear: phase === 'Moonlit' ? '☾' : '☀' }[state.weather];
  return `<span class="weather-icon">${icon}</span><div><strong>${season(state.day)} <span>· Day ${state.day}</span></strong><small>${phase} · ${String(Math.floor(state.hour)).padStart(2, '0')}:${String(Math.floor(state.hour % 1 * 60)).padStart(2, '0')} · ${state.weather}</small><div class="time-track"><i style="width:${Math.round(state.hour / 24 * 100)}%"></i></div></div>`;
}

function render() {
  if (!started) { ui.innerHTML = titleScreen(); return; }
  const area = areaInfo();
  const previousCard = ui.querySelector<HTMLElement>('.animal-panel');
  const focusedChip = ui.querySelector<HTMLButtonElement>('.animal-chip:focus-visible')?.dataset.value;
  const focusedGame = previousCard?.querySelector<HTMLButtonElement>('[data-action^="field-"]:focus-visible')?.dataset;
  const population = state.grove.length;
  ui.classList.toggle('inspecting-animal', !!selected);
  ui.innerHTML = `
    <header class="game-header"><div class="location"><span class="brand">w<span>✧</span></span><div class="location-rule"></div><div><p class="eyebrow">${eraInfo().name.toUpperCase()} ERA <span class="live-dot"></span></p><h1 data-testid="area-name">${area.name}</h1><p class="area-subtitle">${area.subtitle}</p></div></div>
    <div class="header-right"><div class="time-card">${clockMarkup()}</div><button class="icon-button" data-action="save" aria-label="Save" title="Save">${icon('save')}</button><button class="icon-button" data-action="panel" data-value="settings" aria-label="Settings">${icon('settings')}</button></div></header>
    <div class="era-ribbon"><span>✧</span> ${state.area === 'underwater' ? 'BENEATH THE SURFACE' : state.riding ? `WANDERING WITH ${speciesById(state.riding).name.toUpperCase()}` : state.sneaking ? 'SOFT FOOTSTEPS, OPEN HEART' : 'LET CURIOSITY LEAD'} <span>✧</span></div>
    <aside class="field-note"><p class="eyebrow">YOUR LITTLE JOURNEY</p><h2>${isIceAge(state) ? 'Follow the herd.' : state.gathering ? 'Together, we bloom.' : population ? 'A place to belong.' : 'See what the wild does.'}</h2><p>${isIceAge(state) ? 'Follow the tracks to Meltwater Pool or take a side trail to Frost Hollow. You can log what you see without offering a treat.' : state.gathering ? 'The Grand Gathering fills the Grove with light. Every kindness brought you here.' : population ? `${population} of ${GROVE_CAP} companions settled in your Grove.` : 'Walk softly, gather something from a marked patch, or record what you see in your Wildex.'}</p><div class="journey-progress"><i style="width:${Math.max(4, state.discovered.length / ANIMALS.length * 100)}%"></i></div><small>${state.discovered.length} / ${ANIMALS.length} SOULS DISCOVERED <span>✧</span></small></aside>
    ${!panel ? `<aside class="nearby" aria-label="Nearby wonders"><div class="section-label"><span>NEARBY WONDERS</span><span id="nearby-count"></span></div><div class="nearby-list"></div><button class="gather-button landmark-button" data-action="inspect" hidden><span>◇</span><strong></strong><kbd>E</kbd></button><button class="gather-button" data-action="forage" aria-label="Gather nearby"><span>✿</span><strong>Gather nearby</strong><kbd>F</kbd></button>${state.riding ? '<button class="soft-button" data-action="dismount">Dismount</button>' : ''}</aside>` : ''}
    <div class="compass" aria-hidden="true"><span>N</span><div>✧</div><small>${state.swimming ? 'SWIMMING' : 'WANDERING'}</small></div>
    <div class="bottom-bar"><div class="movement-hint"><div class="key-cluster"><kbd>W</kbd><span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span></div><span>Wander<small><kbd>SHIFT</kbd> sneak · drag to look</small></span></div><nav class="main-nav" aria-label="Adventure tools">${navButton('wildex', 'Wildex', '1')}${navButton('journal', 'Journal', '2')}${navButton('atlas', 'Atlas', '3')}${navButton('stone', 'Time Stone', '4')}${state.area === 'grove' ? navButton('decorate', 'Decorate', '5') : ''}${navButton('photo', 'Photo', 'P')}</nav><button class="guide-button" data-action="panel" data-value="guide" aria-label="Field guide">${icon('guide')}<span>Field guide</span></button></div>
    <div class="quality-label"><span class="live-dot"></span><span data-testid="quality">${state.settings.quality}</span><span>${state.swimming ? '∞ breath · wisp magic' : 'a softer kind of adventure'}</span></div>
    ${state.area === 'grove' && !panel && !selected ? `<button class="gathering-invite" data-action="panel" data-value="gathering" aria-label="Grand Gathering">✧ <span>Grand Gathering</span> ↗</button>` : ''}
    ${selected ? animalPanel() : ''}${panel ? panelContent() : ''}`;
  lastNearby = undefined;
  refreshFieldHUD();
  if (previousCard?.dataset.animal === selected) {
    const card = ui.querySelector<HTMLElement>('.animal-panel');
    if (card) {
      card.scrollTop = previousCard.scrollTop;
      if (focusedGame?.action) {
        const control = focusedGame.value ? `[data-value="${CSS.escape(focusedGame.value)}"]` : '';
        const action = `[data-action="${CSS.escape(focusedGame.action)}"]`;
        (card.querySelector<HTMLButtonElement>(action + control) ?? card.querySelector<HTMLButtonElement>(action))?.focus({ preventScroll: true });
      }
    }
  }
  if (focusedChip) ui.querySelector<HTMLElement>(`.animal-chip[data-value="${CSS.escape(focusedChip)}"]`)?.focus();
  if (panel === 'photo' && photoPreview) {
    const img = document.querySelector<HTMLImageElement>('#photo-preview');
    if (img) img.src = photoPreview;
  }
}

function animalGlyph(a: Species) {
  return ({ rabbit: '♧', fox: '◇', deer: '⋎', bird: '⌁', turtle: '◉', squirrel: '❦', bear: '♧', feline: '◇', otter: '≈', fish: '⋈', seal: '≈', longneck: '⌁', horned: '⋎', frog: '◉', reptile: '△', invertebrate: '✺' })[a.body];
}

function fieldGame(animal: Species) {
  const game = gameFor(animal), pattern = fieldPattern(animal, fieldDay);
  const hint = game.options[pattern[playCount]][2];
  const options = game.options.map(([icon, label], i) =>
    `<button class="note note-${i}" data-action="field-answer" data-value="${i}" data-reach><span aria-hidden="true">${icon}</span>${label}</button>`).join('');
  const progress = game.kind === 'trace'
    ? `<ol class="field-trail" aria-label="Trail progress">${pattern.map((i, step) => `<li ${step === playCount ? 'aria-current="step"' : ''}>${step < playCount ? game.options[i][1] : step + 1}</li>`).join('')}</ol>`
    : `<p class="eyebrow field-progress" aria-live="polite">Round ${playCount + 1} / ${pattern.length}</p>`;
  return `<p class="eyebrow">${game.kind === 'align' ? 'MATCH THE SIGNAL' : game.kind === 'trace' ? 'FOLLOW THE TRAIL' : 'PLAY IN THE WILD'}</p><h3>${game.title}</h3><p>${game.instruction}</p>${progress}
    ${game.kind === 'recall' && !fieldReady ? `<p class="echo-pattern" data-testid="field-preview">${pattern.map(i => game.options[i][1]).join(' · ')}</p><button class="soft-button" data-action="field-ready">Ready to copy</button>`
      : game.kind === 'align' ? `<p class="field-clue" aria-live="polite" data-testid="field-clue">${hint}</p><div class="field-signals" aria-label="Signal positions">${game.options.map(([icon, label], i) =>
        `<span class="${i === fieldSignal ? 'chosen' : ''}" ${i === fieldSignal ? 'aria-current="true"' : ''}><b aria-hidden="true">${icon}</b>${label}</span>`).join('')}</div>
        <div class="field-controls"><button class="soft-button" data-action="field-shift" aria-label="Shift signal, currently ${game.options[fieldSignal][1]}">Shift signal</button><button class="soft-button" data-action="field-answer" data-value="${fieldSignal}" data-reach>Send signal</button></div>`
        : `${game.kind === 'recall' ? '' : `<p class="field-clue" aria-live="polite" data-testid="field-clue">${hint}</p>`}<div class="note-keys">${options}</div>${game.kind === 'recall' ? '<button class="text-button" data-action="field-review">See pattern again</button>' : ''}`}`;
}

function animalPanel() {
  const view = world.animal(selected);
  if (!view) return '';
  const animal = view.species, bond = state.bonds[animal.id];
  const founder = state.grove.find(a => a.id === `${animal.id}-founder`);
  return `<section class="panel animal-panel ${playing ? 'playing' : ''}" data-animal="${view.id}" aria-label="${animal.name} interaction"><div class="panel-top"><span class="eyebrow">A MOMENT TOGETHER</span><button class="close-button" data-action="back" aria-label="Leave interaction">×</button></div>
    <div class="animal-portrait"><img src="${world.portrait(animal)}" alt="Portrait of ${animal.name}" width="320" height="160"><div class="quick-wheel" role="group" aria-label="Interaction wheel"><button class="orbit-button" data-action="treat" aria-label="Quick treat" title="Offer a treat">❦</button><button class="orbit-button" data-action="play" data-reach aria-label="Quick play" title="Play together">✧</button><button class="orbit-button" data-action="invite" data-reach aria-label="Quick invite" title="Invite to Grove">⌂</button></div><small>${animal.rarity.toUpperCase()} · ${animal.era === 'past' ? 'ANCIENT' : animal.era === 'future' ? 'STARBLOOM' : 'EVERGREEN'}</small></div>
    <div class="animal-heading"><h2>${animal.name}</h2><span class="bond-tag">${bondName(bond.hearts)}</span></div><p class="panel-description"><strong>${animal.identity}</strong><br>${animal.description}</p>
    <div class="behavior-row"><span data-testid="animal-activity">${ACTIVITY_LABELS[view.activity]}</span><button class="soft-button" data-action="observe">Record behavior</button><button class="text-button" data-action="approach">Approach</button></div>
    ${hearts(bond.hearts, true)}<div class="bond-caption"><span>A BOND IN BLOOM</span><strong>${bond.hearts.toFixed(1)} / 10</strong></div>
    ${playing ? `<div class="mini-game"><div class="game-tabs"><button data-action="field-mode" class="${playMode === 'field' ? 'chosen' : ''}">${gameFor(animal).title}</button><button data-action="firefly-mode" class="${playMode === 'fireflies' ? 'chosen' : ''}">Firefly chase</button><button data-action="echo-mode" class="${playMode === 'echo' ? 'chosen' : ''}">Echo song</button></div>
    ${playMode === 'field' ? fieldGame(animal) : playMode === 'fireflies' ? `<p class="eyebrow">CATCH THE FIREFLIES</p><h3>Follow the little light.</h3><p>Catch three sparks in the scene, or use the button below.</p><div class="play-field"><button data-testid="play-target" class="play-target pos-${playCount}" data-action="spark" aria-label="Catch firefly">✧</button></div>` :
    `<p class="eyebrow">ECHO THE MELODY</p><h3>A song to remember.</h3><p>${echoReady ? 'Tap the notes in the order you remember.' : 'Remember these three notes, then echo them back.'}</p>
    ${echoReady ? `<div class="note-keys">${noteNames.map((name, i) => `<button class="note note-${i}" data-action="note" data-value="${i}" aria-label="Play ${name} note"><span>♪</span>${name}</button>`).join('')}</div>` : `<p class="echo-pattern" data-testid="echo-pattern">${echoPattern().map(n => noteNames[n]).join(' · ')}</p><button class="soft-button" data-action="echo-start">Remember the melody</button>`}`}
    <div class="spark-progress">${[0, 1, 2].map(n => `<span class="${n < playCount ? 'caught' : ''}">✦</span>`).join('')}</div></div>` :
    `<div class="wheel-actions"><button data-action="treat" class="wheel-action" aria-label="Offer a treat"><span>❦</span><div><strong>Offer a treat</strong><small>Kindness, one little bite at a time</small></div><b>↗</b></button>
    ${feeding ? `<div class="food-grid">${FOODS.map(f => `<button data-action="feed" data-reach data-value="${f.id}" data-testid="feed-${f.id}" title="${f.description}"><i style="background:${f.color}"></i><span>${f.name}<small>${state.inventory[f.id] ?? 0} in satchel</small></span>${f.id === animal.favorite ? '<b>♥</b>' : ''}</button>`).join('')}</div>` : ''}
    <button data-action="play" data-reach class="wheel-action" aria-label="Play together"><span>✧</span><div><strong>Play together</strong><small>${gameFor(animal).title} · Wildlife game</small></div><b>↗</b></button>
    <button data-action="invite" data-reach class="wheel-action ${bond.hearts < 10 ? 'muted' : ''}" aria-label="Invite to Grove"><span>⌂</span><div><strong>Invite to Grove</strong><small>${founder ? 'Already a part of your little haven' : bond.hearts >= 10 ? 'Ten hearts. A place to belong.' : 'A Kindred bond unlocks at 10 hearts'}</small></div><b>${founder ? '✓' : '↗'}</b></button>
    ${animal.rideable ? '<button data-action="ride" data-reach class="wheel-action" aria-label="Ride together"><span>↝</span><div><strong>Ride together</strong><small>Explore side by side · needs 7 hearts</small></div><b>↗</b></button>' : ''}
    ${founder && state.area === 'grove' ? '<button data-action="family" class="wheel-action" aria-label="Start a family"><span>♡</span><div><strong>Start a family</strong><small>Two companions, a nest, a little patience</small></div><b>↗</b></button><button data-action="release" class="text-button release-button">Return to the wild</button>' : ''}
    </div>`}<button class="panel-back" data-action="back" aria-label="Back to wandering">← <span>Back to wandering</span></button></section>`;
}

function refreshFieldHUD() {
  const nearby = world.nearestAnimals(state);
  const key = nearby.map(a => a.id).sort().join('/');
  const list = ui.querySelector('.nearby-list');
  if (list && key !== lastNearby && !list.contains(document.activeElement)) {
    lastNearby = key;
    ui.querySelector('#nearby-count')!.textContent = `${nearby.length} ${nearby.length === 1 ? 'soul' : 'souls'}`;
    const targetSpecies = world.animal(selected)?.species.id;
    list.innerHTML = nearby.map(({ id, species: a }) => `<button class="animal-chip" data-action="meet" data-value="${id}" aria-pressed="${a.id === targetSpecies}" aria-label="Meet ${a.name}"><span class="animal-dot" style="--animal:${a.color}">${animalGlyph(a)}</span><span><strong>${a.name}</strong><small>${bondName(state.bonds[a.id].hearts)} <span class="mini-heart">♥</span> ${state.bonds[a.id].hearts.toFixed(1)}</small></span><span class="chip-arrow">↗</span></button>`).join('') || '<p class="empty-note">Quiet for now. Follow the terrain to find wildlife.</p>';
  }
  const patch = world.nearestPatch(state);
  const gatherLabel = ui.querySelector('[data-action="forage"] strong');
  if (gatherLabel) gatherLabel.textContent = patch ? `Gather ${foodName(patch.food)}` : 'No ripe patch nearby';
  const landmark = world.nearestLandmark(state);
  const marker = ui.querySelector<HTMLButtonElement>('[data-action="inspect"]');
  if (marker) {
    marker.hidden = !landmark;
    marker.querySelector('strong')!.textContent = landmark ? landmark.name : '';
  }
  const view = world.animal(selected);
  if (!view) return;
  const reach = world.inReach(state, view);
  const activity = ui.querySelector('[data-testid="animal-activity"]');
  if (activity) activity.textContent = ACTIVITY_LABELS[view.activity];
  const approach = ui.querySelector<HTMLButtonElement>('[data-action="approach"]');
  if (approach) approach.hidden = reach;
  const observe = ui.querySelector<HTMLButtonElement>('[data-action="observe"]');
  if (observe) {
    const logged = state.observations[view.species.id]?.includes(view.activity);
    observe.disabled = world.distance(state, view) > 10 || !!logged;
    observe.textContent = logged ? 'Behavior recorded' : 'Record behavior';
  }
  for (const button of ui.querySelectorAll<HTMLButtonElement>('[data-reach]')) button.disabled = !reach;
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
          const notes = state.observations[a.id]?.map(activity => ACTIVITY_LABELS[activity]).join(' · ');
          return `<article class="wildex-card ${known ? 'known' : ''}"><div class="wildex-art" style="--animal:${a.color}">${animalGlyph(a)}<span>${a.rarity === 'legendary' ? '✧' : a.era === 'past' ? '◴' : ''}</span></div><div><small>${a.rarity.toUpperCase()}</small><h3>${a.name}</h3><p>${regionInfo(a).short} · ${bondName(state.bonds[a.id].hearts)}</p>${known ? `<span class="wildex-notes">${a.identity}</span><span class="favorite">♥ ${foodName(a.favorite)}</span>${notes ? `<span class="wildex-notes">Observed: ${notes}</span>` : ''}` : `<span class="favorite muted">${isUnlocked(state, a) ? 'Waiting to meet you' : a.rarity === 'legendary' ? '15 dawns · 5 Kindred · all eras' : '3 areas · 1 Kindred'}</span>`}</div></article>`;
        }).join('')}</div>`, true);
    }
    case 'journal':
      return panelShell('SMALL WISHES, BIG HEARTS', 'Request Journal', 'A little kindness can change a whole day. Fresh wishes arrive at every dawn.', `
        <div class="journal-day"><span>✿</span> ${season(state.day)} · Day ${state.day}<small>${state.requests.filter(r => r.completed).length} / 3 fulfilled</small></div>
        <div class="requests">${state.requests.map(r => `<article class="request-card ${r.completed ? 'completed' : ''}"><div class="request-animal"><span style="--animal:${speciesById(r.species).color}" class="animal-dot">${animalGlyph(speciesById(r.species))}</span><div><small>${speciesById(r.species).name}</small><h3>${r.title}</h3></div><span class="request-heart">♡</span></div><p>${r.description}</p><div class="request-need"><span>${foodName(r.food)}</span><strong>${Math.min(state.inventory[r.food] ?? 0, r.quantity)} / ${r.quantity}</strong></div><button class="${r.completed ? 'soft-button' : 'primary'}" data-action="request" data-value="${r.id}" data-testid="request-${r.id}" ${r.completed ? 'disabled' : ''}>${r.completed ? 'Wish fulfilled ✓' : 'Share these treats'} <span>+${r.reward} ♥</span></button></article>`).join('')}</div>`);
    case 'atlas':
      return panelShell('WHERE SHALL WE WANDER?', 'The living atlas', 'Six quiet corners of the wild. Each holds something worth finding.', `
        <div class="atlas-grid">${AREAS.map(a => `<button class="area-card ${a.id === state.area ? 'chosen' : ''}" data-action="travel" data-value="${a.id}" data-testid="travel-${a.id}" style="--area:${a.color}"><span class="area-illustration">${a.icon}<i>✧</i></span><strong>${regionInfo({ area: a.id, era: state.era }).name}</strong>${state.era === 'past' ? `<span class="fossil-chapter">${FOSSIL_CHAPTERS[a.id]}</span>` : ''}<small>${state.visited.includes(a.id) ? a.id === state.area ? 'YOU ARE HERE' : 'A FAMILIAR PATH' : 'A NEW LITTLE ADVENTURE'}</small></button>`).join('')}</div><p class="footnote">Follow the paths at the map edges or use the Atlas. Press T to cross the ages.</p>
        ${isIceAge(state) || state.landmarks.length ? `<div class="trail-notes"><p class="eyebrow">VALLEY FIELD NOTES</p>${landmarksIn({ area: 'mountains', era: 'past' }).filter(l => state.landmarks.includes(l.id)).map(l => `<p><strong>${l.name}</strong> · ${l.note}</p>`).join('') || '<p>Inspect tracks and landmarks to fill in your notes.</p>'}</div>` : ''}`, true);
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
        <div class="memories"><p class="eyebrow">YOUR KEEPSAKES <span>${state.photos.length} / 24</span></p>${state.photos.slice(-4).reverse().map(p => `<p><span>✧</span> ${regionInfo(p).name}<small>Day ${p.day} · ${ERAS.find(e => e.id === p.era)!.name}</small></p>`).join('') || '<p class="empty-note">Some moments ask you to stay.</p>'}</div>`);
    case 'settings':
      return panelShell('FIND YOUR OWN PACE', 'Little adjustments.', 'A world that feels right for you.', `
        <div class="setting-row"><div><h3>Sounds of the wild</h3><p>A soft, generative ambient soundscape.</p></div><button class="pill-toggle ${state.settings.sound ? 'on' : ''}" data-action="sound">${state.settings.sound ? 'Sound off' : 'Sound on'}</button></div>
        <label class="volume-label">Volume <input type="range" min="0" max="1" step="0.05" value="${state.settings.volume}" id="volume" /></label>
        <div class="setting-row"><div><h3>Visual quality</h3><p>Medium keeps the wild light on its feet.</p></div><button class="soft-button" data-action="quality">${state.settings.quality}</button></div>
        <div class="setting-row"><div><h3>Gentler motion</h3><p>Reduce bobbing, gestures, and flying sparks without changing wildlife routines.</p></div><button class="soft-button" data-action="motion">${state.settings.reducedMotion ? 'Enabled' : 'Disabled'}</button></div>
        <div class="setting-row"><div><h3>A quiet rest</h3><p>Settle into the next morning.</p></div><button class="soft-button" data-action="rest">Rest until dawn</button></div>
        <div class="save-note">${icon('save')}<p>Your trail saves every 30 seconds, when traveling, and with Save. This trail stays in this browser.</p></div><button class="primary" data-action="export">Export trail ↗</button><label class="import-label soft-button">Import trail <input id="import-save" type="file" accept=".json,application/json" /></label><p class="footnote">Escape closes a panel. Time rests while you browse.</p>`);
    case 'guide':
      return panelShell('A FEW GENTLE POINTERS', 'Leave only kindness.', 'You are a wisp: a little light with a lot of curiosity. There is no hurry here.', `
        <div class="guide-entries"><article><span>01</span><div><h3>Follow your feet.</h3><p>WASD or arrows to wander. Shift to sneak. Drag the scene to orbit your camera. At the edges, follow the path to another area. Wisps swim without needing air.</p></div></article>
        <article><span>02</span><div><h3>Look for clues.</h3><p>F gathers from ripe patches within reach. E inspects the nearest landmark or greets an animal. Click any other animal to swap cards, and record behavior from a short distance. Move manually to stop approaching.</p></div></article>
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
  const patch = world.nearestPatch(state);
  if (!patch) { notify('Move closer to a ripe patch. Gathered plants regrow at dawn.', true); return; }
  const outcome = gather(state, patch);
  if (outcome.ok) {
    world.refreshProduce(state);
    world.perform({ kind: 'gather', patch, color: FOODS.find(f => f.id === patch.food)!.color });
  }
  resultToast(outcome);
}

function inspect() {
  const landmark = world.nearestLandmark(state);
  if (!landmark) { notify('Walk closer to the tracks or a landmark.', true); return; }
  if (!state.landmarks.includes(landmark.id)) {
    state.landmarks.push(landmark.id);
    save(true);
    audio.chime();
  }
  notify(landmark.note);
}

function meet(id: string) {
  const view = world.animal(id);
  if (!view) { notify('That animal is no longer nearby.', true); return; }
  discover(state, view.species.id);
  world.approach(id);
  if (selected !== id) { selected = id; feeding = false; playing = false; playCount = 0; echoReady = false; }
  render();
}

function leaveAnimal() {
  selected = ''; playing = false; feeding = false;
  world.approach('');
}

function playStep() {
  const animal = world.animal(selected);
  if (!animal || !world.inReach(state, animal)) { notify('Stay close to play together.', true); return; }
  playCount++;
  world.perform({ kind: 'play', animal: selected, color: playMode === 'echo' ? '#c4adee' : playMode === 'field' ? animal.species.accent : '#ffe79d' });
  if (playCount >= 3) {
    playing = false;
    const outcome = play(state, animal.species.id, 1);
    resultToast(outcome.ok && playMode === 'field' ? { ok: true, message: `${gameFor(animal.species).title} complete. A little trust grows.` } : outcome);
  } else render();
}

function openFieldGame() {
  playMode = 'field'; playCount = 0; fieldReady = false; fieldSignal = 0; fieldDay = state.day;
  render();
}

function save(silent = false) {
  try { localStorage.setItem(SAVE_KEY, saveGame(state)); saveExists = true; if (!silent) notify('Your trail is safe. A little wonder, kept.'); }
  catch (error) { notify(`Trail could not be saved: ${error instanceof Error ? error.message : 'storage full'}. Export your trail from Settings.`, true); }
}
function go(area: string, era: string) {
  const outcome = travel(state, area, era);
  if (outcome.ok) { panel = ''; leaveAnimal(); keys.clear(); world.rebuild(state); save(true); }
  resultToast(outcome);
}
function openPanel(value: Panel) {
  leaveAnimal(); panel = panel === value ? '' : value; keys.clear();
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
  if (button.hasAttribute('data-reach')) {
    const animal = world.animal(selected);
    if (!animal || !world.inReach(state, animal)) { notify('Move closer to this animal first.', true); return; }
  }
  const action = button.dataset.action!, value = button.dataset.value ?? '';
  switch (action) {
    case 'begin': started = true; void setSound(); render(); break;
    case 'new':
      if (!button.dataset.confirm) { button.dataset.confirm = 'yes'; button.textContent = 'Replace saved trail? Click again to begin.'; break; }
      state = createState(); world.rebuild(state); started = true; save(); render(); break;
    case 'panel': openPanel(value as Panel); break;
    case 'close': panel = ''; render(); break;
    case 'back': leaveAnimal(); render(); break;
    case 'save': save(); break;
    case 'forage': forage(); break;
    case 'inspect': inspect(); break;
    case 'meet': meet(value); break;
    case 'approach': world.approach(selected); break;
    case 'observe': {
      const animal = world.animal(selected);
      if (!animal || world.distance(state, animal) > 10) { notify('Stay a little closer to record this behavior.', true); break; }
      resultToast(recordObservation(state, animal.species.id, animal.activity)); break;
    }
    case 'treat': feeding = !feeding; render(); break;
    case 'feed': {
      const animal = world.animal(selected)!;
      const food = FOODS.find(f => f.id === value)!;
      const outcome = feed(state, animal.species.id, food.id);
      if (outcome.ok) world.perform({ kind: foodReaction(animal.species, food.id) === 'disliked' ? 'refuse' : 'feed', animal: animal.id, color: food.color });
      feeding = false;
      resultToast(outcome); break;
    }
    case 'play': playing = true; feeding = false; openFieldGame(); break;
    case 'field-mode': openFieldGame(); break;
    case 'field-ready': fieldReady = true; render(); ui.querySelector<HTMLButtonElement>('[data-action="field-answer"]')?.focus(); break;
    case 'field-review': fieldReady = false; playCount = 0; render(); ui.querySelector<HTMLButtonElement>('[data-action="field-ready"]')?.focus(); break;
    case 'field-shift': fieldSignal = (fieldSignal + 1) % 3; render(); break;
    case 'field-answer': {
      const animal = world.animal(selected);
      if (!animal || !world.inReach(state, animal)) { notify('Stay close to play together.', true); break; }
      const game = gameFor(animal.species);
      if (Number(value) !== fieldPattern(animal.species, fieldDay)[playCount]) {
        if (game.kind === 'recall') {
          playCount = 0; fieldReady = false; render(); ui.querySelector<HTMLButtonElement>('[data-action="field-ready"]')?.focus();
        }
        notify(game.kind === 'recall' ? 'Take another look at the pattern.' : 'Not quite. Read the clue and try again.');
        break;
      }
      audio.chime(); playStep(); break;
    }
    case 'firefly-mode': playMode = 'fireflies'; playCount = 0; render(); break;
    case 'echo-mode': playMode = 'echo'; echoReady = false; echoDay = state.day; playCount = 0; render(); break;
    case 'echo-start': echoReady = true; render(); break;
    case 'note':
      audio.chime();
      if (Number(value) !== echoPattern()[playCount]) {
        playCount = 0; echoReady = false; notify('A different little tune. Listen closely and try again.'); render(); break;
      }
      playStep();
      break;
    case 'spark':
      audio.chime(); playStep();
      break;
    case 'invite': resultToast(inviteToGrove(state, world.animal(selected)!.species.id)); break;
    case 'family': resultToast(startFamily(state, world.animal(selected)!.species.id)); break;
    case 'release': {
      const others = state.grove.filter(a => a.species !== world.animal(selected)!.species.id);
      if (others.length !== state.grove.length) { state.grove = others; leaveAnimal(); notify('A gentle farewell. Your bond remains, wherever the path leads.'); render(); }
      break;
    }
    case 'ride': {
      const animal = world.animal(selected)!;
      if (state.bonds[animal.species.id].hearts < 7 || animal.anchored) { notify('An adult companion with seven hearts opens this path.', true); break; }
      state.riding = animal.species.id; world.mount(animal.id); leaveAnimal(); notify('Two souls, one wandering path.'); render(); break;
    }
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
    state = loaded; leaveAnimal(); panel = ''; world.rebuild(state); save(); render();
  } catch (error) { notify(`Trail could not be imported: ${error instanceof Error ? error.message : String(error)}`, true); }
});

window.addEventListener('keydown', event => {
  if ((event.target as HTMLElement).matches('input, textarea, select')) return;
  const key = event.key.toLowerCase();
  if (key.startsWith('arrow') || (key === ' ' && !(event.target as HTMLElement).closest('button, a'))) event.preventDefault();
  keys.add(key);
  if (event.repeat || !started) return;
  if (key === 'escape') { leaveAnimal(); panel = ''; render(); }
  else if (key === 'f' && !panel) forage();
  else if (key === 'e' && !panel) {
    if (world.nearestLandmark(state)) inspect();
    else {
      const animal = world.nearestAnimals(state)[0];
      if (animal) meet(animal.id);
    }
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
canvas.addEventListener('pointercancel', () => { down = false; });
const ray = new Raycaster();
function pointRay(x: number, y: number) {
  const rect = canvas.getBoundingClientRect();
  ray.setFromCamera(new Vector2((x - rect.left) / rect.width * 2 - 1, -(y - rect.top) / rect.height * 2 + 1), world.camera);
}
function pickAnimal() {
  const hit = ray.intersectObjects(world.fauna.children, true)[0];
  return hit && world.animals.find(a => a.object.getObjectById(hit.object.id));
}

canvas.addEventListener('pointerup', event => {
  down = false;
  if (dragged && panel === 'photo') {
    requestAnimationFrame(() => {
      viewfinder = world.capture();
      const image = document.querySelector<HTMLImageElement>('#viewfinder-image');
      if (image) image.src = viewfinder;
    });
  }
  if (dragged || !started || panel) return;
  pointRay(event.clientX, event.clientY);
  if (playing && playMode === 'fireflies' && world.hitGameSpark(ray)) { audio.chime(); playStep(); return; }
  const animal = pickAnimal();
  if (animal) meet(animal.id);
});

if (import.meta.env.DEV && new URLSearchParams(location.search).get('test') === '1') {
  const screenPosition = (position: Vector3) => {
    const rect = canvas.getBoundingClientRect();
    const point = position.project(world.camera);
    return { x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2 };
  };
  void import('./test-hooks').then(({ installTestHooks }) => installTestHooks(() => state, render, (area, era) => {
    const outcome = travel(state, area, era);
    if (!outcome.ok) throw new Error(outcome.message);
    leaveAnimal(); panel = '';
    world.rebuild(state); render();
  }, () => world.fps, {
    getRenderStats: () => ({ ...world.getMetrics(), animals: world.animals.length }),
    getWildlife: () => world.animals.map(animal => {
      const screen = screenPosition(new Vector3(0, animal.species.size * 0.9, 0).add(animal.object.position));
      pointRay(screen.x, screen.y);
      return { id: animal.id, ...animal.position, activity: animal.activity, screen: pickAnimal()?.id === animal.id ? screen : null };
    }),
    getFirefly: () => {
      const spark = world.scene.getObjectByName('firefly-game-target');
      return spark?.visible ? screenPosition(spark.position.clone()) : null;
    },
  }));
}

render();
let previousTime = performance.now(), hudElapsed = 0;
function frame(now: number) {
  const elapsed = (now - previousTime) / 1000;
  const delta = Math.min(elapsed, 0.1);
  previousTime = now;
  if (started && !panel && !document.hidden) {
    advanceTime(state, delta * 24 / DAY_SECONDS);
    lastAutoSave += delta;
    if (lastAutoSave >= 30) { save(true); lastAutoSave = 0; }
  }
  world.update(state, elapsed, keys, started && !panel && !document.hidden, selected, feeding || playing, playing && playMode === 'fireflies' ? playCount : -1);
  if (started && !panel) {
    if (selected && !world.animal(selected)) { leaveAnimal(); render(); }
    if (isIceAge(state)) {
      const next = iceExit(state.player);
      if (next) go(next, state.era);
    } else if (Math.abs(state.player.x) >= 25.8 || Math.abs(state.player.z) >= 25.8) {
      const index = AREAS.findIndex(a => a.id === state.area);
      const direction = state.player.x > 25 || state.player.z < -25 ? 1 : -1;
      go(AREAS[(index + direction + AREAS.length) % AREAS.length].id, state.era);
    }
    if (state.settings.sound && now >= nextCall && !playing) {
      const caller = world.nearestAnimals(state).find(a => (a.species.body === 'bird' || a.species.id === 'woolly-mammoth') && world.distance(state, a) < 16);
      if (caller) audio.call(caller.species.body === 'bird');
      nextCall = now + (caller ? 14_000 : 2_000);
    }
  }
  hudElapsed += delta;
  if (started && !panel && hudElapsed > 0.2) {
    hudElapsed = 0;
    const key = `${state.day}/${Math.floor(state.hour * 12)}/${state.sneaking}/${state.swimming}/${state.weather}/${state.riding}`;
    const changed = lastHUD !== key;
    lastHUD = key;
    if (changed && !selected && !ui.querySelector('.nearby :focus-visible')) render();
    else {
      if (changed) ui.querySelector('.time-card')!.innerHTML = clockMarkup();
      refreshFieldHUD();
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
