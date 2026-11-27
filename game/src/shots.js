// Turkey Run: Gobble Dash — screenshot scenes. With ?shot=<name>&seed=7
// the game composes one composed, deterministic still (title / run / boost
// / end), steps a few frames so particles and poses settle, then freezes
// and raises window.__shotReady for the capture script.
TR.shots = (function () {
  function setup(name, G, api) {
    const CFG = TR.CFG;
    if (name === 'title') {
      G.needSteps = 6;
      return;
    }
    api.reset();

    if (name === 'run') {
      api.setState('play');
      TR.obs.spawnDist = 706; TR.obs.powerDist = 905; // no catch-up rows near the player
      G.dist = 640; G.elapsed = 41; G.score = 12480;
      G.corn = 37; G.pumpkins = 4; G.golds = 2; G.nearMisses = 6;
      G.chain = 34; G.mult = 3; G.bestMult = 3; G.chainTimer = 2.8;
      G.lane = 1; G.x = 0; G.jumpY = 1.12; G.vy = 2.2; G.jumps = 1;
      G.farmerGap = 6.3; G.farmerX = -2.3; G.lungeTimer = 99;
      // the packed moment: hurdle under the turkey, oven + knife + pumpkin
      // crowding the other lanes, corn arcing over the jump. Placed well
      // ahead: headless frames run slow, so the world still travels metres
      // during the settle steps.
      TR.obs.placeObstacle('hay', 1, -10.5);
      TR.obs.placeObstacle('oven', 0, -16);
      TR.obs.placeObstacle('knife', 2, -12.5);
      TR.obs.placeObstacle('pumpkin', 0, -28);
      TR.obs.placeObstacle('table', 2, -34);
      TR.obs.placeObstacle('fence', 0, -24);
      TR.obs.placeObstacle('hay', 2, -19);
      for (let i = 0; i < 5; i++) {
        const k = (i / 4) * Math.PI;
        TR.obs.placePickup('corn', 1, -13.5 + i * 1.7, 0.62 + Math.sin(k) * 1.35);
      }
      for (let i = 0; i < 4; i++) TR.obs.placePickup('corn', 2, -20 - i * 1.7, 0.62);
      TR.obs.placePickup('gold', 0, -22, 0.72);
      TR.obs.placePickup('boost', 2, -27, 1.05);
      TR.fx.popup(0, 2.4, -8.5, '+30', '');
      G.needSteps = 3;
      api.updateHud();
      return;
    }

    if (name === 'boost') {
      api.setState('play');
      TR.obs.spawnDist = 946; TR.obs.powerDist = 1150;
      G.dist = 880; G.elapsed = 63; G.score = 31200;
      G.corn = 52; G.pumpkins = 7; G.golds = 3; G.nearMisses = 11; G.smashes = 4;
      G.chain = 55; G.mult = 4.5; G.bestMult = 4.5; G.chainTimer = 3;
      G.lane = 1; G.x = 0; G.boostT = 4.4; G.shield = false;
      G.farmerGap = 11.5; G.farmerX = 0.6; G.lungeTimer = 99;
      G.squashV = 2.2;
      TR.fx.setBoostLines(true);
      TR.obs.placeObstacle('fence', 1, -14);
      TR.obs.placeObstacle('knife', 0, -19);
      TR.obs.placeObstacle('oven', 2, -27);
      TR.obs.placeObstacle('hay', 0, -31);
      for (let i = 0; i < 5; i++) TR.obs.placePickup('corn', 1, -9 - i * 1.7, 0.62);
      TR.obs.placePickup('gold', 2, -17, 0.72);
      TR.obs.placePickup('shield', 0, -23, 1.05);
      // a fence has just been smashed: debris still in the air
      TR.fx.debris(0, 0.8, -5.5, 0.45, 0.3, 0.15);
      TR.fx.sparks(0, 1.2, -4, 12, true);
      TR.fx.popup(0, 2.5, -5, 'SMASH! +112', 'big');
      G.needSteps = 6;
      api.updateHud();
      return;
    }

    if (name === 'end') {
      G.dist = CFG.goalMeters; G.elapsed = 96.4; G.score = 48750;
      G.corn = 63; G.pumpkins = 9; G.golds = 4; G.nearMisses = 14; G.smashes = 6;
      G.bestMult = 6.5; G.powersGot = 5;
      if (G.missions[0]) G.missions[0].done = true;
      G.farmerGap = 10; G.farmerX = 2.4;
      api.endRun(true);
      G.endTimer = 0.01; // reveal the end card almost immediately
      G.needSteps = 16;
      return;
    }

    G.needSteps = 6;
  }
  return { setup: setup };
})();
