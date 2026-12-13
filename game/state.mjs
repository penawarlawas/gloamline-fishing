export const SPOTS = [
  { name: 'Mirror Shallows', mark: 'I', note: 'Warm reeds · quick bites', tint: '#2e8790', depth: .25 },
  { name: 'Bellwater Drop', mark: 'II', note: 'Cold shelf · heavy fish', tint: '#166077', depth: .78 },
  { name: 'Root Maze', mark: 'III', note: 'Snags · rare night feeders', tint: '#385f64', depth: .52 },
];

export const TACKLE = [
  { name: 'Glow Grub', mark: '◇', note: 'Steady · broad appeal', pull: .92, calm: 1.08 },
  { name: 'Threadfly', mark: '⌁', note: 'Gentle · surface specialists', pull: .78, calm: 1.28 },
  { name: 'Iron Minnow', mark: '◆', note: 'Heavy · deep hunters', pull: 1.18, calm: .82 },
];

export const FISH = [
  { name: 'Emberfin', spots: [0, 2], gear: [0, 1], min: .12, max: .62, value: 58, color: '#ef8658', fight: .78 },
  { name: 'Glass Char', spots: [0, 1], gear: [1], min: .08, max: .46, value: 72, color: '#b7e4d8', fight: .68 },
  { name: 'Bell Pike', spots: [1], gear: [2], min: .52, max: 1, value: 132, color: '#c7b768', fight: 1.22 },
  { name: 'Root Eel', spots: [2], gear: [0, 2], min: .35, max: .85, value: 104, color: '#9877a5', fight: 1.08 },
  { name: 'Mossback', spots: [0, 2], gear: [0], min: .18, max: .7, value: 89, color: '#79a36e', fight: .92 },
  { name: 'Starling Trout', spots: [1, 2], gear: [1, 2], min: .62, max: 1, value: 164, color: '#d7caeb', fight: 1.34 },
];

export const GOAL_MARKS = 600;
export const GOAL_SPECIES = 4;
export const MAX_CASTS = 7;

export function makeState() {
  return {
    phase: 'title', spot: 0, tackle: 0, casts: 0, marks: 0, catches: [],
    unique: new Set(), time: 0, castPower: .2, castDirection: 1, wait: 0,
    biteWindow: 0, fish: null, tension: 18, stamina: 100, distance: 100,
    surge: false, surgeClock: 0, reeling: false, paused: false, noticeUntil: 0,
    particles: [], ripples: [], last: 0, seed: 94721, result: null,
  };
}

export function random(state) {
  state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
  return state.seed / 4294967296;
}

export function lightFor(casts) {
  if (casts < 3) return { name: 'COPPER DUSK', sky: 0 };
  if (casts < 5) return { name: 'VIOLET FALL', sky: 1 };
  return { name: 'BLUE HOUR', sky: 2 };
}
