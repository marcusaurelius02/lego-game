import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import './style.css';
import { COLORS, GROUPS, PARTS } from './parts.js';
import { WORLDS } from './worlds.js';
import { CHALLENGES, makeIdea } from './challenges.js';
import * as store from './store.js';
import { CameraRig } from './camera.js';
import { Stage } from './stage.js';
import { Game } from './game.js';
import { World } from './world.js';
import { MODELS } from './models/index.js';
import { partPicture, picture } from './thumbs.js';
import { ICONS } from './icons.js';
import * as sound from './sound.js';

const $ = (id) => document.getElementById(id);

const rig = new CameraRig();
const stage = new Stage($('scene'), rig);
const game = new Game(stage);
game.lookAtBuild();
rig.jump();

// ---- buttons ------------------------------------------------------------------

let quiet = false;
const TOOLS = [
  ['build', 'Build', 'B', () => game.setTool('build')],
  ['paint', 'Paint', 'P', () => game.setTool('paint')],
  ['remove', 'Remove', 'X', () => game.setTool('remove')],
  ['turn', 'Turn', 'R', () => game.turn()],
  ['mirror', 'Mirror: build both sides at once', 'F', () => { game.toggleMirror(); if (game.mirror) hint('Mirror is on. New bricks appear on both sides of the line.'); }],
];
const LENS = [
  ['left', 'Spin left', '←', () => rig.orbit(0.5, 0)],
  ['right', 'Spin right', '→', () => rig.orbit(-0.5, 0)],
  ['plus', 'Closer', '+', () => rig.zoom(0.8)],
  ['minus', 'Further away', '−', () => rig.zoom(1.25)],
  ['home', 'Look at my build', 'Space', () => game.lookAtBuild()],
];
const ACTIONS = [
  ['undo', 'Undo', 'Ctrl Z', () => game.undo()],
  ['redo', 'Redo', 'Ctrl Y', () => game.redo()],
  ['gallery', 'My models', '', showGallery],
  ['world', 'Change the place', '', showWorlds],
  ['photo', 'Take a photo', '', showPhoto],
  ['sound', 'Sound', 'M', toggleSound],
  ['clear', 'Clear the table', '', () => { game.clearTable(); hint('Table cleared. Undo brings it all back.'); }],
  ['help', 'Help', '?', showHelp],
];

const buttons = {};
function toolbar(el, items) {
  for (const [id, label, key, run] of items) {
    const b = document.createElement('button');
    b.innerHTML = ICONS[id];
    b.title = key ? `${label} (${key})` : label;
    b.setAttribute('aria-label', label);
    b.onclick = run;
    buttons[id] = b;
    el.append(b);
  }
}
toolbar($('tools'), TOOLS);
toolbar($('lens'), LENS);
toolbar($('actions'), ACTIONS);

function toggleSound() {
  quiet = !quiet;
  sound.setMuted(quiet);
  buttons.sound.innerHTML = ICONS[quiet ? 'mute' : 'sound'];
  buttons.sound.setAttribute('aria-pressed', !quiet);
  if (!quiet) sound.snap();
}

let hintTimer;
function hint(text) {
  $('hint').textContent = text;
  $('hint').classList.add('on');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => $('hint').classList.remove('on'), 5000);
}

// ---- the tray -----------------------------------------------------------------

let group = 'bricks';

function partButton(type, color, label, count) {
  const b = document.createElement('button');
  b.className = 'part';
  b.dataset.part = type;
  b.dataset.color = color;
  const img = new Image();
  img.src = partPicture(type, color);
  img.alt = '';
  img.draggable = false;
  const name = document.createElement('span');
  name.textContent = label;
  b.append(img, name);
  if (count) {
    const n = document.createElement('b');
    n.textContent = `${count}×`;
    b.append(n);
  }
  return b;
}

function pickable(b, type, color) {
  b.addEventListener('pointerdown', (e) => {
    // Clicking the brick you already hold puts it down again.
    const now = game.held;
    if (now?.source === 'tray' && now.bricks[0].type === type) { game.putAway(); return; }
    game.pressTray(e, type, color());
  });
  b.addEventListener('click', (e) => { if (e.detail === 0) game.take(type, color()); }); // keyboard
}

for (const [id, c] of Object.entries(COLORS)) {
  const b = document.createElement('button');
  b.style.setProperty('--c', c.hex);
  b.dataset.color = id;
  b.title = c.name;
  b.setAttribute('aria-label', c.name);
  if (c.kind) b.className = c.kind;
  b.onclick = () => game.setColor(id);
  $('colors').append(b);
}

for (const g of GROUPS) {
  const b = document.createElement('button');
  b.textContent = g.label;
  b.onclick = () => { group = g.id; shown = ''; render(); $('tray').scrollLeft = 0; };
  b.dataset.group = g.id;
  $('tabs').append(b);
}

// A mouse wheel only goes up and down, so let it move the tray sideways.
for (const id of ['tray', 'guide-parts']) {
  $(id).addEventListener('wheel', (e) => { if (!e.deltaX) $(id).scrollLeft += e.deltaY; }, { passive: true });
}

let shown = '';
function renderTray() {
  const { box } = game;
  $('tabs').hidden = $('colors').hidden = Boolean(box);
  $('box-label').hidden = !box;
  const now = box ? JSON.stringify(box) : `${group}|${game.color}`;
  if (shown !== now) {
    shown = now;
    const list = box
      ? Object.entries(box).map(([type, { color, count }]) => [type, color, count])
      : Object.entries(PARTS).filter(([, p]) => p.group === group).map(([type]) => [type, game.color]);
    $('tray').replaceChildren(...list.map(([type, color, count]) => {
      const b = partButton(type, color, PARTS[type].name, count);
      pickable(b, type, () => color);
      return b;
    }));
  }
  const holding = game.held?.source === 'tray' && !game.held.copy ? game.held.bricks[0].type : null;
  let left = 0;
  for (const b of $('tray').children) {
    b.setAttribute('aria-pressed', b.dataset.part === holding);
    if (!box) continue;
    const n = game.leftInBox(b.dataset.part);
    left += n;
    b.querySelector('b').textContent = `${n}×`;
    b.disabled = n === 0;
  }
  if (box) $('box-left').textContent = left ? `${left} bricks left to use.` : 'You used every brick!';
}

// ---- the guide -----------------------------------------------------------------

/** Group identical bricks: [{ type, color, count }]. */
function tally(bricks) {
  const list = new Map();
  for (const { type, color } of bricks) {
    const k = `${type}|${color}`;
    if (!list.has(k)) list.set(k, { type, color, count: 0 });
    list.get(k).count += 1;
  }
  return [...list.values()];
}

const describe = ({ type, color }) => `${COLORS[color].name} ${PARTS[type].name.replace(/^[A-Z]/, (c) => c.toLowerCase())}`;

function renderGuide() {
  const { model, step, how, todo } = game.guide;
  const { steps } = model;
  const last = step === steps.length - 1;
  $('guide-title').textContent = `Step ${step + 1} of ${steps.length}`;
  $('guide-caption').textContent = steps[step].text;
  $('guide-bar').firstElementChild.style.width = `${((step + 1) / steps.length) * 100}%`;
  $('guide-back').disabled = step === 0;
  $('guide-next').textContent = last && !todo.length ? 'Finish' : how === 'screen' && todo.length ? 'Do it for me' : 'Next step';
  $('guide-next').classList.toggle('go', how === 'real' || !todo.length);
  const parts = tally(how === 'real' ? steps[step].bricks : todo);
  $('guide-parts').replaceChildren(...parts.map((p) => {
    const b = partButton(p.type, p.color, describe(p), p.count);
    const now = game.held?.bricks[0];
    if (how === 'real') b.disabled = true;
    else {
      pickable(b, p.type, () => p.color);
      b.setAttribute('aria-pressed', now?.type === p.type && now?.color === p.color);
    }
    return b;
  }));
}

$('guide-back').onclick = () => game.showStep(game.guide.step - 1, { animate: false });
$('guide-next').onclick = () => game.nextStep();
$('mode-free').onclick = () => { game.stopPlay(); game.leaveGuide(); };
$('mode-guide').onclick = () => showDesigns();
$('mode-missions').onclick = () => showMissions();
$('mode-play').onclick = () => { if (game.play) game.stopPlay(); else play(); };

// ---- dialogs --------------------------------------------------------------------

const dialog = $('dialog');
const escape = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const SHUT = `<button class="shut" data-do="close" aria-label="Close">${ICONS.plus}</button>`;

function openDialog(html, actions = {}, { wide = false } = {}) {
  game.putAway();
  dialog.innerHTML = html;
  dialog.className = wide ? 'wide' : '';
  dialog.scrollTop = 0;
  for (const [name, run] of Object.entries({ close: () => {}, ...actions })) {
    dialog.querySelectorAll(`[data-do="${name}"]`).forEach((b) => {
      b.onclick = () => { dialog.close(); run(b); };
    });
  }
  if (!dialog.open) dialog.showModal();
}
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

const bricksOf = (model) => model.steps.flatMap((s) => s.bricks);
const modelPicture = (model, big = true) => picture(bricksOf(model), {
  ...(big ? { width: 760, height: 480 } : { width: 340, height: 250 }), theta: model.theta, phi: 1.13, crop: 0.92,
});
const LEVELS = ['', 'Warm-up', 'Builder', 'Master builder'];

function showDesigns() {
  const built = store.read('built') ?? [];
  openDialog(`
    <h2>Designs</h2>
    <p>Learn how something is made, then change it until it is yours.</p>
    <div class="cards">${MODELS.map((m) => `
      <button data-do="${m.id}"><img src="${modelPicture(m, false)}" alt=""><b>${m.name}</b>
      <span>${LEVELS[m.level]}, ${m.count} bricks${built.includes(m.id) ? ' <i class="star">Built</i>' : ''}</span></button>`).join('')}
    </div>${SHUT}`, Object.fromEntries(MODELS.map((m) => [m.id, () => showDesign(m)])), { wide: true });
}

function showDesign(model) {
  const parts = tally(bricksOf(model));
  openDialog(`
    <img class="hero" src="${modelPicture(model)}" alt="">
    <h2>${model.name}</h2>
    <p>${model.count} bricks, ${model.steps.length} steps.</p>
    <div class="choices">
      <button class="go" data-do="start">Start it, I will finish it my way</button>
      <button class="go blue" data-do="screen">Follow every step</button>
      <button data-do="real">Copy it with my real bricks</button>
    </div>
    <h3>Ways to change it</h3>
    <ul class="ideas">${model.ideas.map((i) => `<li>${i}</li>`).join('')}</ul>
    <details><summary>Bricks in this design</summary>
      <p>With real bricks, use any colours you like. If one is missing, swap in something close.</p>
      <ul class="needs">${parts.map((p) => `<li><img src="${partPicture(p.type, p.color)}" alt=""><b>${p.count}×</b> ${describe(p)}</li>`).join('')}</ul>
    </details>${SHUT}`, {
    start: () => {
      game.stopPlay();
      game.leaveGuide();
      if (game.headStart(model)) hint('Here is the first half. What will you turn it into?');
      else hint('There is no room on your table. Clear a space first.');
    },
    screen: () => { game.startGuide(model, 'screen'); hint('Click a brick in the tray, then click the glowing spot.'); },
    real: () => { game.startGuide(model, 'real'); hint('The bright bricks are the new ones. Copy them, then press Next step.'); },
  });
}

game.onGuideDone = (model) => {
  store.write('built', [...new Set([...(store.read('built') ?? []), model.id])]);
  openDialog(`
    <img class="hero" src="${modelPicture(model)}" alt="">
    <h2>Now make it yours</h2>
    <p>You know how the ${model.name.toLowerCase()} works. Pick one of these, or ignore them all:</p>
    <ul class="ideas">${model.ideas.map((i) => `<li>${i}</li>`).join('')}</ul>
    <div class="choices">
      <button class="go" data-do="keep">Put it on my table and change it</button>
      <button data-do="play">Press Play</button>
    </div>${SHUT}`, {
    keep: () => { if (!game.keepModel()) hint('There is no room on your table. Clear a space first.'); },
    play,
  });
  confetti();
};

// ---- challenges -----------------------------------------------------------------

function showMissions() {
  const done = store.read('done') ?? [];
  let idea;
  openDialog(`
    <h2>Challenges</h2>
    <p>There is no right answer. The game checks the rules while you build; the rest is up to you.</p>
    <div class="two">
      <div class="idea"><strong>Idea machine</strong><p id="idea"></p><span><button data-do="idea">Build this</button> <button data-spin>Another idea</button></span></div>
      <div class="idea box"><strong>Mystery box</strong><p>You get about ten kinds of brick, picked at random. Make something from them, and nothing else.</p><button data-do="box">Open a box</button></div>
    </div>
    <div class="missions">${CHALLENGES.map((c) => `
      <button data-do="${c.id}"><b>${c.name}</b><span>${c.text}</span><small>${LEVELS[c.level]}${done.includes(c.id) ? ' <i class="star">Done</i>' : ''}</small></button>`).join('')}
    </div>${SHUT}`, {
    idea: () => { game.stopPlay(); game.leaveGuide(); game.setChallenge({ id: 'idea', name: idea.title, text: idea.rule }); },
    box: () => { game.stopPlay(); game.leaveGuide(); game.openBox(); hint('Your old table is safe: Undo brings it back.'); },
    ...Object.fromEntries(CHALLENGES.map((c) => [c.id, () => {
      game.stopPlay();
      game.leaveGuide();
      game.setChallenge(c);
    }])),
  }, { wide: true });
  const spin = () => {
    idea = makeIdea();
    dialog.querySelector('#idea').textContent = `${idea.title} ${idea.rule}`;
  };
  dialog.querySelector('[data-spin]').onclick = () => { spin(); sound.brush(); };
  spin();
}

$('mission-stop').onclick = () => game.setChallenge(null);
$('box-close').onclick = () => game.setBox(null);

function renderMission(free) {
  const c = free && game.challenge;
  $('mission').hidden = !c;
  if (!c) return;
  const rules = game.progress();
  const won = rules.length > 0 && rules.every((r) => r.ok);
  $('mission-name').textContent = c.name;
  $('mission-text').textContent = won ? 'All the rules are met. Keep going until you are proud of it.' : c.text;
  $('mission-rules').replaceChildren(...rules.map((r) => {
    const li = document.createElement('li');
    li.textContent = r.label;
    li.className = r.ok ? 'ok' : '';
    return li;
  }));
  $('mission-stop').textContent = won ? 'Close' : 'Stop this challenge';
  const done = store.read('done') ?? [];
  if (won && !done.includes(c.id)) {
    store.write('done', [...done, c.id]);
    sound.cheer();
    confetti();
  }
}

// ---- my models and places ----------------------------------------------------------

function showGallery() {
  const list = store.read('gallery') ?? [];
  const empty = !game.free.bricks.size;
  openDialog(`
    <h2>My models</h2>
    <form id="keep"><input id="keep-name" maxlength="40" aria-label="Name" placeholder="Name this build" ${empty ? 'disabled' : ''}><button class="go" ${empty ? 'disabled' : ''}>Save</button></form>
    <p id="keep-note">${list.length ? 'Models are saved in this browser, on this computer.' : 'Nothing saved yet. Give your build a name to keep a copy.'}</p>
    <div class="cards">${list.map((m) => `
      <div class="saved"><button data-do="${m.id}"><img src="${thumbOf(m)}" alt=""><b>${escape(m.name)}</b></button><button class="bin" data-bin="${m.id}">Delete</button></div>`).join('')}
    </div>${SHUT}`, Object.fromEntries(list.map((m) => [m.id, () => { game.open(m.bricks, m.scenery); hint('Opened. Undo brings back what was on the table.'); }])), { wide: true });
  dialog.querySelector('#keep').onsubmit = (e) => {
    e.preventDefault();
    const name = $('keep-name').value.trim() || `Build ${list.length + 1}`;
    if (game.saveAs(name)) showGallery();
    else $('keep-note').textContent = 'This browser would not save it. Its storage may be full or switched off.';
  };
  dialog.querySelectorAll('[data-bin]').forEach((b) => {
    b.onclick = () => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Really delete?'; return; }
      store.write('gallery', list.filter((m) => m.id !== b.dataset.bin));
      showGallery();
    };
  });
}

function thumbOf({ bricks }) {
  // Load through the rules, so a damaged save cannot break the page.
  const world = new World();
  world.load(bricks);
  const list = [...world.bricks.values()].map(({ id, ...b }) => b);
  return list.length ? picture(list, { width: 340, height: 250, phi: 1.05, crop: 0.92 }) : '';
}

function showWorlds() {
  openDialog(`
    <h2>Where are you building?</h2>
    <div class="places">${Object.entries(WORLDS).map(([id, w]) => `
      <button data-do="${id}" aria-pressed="${game.scenery === id}"><i style="background:linear-gradient(${w.sky[0]}, ${w.sky[1]} 58%, ${w.plate} 58%)"></i><b>${w.name}</b></button>`).join('')}
    </div>${SHUT}`, Object.fromEntries(Object.keys(WORLDS).map((id) => [id, () => game.setScenery(id)])));
}

// ---- play mode ------------------------------------------------------------------------

const PAD = [['left', '←'], ['up', '↑'], ['down', '↓'], ['right', '→'], ['rise', 'Space'], ['sink', 'Shift']];
for (const [id, label] of PAD) {
  const b = document.createElement('button');
  b.textContent = label;
  b.dataset.key = id;
  b.onpointerdown = (e) => { e.preventDefault(); game.play?.keys.add(id); };
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => game.play?.keys.delete(id);
  $('pad').append(b);
}
$('play-next').onclick = () => { game.play.next(); render(); };
$('play-boom').onclick = () => { game.play.boom(); render(); };
$('play-back').onclick = () => { game.play.putBack(); render(); };
$('play-stop').onclick = () => game.stopPlay();

function play() {
  if (!game.world.bricks.size) { hint('Build something first, then press Play.'); return; }
  document.activeElement?.blur();
  game.startPlay();
}

const PLAY_TEXT = {
  car: ['Drive it', 'Arrow keys drive and steer. Click anywhere to throw a ball.'],
  plane: ['Fly it', 'Hold ↑ to speed up, then Space to climb. Shift goes down.'],
  heli: ['Fly it', 'Space lifts off, Shift comes down. Arrow keys fly and turn.'],
  rocket: ['Launch it', 'Hold Space to fire the engines. Let go to come back down.'],
  none: ['Knock it down', 'Click to throw a ball. Add wheels, propellers or engines to a model and you can drive or fly it.'],
};
let playShown = '';
function renderPlay() {
  const { active, vehicles } = game.play;
  const kind = active?.kind ?? 'none';
  $('play-next').hidden = vehicles.length < 2;
  if (playShown === kind) return;
  playShown = kind;
  [$('play-title').textContent, $('play-caption').textContent] = PLAY_TEXT[kind];
  $('pad').hidden = !active;
  for (const b of $('pad').children) b.hidden = kind === 'car' && ['rise', 'sink'].includes(b.dataset.key) || kind === 'rocket' && b.dataset.key === 'sink';
}
// Vehicles can be wrecked at any time, so look again now and then.
setInterval(() => { if (game.play) renderPlay(); }, 400);

const HOLD = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'rise', ShiftLeft: 'sink', ShiftRight: 'sink',
};
window.addEventListener('keyup', (e) => game.play?.keys.delete(HOLD[e.code]));
window.addEventListener('blur', () => game.play?.keys.clear());

function showPhoto() {
  const url = stage.photo();
  // Inside another page (such as a preview) browsers block downloads.
  const framed = window.self !== window.top;
  openDialog(`
    <img class="hero shot" src="${url}" alt="Photo of your build">
    <div class="choices">
      ${framed ? '<p>Right-click the photo to save it.</p>' : `<a class="go" href="${url}" download="my-build.png">Save the photo</a>`}
    </div>
    <button class="shut" data-do="close" aria-label="Close">${ICONS.plus}</button>`);
}

function showHelp() {
  const keys = [
    ['R', 'Turn the brick'], ['Esc', 'Let go of the brick'], ['C', 'Copy the brick you point at'],
    ['Right-click', 'Remove the brick you point at (or Delete)'], ['Ctrl Z', 'Undo'], ['← → ↑ ↓', 'Look around'],
    ['+ −', 'Closer or further'], ['Space', 'Look at my build'], ['B  P  X', 'Build, paint, remove'],
    ['F', 'Mirror on or off'], ['G', 'Copy the whole model you point at'],
  ];
  openDialog(`
    <h2>How to build</h2>
    <ol>
      <li>Click a brick in the tray. It follows your mouse.</li>
      <li>Click the table to snap it down. Keep clicking to add more.</li>
      <li>Click or drag any brick on the table to move it. Bricks on top come too.</li>
      <li>Right-click a brick to remove it.</li>
      <li>Drag an empty part of the table to look around. Scroll to zoom.</li>
    </ol>
    <dl>${keys.map(([k, what]) => `<div><dt>${k}</dt><dd>${what}</dd></div>`).join('')}</dl>
    <button class="shut" data-do="close" aria-label="Close">${ICONS.plus}</button>`);
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = Object.values(COLORS).filter((c) => !c.kind).map((c) => c.hex);
  box.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="--c:${colors[i % colors.length]};--x:${Math.random() * 100}%;--d:${Math.random() * 0.8}s;--r:${Math.random() * 900 - 450}deg"></i>`).join('');
  // An open dialog covers everything else, so the confetti goes inside it.
  (dialog.open ? dialog : document.body).append(box);
  setTimeout(() => box.remove(), 4200);
}

// ---- keyboard -------------------------------------------------------------------

window.addEventListener('keydown', (e) => {
  if (dialog.open) return;
  const k = e.key.toLowerCase();
  if (game.play && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (HOLD[e.code]) { e.preventDefault(); game.play.keys.add(HOLD[e.code]); return; }
    if (k === 'escape') { game.stopPlay(); return; }
    if (k !== 'm') return;
  }
  if (e.ctrlKey || e.metaKey) {
    if (k === 'z') { e.preventDefault(); if (e.shiftKey) game.redo(); else game.undo(); }
    if (k === 'y') { e.preventDefault(); game.redo(); }
    return;
  }
  if (e.altKey) return;
  const onButton = e.target.closest?.('button');
  const run = {
    r: () => game.turn(), escape: () => game.putAway(), c: () => game.copy(), m: toggleSound,
    delete: () => game.removeAt(), backspace: () => game.removeAt(),
    arrowleft: () => rig.orbit(0.2, 0), arrowright: () => rig.orbit(-0.2, 0),
    arrowup: () => rig.orbit(0, 0.12), arrowdown: () => rig.orbit(0, -0.12),
    '+': () => rig.zoom(0.88), '=': () => rig.zoom(0.88), '-': () => rig.zoom(1.14),
    ' ': onButton ? null : () => game.lookAtBuild(), '?': showHelp,
    ...(game.guide ? {} : { b: () => game.setTool('build'), p: () => game.setTool('paint'), x: () => game.setTool('remove'), f: () => buttons.mirror.click(), g: () => game.copyModel() }),
  }[k];
  if (run) { e.preventDefault(); run(); }
});

// ---- keep the page in step with the game -------------------------------------------

function render() {
  const guided = Boolean(game.guide);
  const playing = Boolean(game.play);
  const free = !guided && !playing;
  $('mode-free').setAttribute('aria-pressed', free);
  $('mode-guide').setAttribute('aria-pressed', guided && !playing);
  $('mode-play').setAttribute('aria-pressed', playing);
  $('free-dock').hidden = !free;
  $('guide-dock').hidden = !guided || playing;
  $('play-dock').hidden = !playing;
  $('tools').hidden = !free;
  for (const id of ['undo', 'redo', 'clear', 'gallery', 'world']) buttons[id].hidden = !free;
  buttons.undo.disabled = !game.canUndo;
  buttons.redo.disabled = !game.canRedo;
  buttons.turn.disabled = !game.held;
  buttons.mirror.setAttribute('aria-pressed', game.mirror);
  for (const id of ['build', 'paint', 'remove']) buttons[id].setAttribute('aria-pressed', game.tool === id);
  buttons.sound.setAttribute('aria-pressed', !quiet);
  for (const b of $('colors').children) b.setAttribute('aria-pressed', b.dataset.color === game.color);
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.group === group);
  renderMission(free);
  if (playing) renderPlay();
  else { playShown = ''; if (guided) renderGuide(); else renderTray(); }
}

game.onChange = render;
render();
hint('Click a brick, then click the table to snap it down. Right-click a brick to remove it.');

if (import.meta.env.DEV) window.brickTable = { game, stage, rig };
