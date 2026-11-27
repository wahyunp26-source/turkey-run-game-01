// Turkey Run: Gobble Dash — keyboard + touch input, normalised to actions.
// game.js assigns TR.input.onAction; actions: left, right, jump, duck,
// pause, mute, confirm (start / restart), any.
TR.input = (function () {
  const api = { onAction: null };
  function fire(a) { if (api.onAction) api.onAction(a); }

  const keys = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
    ArrowDown: 'duck', KeyS: 'duck',
    KeyP: 'pause', Escape: 'pause',
    KeyM: 'mute',
    Enter: 'confirm',
  };

  window.addEventListener('keydown', function (e) {
    const a = keys[e.code];
    if (a) {
      e.preventDefault();
      if (!e.repeat) { TR.audio.unlock(); fire(a); fire('any'); }
    }
  });

  // Touch: swipes steer, a plain tap jumps / confirms. Buttons in the page
  // (data-act) cover discoverability on coarse pointers.
  let tx = 0, ty = 0, tt = 0;
  const el = document.getElementById('stage');
  el.addEventListener('touchstart', function (e) {
    TR.audio.unlock();
    const t = e.changedTouches[0];
    tx = t.clientX; ty = t.clientY; tt = performance.now();
  }, { passive: true });
  el.addEventListener('touchend', function (e) {
    const t = e.changedTouches[0];
    const dx = t.clientX - tx, dy = t.clientY - ty;
    const adx = Math.abs(dx), ady = Math.abs(dy);
    if (Math.max(adx, ady) < 24 || performance.now() - tt > 600) {
      fire('jump'); fire('confirm'); fire('any'); return;
    }
    if (adx > ady) fire(dx < 0 ? 'left' : 'right');
    else fire(dy < 0 ? 'jump' : 'duck');
    fire('any');
  }, { passive: true });

  document.querySelectorAll('[data-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      TR.audio.unlock();
      fire(b.getAttribute('data-act')); fire('any');
    });
  });

  return api;
})();
