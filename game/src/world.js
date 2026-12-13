// Game state and rules: casting, bites, the tension reel, the creel, the shop, the day.
import { SPECIES, SPOTS, BAITS, GEAR, DAY_START, DAY_END, timeOfDay } from './config.js';
import { makeRandom, clamp } from './random.js';
import { sfx } from './audio.js';

export const SURFACE_Y = 348;
export const DOCK_X = 232;

export function createWorld(seed = 20261213) {
  const rng = makeRandom(seed);
  const world = {
    rng, seed, t: 0,
    phase: 'title',           // title | idle | charging | flying | waiting | bite | reeling | caught | escaped | dayend
    overlay: null,            // null | 'log' | 'help'
    paused: false,
    day: 1, minutes: DAY_START + 30, quota: 90,
    coins: 25, caughtCount: 0, casts: 0, escapedCount: 0,
    creel: [],                // fish caught today, not yet sold
    ledger: [],               // every catch this run, for the log
    bestKg: 0, earnedTotal: 0,
    spotIndex: 0, baitIndex: 0,
    gear: { rod: 0, line: 0, box: 0 },
    power: 0, powerDir: 1, aim: 0.55,
    bobber: { x: 420, y: SURFACE_Y, vx: 0, vy: 0, dip: 0 },
    castDistance: 0,
    waitTimer: 0, nibbleTimer: 0, biteWindow: 0, nibbles: 0,
    hooked: null,             // { species, kg, value, stamina, distance, tension, strain, slack, surge, surgeTimer, x, y, leap }
    lastCatch: null, message: '', messageTimer: 0,
    particles: [], ripples: [], ambient: [],
    reelHeld: false, lean: 0, reelClick: 0,
    shot: null,
  };
  seedAmbientFish(world);
  return world;
}

export function spotOf(world) { return SPOTS[world.spotIndex]; }
export function baitOf(world) { return BAITS[world.baitIndex]; }
export function creelWorth(world) { return world.creel.reduce((sum, f) => sum + f.value, 0); }
export function dayWorth(world) { return creelWorth(world) + world.ledger.filter(f => f.day === world.day && f.sold).reduce((s, f) => s + f.value, 0); }

function seedAmbientFish(world) {
  world.ambient = [];
  for (let i = 0; i < 9; i++) {
    const species = world.rng.pick(SPECIES);
    world.ambient.push({
      species, x: world.rng.range(380, 1220), y: world.rng.range(SURFACE_Y + 70, 700),
      dir: world.rng.chance(0.5) ? 1 : -1, speed: world.rng.range(9, 30),
      size: world.rng.range(34, 74), phase: world.rng.range(0, 6.28),
    });
  }
}

export function say(world, text, seconds = 2.6) { world.message = text; world.messageTimer = seconds; }

export function startDay(world) {
  world.phase = 'idle'; world.overlay = null;
  say(world, `Day ${world.day}: earn ${world.quota} coins before 22:00. Hold to cast.`, 4);
}

export function beginCharge(world) {
  if (world.phase !== 'idle' || world.overlay) return;
  world.phase = 'charging'; world.power = 0; world.powerDir = 1;
}

export function releaseCast(world) {
  if (world.phase !== 'charging') return;
  const reach = 430 + world.gear.rod * 90;
  const targetX = 400 + world.power * reach;
  world.castDistance = Math.round((targetX - DOCK_X) / 18);
  world.bobber = { x: 300, y: SURFACE_Y - 120, vx: (targetX - 300) / 0.85, vy: -330 - world.power * 130, dip: 0 };
  world.phase = 'flying'; world.casts++;
  sfx.cast();
}

function pickSpecies(world) {
  const spot = spotOf(world), bait = baitOf(world), tod = timeOfDay(world.minutes);
  const farBonus = clamp((world.bobber.x - 650) / 550, 0, 1);
  const weighted = [];
  for (const sp of SPECIES) {
    let w = sp.rarity === 'common' ? 30 : sp.rarity === 'uncommon' ? 17 : sp.rarity === 'rare' ? 7 : 1.6;
    if (sp.spots.includes(spot.id)) w *= 2.6; else w *= 0.25;
    if (sp.times.includes(tod)) w *= 2.2; else w *= 0.3;
    if (sp.bait === bait.id) w *= 2.4;
    if (sp.rarity === 'rare' || sp.rarity === 'legendary') w *= 0.55 + farBonus * 1.5;
    weighted.push([sp, w]);
  }
  let total = weighted.reduce((s, [, w]) => s + w, 0);
  let roll = world.rng.next() * total;
  for (const [sp, w] of weighted) { roll -= w; if (roll <= 0) return sp; }
  return weighted[0][0];
}

export function rollCatch(world, species) {
  const spot = spotOf(world);
  const t = Math.pow(world.rng.next(), 1.6);           // big ones are rare
  const kg = Math.round((species.kg[0] + t * (species.kg[1] - species.kg[0])) * spot.size * 10) / 10;
  const priceBonus = 1 + world.gear.box * 0.12;
  const value = Math.max(2, Math.round(species.coins * (0.42 + 0.62 * kg / species.kg[1]) * priceBonus));
  return { species, kg, value, day: world.day, sold: false, spot: spot.name, at: Math.floor(world.minutes) };
}

function scheduleBite(world) {
  const spot = spotOf(world);
  const baitSpeed = baitOf(world).id === 'worm' ? 0.85 : 1;
  world.waitTimer = world.rng.range(2.2, 5.2) * spot.bite * baitSpeed * (1 - world.gear.box * 0.1);
  world.nibbleTimer = world.rng.range(0.8, 1.6);
  world.nibbles = 0;
}

export function hookFish(world) {
  if (world.phase === 'bite') {
    const species = pickSpecies(world);
    const caught = rollCatch(world, species);
    world.hooked = {
      ...caught, stamina: 55 + species.fight * 45, maxStamina: 55 + species.fight * 45,
      distance: clamp((world.bobber.x - DOCK_X) / 9, 26, 95), tension: 42,
      strain: 0, slack: 0, surge: 0, surgeTimer: world.rng.range(1.2, 2.2),
      x: world.bobber.x, y: SURFACE_Y + 90, leap: 0, dir: 1,
    };
    world.phase = 'reeling';
    say(world, 'Hooked! Hold to reel — keep tension in the green. A/D leans against its run.', 3.4);
    sfx.hook(); splash(world, world.bobber.x, SURFACE_Y, 26);
  } else if (world.phase === 'waiting') {
    world.phase = 'idle';
    say(world, 'Too soon — you lifted the bait away. Cast again.', 2.2);
  }
}

export function splash(world, x, y, count = 16) {
  for (let i = 0; i < count; i++) {
    world.particles.push({
      x, y, vx: world.rng.range(-90, 90), vy: world.rng.range(-190, -40),
      life: world.rng.range(0.35, 0.8), size: world.rng.range(1.6, 4.2),
    });
  }
  world.ripples.push({ x, y, r: 6, life: 1 });
}

function landCatch(world) {
  const fish = world.hooked;
  world.lastCatch = fish;
  world.creel.push(fish); world.ledger.push(fish);
  world.caughtCount++; world.bestKg = Math.max(world.bestKg, fish.kg);
  world.phase = 'caught'; world.hooked = null;
  splash(world, DOCK_X + 130, SURFACE_Y, 34);
  sfx.splash(); sfx.caught(fish.species.rarity === 'rare' || fish.species.rarity === 'legendary');
}

function loseFish(world, why) {
  world.phase = 'escaped'; world.escapedCount++;
  say(world, why, 3);
  world.hooked = null;
  if (why.includes('snapped')) sfx.snap(); else sfx.splash();
}

export function sellCreel(world) {
  const worth = creelWorth(world);
  if (!worth) { say(world, 'The creel is empty — nothing to sell yet.', 2); return 0; }
  for (const f of world.creel) f.sold = true;
  world.creel = []; world.coins += worth; world.earnedTotal += worth;
  say(world, `Sold the day's catch for ${worth} coins.`, 2.6);
  sfx.coin();
  return worth;
}

export function buyGear(world, gearId) {
  const gear = GEAR.find(g => g.id === gearId);
  const level = world.gear[gearId];
  if (level >= 2) { say(world, `${gear.levels[2]} is already yours — the best there is.`, 2); return false; }
  const cost = gear.costs[level];
  if (world.coins < cost) { say(world, `${gear.levels[level + 1]} costs ${cost} coins. Sell fish first (S).`, 2.4); return false; }
  world.coins -= cost; world.gear[gearId]++;
  say(world, `Bought the ${gear.levels[level + 1]}. ${gear.note}.`, 2.8);
  sfx.buy();
  return true;
}

export function nextDay(world) {
  sellCreel(world);
  world.day++; world.minutes = DAY_START + 30;
  world.quota = Math.round(world.quota * 1.45);
  world.phase = 'idle'; world.overlay = null;
  seedAmbientFish(world);
  say(world, `Day ${world.day}. The ledger asks ${world.quota} coins today.`, 4);
}

export function updateWorld(world, dt) {
  world.t += dt;
  if (world.messageTimer > 0) world.messageTimer -= dt;
  for (const p of world.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  world.particles = world.particles.filter(p => p.life > 0 && p.y < SURFACE_Y + 26);
  for (const r of world.ripples) { r.r += 46 * dt; r.life -= dt * 0.55; }
  world.ripples = world.ripples.filter(r => r.life > 0);
  for (const f of world.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(world.t * 0.9 + f.phase) * 7 * dt;
    if (f.x > 1260) f.dir = -1;
    if (f.x < 360) f.dir = 1;
  }
  if (world.phase === 'title' || world.phase === 'dayend' || world.overlay || world.paused) return;

  // The day clock: roughly one game minute per real second while you fish.
  world.minutes += dt * 1.05;
  if (world.minutes >= DAY_END && world.phase !== 'reeling') {
    world.phase = 'dayend'; world.overlay = 'log';
    say(world, 'Night. The ledger closes — sell up and sleep.', 4);
    return;
  }

  if (world.phase === 'charging') {
    world.power += world.powerDir * dt * 0.85;
    if (world.power >= 1) { world.power = 1; world.powerDir = -1; }
    if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
  } else if (world.phase === 'flying') {
    const b = world.bobber;
    b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 640 * dt;
    if (b.y >= SURFACE_Y) {
      b.y = SURFACE_Y; world.phase = 'waiting';
      splash(world, b.x, SURFACE_Y, 18); sfx.plop();
      scheduleBite(world);
      say(world, `Cast ${world.castDistance} m into the ${spotOf(world).name}. Watch the bobber…`, 2.4);
    }
  } else if (world.phase === 'waiting') {
    world.waitTimer -= dt; world.nibbleTimer -= dt;
    world.bobber.dip = Math.max(0, world.bobber.dip - dt * 26);
    if (world.nibbleTimer <= 0 && world.waitTimer > 0.6) {
      world.nibbles++; world.bobber.dip = 7;
      world.ripples.push({ x: world.bobber.x, y: SURFACE_Y, r: 4, life: 0.8 });
      world.nibbleTimer = world.rng.range(0.7, 1.5);
      sfx.nibble();
      if (world.nibbles === 1) say(world, 'A nibble… not yet. Wait for the plunge.', 1.8);
    }
    if (world.waitTimer <= 0) {
      world.phase = 'bite'; world.biteWindow = 0.95; world.bobber.dip = 20;
      splash(world, world.bobber.x, SURFACE_Y, 12);
      sfx.bite();
      say(world, 'BITE! Press SPACE or click to strike!', 1.2);
    }
  } else if (world.phase === 'bite') {
    world.biteWindow -= dt;
    if (world.biteWindow <= 0) {
      world.phase = 'idle';
      say(world, 'It spat the hook. The water settles again.', 2.2);
    }
  } else if (world.phase === 'reeling' && world.hooked) {
    updateReel(world, dt);
  }
}

function updateReel(world, dt) {
  const h = world.hooked;
  const sp = h.species;
  h.surgeTimer -= dt;
  if (h.surgeTimer <= 0) {
    h.surge = world.rng.pick([-1, 0, 1, 1, -1]);
    h.surgeTimer = world.rng.range(1.1, 2.1) / sp.fight;
    if (h.surge !== 0) splash(world, h.x, SURFACE_Y, 10);
  }
  const greenLo = 34 - world.gear.line * 5, greenHi = 76 + world.gear.line * 5;
  let tensionDelta = -26;                                   // line eases when you rest
  if (world.reelHeld) tensionDelta += 52;
  tensionDelta += Math.abs(h.surge) * 17 * sp.fight;        // a running fish loads the line
  if (h.surge !== 0 && world.lean === -h.surge) tensionDelta -= 30;  // lean against the run
  if (h.surge !== 0 && world.lean === h.surge) tensionDelta += 16;
  h.tension = clamp(h.tension + tensionDelta * dt, 0, 100);

  const inGreen = h.tension >= greenLo && h.tension <= greenHi;
  if (world.reelHeld && inGreen) {
    h.distance -= dt * (7.5 + world.gear.rod * 2.2) * (1.25 - sp.fight * 0.28);
    h.stamina -= dt * 9;
    world.reelClick -= dt;
    if (world.reelClick <= 0) { sfx.reel(); world.reelClick = 0.09; }
  } else if (!world.reelHeld) {
    h.distance += dt * 2.4 * sp.fight;                      // it takes line back
    h.stamina = Math.min(h.maxStamina, h.stamina + dt * 2.2);
  }
  if (h.tension > 90) h.strain += dt; else h.strain = Math.max(0, h.strain - dt * 1.6);
  if (h.tension < 14) h.slack += dt; else h.slack = Math.max(0, h.slack - dt * 1.6);

  h.x = DOCK_X + 120 + h.distance * 8.6 + Math.sin(world.t * 2.1) * 16 + h.surge * 26;
  h.y = SURFACE_Y + 66 + Math.sin(world.t * 1.7) * 22;
  h.leap = Math.max(0, h.leap - dt * 1.4);
  if (h.distance < 34 && world.rng.chance(dt * 0.55)) { h.leap = 1; splash(world, h.x, SURFACE_Y, 20); sfx.splash(); }

  if (h.strain > 0.85) return loseFish(world, 'The line snapped under the strain. Ease off in the red!');
  if (h.slack > 1.15) return loseFish(world, 'Slack line — it shook the hook free. Keep tension up.');
  if (h.distance <= 4 || h.stamina <= 0) landCatch(world);
}

export function selfTest() {
  const results = [];
  const w = createWorld(42);
  startDay(w);
  results.push(['starts idle', w.phase === 'idle']);
  beginCharge(w); w.power = 0.7; releaseCast(w);
  results.push(['cast flies', w.phase === 'flying' && w.casts === 1]);
  for (let i = 0; i < 240 && w.phase === 'flying'; i++) updateWorld(w, 1 / 60);
  results.push(['bobber lands and waits', w.phase === 'waiting']);
  w.waitTimer = 0.01; updateWorld(w, 0.05);
  results.push(['bite opens', w.phase === 'bite']);
  hookFish(w);
  results.push(['hooked a named species', w.phase === 'reeling' && !!w.hooked.species.name]);
  // Reel with perfect tension control until landed or lost.
  for (let i = 0; i < 60 * 90 && w.phase === 'reeling'; i++) {
    w.reelHeld = w.hooked.tension < 62;
    w.lean = -w.hooked.surge;
    updateWorld(w, 1 / 60);
  }
  results.push(['reel resolves', w.phase === 'caught' || w.phase === 'escaped']);
  if (w.phase === 'caught') {
    results.push(['catch counted in creel', w.caughtCount === 1 && creelWorth(w) > 0]);
    const before = w.coins; sellCreel(w);
    results.push(['selling pays coins', w.coins > before && w.creel.length === 0]);
  }
  w.coins = 500;
  results.push(['shop sells gear', buyGear(w, 'rod') && w.gear.rod === 1]);
  const speciesOk = SPECIES.every(s => s.spots.length && s.times.length && s.kg[1] > s.kg[0]);
  results.push(['all species have habitat and size', speciesOk]);
  results.push(['three spots and baits', SPOTS.length === 3 && BAITS.length === 3]);
  const passed = results.filter(([, ok]) => ok).length;
  return { passed, total: results.length, results };
}
