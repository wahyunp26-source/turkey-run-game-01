// Keyboard and touch, folded into one surface the game reads:
// `pressed` fires once per tap (jump, start, restart), `held` stays true
// while a key or finger is down (ducking). Mouse clicks land in `clicks`
// with stage coordinates so the menu buttons can be hit-tested.

function createInput(canvas, toStage) {
  const pressed = { jump: false, duck: false, pause: false, mute: false, any: false };
  const held = { duck: false };
  const clicks = [];

  function press(name) {
    pressed[name] = true;
    pressed.any = true;
  }

  const KEYMAP = {
    ArrowUp: "jump",
    KeyW: "jump",
    Space: "jump",
    ArrowDown: "duck",
    KeyS: "duck",
    KeyP: "pause",
    Escape: "pause",
    KeyM: "mute",
    Enter: "jump",
  };

  window.addEventListener("keydown", (ev) => {
    const action = KEYMAP[ev.code];
    if (!action) return;
    ev.preventDefault();
    if (action === "duck") held.duck = true;
    if (!ev.repeat) press(action);
  });
  window.addEventListener("keyup", (ev) => {
    const action = KEYMAP[ev.code];
    if (action === "duck") held.duck = false;
  });

  let touchStartY = null;
  canvas.addEventListener("touchstart", (ev) => {
    ev.preventDefault();
    const t = ev.changedTouches[0];
    touchStartY = t.clientY;
    press("any");
  }, { passive: false });
  canvas.addEventListener("touchmove", (ev) => {
    ev.preventDefault();
    if (touchStartY === null) return;
    const dy = ev.changedTouches[0].clientY - touchStartY;
    if (dy < -28) {
      press("jump");
      touchStartY = null;
    } else if (dy > 28) {
      held.duck = true;
      press("duck");
      touchStartY = null;
    }
  }, { passive: false });
  canvas.addEventListener("touchend", (ev) => {
    ev.preventDefault();
    if (touchStartY !== null) press("jump"); // a plain tap jumps / confirms
    touchStartY = null;
    held.duck = false;
  }, { passive: false });

  canvas.addEventListener("mousedown", (ev) => {
    const stage = toStage(ev.clientX, ev.clientY);
    clicks.push(stage);
    press("any");
  });

  // Read-and-clear, called once per frame by the main loop.
  function consume() {
    const snapshot = {
      jump: pressed.jump,
      duck: pressed.duck,
      pause: pressed.pause,
      mute: pressed.mute,
      any: pressed.any,
      duckHeld: held.duck,
      clicks: clicks.splice(0, clicks.length),
    };
    pressed.jump = pressed.duck = pressed.pause = pressed.mute = pressed.any = false;
    return snapshot;
  }

  return { consume };
}
