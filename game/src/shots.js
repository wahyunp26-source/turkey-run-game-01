// Deterministic staged scenes for the entry screenshots, reached through
// ?shot=title|run|chase|end&seed=N. Each scene builds a fresh world and
// poses it — the same world/render code as live play, frozen at a good
// moment — so the screenshots are real renders of the game itself.

function stageShot(world, view, name) {
  const C = CONFIG;
  if (name === "title") {
    view.mode = "title";
    world.scroll = 2400;
    return;
  }

  if (name === "run") {
    view.mode = "playing";
    world.score = 12450;
    world.distanceM = 655;
    world.scroll = 655 * C.pixelsPerMeter;
    world.hearts = 3;
    world.danger = 0.6;
    world.combo = 9;
    world.multiplier = 3;
    world.comboTimer = 1.9;
    world.speed = 560;
    world.turkey.lift = 134; // mid-leap, clearing the oven
    world.turkey.grounded = false;
    world.turkey.runPhase = 2.2;
    world.obstacles.push(
      { kind: "oven", x: 280, w: 86, h: 118, phase: 1.2, passed: false, nearChecked: true },
      { kind: "knife", x: 905, w: 92, h: 26, phase: 0.4, passed: false, nearChecked: false },
      { kind: "hay", x: 1120, w: 74, h: 54, phase: 2.1, passed: false, nearChecked: false },
    );
    for (let i = 0; i < 4; i++) {
      world.harvest.push({
        kind: i === 3 ? "golden" : "corn",
        x: 560 + i * 62,
        lift: 60 + Math.sin((i / 3) * Math.PI) * 105,
        r: 17,
        bob: i * 1.1,
        taken: false,
      });
    }
    world.harvest.push({ kind: "pumpkin", x: 1010, lift: 26, r: 21, bob: 2, taken: false });
    world.burst(352, C.groundY - 150, "spark", 7, 130);
    return;
  }

  if (name === "chase") {
    view.mode = "playing";
    world.score = 23180;
    world.distanceM = 902;
    world.scroll = 902 * C.pixelsPerMeter;
    world.hearts = 2;
    world.danger = 0.87;
    world.combo = 17;
    world.multiplier = 5;
    world.comboTimer = 2.2;
    world.speed = 640;
    world.turkey.ducking = true; // ducking the knife by a feather's width
    world.turkey.runPhase = 4.4;
    world.farmer.lunge = 0.5;
    world.obstacles.push(
      { kind: "knife", x: 428, w: 92, h: 26, phase: 0.9, passed: false, nearChecked: true },
      { kind: "table", x: 760, w: 178, h: 46, phase: 0.2, passed: false, nearChecked: false },
      { kind: "fence", x: 1090, w: 96, h: 60, phase: 1.7, passed: false, nearChecked: false },
    );
    world.harvest.push({ kind: "corn", x: 620, lift: 30, r: 17, bob: 0.6, taken: false });
    world.harvest.push({ kind: "pumpkin", x: 700, lift: 30, r: 21, bob: 1.9, taken: false });
    world.popup(C.turkeyX + 44, C.groundY - 168, "CLOSE! +125", "#9be7ff", 30);
    world.popups[0].life = 0.25;
    world.burst(C.turkeyX + 52, C.groundY - 84, "feather", 6, 130);
    world.burst(C.turkeyX + 40, C.groundY - 60, "spark", 5, 110);
    return;
  }

  // "end": the escaped screen, stats of a full heroic run.
  view.mode = "escaped";
  world.score = 31240;
  world.distanceM = 1200;
  world.scroll = 1200 * C.pixelsPerMeter;
  world.hearts = 2;
  world.cornEaten = 86;
  world.bestCombo = 23;
  world.nearMisses = 7;
  world.combo = 23;
  world.multiplier = 6;
}
