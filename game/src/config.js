// Gobble Dash — tuning constants and stage definitions.
// One file, one job: every number the game balances lives here.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452;
export const ESCAPE_DISTANCE = 3000; // metres to the woods: reach it and you are free

// The turkey's body numbers.
export const TURKEY = {
  w: 46,
  h: 52,
  runSpeed: 265,
  jumpSpeed: 560,
  flapSpeed: 430,
  gravity: 1500,
  maxFall: 720,
  startX: 170,
};

// The farmer's chase numbers. He is slower than a sprinting turkey but never
// stops, and he quickens as the stages get harder. The turkey's own running
// pushes him back (see farmer.js), so sprinting away gains ground and
// dawdling loses it.
export const FARMER = {
  w: 54,
  h: 96,
  baseSpeed: 150,
  chaseSpeed: 130,
  searchSpeed: 60,
  catchRange: 46,
};

// Three stages of the escape: farmyard, barn, kitchen. Each stage changes the
// backdrop, the hazards that spawn and how fast the world gets.
export const STAGES = [
  {
    name: 'FARMYARD',
    from: 0,
    to: 1000,
    sky: ['#f9cf7d', '#f2a95c'],
    ground: '#8a5a2b',
    grass: '#7fae4e',
    scroll: 210,
    spawnEvery: 1.15,
    farmerBoost: 0,
  },
  {
    name: 'BARN',
    from: 1000,
    to: 2000,
    sky: ['#e8a35c', '#c97b3d'],
    ground: '#6e4520',
    grass: '#8a6a34',
    scroll: 245,
    spawnEvery: 0.95,
    farmerBoost: 14,
  },
  {
    name: 'KITCHEN',
    from: 2000,
    to: ESCAPE_DISTANCE,
    sky: ['#d98a4e', '#a8542e'],
    ground: '#5d3a1e',
    grass: '#9c7a3a',
    scroll: 280,
    spawnEvery: 0.8,
    farmerBoost: 30,
  },
];

// Points for everything worth doing.
export const SCORE = {
  corn: 50,
  metre: 1,
  hideBonus: 120,
  stageBonus: 250,
};
