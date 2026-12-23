import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import './style.css';
import { COLORS, GROUPS, PARTS } from './parts.js';
import { CameraRig } from './camera.js';
import { Stage } from './stage.js';
import { Game } from './game.js';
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
  if (c.clear) b.className = 'clear';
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

let shown = '';
function renderTray() {
  const now = `${group}|${game.color}`;
  if (shown !== now) {
    shown = now;
    $('tray').replaceChildren(...Object.entries(PARTS).filter(([, p]) => p.group === group).map(([type, p]) => {
      const b = partButton(type, game.color, p.name);
      pickable(b, type, () => game.color);
      return b;
    }));
  }
  const holding = game.held?.source === 'tray' ? game.held.bricks[0].type : null;
  for (const b of $('tray').children) b.setAttribute('aria-pressed', b.dataset.part === holding);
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
$('mode-free').onclick = () => game.leaveGuide();
$('mode-guide').onclick = () => chooseModel();

// ---- dialogs --------------------------------------------------------------------

const dialog = $('dialog');
function openDialog(html, actions = {}) {
  game.putAway();
  dialog.innerHTML = html;
  for (const [name, run] of Object.entries({ close: () => {}, ...actions })) {
    dialog.querySelectorAll(`[data-do="${name}"]`).forEach((b) => {
      b.onclick = () => { dialog.close(); run(b); };
    });
  }
  if (!dialog.open) dialog.showModal();
}
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

const modelPicture = (model) =>
  picture(model.steps.flatMap((s) => s.bricks), { width: 760, height: 480, theta: -0.6, phi: 1.15 });

function chooseModel() {
  const [model] = MODELS;
  const parts = tally(model.steps.flatMap((s) => s.bricks));
  openDialog(`
    <img class="hero" src="${modelPicture(model)}" alt="">
    <h2>${model.name}</h2>
    <p>${model.count} bricks, ${model.steps.length} steps. How do you want to build it?</p>
    <div class="choices">
      <button class="go" data-do="screen">On the screen</button>
      <button class="go blue" data-do="real">With my real bricks</button>
    </div>
    <details><summary>Real bricks you need</summary>
      <p>Use any colours you like. If a brick is missing, two smaller ones often do the same job.</p>
      <ul class="needs">${parts.map((p) => `<li><img src="${partPicture(p.type, p.color)}" alt=""><b>${p.count}×</b> ${describe(p)}</li>`).join('')}</ul>
    </details>
    <button class="shut" data-do="close" aria-label="Close">${ICONS.plus}</button>`, {
    screen: () => { game.startGuide(model, 'screen'); hint('Click a brick in the tray, then click the glowing spot.'); },
    real: () => { game.startGuide(model, 'real'); hint('The bright bricks are the new ones. Copy them, then press Next step.'); },
  });
}

game.onGuideDone = (model) => {
  confetti();
  openDialog(`
    <img class="hero" src="${modelPicture(model)}" alt="">
    <h2>You built the ${model.name.toLowerCase()}!</h2>
    <p>Put it on your own table to change its colours or build a world around it.</p>
    <div class="choices">
      <button class="go" data-do="keep">Put it on my table</button>
      <button data-do="again">Build it again</button>
    </div>
    <button class="shut" data-do="close" aria-label="Close">${ICONS.plus}</button>`, {
    keep: () => { if (!game.keepModel()) hint('There is no room on your table. Clear a space first.'); },
    again: () => game.startGuide(model, game.guide.how),
  });
};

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
    ['Delete', 'Remove the brick you point at'], ['Ctrl Z', 'Undo'], ['← → ↑ ↓', 'Look around'],
    ['+ −', 'Closer or further'], ['Space', 'Look at my build'], ['B  P  X', 'Build, paint, remove'],
  ];
  openDialog(`
    <h2>How to build</h2>
    <ol>
      <li>Click a brick in the tray. It follows your mouse.</li>
      <li>Click the table to snap it down. Keep clicking to add more.</li>
      <li>Click or drag any brick on the table to move it. Bricks on top come too.</li>
      <li>Drag an empty part of the table to look around. Scroll to zoom.</li>
    </ol>
    <dl>${keys.map(([k, what]) => `<div><dt>${k}</dt><dd>${what}</dd></div>`).join('')}</dl>
    <button class="shut" data-do="close" aria-label="Close">${ICONS.plus}</button>`);
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  const colors = Object.values(COLORS).filter((c) => !c.clear).map((c) => c.hex);
  box.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="--c:${colors[i % colors.length]};--x:${Math.random() * 100}%;--d:${Math.random() * 0.8}s;--r:${Math.random() * 900 - 450}deg"></i>`).join('');
  dialog.after(box);
  // A dialog covers everything else, so the confetti goes inside it.
  requestAnimationFrame(() => dialog.append(box));
  setTimeout(() => box.remove(), 4200);
}

// ---- keyboard -------------------------------------------------------------------

window.addEventListener('keydown', (e) => {
  if (dialog.open) return;
  const k = e.key.toLowerCase();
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
    ...(game.guide ? {} : { b: () => game.setTool('build'), p: () => game.setTool('paint'), x: () => game.setTool('remove') }),
  }[k];
  if (run) { e.preventDefault(); run(); }
});

// ---- keep the page in step with the game -------------------------------------------

function render() {
  const guided = Boolean(game.guide);
  $('mode-free').setAttribute('aria-pressed', !guided);
  $('mode-guide').setAttribute('aria-pressed', guided);
  $('free-dock').hidden = guided;
  $('guide-dock').hidden = !guided;
  $('tools').hidden = guided;
  for (const id of ['undo', 'redo', 'clear']) buttons[id].hidden = guided;
  buttons.undo.disabled = !game.canUndo;
  buttons.redo.disabled = !game.canRedo;
  buttons.turn.disabled = !game.held;
  for (const id of ['build', 'paint', 'remove']) buttons[id].setAttribute('aria-pressed', game.tool === id);
  buttons.sound.setAttribute('aria-pressed', !quiet);
  for (const b of $('colors').children) b.setAttribute('aria-pressed', b.dataset.color === game.color);
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.group === group);
  if (guided) renderGuide(); else renderTray();
}

game.onChange = render;
render();
hint('Click a brick, then click the table to snap it down.');

if (import.meta.env.DEV) window.brickTable = { game, stage, rig };
