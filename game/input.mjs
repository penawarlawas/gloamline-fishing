export function bindControls({ action, release, rig, pause, mute, canUse }) {
  let pointer = null;
  let space = false;
  const main = document.querySelector('#game');
  const gameButtons = ['#action', '#start', '#restart', '#water'];
  for (const selector of gameButtons) {
    const target = document.querySelector(selector);
    target.addEventListener('pointerdown', e => {
      if (e.button !== 0 || pointer !== null || !canUse()) return;
      pointer = e.pointerId;
      target.setPointerCapture(pointer);
      // Start/restart stay native click targets; capture is for the reel hold.
      if (selector !== '#start' && selector !== '#restart') {
        e.preventDefault();
        action();
      }
    });
    target.addEventListener('lostpointercapture', e => {
      if (pointer === e.pointerId) { pointer = null; release(); }
    });
    if (selector !== '#water') target.addEventListener('click', e => {
      if (selector !== '#action' || e.detail === 0) { action(); release(); }
    });
  }
  window.addEventListener('pointerup', e => {
    if (pointer === e.pointerId) { pointer = null; release(); }
  });
  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    if (e.code === 'Escape') { e.preventDefault(); pause(); return; }
    if (e.code === 'KeyM') { mute(); return; }
    if (!canUse()) return;
    if (e.code === 'Space' && !e.target.matches?.('#sound,#pause,#resume')) {
      e.preventDefault(); space = true; action(); return;
    }
    const arrows = { ArrowLeft:['spot',-1], ArrowRight:['spot',1], ArrowUp:['tackle',-1], ArrowDown:['tackle',1] };
    if (arrows[e.code]) { e.preventDefault(); rig(...arrows[e.code]); }
  });
  window.addEventListener('keyup', e => {
    if (e.code === 'Space' && space) { e.preventDefault(); space = false; release(); }
  });
  window.addEventListener('blur', () => { pointer = null; space = false; release(); });
  document.querySelector('#sound').addEventListener('click', mute);
  document.querySelector('#pause').addEventListener('click', pause);
  document.querySelector('#resume').addEventListener('click', pause);
  main.addEventListener('contextmenu', e => { if (e.target.id === 'water') e.preventDefault(); });
}
