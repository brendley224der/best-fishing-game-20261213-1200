// Staged screenshot states (?shot=cover|bite|ledger|caught): real game states,
// arranged so each frame shows the loop — line, fish, counted catch, ledger worth.
import { SPECIES } from './config.js';
import { SURFACE_Y, DOCK_X, rollCatch, say } from './world.js';

function speciesById(id) { return SPECIES.find(s => s.id === id); }

function stockCreel(world, ids) {
  world.creel = []; world.ledger = [];
  for (const id of ids) {
    const fish = rollCatch(world, speciesById(id));
    fish.sold = false;
    world.creel.push(fish); world.ledger.push(fish);
  }
  world.caughtCount = world.ledger.length;
  world.bestKg = Math.max(...world.ledger.map(f => f.kg));
}

export function applyShot(world, name) {
  world.shot = name;
  if (name === 'cover') {
    // Dusk at the Sunken Chapel: a Lantern Pike leaping on a taut line, mid-fight.
    world.day = 2; world.minutes = 1115; world.coins = 132; world.quota = 130;
    world.spotIndex = 1; world.baitIndex = 2;
    world.gear = { rod: 1, line: 1, box: 1 };
    stockCreel(world, ['perch', 'trout', 'catfish', 'walleye', 'dace', 'trout']);
    const pike = rollCatch(world, speciesById('pike'));
    pike.kg = 3.8; pike.value = 52;
    world.phase = 'reeling';
    world.hooked = {
      ...pike, stamina: 62, maxStamina: 111, distance: 21, tension: 58,
      strain: 0, slack: 0, surge: 1, surgeTimer: 9,
      x: DOCK_X + 430, y: SURFACE_Y + 60, leap: 0.5, dir: 1,
    };
    say(world, 'A Lantern Pike is on! Hold to reel — keep tension in the green.', 30);
  } else if (name === 'bite') {
    // Dawn in the Reed Shallows: the bobber plunges, fish visible below.
    world.day = 1; world.minutes = 448; world.coins = 47; world.quota = 90;
    world.spotIndex = 0; world.baitIndex = 0;
    stockCreel(world, ['minnow', 'perch', 'sunfish']);
    world.phase = 'bite'; world.biteWindow = 30;
    world.bobber = { x: 880, y: SURFACE_Y, vx: 0, vy: 0, dip: 20 };
    world.castDistance = 36;
    say(world, 'BITE! Press SPACE or click to strike!', 30);
  } else if (name === 'ledger') {
    // The day's worth: catch log beside the tackle shop at dusk.
    world.day = 2; world.minutes = 1168; world.coins = 148; world.quota = 130;
    world.spotIndex = 1; world.baitIndex = 1;
    world.gear = { rod: 1, line: 0, box: 1 };
    stockCreel(world, ['perch', 'trout', 'dace', 'catfish', 'walleye', 'pike', 'trout', 'eel']);
    world.ledger[0].sold = true; world.ledger[1].sold = true;
    world.creel = world.ledger.filter(f => !f.sold);
    world.phase = 'idle'; world.overlay = 'log';
    say(world, '', 0);
  } else if (name === 'caught') {
    // Night in the Moonlit Deep: a rare Moon Koi counted on the card.
    world.day = 3; world.minutes = 1265; world.coins = 214; world.quota = 188;
    world.spotIndex = 2; world.baitIndex = 2;
    world.gear = { rod: 2, line: 1, box: 1 };
    stockCreel(world, ['eel', 'pike', 'walleye', 'char', 'koi']);
    const koi = world.creel[world.creel.length - 1];
    koi.kg = 2.4; koi.value = 71;
    world.lastCatch = koi;
    world.phase = 'caught';
    say(world, 'A Moon Koi under a crescent moon — into the ledger it goes.', 30);
  }
  return world;
}
