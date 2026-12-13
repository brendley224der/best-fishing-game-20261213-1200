// Species, fishing spots, baits and shop gear for Duskline Ledger.
// Every name, fish and place here is original to this game.

export const SPECIES = [
  { id: 'minnow',   name: 'Copper Minnow',  rarity: 'common',   kg: [0.1, 0.5],  coins: 4,   fight: 0.35, body: '#d98a4b', fin: '#8a4b24', belly: '#f4d7a8', spots: ['shallows'], times: ['dawn','day','dusk'], bait: 'worm', shape: 'slim' },
  { id: 'perch',    name: 'Reed Perch',     rarity: 'common',   kg: [0.4, 1.4],  coins: 9,   fight: 0.55, body: '#5f9e5a', fin: '#2e5d3a', belly: '#d8e6a0', spots: ['shallows','chapel'], times: ['dawn','day'], bait: 'worm', shape: 'deep', stripes: true },
  { id: 'dace',     name: 'Silver Dace',    rarity: 'common',   kg: [0.3, 1.1],  coins: 8,   fight: 0.5,  body: '#b9c9d4', fin: '#6d8798', belly: '#eef4f6', spots: ['shallows','chapel','deep'], times: ['day','dusk'], bait: 'spoon', shape: 'slim' },
  { id: 'catfish',  name: 'Mudwhisker',     rarity: 'uncommon', kg: [1.2, 4.2],  coins: 22,  fight: 0.9,  body: '#5a5f7a', fin: '#353a52', belly: '#a8abc0', spots: ['chapel','deep'], times: ['dusk','night'], bait: 'worm', shape: 'cat' },
  { id: 'trout',    name: 'Ember Trout',    rarity: 'uncommon', kg: [0.8, 2.6],  coins: 26,  fight: 0.95, body: '#7a9e8e', fin: '#c25e3a', belly: '#f2e2b8', spots: ['shallows','chapel'], times: ['dawn','dusk'], bait: 'spoon', shape: 'trout', speckles: true },
  { id: 'pike',     name: 'Lantern Pike',   rarity: 'rare',     kg: [1.8, 5.4],  coins: 48,  fight: 1.25, body: '#3f7d6b', fin: '#e0a83c', belly: '#cfe3b0', spots: ['chapel','deep'], times: ['dusk','night'], bait: 'glow', shape: 'pike', glow: true },
  { id: 'koi',      name: 'Moon Koi',       rarity: 'rare',     kg: [1.0, 3.0],  coins: 64,  fight: 1.05, body: '#e8e2d4', fin: '#c94f4f', belly: '#ffffff', spots: ['deep'], times: ['night'], bait: 'glow', shape: 'koi', patches: true },
  { id: 'eel',      name: 'Glass Eel',      rarity: 'rare',     kg: [0.6, 2.2],  coins: 55,  fight: 1.35, body: '#9fd8d2', fin: '#4f9e9a', belly: '#e2f6f2', spots: ['deep','chapel'], times: ['night'], bait: 'glow', shape: 'eel', glow: true },
  { id: 'sturgeon', name: 'Old Bell Sturgeon', rarity: 'legendary', kg: [6, 14], coins: 160, fight: 1.7, body: '#6b7280', fin: '#3f4652', belly: '#c9cdd4', spots: ['deep'], times: ['dawn','night'], bait: 'worm', shape: 'sturgeon', scutes: true },
  { id: 'sunfish',  name: 'Amber Sunfish',  rarity: 'uncommon', kg: [0.5, 1.6],  coins: 18,  fight: 0.7,  body: '#e0a83c', fin: '#b96a2e', belly: '#f7e3ae', spots: ['shallows'], times: ['day'], bait: 'worm', shape: 'deep', stripes: true },
  { id: 'walleye',  name: 'Dusk Walleye',   rarity: 'uncommon', kg: [1.0, 3.4],  coins: 30,  fight: 1.0,  body: '#8a8a5a', fin: '#565636', belly: '#e6e2bc', spots: ['chapel','deep'], times: ['dusk','night'], bait: 'spoon', shape: 'trout', speckles: true },
  { id: 'char',     name: 'Frost Char',     rarity: 'rare',     kg: [0.9, 2.8],  coins: 52,  fight: 1.15, body: '#5a7fa6', fin: '#d97a4b', belly: '#f0dcc8', spots: ['deep'], times: ['dawn','day'], bait: 'spoon', shape: 'trout', speckles: true },
];

export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows', note: 'quick bites', depth: '1–3 m', bite: 0.75, size: 0.85, sky: 0 },
  { id: 'chapel',   name: 'Sunken Chapel', note: 'heavier fish',     depth: '4–8 m', bite: 1.0,  size: 1.1,  sky: 1 },
  { id: 'deep',     name: 'Moonlit Deep',  note: 'rare & valuable',     depth: '9–16 m', bite: 1.35, size: 1.35, sky: 2 },
];

export const BAITS = [
  { id: 'worm',  name: 'Garden Worm',  note: 'Honest. Everything nibbles.', color: '#c96a5a' },
  { id: 'spoon', name: 'Silver Spoon', note: 'Flash for hunters.',          color: '#d7e2ea' },
  { id: 'glow',  name: 'Glow Grub',    note: 'Calls the night fish.',       color: '#aef2c8' },
];

export const GEAR = [
  { id: 'rod',  name: 'Willow Rod',    levels: ['Bent Twig', 'Willow Rod', 'Split-Cane Rod'], costs: [60, 140], note: 'Longer casts, faster reeling' },
  { id: 'line', name: 'Braided Line',  levels: ['Twine', 'Braided Line', 'Ghost Line'],       costs: [50, 120], note: 'Wider safe tension, fewer snaps' },
  { id: 'box',  name: 'Tackle Box',    levels: ['Tin Cup', 'Tackle Box', 'Ledger Case'],      costs: [45, 110], note: 'Quicker bites, better prices' },
];

export const RARITY_COLORS = { common: '#b9c9d4', uncommon: '#7fd08a', rare: '#6fc3ff', legendary: '#ffc94d' };
export const DAY_START = 360;   // 06:00
export const DAY_END = 1320;    // 22:00
export function timeOfDay(minutes) {
  if (minutes < 540) return 'dawn';
  if (minutes < 1020) return 'day';
  if (minutes < 1200) return 'dusk';
  return 'night';
}
export function clockLabel(minutes) {
  const h = Math.floor(minutes / 60), m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
