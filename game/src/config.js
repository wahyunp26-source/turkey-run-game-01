// Turkey Run: Gobble Dash — tuning and palette.
// Every number the rest of the game argues about lives here.

const CONFIG = {
  // The canvas is a fixed stage; the page scales it to fit the window.
  viewWidth: 1280,
  viewHeight: 720,
  groundY: 606, // the dirt line the turkey's feet land on

  // The run.
  escapeDistanceM: 1200, // reach the forest line and the turkey is free
  pixelsPerMeter: 46,
  startSpeed: 372, // px per second, world scroll
  maxSpeed: 812,
  speedRamp: 7.5, // px per second gained per second of running
  gravity: 2350,
  jumpVelocity: 905,
  flapVelocity: 690, // the mid-air second jump, a wing flap
  duckFastFall: 2600, // extra downward pull while ducking in the air

  // The turkey.
  turkeyX: 318, // fixed screen x; the world runs past him
  turkeyWidth: 96,
  turkeyHeight: 88,
  duckHeight: 54,
  startHearts: 3,
  invincibleSec: 1.35, // grace after a hit

  // The farmer. danger runs 0 (far behind) to 1 (hands on the turkey).
  dangerFromHit: 0.34,
  dangerCreep: 0.0075, // per second, the farmer never truly gives up
  dangerRelief: 0.055, // per second of clean running, he falls back
  dangerNearMissRelief: 0.045,

  // Scoring.
  cornPoints: 10,
  pumpkinPoints: 25,
  goldenCornPoints: 60,
  nearMissPoints: 25,
  comboWindowSec: 2.6, // collect again within this to grow the combo
  comboPerStep: 4, // pickups per multiplier step
  maxMultiplier: 8,

  // Spawning, in pixels of world travel between events.
  obstacleGapMin: 430,
  obstacleGapMax: 760,
  harvestGapMin: 300,
  harvestGapMax: 640,

  // Sunset palette, shared by every layer of the render.
  colors: {
    skyTop: "#3b2d5c",
    skyMid: "#a03d63",
    skyLow: "#e2703a",
    skyGlow: "#ffb347",
    sun: "#ffd98a",
    sunCore: "#fff3c4",
    hillFar: "#6d3b5e",
    hillNear: "#7c452f",
    fieldFar: "#a8642f",
    fieldNear: "#8a5227",
    dirt: "#6e4525",
    dirtDark: "#59371d",
    grass: "#7d8f2e",
    trunk: "#4a3220",
    leafRed: "#c2451e",
    leafOrange: "#e07b26",
    leafGold: "#eda93a",
    cream: "#fff6e3",
    ink: "#2c1a12",
  },
};
