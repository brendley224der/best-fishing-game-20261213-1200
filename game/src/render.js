// All drawing: sky and water by time of day, the dock and angler, line and bobber,
// HUD, spot tabs, the catch card, and the ledger log / shop panel.
import { SPOTS, BAITS, GEAR, RARITY_COLORS, clockLabel, timeOfDay } from './config.js';
import { SURFACE_Y, DOCK_X, spotOf, baitOf, creelWorth, dayWorth } from './world.js';
import { drawFish } from './fishart.js';
import { clamp, lerp } from './random.js';

const W = 1280, H = 800;
const SKIES = {
  dawn:  { top: '#3d5a80', mid: '#e8a87c', low: '#f7d9a8', sun: '#ffd9a0', waterTop: '#4a7d8c', waterDeep: '#17384a', hill: '#2c4a5e', hill2: '#1d3547' },
  day:   { top: '#4a90c4', mid: '#8ec8e8', low: '#d8f0f4', sun: '#fff3c4', waterTop: '#3f8ea6', waterDeep: '#14425e', hill: '#3a6b5e', hill2: '#274d46' },
  dusk:  { top: '#2e2a5e', mid: '#b8546e', low: '#f2a65a', sun: '#ffb347', waterTop: '#5a5a8c', waterDeep: '#1a2340', hill: '#33284e', hill2: '#211a38' },
  night: { top: '#0a1226', mid: '#16264a', low: '#2a3d66', sun: '#e8ecf4', waterTop: '#1e3a5c', waterDeep: '#081426', hill: '#12203a', hill2: '#0a1626' },
};

function skyFor(world) { return SKIES[timeOfDay(world.minutes)]; }
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, fill = 'rgba(10,22,38,0.82)') {
  roundRect(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, str, x, y, size = 18, color = '#f4ead2', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(6,14,24,0.55)';
  ctx.fillText(str, x + 1.5, y + 1.5);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawScene(ctx, world) {
  const sky = skyFor(world);
  drawSky(ctx, world, sky);
  drawWater(ctx, world, sky);
  drawAmbientFish(ctx, world);
  drawDockAndAngler(ctx, world);
  drawLineAndBobber(ctx, world);
  drawParticles(ctx, world);
  drawHud(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world);
  if (world.phase === 'caught' && world.lastCatch) drawCatchCard(ctx, world);
  if (world.overlay === 'log') drawLedger(ctx, world);
  if (world.overlay === 'help') drawHelp(ctx, world);
  if (world.paused) { panel(ctx, 490, 350, 300, 90); text(ctx, 'PAUSED — P to resume', 640, 395, 26, '#ffd696', 'center', 800); }
  // Vignette
  const v = ctx.createRadialGradient(640, 400, 420, 640, 400, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,10,20,0.38)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

function drawSky(ctx, world, sky) {
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  g.addColorStop(0, sky.top); g.addColorStop(0.62, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, SURFACE_Y);
  const tod = timeOfDay(world.minutes);
  const sunT = clamp((world.minutes - 360) / 960, 0, 1);
  const sunX = lerp(180, 1100, sunT), sunY = SURFACE_Y - 40 - Math.sin(sunT * Math.PI) * 190;
  if (tod === 'night') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173) % W, sy = (i * 97) % 250;
      ctx.globalAlpha = 0.35 + ((i * 31) % 60) / 100;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#eef1f8';
    ctx.beginPath(); ctx.arc(1050, 92, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(1036, 82, 30, 0, Math.PI * 2); ctx.fill();
  } else {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
    glow.addColorStop(0, 'rgba(255,220,160,0.85)'); glow.addColorStop(1, 'rgba(255,220,160,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sunX, sunY, 150, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  }
  // Clouds
  ctx.fillStyle = tod === 'night' ? 'rgba(30,44,74,0.7)' : 'rgba(255,246,230,0.55)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + world.t * (4 + i)) % 1450) - 90, cy = 52 + (i % 3) * 46;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -12, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Hills and pines
  for (const [base, color, amp, seed] of [[SURFACE_Y, sky.hill, 92, 3], [SURFACE_Y, sky.hill2, 54, 7]]) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, base);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, base - 14 - Math.abs(Math.sin(x * 0.004 * seed + seed)) * amp);
    ctx.lineTo(W, base); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = sky.hill2;
  for (let i = 0; i < 26; i++) {
    const px = 330 + i * 38 + (i % 3) * 9, ph = 34 + (i * 29) % 42;
    ctx.beginPath();
    ctx.moveTo(px, SURFACE_Y - ph); ctx.lineTo(px - 11, SURFACE_Y - 4); ctx.lineTo(px + 11, SURFACE_Y - 4);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, world, sky) {
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  g.addColorStop(0, sky.waterTop); g.addColorStop(0.35, sky.waterDeep); g.addColorStop(1, '#060f1c');
  ctx.fillStyle = g; ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);
  // Light rays under the surface
  ctx.save();
  ctx.globalAlpha = timeOfDay(world.minutes) === 'night' ? 0.05 : 0.13;
  ctx.fillStyle = '#ffe9bb';
  for (let i = 0; i < 5; i++) {
    const rx = 520 + i * 170 + Math.sin(world.t * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE_Y); ctx.lineTo(rx + 54, SURFACE_Y); ctx.lineTo(rx + 150, H); ctx.lineTo(rx + 40, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Sun glitter on the surface
  ctx.strokeStyle = 'rgba(255,230,180,0.5)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const gx = 340 + ((i * 211 + Math.floor(world.t * 14) * 7) % 900);
    const gy = SURFACE_Y + 6 + (i * 37) % 46;
    const len = 12 + (i * 13) % 30;
    ctx.globalAlpha = 0.16 + ((i * 17) % 50) / 130;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + len, gy); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Surface line with a gentle wave
  ctx.strokeStyle = 'rgba(230,246,250,0.85)'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.02 + world.t * 1.7) * 2.4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Lake bed, plants, and spot dressing
  ctx.fillStyle = 'rgba(8,20,30,0.9)';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 60) ctx.lineTo(x, H - 26 - Math.abs(Math.sin(x * 0.006 + 2)) * 42);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  drawSpotDressing(ctx, world);
  for (let i = 0; i < 22; i++) {
    const px = 360 + i * 44, ph = 52 + (i * 41) % 90;
    const sway = Math.sin(world.t * 1.1 + i * 1.7) * 9;
    ctx.strokeStyle = i % 3 ? 'rgba(64,150,110,0.75)' : 'rgba(96,180,130,0.8)';
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, H - 30);
    ctx.quadraticCurveTo(px + sway * 0.4, H - 30 - ph * 0.6, px + sway, H - 30 - ph);
    ctx.stroke();
  }
  // Bubbles
  ctx.strokeStyle = 'rgba(200,235,245,0.55)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) {
    const bx = 420 + (i * 149) % 800;
    const by = H - 60 - ((world.t * (14 + i * 2) + i * 83) % 330);
    ctx.beginPath(); ctx.arc(bx + Math.sin(world.t + i) * 5, by, 2.4 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
}

function drawSpotDressing(ctx, world) {
  const spot = spotOf(world);
  if (spot.id === 'chapel') {
    // Sunken arches and a bell tower under the water
    ctx.fillStyle = 'rgba(74,92,116,0.9)';
    for (const ax of [700, 860, 1020]) {
      ctx.fillRect(ax, 520, 26, 220); ctx.fillRect(ax + 104, 520, 26, 220);
      ctx.beginPath(); ctx.arc(ax + 65, 520, 65, Math.PI, 0); ctx.lineTo(ax + 130, 520); ctx.lineTo(ax, 520); ctx.fill();
    }
    ctx.fillRect(1130, 430, 64, 310);
    ctx.beginPath(); ctx.moveTo(1122, 430); ctx.lineTo(1162, 372); ctx.lineTo(1202, 430); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,201,77,0.9)';
    ctx.beginPath(); ctx.arc(1162, 478, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(1158, 452, 8, 14);
  } else if (spot.id === 'deep') {
    ctx.fillStyle = 'rgba(20,34,58,0.95)';
    for (const [rx, rh] of [[640, 190], [830, 260], [1040, 170], [1180, 300]]) {
      ctx.beginPath();
      ctx.moveTo(rx - 70, H); ctx.lineTo(rx - 24, H - rh); ctx.lineTo(rx + 30, H - rh - 34); ctx.lineTo(rx + 76, H);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(160,255,200,0.8)';
    for (let i = 0; i < 26; i++) {
      ctx.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(world.t * 1.6 + i * 2.1));
      ctx.beginPath(); ctx.arc(480 + (i * 173) % 760, 560 + (i * 67) % 190, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    // Reeds and lily pads in the shallows
    ctx.strokeStyle = 'rgba(74,140,84,0.95)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const px = 380 + i * 30 + (i % 4) * 13, ph = 66 + (i * 37) % 60;
      const sway = Math.sin(world.t * 1.3 + i) * 6;
      ctx.beginPath(); ctx.moveTo(px, SURFACE_Y + 34);
      ctx.quadraticCurveTo(px + sway * 0.5, SURFACE_Y - ph * 0.5, px + sway, SURFACE_Y - ph);
      ctx.stroke();
      if (i % 4 === 0) { ctx.fillStyle = '#7a5a34'; ctx.fillRect(px + sway - 4, SURFACE_Y - ph - 22, 8, 26); }
    }
    ctx.fillStyle = 'rgba(66,150,96,0.92)';
    for (const [lx, ly, r] of [[820, 10, 42], [930, 22, 34], [1080, 8, 48], [700, 26, 28]]) {
      ctx.beginPath(); ctx.ellipse(lx, SURFACE_Y + ly, r, r * 0.3, 0, 0.25, Math.PI * 2 - 0.25); ctx.fill();
    }
    ctx.fillStyle = '#f2b8c6';
    ctx.beginPath(); ctx.arc(1080, SURFACE_Y - 2, 9, 0, Math.PI * 2); ctx.fill();
  }
}

function drawAmbientFish(ctx, world) {
  for (const f of world.ambient) {
    drawFish(ctx, f.species, f.x, f.y, f.size, f.dir, world.t * 3 + f.phase, 0.88);
  }
}

export function rodTip(world) {
  const bend = world.phase === 'reeling' && world.hooked ? world.hooked.tension / 100 * 54
    : world.phase === 'charging' ? -world.power * 26 : 8;
  return { x: DOCK_X + 148, y: SURFACE_Y - 168 + bend };
}

function drawDockAndAngler(ctx, world) {
  // Shore and dock
  ctx.fillStyle = '#24382e';
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, SURFACE_Y - 6);
  ctx.quadraticCurveTo(150, SURFACE_Y - 22, 330, SURFACE_Y + 4);
  ctx.lineTo(330, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e4a3a';
  ctx.beginPath(); ctx.moveTo(0, SURFACE_Y - 8);
  ctx.quadraticCurveTo(160, SURFACE_Y - 30, 336, SURFACE_Y + 2);
  ctx.lineTo(336, SURFACE_Y + 18); ctx.quadraticCurveTo(160, SURFACE_Y - 8, 0, SURFACE_Y + 12);
  ctx.closePath(); ctx.fill();
  // Pines on the shore
  for (const [px, ph] of [[52, 150], [108, 196], [292, 118]]) {
    ctx.fillStyle = '#1c3026';
    for (let tier = 0; tier < 3; tier++) {
      const tw = 46 - tier * 11, ty = SURFACE_Y - 14 - tier * ph * 0.26;
      ctx.beginPath();
      ctx.moveTo(px, ty - ph * 0.42); ctx.lineTo(px - tw / 2, ty); ctx.lineTo(px + tw / 2, ty);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#4a3421'; ctx.fillRect(px - 4, SURFACE_Y - 16, 8, 18);
  }
  // Dock planks and posts
  ctx.fillStyle = '#6e4f30';
  ctx.fillRect(120, SURFACE_Y - 12, 238, 13);
  ctx.strokeStyle = 'rgba(40,26,14,0.65)'; ctx.lineWidth = 2;
  for (let x = 132; x < 358; x += 26) { ctx.beginPath(); ctx.moveTo(x, SURFACE_Y - 12); ctx.lineTo(x, SURFACE_Y + 1); ctx.stroke(); }
  ctx.fillStyle = '#543c24';
  for (const px of [150, 250, 338]) ctx.fillRect(px, SURFACE_Y, 13, 96);
  // Lantern post
  ctx.fillStyle = '#3d2c1c'; ctx.fillRect(330, SURFACE_Y - 92, 7, 82);
  const lampGlow = ctx.createRadialGradient(334, SURFACE_Y - 100, 2, 334, SURFACE_Y - 100, 62);
  lampGlow.addColorStop(0, 'rgba(255,205,120,0.85)'); lampGlow.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = lampGlow; ctx.beginPath(); ctx.arc(334, SURFACE_Y - 100, 62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd696'; roundRect(ctx, 324, SURFACE_Y - 114, 20, 26, 5); ctx.fill();
  ctx.strokeStyle = '#3d2c1c'; ctx.lineWidth = 2.4; ctx.stroke();
  // Creel basket with today's count
  ctx.fillStyle = '#8a6538';
  ctx.beginPath(); ctx.moveTo(150, SURFACE_Y - 12); ctx.lineTo(158, SURFACE_Y - 44); ctx.lineTo(202, SURFACE_Y - 44); ctx.lineTo(210, SURFACE_Y - 12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(52,36,18,0.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(154 + i * 3, SURFACE_Y - 22 - i * 8); ctx.lineTo(206 - i * 3, SURFACE_Y - 22 - i * 8); ctx.stroke(); }
  if (world.creel.length) {
    const top = world.creel[world.creel.length - 1];
    drawFish(ctx, top.species, 180, SURFACE_Y - 48, 58, 1, world.t * 5);
  }
  drawAngler(ctx, world);
}

function drawAngler(ctx, world) {
  const x = DOCK_X, feetY = SURFACE_Y - 12;
  const lean = world.lean * 7 + (world.phase === 'charging' ? -world.power * 9 : 0);
  ctx.save(); ctx.translate(x, feetY); ctx.rotate(lean * 0.004);
  // Legs and boots
  ctx.strokeStyle = '#33415c'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -62); ctx.lineTo(-12, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -62); ctx.lineTo(20, -6); ctx.stroke();
  ctx.fillStyle = '#2a2018';
  ctx.fillRect(-24, -10, 24, 9); ctx.fillRect(10, -10, 26, 9);
  // Coat
  const coat = ctx.createLinearGradient(0, -140, 0, -52);
  coat.addColorStop(0, '#b8543e'); coat.addColorStop(1, '#8c3b2a');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-20, -52); ctx.quadraticCurveTo(-26, -118, -12, -138);
  ctx.lineTo(18, -138); ctx.quadraticCurveTo(28, -104, 22, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2d8a8'; ctx.fillRect(-3, -136, 7, 76);       // shirt placket
  ctx.fillStyle = '#5a4632'; ctx.fillRect(-21, -66, 44, 8);       // belt
  // Head, beard, hat
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(4, -154, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a2018'; ctx.beginPath(); ctx.arc(13, -157, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6e5a48';
  ctx.beginPath(); ctx.arc(10, -142, 12, 0.2, Math.PI * 0.95); ctx.fill();
  ctx.fillStyle = '#2e4a3a';
  ctx.beginPath(); ctx.ellipse(4, -166, 30, 7, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -168, 17, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffd696'; ctx.fillRect(-13, -172, 34, 5);
  // Arms to the rod grip
  const gripX = 52, gripY = -118;
  ctx.strokeStyle = '#a34a34'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(14, -128); ctx.quadraticCurveTo(38, -112, gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -122); ctx.quadraticCurveTo(30, -98, gripX - 8, gripY + 12); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(gripX, gripY, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 8, gripY + 12, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Rod, bent by the fight
  const tip = rodTip(world);
  const grip = { x: x + 52, y: feetY - 118 };
  ctx.strokeStyle = '#4a3421'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 34, feetY - 104); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = world.gear.rod >= 2 ? '#c9a86a' : '#7a5a38'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, Math.min(grip.y, tip.y) - 26, tip.x, tip.y);
  ctx.stroke();
  // Reel
  ctx.fillStyle = '#c9ced6';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 14, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a6472'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 14, 4.5, 0, Math.PI * 2); ctx.stroke();
}

function drawLineAndBobber(ctx, world) {
  const tip = rodTip(world);
  const phase = world.phase;
  if (phase === 'idle' || phase === 'charging' || phase === 'title') {
    // Lure dangling from the tip, power arc while charging
    const lx = tip.x + Math.sin(world.t * 1.8) * 7, ly = tip.y + 58;
    ctx.strokeStyle = 'rgba(240,248,250,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.fillStyle = baitOf(world).color;
    ctx.beginPath(); ctx.arc(lx, ly + 5, 6, 0, Math.PI * 2); ctx.fill();
    if (phase === 'charging') {
      const reach = 430 + world.gear.rod * 90;
      const tx = 400 + world.power * reach;
      ctx.strokeStyle = 'rgba(255,214,150,0.75)'; ctx.setLineDash([7, 8]); ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + tx) / 2, tip.y - 190 - world.power * 90, tx, SURFACE_Y);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#ffd696'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(tx, SURFACE_Y, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
    }
    return;
  }
  if (phase === 'flying' || phase === 'waiting' || phase === 'bite') {
    const b = world.bobber;
    ctx.strokeStyle = 'rgba(240,248,250,0.9)'; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) - 34, b.x, b.y - b.dip);
    ctx.stroke();
    if (phase !== 'flying') {
      // Line down to the bait, with the bait's glow
      ctx.strokeStyle = 'rgba(220,240,246,0.55)';
      ctx.beginPath(); ctx.moveTo(b.x, b.y - b.dip); ctx.lineTo(b.x + 4, b.y + 92); ctx.stroke();
      ctx.fillStyle = baitOf(world).color;
      ctx.beginPath(); ctx.arc(b.x + 4, b.y + 98, 6.5, 0, Math.PI * 2); ctx.fill();
      if (baitOf(world).id === 'glow') {
        const glow = ctx.createRadialGradient(b.x + 4, b.y + 98, 2, b.x + 4, b.y + 98, 44);
        glow.addColorStop(0, 'rgba(174,242,200,0.55)'); glow.addColorStop(1, 'rgba(174,242,200,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(b.x + 4, b.y + 98, 44, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Bobber: red over white
    const by = b.y - b.dip + (phase === 'waiting' ? Math.sin(world.t * 2.2) * 2.5 : 0);
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath(); ctx.arc(b.x, by, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.arc(b.x, by, 11, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,44,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(b.x, by, 11, 0, Math.PI * 2); ctx.stroke();
    if (phase === 'bite') {
      const pulse = 1 + Math.sin(world.t * 16) * 0.16;
      ctx.save(); ctx.translate(b.x, by - 62); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2, r = i % 2 ? 30 : 44;
        const px = Math.cos(a) * r, py = Math.sin(a) * r * 0.82;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8c5a10'; ctx.lineWidth = 2.6; ctx.stroke();
      text(ctx, '!', 0, 2, 44, '#5e3c08', 'center', 900);
      ctx.restore();
      text(ctx, 'BITE!  SPACE!', b.x, by - 128, 30, '#ffd94d', 'center', 900);
    }
    return;
  }
  if (phase === 'reeling' && world.hooked) {
    const h = world.hooked;
    const leapY = h.leap > 0 ? Math.sin(h.leap * Math.PI) * 74 : 0;
    const fx = h.x, fy = h.leap > 0 ? SURFACE_Y - leapY : h.y;
    // Taut line, colour by tension
    ctx.strokeStyle = h.tension > 88 ? '#ff6a55' : h.tension < 16 ? 'rgba(200,220,230,0.5)' : 'rgba(245,250,252,0.95)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    const sag = h.tension < 30 ? 46 : 8;
    ctx.quadraticCurveTo((tip.x + fx) / 2, (tip.y + fy) / 2 + sag, fx + 30, fy - 6);
    ctx.stroke();
    const size = 92 + h.kg * 13;
    const dir = h.surge < 0 ? -1 : 1;
    drawFish(ctx, h.species, fx, fy, size, dir, world.t * 7, 1);
    if (h.leap > 0) {
      ctx.strokeStyle = 'rgba(230,248,252,0.8)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(fx, SURFACE_Y + 4, 58, 12, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // Surge telegraph
    if (h.surge !== 0) {
      const ax = fx, ay = Math.min(fy, SURFACE_Y) - 86;
      text(ctx, h.surge < 0 ? '◀◀ IT RUNS LEFT — lean D' : 'IT RUNS RIGHT — lean A ▶▶', ax, ay, 21, '#ffd696', 'center', 800);
    }
  }
  if (phase === 'caught' && world.lastCatch) {
    const f = world.lastCatch;
    const bob = Math.sin(world.t * 3.2) * 8;
    ctx.strokeStyle = 'rgba(245,250,252,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 90, tip.y + 60, DOCK_X + 196, SURFACE_Y - 128 + bob);
    ctx.stroke();
    drawFish(ctx, f.species, DOCK_X + 196, SURFACE_Y - 108 + bob, 104 + f.kg * 11, 1, world.t * 6);
  }
}

function drawParticles(ctx, world) {
  ctx.fillStyle = 'rgba(226,246,252,0.92)';
  for (const p of world.particles) {
    ctx.globalAlpha = clamp(p.life * 1.6, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(226,246,252,${clamp(r.life, 0, 1) * 0.65})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y + 3, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawHud(ctx, world) {
  // Top bar: day, clock, coins, quota, catch count
  panel(ctx, 16, 14, 612, 64);
  text(ctx, `DAY ${world.day}`, 36, 46, 27, '#ffd696', 'left', 900);
  text(ctx, clockLabel(world.minutes), 150, 46, 27, '#ffffff', 'left', 800);
  text(ctx, timeOfDay(world.minutes).toUpperCase(), 248, 46, 16, '#bcd6e8', 'left', 700);
  // Day progress
  roundRect(ctx, 36, 64, 250, 7, 3); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  roundRect(ctx, 36, 64, 250 * clamp((world.minutes - 360) / 960, 0, 1), 7, 3);
  ctx.fillStyle = '#ffb347'; ctx.fill();
  text(ctx, `◉ ${world.coins}`, 410, 38, 24, '#ffd94d', 'left', 900);
  text(ctx, `quota ${world.quota}`, 410, 62, 15, '#bcd6e8', 'left', 600);
  text(ctx, `🐟 ${world.caughtCount} caught`, 512, 38, 20, '#ffffff', 'left', 800);
  text(ctx, `creel ${creelWorth(world)}c`, 512, 62, 15, '#bcd6e8', 'left', 600);

  // Spot tabs (click or 1/2/3)
  SPOTS.forEach((spot, i) => {
    const x = 648 + i * 204, active = i === world.spotIndex;
    panel(ctx, x, 14, 194, 64, active ? 'rgba(122,74,30,0.92)' : 'rgba(10,22,38,0.78)');
    text(ctx, `${i + 1}  ${spot.name}`, x + 97, 36, 18, active ? '#ffe9bb' : '#d8e6f0', 'center', 800);
    text(ctx, `${spot.depth} · ${spot.note}`, x + 97, 59, 12.5, active ? '#ffd696' : '#93aec4', 'center', 600);
  });

  // Bait + gear strip, bottom left
  panel(ctx, 16, 716, 560, 68);
  const bait = baitOf(world);
  ctx.fillStyle = bait.color;
  ctx.beginPath(); ctx.arc(44, 742, 10, 0, Math.PI * 2); ctx.fill();
  text(ctx, `Q bait: ${bait.name}`, 64, 742, 19, '#ffffff', 'left', 800);
  text(ctx, bait.note, 64, 766, 14, '#bcd6e8', 'left', 600);
  text(ctx, `rod ${'●'.repeat(world.gear.rod + 1)}${'○'.repeat(2 - world.gear.rod)}  line ${'●'.repeat(world.gear.line + 1)}${'○'.repeat(2 - world.gear.line)}  box ${'●'.repeat(world.gear.box + 1)}${'○'.repeat(2 - world.gear.box)}`, 330, 742, 16, '#ffd696', 'left', 700);
  text(ctx, 'L ledger & shop · H help · P pause', 330, 766, 14, '#bcd6e8', 'left', 600);

  // Context prompt, bottom right
  const prompt = promptFor(world);
  if (prompt) {
    panel(ctx, 596, 716, 668, 68, 'rgba(24,44,34,0.88)');
    text(ctx, prompt, 930, 750, 21, '#eaffea', 'center', 800);
  }

  // Message banner
  if (world.messageTimer > 0 && world.message && world.phase !== 'title') {
    ctx.globalAlpha = clamp(world.messageTimer, 0, 1);
    panel(ctx, 290, 92, 700, 46, 'rgba(10,22,38,0.78)');
    text(ctx, world.message, 640, 115, 19, '#ffe9bb', 'center', 700);
    ctx.globalAlpha = 1;
  }

  if (world.phase === 'charging') drawPowerMeter(ctx, world);
  if (world.phase === 'reeling' && world.hooked) drawTensionMeter(ctx, world);
}

function promptFor(world) {
  if (world.overlay === 'log') return 'S sell creel · 1/2/3 buy gear · L or Esc back to the water';
  if (world.overlay === 'help') return 'Esc or H to return';
  switch (world.phase) {
    case 'title': return 'ENTER or click — start the day';
    case 'idle': return 'HOLD mouse / SPACE to charge · release to cast';
    case 'charging': return 'Release to cast — farther water, bigger fish';
    case 'flying': return '…';
    case 'waiting': return 'Watch the bobber. Nibbles lie — strike on the plunge';
    case 'bite': return 'BITE! SPACE or click NOW!';
    case 'reeling': return 'HOLD to reel · release in the red · A/D lean against its run';
    case 'caught': return 'ENTER / click — keep fishing · L to sell';
    case 'escaped': return 'ENTER / click — cast again';
    case 'dayend': return 'Sell up (S), then ENTER to sleep';
    default: return '';
  }
}

function drawPowerMeter(ctx, world) {
  panel(ctx, 440, 612, 400, 76);
  text(ctx, 'CAST POWER', 640, 632, 16, '#ffd696', 'center', 800);
  roundRect(ctx, 466, 648, 348, 20, 9); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  const grad = ctx.createLinearGradient(466, 0, 814, 0);
  grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.65, '#ffd94d'); grad.addColorStop(1, '#ff7a55');
  roundRect(ctx, 466, 648, 348 * world.power, 20, 9); ctx.fillStyle = grad; ctx.fill();
  text(ctx, `${Math.round(12 + world.power * 26)} m`, 640, 658, 16, '#10202e', 'center', 900);
}

function drawTensionMeter(ctx, world) {
  const h = world.hooked;
  const greenLo = 34 - world.gear.line * 5, greenHi = 76 + world.gear.line * 5;
  panel(ctx, 340, 596, 600, 104);
  text(ctx, `${h.species.name} · ${h.kg.toFixed(1)} kg · worth ${h.value}c`, 640, 618, 20, RARITY_COLORS[h.species.rarity], 'center', 900);
  const x = 372, w = 536, y = 640;
  roundRect(ctx, x, y, w, 22, 10); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  roundRect(ctx, x + w * greenLo / 100, y, w * (greenHi - greenLo) / 100, 22, 8);
  ctx.fillStyle = 'rgba(96,200,110,0.75)'; ctx.fill();
  roundRect(ctx, x + w * 0.9, y, w * 0.1, 22, 8); ctx.fillStyle = 'rgba(255,80,60,0.8)'; ctx.fill();
  const nx = x + w * h.tension / 100;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(nx, y - 7); ctx.lineTo(nx - 8, y - 19); ctx.lineTo(nx + 8, y - 19); ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2, y - 4, 4, 30);
  text(ctx, 'SLACK', x + 26, y + 11, 12, '#bcd6e8', 'center', 800);
  text(ctx, 'GREEN = REEL', x + w / 2, y + 11, 13, '#0e2a16', 'center', 900);
  text(ctx, 'SNAP!', x + w - 28, y + 11, 12, '#ffffff', 'center', 900);
  // Distance + stamina
  text(ctx, `distance ${Math.max(0, Math.round(h.distance))} m`, x + 4, 684, 15, '#bcd6e8', 'left', 700);
  roundRect(ctx, x + 130, 676, 180, 12, 6); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  roundRect(ctx, x + 130, 676, 180 * clamp(1 - h.distance / 95, 0, 1), 12, 6); ctx.fillStyle = '#6fc3ff'; ctx.fill();
  text(ctx, 'its strength', x + 330, 684, 15, '#bcd6e8', 'left', 700);
  roundRect(ctx, x + 428, 676, 108, 12, 6); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
  roundRect(ctx, x + 428, 676, 108 * clamp(h.stamina / h.maxStamina, 0, 1), 12, 6); ctx.fillStyle = '#ffb347'; ctx.fill();
}

function drawTitle(ctx, world) {
  panel(ctx, 330, 128, 620, 300, 'rgba(8,18,34,0.72)');
  text(ctx, 'DUSKLINE LEDGER', 640, 196, 58, '#ffd696', 'center', 900);
  text(ctx, 'one lake · three spots · twelve fish · a quota by nightfall', 640, 240, 19, '#d8e6f0', 'center', 600);
  text(ctx, 'Hold to cast far. Strike when the bobber plunges.', 640, 292, 20, '#ffffff', 'center', 700);
  text(ctx, 'Reel in the green, lean against the run,', 640, 324, 20, '#ffffff', 'center', 700);
  text(ctx, 'then sell the creel and upgrade your gear.', 640, 356, 20, '#ffffff', 'center', 700);
  const pulse = 0.75 + Math.sin(world.t * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, '▶  ENTER or click to start Day 1', 640, 402, 24, '#ffd94d', 'center', 900);
  ctx.globalAlpha = 1;
}

function drawCatchCard(ctx, world) {
  const f = world.lastCatch;
  panel(ctx, 742, 150, 470, 252, 'rgba(10,26,30,0.9)');
  text(ctx, 'CAUGHT!', 977, 186, 30, '#7fd08a', 'center', 900);
  drawFish(ctx, f.species, 977, 254, 158, 1, world.t * 4);
  text(ctx, f.species.name, 977, 312, 30, RARITY_COLORS[f.species.rarity], 'center', 900);
  text(ctx, `${f.species.rarity.toUpperCase()} · ${f.kg.toFixed(1)} kg · ${f.value} coins`, 977, 346, 19, '#ffffff', 'center', 700);
  text(ctx, `catch #${world.caughtCount} today · creel worth ${creelWorth(world)}c`, 977, 376, 16, '#bcd6e8', 'center', 600);
}

export function ledgerLayout() {
  return {
    sell: { x: 884, y: 596, w: 300, h: 52 },
    gear: [0, 1, 2].map(i => ({ x: 884, y: 300 + i * 92, w: 300, h: 80 })),
    close: { x: 1096, y: 128, w: 52, h: 44 },
  };
}

function drawLedger(ctx, world) {
  ctx.fillStyle = 'rgba(4,10,20,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 96, 104, 1088, 592, 'rgba(16,28,44,0.96)');
  text(ctx, `📒 THE LEDGER — Day ${world.day}`, 136, 146, 32, '#ffd696', 'left', 900);
  text(ctx, `today's worth ${dayWorth(world)}c · quota ${world.quota}c · purse ${world.coins}c`, 1144, 146, 19, '#ffffff', 'right', 800);
  ctx.strokeStyle = 'rgba(255,214,150,0.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(136, 176); ctx.lineTo(1144, 176); ctx.stroke();

  // Catch log (left)
  text(ctx, 'CATCH LOG', 136, 204, 18, '#ffd696', 'left', 900);
  const todays = world.ledger.filter(f => f.day === world.day);
  if (!todays.length) text(ctx, 'Nothing caught yet today. The lake is waiting.', 136, 244, 17, '#bcd6e8', 'left', 600);
  todays.slice(-11).forEach((f, i) => {
    const y = 238 + i * 38;
    drawFish(ctx, f.species, 176, y, 62, 1, i * 1.3);
    text(ctx, f.species.name, 222, y, 18, RARITY_COLORS[f.species.rarity], 'left', 800);
    text(ctx, `${f.kg.toFixed(1)} kg`, 470, y, 16, '#ffffff', 'right', 700);
    text(ctx, `${f.spot} · ${clockLabel(f.at)}`, 492, y, 14, '#93aec4', 'left', 600);
    text(ctx, f.sold ? `${f.value}c ✓ sold` : `${f.value}c in creel`, 800, y, 16, f.sold ? '#7fd08a' : '#ffd94d', 'right', 800);
  });
  const totalY = 238 + Math.min(todays.length, 11) * 38 + 16;
  text(ctx, `caught ${world.caughtCount} · escaped ${world.escapedCount} · best ${world.bestKg.toFixed(1)} kg`, 136, Math.min(totalY, 660), 16, '#bcd6e8', 'left', 700);

  // Shop (right)
  text(ctx, 'TACKLE SHOP', 884, 204, 18, '#ffd696', 'left', 900);
  text(ctx, 'keys 1 · 2 · 3 or click', 1168, 204, 14, '#93aec4', 'right', 600);
  const layout = ledgerLayout();
  GEAR.forEach((gear, i) => {
    const box = layout.gear[i], level = world.gear[gear.id];
    const maxed = level >= 2, cost = maxed ? null : gear.costs[level];
    panel(ctx, box.x, box.y, box.w, box.h, !maxed && world.coins >= cost ? 'rgba(40,66,44,0.95)' : 'rgba(24,36,54,0.95)');
    text(ctx, `${i + 1}  ${maxed ? gear.levels[2] : gear.levels[level + 1]}`, box.x + 18, box.y + 24, 19, '#ffffff', 'left', 900);
    text(ctx, gear.note, box.x + 18, box.y + 50, 13.5, '#bcd6e8', 'left', 600);
    text(ctx, maxed ? 'OWNED ★' : `${cost}c`, box.x + box.w - 16, box.y + 24, 19, maxed ? '#7fd08a' : world.coins >= cost ? '#ffd94d' : '#ff9a8a', 'right', 900);
    text(ctx, `now: ${gear.levels[level]}`, box.x + box.w - 16, box.y + 50, 12.5, '#93aec4', 'right', 600);
  });
  const sell = layout.sell;
  panel(ctx, sell.x, sell.y, sell.w, sell.h, creelWorth(world) ? 'rgba(122,84,24,0.96)' : 'rgba(24,36,54,0.95)');
  text(ctx, `S — SELL CREEL  (${creelWorth(world)}c)`, sell.x + sell.w / 2, sell.y + 26, 20, '#ffe9bb', 'center', 900);
  text(ctx, world.phase === 'dayend' ? 'ENTER — sleep, start the next day' : 'L / Esc — back to fishing', 640, 716 - 44, 16, '#93aec4', 'center', 700);
}

function drawHelp(ctx, world) {
  ctx.fillStyle = 'rgba(4,10,20,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 120, 700, 540, 'rgba(16,28,44,0.96)');
  text(ctx, 'HOW TO FISH', 640, 168, 34, '#ffd696', 'center', 900);
  const lines = [
    ['CAST', 'Hold mouse or SPACE, release to cast. Farther = bigger, rarer fish.'],
    ['SPOTS', 'Keys 1/2/3 or click tabs: shallows, sunken chapel, moonlit deep.'],
    ['BAIT', 'Q cycles worm / silver spoon / glow grub. Match the fish & hour.'],
    ['STRIKE', 'Nibbles are lies. When the bobber plunges and ! shows, SPACE fast.'],
    ['REEL', 'Hold to reel, keep tension in the GREEN. Red snaps, slack frees it.'],
    ['LEAN', 'Fish telegraph runs ◀ ▶ — lean A/D against the run to shed tension.'],
    ['LEDGER', 'L opens the catch log & shop. S sells the creel; 1/2/3 buy gear.'],
    ['DAY', '06:00–22:00. Dawn, day, dusk and night each bring different fish.'],
    ['GOAL', 'Meet the coin quota, upgrade rod/line/box, chase the Old Bell Sturgeon.'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 222 + i * 46;
    text(ctx, head, 340, y, 18, '#ffd94d', 'left', 900);
    text(ctx, body, 470, y, 16.5, '#eef4f8', 'left', 600);
  });
  text(ctx, 'H or Esc to return · P pause · R restart run', 640, 626, 16, '#93aec4', 'center', 700);
}
