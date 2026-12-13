import assert from 'node:assert/strict';
import { makeState, MAX_CASTS, GOAL_MARKS, GOAL_SPECIES } from './game/state.mjs';
import { advance, changeRig, press, release } from './game/rules.mjs';

const sound = new Proxy({}, { get: () => () => {} });
const s = makeState();
const tick = () => advance(s, 1 / 60, sound);
const until = (condition, label) => {
  for (let frame = 0; frame < 1800 && !condition(); frame++) tick();
  assert.ok(condition(), `${label}: ${s.phase}`);
};

press(s, sound);
for (const [spot, tackle, power] of [[0,0,.28], [0,1,.28], [1,2,.78], [2,2,.46], [2,0,.54], [1,1,.8], [1,2,.88]]) {
  changeRig(s, 'spot', spot - s.spot);
  changeRig(s, 'tackle', tackle - s.tackle);
  press(s, sound);
  until(() => s.castPower >= power, 'cast meter reaches target');
  press(s, sound);
  until(() => s.phase === 'bite', 'fish bites');
  press(s, sound);
  for (let frame = 0; frame < 1800 && s.phase === 'fight'; frame++) {
    if (s.surge || s.tension > 76) release(s);
    else if (s.tension < 53) press(s, sound);
    tick();
  }
  assert.equal(s.phase, 'landed');
  advance(s, 1, sound);
  press(s, sound);
}
assert.equal(s.result, 'win');
assert.ok(s.marks >= GOAL_MARKS && s.unique.size >= GOAL_SPECIES);
assert.equal(s.catches.length, MAX_CASTS);
press(s, sound);
assert.deepEqual([s.phase, s.marks, s.casts], ['ready', 0, 0]);
for (let cast = 0; cast < MAX_CASTS; cast++) {
  press(s, sound); press(s, sound);
  if (cast === 0) {
    until(() => s.phase === 'bite', 'fish bites');
    press(s, sound);
  }
  until(() => s.phase === 'escaped', 'fish escapes');
  assert.match(s.reason, cast === 0 ? /snapped/ : /Missed bite/);
  advance(s, 1, sound);
  press(s, sound);
}
assert.equal(s.result, 'lose');
assert.equal(s.marks, 0);
console.log('Rules pass: seven catches and win, clean restart, line snap, missed bites and loss.');
