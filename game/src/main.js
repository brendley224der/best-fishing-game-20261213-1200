// Entry point: canvas setup, keyboard + mouse input, the frame loop, shot staging.
import { createWorld, updateWorld, startDay, beginCharge, releaseCast, hookFish, sellCreel, buyGear, nextDay, selfTest, say } from './world.js';
import { drawScene, ledgerLayout } from './render.js';
import { applyShot } from './shots.js';
import { GEAR } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
let world = createWorld(seed);

if (params.get('selftest')) {
  const result = selfTest();
  window.__selftest = result;
  console.log(`SELFTEST ${result.passed}/${result.total}`);
  for (const [name, ok] of result.results) console.log(`SELFTEST ${ok ? 'PASS' : 'FAIL'} ${name}`);
}
const shot = params.get('shot');
if (shot) {
  applyShot(world, shot);
  // Freeze the staged moment: render a few frames for ripples/glow, then hold.
  let frames = 0;
  const stage = () => {
    world.t += 1 / 30;
    drawScene(ctx, world);
    if (++frames < 24) requestAnimationFrame(stage);
    else window.__shotReady = true;
  };
  requestAnimationFrame(stage);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    updateWorld(world, dt);
    drawScene(ctx, world);
    status.textContent = `${world.phase}. ${world.message || ''}`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function pressAction() {
  if (world.overlay) return;
  if (world.phase === 'title') startDay(world);
  else if (world.phase === 'idle') beginCharge(world);
  else if (world.phase === 'waiting' || world.phase === 'bite') hookFish(world);
  else if (world.phase === 'reeling') world.reelHeld = true;
  else if (world.phase === 'caught' || world.phase === 'escaped') { world.phase = 'idle'; say(world, 'Cast again — the light is changing.', 2); }
  else if (world.phase === 'dayend') nextDay(world);
}
function releaseAction() {
  if (world.phase === 'charging') releaseCast(world);
  world.reelHeld = false;
}

const keys = new Set();
function updateLean() {
  world.lean = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keys.add(key); updateLean();

  if (key === 'p') { world.paused = !world.paused; return; }
  if (key === 'r' && !world.overlay) { world = createWorld(seed); startDay(world); return; }
  if (key === 'h') { world.overlay = world.overlay === 'help' ? null : 'help'; return; }
  if (key === 'l' || key === 'tab') {
    event.preventDefault();
    if (world.phase !== 'title') world.overlay = world.overlay === 'log' ? null : 'log';
    return;
  }
  if (key === 'escape') { world.overlay = null; return; }

  if (world.overlay === 'log') {
    if (key === 's') sellCreel(world);
    else if (key === '1' || key === '2' || key === '3') buyGear(world, GEAR[Number(key) - 1].id);
    else if (key === 'enter' && world.phase === 'dayend') nextDay(world);
    return;
  }
  if (world.overlay) return;

  if (key === ' ' || key === 'enter') pressAction();
  else if (key === 'q' && (world.phase === 'idle' || world.phase === 'title')) {
    world.baitIndex = (world.baitIndex + 1) % 3;
    say(world, `Bait: ${['Garden Worm', 'Silver Spoon', 'Glow Grub'][world.baitIndex]}`, 1.6);
  } else if ((key === '1' || key === '2' || key === '3') && world.phase === 'idle') {
    world.spotIndex = Number(key) - 1;
    say(world, `Moved to the ${['Reed Shallows', 'Sunken Chapel', 'Moonlit Deep'][world.spotIndex]}.`, 2);
  }
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key); updateLean();
  if (key === ' ') releaseAction();
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) / rect.width * 1280, y: (event.clientY - rect.top) / rect.height * 800 };
}
function inBox(p, box) { return p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h; }

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  if (world.overlay === 'log') {
    const layout = ledgerLayout();
    if (inBox(p, layout.sell)) sellCreel(world);
    else layout.gear.forEach((box, i) => { if (inBox(p, box)) buyGear(world, GEAR[i].id); });
    return;
  }
  if (world.overlay) { world.overlay = null; return; }
  // Spot tabs
  if (p.y >= 14 && p.y <= 78 && p.x >= 648 && world.phase === 'idle') {
    world.spotIndex = Math.min(2, Math.floor((p.x - 648) / 204));
    say(world, `Moved to the ${['Reed Shallows', 'Sunken Chapel', 'Moonlit Deep'][world.spotIndex]}.`, 2);
    return;
  }
  pressAction();
});
window.addEventListener('pointerup', () => releaseAction());
canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  world.aim = Math.max(0, Math.min(1, (p.x - 300) / 900));
});
