import { FISH, SPOTS, TACKLE, GOAL_MARKS, GOAL_SPECIES, MAX_CASTS, lightFor, makeState } from './state.mjs';
import { advance, changeRig, press, release, surveyComplete } from './rules.mjs';
import { createPainter } from './render.mjs';
import { bindControls } from './input.mjs';
import { sound, toggleSound } from './audio.mjs';

const $ = selector => document.querySelector(selector);
const refs = Object.fromEntries([
  'game','title','rig','spots','tackle','rig-tip','log','count','score','goal-fill','species','entries',
  'watch','light','shift','casts','pause','sound','dock','action-label','coach','action','action-text',
  'cast-scale','cast-marker','fight','fight-fish','fight-signal','tension-value','tension-fill',
  'stamina-value','stamina-fill','notice','notice-kicker','notice-title','notice-copy','result',
  'result-kicker','result-title','result-copy','result-stats','paused'
].map(id => [id, $(`#${id}`)]));
const canvas = $('#water');
const paint = createPainter(canvas);
let state = makeState();
let lastPhase = '';
let lastRig = '';
let lastCatches = null;

function show(element, visible) { element.hidden = !visible; }
function safe(n) { return Math.max(0, Math.round(n)); }

function buildOptions() {
  refs.spots.innerHTML = SPOTS.map((spot, i) =>
    `<button type="button" data-spot="${i}"><span>${spot.mark}</span><b>${spot.name}</b><small>${spot.note}</small></button>`).join('');
  refs.tackle.innerHTML = TACKLE.map((gear, i) =>
    `<button type="button" data-tackle="${i}"><span>${gear.mark}</span><b>${gear.name}</b><small>${gear.note}</small></button>`).join('');
  refs.spots.addEventListener('click', event => selectFrom(event, 'spot'));
  refs.tackle.addEventListener('click', event => selectFrom(event, 'tackle'));
}

function selectFrom(event, kind) {
  const button = event.target.closest(`[data-${kind}]`);
  if (!button || state.phase !== 'ready') return;
  state[kind] = Number(button.dataset[kind]);
  lastRig = '';
}

function updateRig() {
  const key = `${state.spot}/${state.tackle}`;
  if (key === lastRig) return;
  lastRig = key;
  for (const kind of ['spot', 'tackle']) {
    for (const button of refs[kind === 'spot' ? 'spots' : 'tackle'].querySelectorAll('button')) {
      const selected = Number(button.dataset[kind]) === state[kind];
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', selected);
    }
  }
  const targets = FISH.filter((fish, i) => fish.spots.includes(state.spot) &&
    fish.gear.includes(state.tackle) && (i !== 5 || state.casts >= 5));
  refs['rig-tip'].textContent = targets.length ? targets.map(fish =>
    `${fish.name}: ${fish.min >= .52 ? 'far' : fish.max < .5 ? 'near' : 'midwater'}`).join(' · ') :
    'Few bites on this rig. Try another tackle or water.';
}

function updateLog() {
  if (lastCatches === state.catches && lastPhase !== 'landed' && state.phase !== 'landed') return;
  lastCatches = state.catches;
  refs.count.textContent = `${state.unique.size} SPECIES`;
  refs.score.innerHTML = `${state.marks} <small>/ ${GOAL_MARKS} MARKS</small>`;
  refs['goal-fill'].style.width = `${Math.min(100, state.marks / GOAL_MARKS * 100)}%`;
  refs.species.innerHTML = FISH.map((fish, i) => `<i class="${state.unique.has(i) ? 'found' : ''}" title="${state.unique.has(i) ? fish.name : 'Unlogged species'}"></i>`).join('');
  refs.entries.innerHTML = state.catches.slice(0, 5).map(catchRecord => {
    const fish = FISH[catchRecord.fish];
    return `<li>${fish.name}<b>+${catchRecord.marks}</b><span>${catchRecord.cm} CM · ${SPOTS[catchRecord.spot].name.toUpperCase()}${catchRecord.fresh ? ' · NEW' : ''}</span></li>`;
  }).join('') || '<li>No entries yet.<span>Seven casts. Every choice matters.</span></li>';
}

function promptForPhase() {
  const phase = state.phase;
  if (phase === 'ready') return ['CHOOSE YOUR WATER', 'Set spot and tackle. Then ready the cast.', 'Ready cast'];
  if (phase === 'aim') return ['CAST DISTANCE', 'Release at the depth your target prefers.', 'Cast line'];
  if (phase === 'cast') return ['LINE AWAY', 'Watch the float settle.', 'Casting…'];
  if (phase === 'wait') return ['READ THE WATER', 'Wait. Ripples tighten before a bite.', 'Line set'];
  if (phase === 'bite') return ['BITE!', 'Set the hook before the float returns.', 'Set hook'];
  if (phase === 'fight') return [state.surge ? 'FISH SURGING' : 'FISH TURNING', state.surge ? 'Release. Let it run.' : 'Hold to reel. Ease off near red.', state.reeling ? 'Reeling…' : 'Hold to reel'];
  if (phase === 'landed') return ['FIELD ENTRY', 'Catch logged. Continue when ready.', state.casts === MAX_CASTS ? 'Close survey' : 'Continue'];
  if (phase === 'escaped') return ['EMPTY LINE', 'Learn the signal. Cast again.', 'Continue'];
  return ['', '', ''];
}

function renderUi() {
  const active = !['title', 'result'].includes(state.phase);
  const phaseChanged = state.phase !== lastPhase;
  refs.game.dataset.phase = state.phase;
  show(refs.title, state.phase === 'title');
  show(refs.rig, state.phase === 'ready');
  show(refs.log, active && !state.paused);
  show(refs.watch, active && !state.paused);
  show(refs.pause, active && !state.paused);
  show(refs.dock, active && !state.paused && !['result'].includes(state.phase));
  show(refs['cast-scale'], state.phase === 'aim');
  show(refs.fight, state.phase === 'fight');
  show(refs.notice, ['landed', 'escaped'].includes(state.phase));
  show(refs.result, state.phase === 'result');
  show(refs.paused, state.paused);
  if (state.phase === 'ready') updateRig();
  updateLog();
  const light = lightFor(Math.max(0, state.casts - (['ready', 'aim'].includes(state.phase) ? 0 : 1)));
  refs.light.style.background = light.sky === 0 ? '#f89d63' : light.sky === 1 ? '#aa82b6' : '#9ebee0';
  refs.shift.textContent = light.name;
  refs.casts.textContent = `${MAX_CASTS - state.casts} CAST${MAX_CASTS - state.casts === 1 ? '' : 'S'} LEFT`;
  const [label, coach, action] = promptForPhase();
  refs['action-label'].textContent = label;
  refs.coach.textContent = coach;
  refs['action-text'].textContent = action;
  refs.action.disabled = ['cast', 'wait'].includes(state.phase);
  refs.action.style.opacity = refs.action.disabled ? '.45' : '1';
  if (state.phase === 'aim') refs['cast-marker'].style.left = `${state.castPower * 100}%`;
  if (state.phase === 'fight') {
    const fish = FISH[state.fish];
    refs['fight-fish'].textContent = fish.name;
    refs['fight-signal'].textContent = state.surge ? 'LET IT RUN' : 'REEL NOW';
    refs['tension-value'].textContent = `${safe(state.tension)}%`;
    refs['tension-fill'].style.width = `${state.tension}%`;
    refs['tension-fill'].style.background = state.tension > 82 ? '#ed8a63' : state.tension > 66 ? '#efc06e' : '#81ccb4';
    refs['stamina-value'].textContent = `${safe(state.stamina)}%`;
    refs['stamina-fill'].style.width = `${Math.max(0, state.stamina)}%`;
  }
  if (state.phase === 'landed') {
    const catchRecord = state.catches[0], fish = FISH[catchRecord.fish];
    refs['notice-kicker'].textContent = catchRecord.fresh ? 'NEW SPECIES / FIELD LOG' : 'FIELD LOG / RECAPTURE';
    refs['notice-title'].textContent = fish.name;
    refs['notice-copy'].textContent = `${catchRecord.cm} cm · +${catchRecord.marks} marks${catchRecord.clean ? ' · clean hook' : ''}`;
  } else if (state.phase === 'escaped') {
    refs['notice-kicker'].textContent = 'LINE REPORT';
    refs['notice-title'].textContent = 'Gone to depth.';
    refs['notice-copy'].textContent = state.reason;
  }
  if (state.phase === 'result') updateResult();
  if (phaseChanged) lastPhase = state.phase;
}

function updateResult() {
  const won = surveyComplete(state);
  refs['result-kicker'].textContent = won ? 'SURVEY COMPLETE / SIGNAL SENT' : 'BLUE HOUR / SURVEY CLOSED';
  refs['result-title'].textContent = won ? 'Valley catalogued.' : 'More remains below.';
  refs['result-copy'].textContent = won ? `${state.unique.size} species mapped and ${state.marks} field marks sealed. The old tower has your report.` : `Target: ${GOAL_MARKS} marks and ${GOAL_SPECIES} species. Shift your water, tackle, and cast depth next survey.`;
  const best = state.catches.reduce((top, item) => item.marks > (top?.marks ?? -1) ? item : top, null);
  refs['result-stats'].innerHTML = `<div><b>${state.marks}</b><small>MARKS</small></div><div><b>${state.unique.size}</b><small>SPECIES</small></div><div><b>${best ? FISH[best.fish].name : '—'}</b><small>BEST ENTRY</small></div>`;
}

function action() {
  if (['cast', 'wait'].includes(state.phase)) return;
  press(state, sound);
}
function stopAction() { release(state); }
function rig(kind, direction) { changeRig(state, kind, direction); lastRig = ''; }
function pause() {
  if (['title', 'result'].includes(state.phase)) return;
  state.paused = !state.paused;
  if (state.paused) release(state);
}
function mute() {
  const enabled = toggleSound();
  refs.sound.textContent = enabled ? 'Sound on' : 'Sound off';
  refs.sound.setAttribute('aria-pressed', String(enabled));
}

buildOptions();
bindControls({ action, release: stopAction, rig, pause, mute, canUse: () => !state.paused });

function frame(now) {
  const dt = Math.min(.12, Math.max(0, (now - (state.last || now)) / 1000));
  state.last = now;
  advance(state, dt, sound);
  renderUi();
  paint(state, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
