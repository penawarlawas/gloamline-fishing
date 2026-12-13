import { FISH, SPOTS, TACKLE, GOAL_MARKS, GOAL_SPECIES, MAX_CASTS, random, makeState } from './state.mjs';

const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
export const surveyComplete = s => s.marks >= GOAL_MARKS && s.unique.size >= GOAL_SPECIES;

// Fit matters more than rarity. Different rigs make different species likely.
export function chooseFish(s) {
  const weights = FISH.map((fish, i) => {
    if (i === 5 && s.casts < 5) return 0;
    const fit = Number(fish.spots.includes(s.spot)) + Number(fish.gear.includes(s.tackle)) +
      Number(s.castPower >= fish.min && s.castPower <= fish.max);
    const night = i === 3 && s.casts >= 4 ? 1.35 : 1;
    return [.03, .18, 1, 12][fit] * night * (s.unique.has(i) ? 1 : 1.8);
  });
  let roll = random(s) * weights.reduce((sum, mass) => sum + mass, 0);
  return weights.findIndex(mass => (roll -= mass) < 0);
}

export function changeRig(s, wheel, step) {
  if (s.phase !== 'ready') return;
  const length = wheel === 'spot' ? SPOTS.length : TACKLE.length;
  s[wheel] = (s[wheel] + step + length) % length;
}

export function press(s, sound) {
  if (s.paused) return;
  switch (s.phase) {
    case 'title': case 'result':
      Object.assign(s, makeState(), { phase: 'ready' });
      break;
    case 'ready':
      Object.assign(s, { phase: 'aim', castPower: .16, castDirection: 1 });
      break;
    case 'aim': {
      s.fish = chooseFish(s);
      s.casts++;
      const wait = 1.15 + random(s) * 1.3 + SPOTS[s.spot].depth * .6;
      Object.assign(s, { phase: 'cast', wait: .48, biteDelay: wait });
      sound.cast();
      break;
    }
    case 'bite':
      Object.assign(s, { phase: 'fight', tension: 37, stamina: 100, surge: false,
        fightTime: 0, surgeClock: 1.75, stress: 0, slack: 0, clickClock: 0, reeling: true,
        clean: s.wait > .84 });
      sound.splash();
      break;
    case 'fight': s.reeling = true; break;
    case 'landed': case 'escaped':
      if (s.time >= s.noticeUntil) nextCast(s, sound);
      break;
  }
}

export function release(s) { s.reeling = false; }

function nextCast(s, sound) {
  if (s.casts >= MAX_CASTS) {
    s.result = surveyComplete(s) ? 'win' : 'lose';
    s.phase = 'result';
    if (s.result === 'win') sound.win();
  } else {
    Object.assign(s, { phase: 'ready', fish: null, reeling: false });
  }
}

function loseFish(s, sound, reason) {
  Object.assign(s, { phase: 'escaped', reason, noticeUntil: s.time + .55, reeling: false });
  sound.lost();
}

function landFish(s, sound) {
  const fish = FISH[s.fish];
  const fresh = !s.unique.has(s.fish);
  const cm = Math.round(18 + fish.value * (.28 + .11 * random(s)));
  const marks = fish.value + (fresh ? 36 : 0) + (s.clean ? 14 : 0);
  const catchRecord = { fish: s.fish, cm, marks, fresh, clean: s.clean, spot: s.spot };
  s.unique.add(s.fish);
  s.marks += marks;
  s.catches.unshift(catchRecord);
  Object.assign(s, { phase: 'landed', noticeUntil: s.time + .7, landedAt: s.time, reeling: false });
  sound.catch();
}

function fightFish(s, dt, sound) {
  const fish = FISH[s.fish];
  const gear = TACKLE[s.tackle];
  s.fightTime += dt;
  s.surgeClock -= dt;
  if (s.surgeClock <= 0) {
    s.surge = !s.surge;
    s.surgeClock = s.surge ? .64 + fish.fight * .34 : 1.48 + random(s) * .65;
  }
  if (s.reeling) {
    s.tension += dt * (20 * gear.pull + (s.surge ? 42 * fish.fight : 0));
    if (s.clickClock <= 0) { sound.reel(); s.clickClock = .12; }
  } else {
    s.tension -= dt * (s.surge ? 12 : 25) * gear.calm;
  }
  s.clickClock -= dt;
  s.tension = clamp(s.tension, 0, 100);
  s.stress = Math.max(0, s.stress + dt * (s.tension > 92 ? 1 : -2.5));
  s.slack = Math.max(0, s.slack + dt * (s.tension < 5 ? 1 : -2.5));
  if (s.stress > .34) return loseFish(s, sound, 'Line snapped. Ease off when the fish surges.');
  if (s.slack > 1.05) return loseFish(s, sound, 'Too much slack. Keep a little tension on the line.');
  if (s.reeling && s.tension >= 15 && s.tension < 90) {
    s.stamina -= dt * (s.surge ? 7 : 28) * gear.pull / fish.fight;
    if (s.stamina <= 0) landFish(s, sound);
  }
  if (s.phase === 'fight' && s.fightTime > 24) loseFish(s, sound, 'The fish shook loose. Reel between surges.');
}

export function advance(s, dt, sound) {
  if (s.paused) return;
  s.time += dt;
  if (s.phase === 'aim') {
    s.castPower += s.castDirection * dt * .72;
    if (s.castPower >= 1 || s.castPower <= 0) s.castDirection *= -1;
    s.castPower = clamp(s.castPower, 0, 1);
    return;
  }
  if (s.phase === 'fight') return fightFish(s, dt, sound);
  if (!['cast', 'wait', 'bite'].includes(s.phase)) return;
  s.wait -= dt;
  if (s.wait > 0) return;
  if (s.phase === 'cast') {
    Object.assign(s, { phase: 'wait', wait: s.biteDelay });
    sound.splash();
  } else if (s.phase === 'wait') {
    Object.assign(s, { phase: 'bite', wait: 1.35 });
    sound.bite();
  } else loseFish(s, sound, 'Missed bite. Set the hook as the float dives.');
}
