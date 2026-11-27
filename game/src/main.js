// Boot, the state machine and the frame loop. States: title (with an
// optional how-to panel), playing, paused, and the two endings — caught
// and escaped. A ?shot= link stages a frozen scene instead (see shots.js).

(function boot() {
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get("seed") ?? "1") || 1;

  const sound = createSoundBank();
  const toStage = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CONFIG.viewWidth,
      y: ((clientY - rect.top) / rect.height) * CONFIG.viewHeight,
    };
  };
  const input = createInput(canvas, toStage);

  function loadBest() {
    try {
      return Number(localStorage.getItem("gobbleDashBest") ?? 0) || 0;
    } catch {
      return 0;
    }
  }
  function saveBest(score) {
    try {
      localStorage.setItem("gobbleDashBest", String(score));
    } catch {
      /* private mode: the best score just lives for the session */
    }
  }

  const view = {
    mode: "title",
    time: 0,
    best: loadBest(),
    muted: false,
    showHowTo: false,
  };

  let world = createWorld(makeRng((Date.now() % 100000) + 7), sound);
  world.scroll = 2400; // the menu idles over pretty scenery

  function startRun() {
    world = createWorld(makeRng((Date.now() % 100000) + 7), sound);
    view.mode = "playing";
    view.showHowTo = false;
    sound.unlock();
    sound.click();
  }

  function finishRun() {
    view.mode = world.over;
    if (world.score > view.best) {
      view.best = world.score;
      saveBest(world.score);
    }
    if (world.over === "escaped") sound.escaped();
    else sound.caught();
  }

  function inRect(p, r) {
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  function handleFrame(dt) {
    const snap = input.consume();
    view.time += dt;

    if (snap.mute) {
      view.muted = sound.toggleMute();
    }

    if (view.mode === "title") {
      world.updateAmbientOnly(dt);
      for (const click of snap.clicks) {
        if (view.showHowTo) {
          if (inRect(click, UI_RECTS.back)) {
            view.showHowTo = false;
            sound.click();
          }
        } else if (inRect(click, UI_RECTS.start)) {
          startRun();
          return;
        } else if (inRect(click, UI_RECTS.how)) {
          view.showHowTo = true;
          sound.click();
        }
      }
      if (snap.jump) {
        if (view.showHowTo) view.showHowTo = false;
        else startRun();
      }
      return;
    }

    if (view.mode === "playing") {
      if (snap.pause) {
        view.mode = "paused";
        return;
      }
      world.update(dt, snap);
      if (world.over) finishRun();
      return;
    }

    if (view.mode === "paused") {
      if (snap.pause || snap.jump) view.mode = "playing";
      return;
    }

    // caught / escaped
    for (const click of snap.clicks) {
      if (inRect(click, UI_RECTS.restart)) {
        startRun();
        return;
      }
    }
    if (snap.jump) startRun();
  }

  // The staged screenshot scenes: pose once, then only the sky moves.
  const shot = params.get("shot");
  if (shot) {
    stageShot(world, view, shot);
    let last = performance.now();
    const renderShot = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      view.time += dt;
      drawGame(ctx, world, view);
      requestAnimationFrame(renderShot);
    };
    requestAnimationFrame(renderShot);
    return;
  }

  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.033, Math.max(0.0005, (now - last) / 1000));
    last = now;
    handleFrame(dt);
    drawGame(ctx, world, view);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
