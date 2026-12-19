'use strict';
// =============================================================
// GIRPY — config.js
// Every tunable game value lives here so it is easy to adjust.
// =============================================================

const T = 40; // tile size in pixels

const CONFIG = {
  view: { w: 960, h: 600 },
  startingCoins: 1,
  revivalCost: 25,
  reviveChoiceSeconds: 15,
  autosaveSeconds: 20,

  player: {
    walkSpeed: 135,
    sprintSpeed: 215,
    jumpVelocity: 430,      // peak ≈ doorway height
    gravity: 1250,
    maxHearts: 3,
    invulnSeconds: 1.0,
    hungerMax: 100,
    hungerDrainPerSecond: 0.3,
    sprintHungerMultiplier: 2.2,
    starvingDamageInterval: 8,
    starvingDamage: 0.5,
    interactRange: 58,
    lowObstacleClearance: 22, // jump higher than this to pass over desks/tables
    eatHoldSeconds: 0.6,      // hold to eat: prevents accidental consumption
    restHeal: 1,
    restHungerCost: 12,
    restCooldown: 25,
  },

  enemies: {
    walkSpeed: 150,          // a little faster than Girpy walking
    sprintSpeed: 196,        // slower than Girpy sprinting
    wanderSpeedFactor: 0.42,
    detectRadius: 175,       // about half a classroom
    chaseRadiusFactor: 1.7,
    loseSightSeconds: 1.3,
    searchSeconds: 5,
    attackRange: 36,
    attackWindup: 0.3,
    attackCooldown: 1.2,
    damageNoFork: 0.5,
    damageFork: 1,
    hp: { brown: 4, red: 5 },
    forkChanceBase: 0.12,
    forkChancePerFloor: 0.12,
    speedMultPerFloor: 0.05,
    hpMultPerFloor: 0.35,
    detectMultPerFloor: 0.06,
    followThroughDoorRange: 260,
    roomHopMin: 12,
    roomHopMax: 30,
    coinDropChance: 0.65,
    scrapDropChance: 0.3,
  },

  spawning: {
    cycleSeconds: 180,          // a new wave every 3 minutes
    perCycle: 10,               // enemies per wave
    perCycleBonusPerFloor: 2,
    maxAlive: 14,
    maxAliveBonusPerFloor: 3,
    defeatedRespawnSeconds: 300, // separate 5-minute timer for defeated enemies
    minDistanceFromPlayer: 240,
  },

  weapons: {
    fists:        { damage: 1,   cooldown: 0.25, range: 40, tier: 0, digSpeed: 0 },
    fork:         { damage: 2,   cooldown: 0.24, range: 54, tier: 1, digSpeed: 1 },
    fork_copper:  { damage: 3,   cooldown: 0.22, range: 56, tier: 2, digSpeed: 1.25 },
    fork_iron:    { damage: 4,   cooldown: 0.21, range: 58, tier: 3, digSpeed: 1.5 },
    fork_gold:    { damage: 5.5, cooldown: 0.19, range: 60, tier: 4, digSpeed: 1.8 },
    fork_diamond: { damage: 8,   cooldown: 0.17, range: 64, tier: 5, digSpeed: 2.3 },
  },

  food: {
    hotdog: { heal: 1,   food: 35 },
    burger: { heal: 1.5, food: 45 },
    apple:  { heal: 0.5, food: 20 },
    banana: { heal: 0.5, food: 20 },
    energy: { heal: 0.5, food: 15, speed: 1.25, speedTime: 15 },
    cola:   { heal: 0.5, food: 15, speed: 1.15, speedTime: 8 },
    water:  { heal: 0.5, food: 15 },
  },

  vending: {
    restockSeconds: 120,
    stock: 3,
    prices: { apple: 1, banana: 1, water: 1, hotdog: 2, cola: 2, energy: 3, burger: 3 },
  },

  shop: {
    fork: { price: 1, floor: 1 },
    hideout_kit: { price: 6, floor: 2 },
    boots: { price: 30, floor: 2 },
  },

  dig: { seconds: 1.0, regenSeconds: 150 },

  // Weighted loot tables per floor: [item, weight, min, max]
  loot: {
    1: [['coin', 30, 1, 3], ['wood', 32, 2, 4], ['iron', 26, 2, 4], ['copper', 6, 1, 2], ['gold', 5, 1, 2], ['diamond', 1, 1, 1]],
    2: [['coin', 28, 1, 3], ['wood', 12, 1, 3], ['iron', 14, 1, 3], ['copper', 12, 1, 3], ['gold', 30, 1, 3], ['diamond', 4, 1, 1]],
    3: [['coin', 28, 2, 4], ['wood', 10, 1, 3], ['iron', 12, 1, 3], ['copper', 30, 2, 4], ['gold', 14, 1, 2], ['diamond', 6, 1, 1]],
    4: [['coin', 28, 2, 4], ['wood', 8, 1, 3], ['iron', 10, 1, 3], ['copper', 12, 1, 3], ['gold', 22, 1, 3], ['diamond', 20, 1, 1]],
    5: [['coin', 35, 2, 5], ['wood', 8, 1, 3], ['iron', 10, 1, 3], ['copper', 10, 1, 3], ['gold', 22, 1, 3], ['diamond', 15, 1, 1]],
  },

  recipes: [
    { out: 'crafting_table', needs: { wood: 15 }, table: false },
    { out: 'key_iron',    needs: { iron: 20 }, table: true },
    { out: 'key_gold',    needs: { gold: 10 }, table: true },
    { out: 'key_copper',  needs: { copper: 15, gold: 3 }, table: true },
    { out: 'key_diamond', needs: { diamond: 3, gold: 5 }, table: true },
    { out: 'fork_copper',  needs: { copper: 6 },  forkBelow: 2, table: true },
    { out: 'fork_iron',    needs: { iron: 10 },   forkBelow: 3, table: true },
    { out: 'fork_gold',    needs: { gold: 8 },    forkBelow: 4, table: true },
    { out: 'fork_diamond', needs: { diamond: 3 }, forkBelow: 5, table: true },
    { out: 'hideout_kit', needs: { wood: 6, iron: 2 }, table: true },
  ],

  // key needed to leave each floor
  floorKeys: { 1: 'key_iron', 2: 'key_gold', 3: 'key_copper', 4: 'key_diamond' },
  // level needed to climb to a floor (level and floor are separate variables)
  floorUnlockLevel: { 2: 15, 3: 20, 4: 25, 5: 30 },

  xp: { dig: 25, kill: 35, craft: 60, pickup: 3 },
  xpForLevel: (level) => 20 + 3 * level,

  boss: {
    hp: 160,
    speed: [0, 62, 82, 100],
    telegraph: [0, 0.95, 0.72, 0.52],
    recover: [0, 1.45, 1.2, 1.0],
    swipeRadius: 150,
    swipeAngle: 1.25,
    swipeDamage: 1,
    contactDamage: 0.5,
    ringDamage: 0.5,
    recoverDamageMult: 1.5,
  },

  floors: {
    1: { name: 'Normal School', light: 1.0, music: 'f1',
      pal: { wall: '#8fc3e0', wain: '#3f78a0', floor: '#d9cfbd', floor2: '#cfc4b0', boards: '#c99a62', boards2: '#b98a54', carpet: '#b8323a', trim: '#2b4f6b', door: '#b5743c' } },
    2: { name: 'Christmas School', light: 0.92, music: 'f2',
      pal: { wall: '#3f9a63', wain: '#a8323a', floor: '#e6ecef', floor2: '#d5dde2', boards: '#b58b5a', boards2: '#a47a4b', carpet: '#1f6e46', trim: '#f2f2f2', door: '#8a3b2a' } },
    3: { name: 'Kitty Cat School', light: 0.74, music: 'f3',
      pal: { wall: '#5b4a75', wain: '#2c2140', floor: '#7a6a8a', floor2: '#6e5e7e', boards: '#6b5373', boards2: '#5d4766', carpet: '#2a1d3a', trim: '#ffd23f', door: '#3b2a4f' } },
    4: { name: 'Kitty Cat School (Lights Out)', light: 0.55, music: 'f4',
      pal: { wall: '#3a2d4a', wain: '#1a1226', floor: '#55475f', floor2: '#4b3e55', boards: '#4f3d57', boards2: '#45344d', carpet: '#1d1428', trim: '#c6ff4f', door: '#2a1e38' } },
    5: { name: 'Giant Kitty Cat Floor', light: 0.62, music: 'f5',
      pal: { wall: '#2e1f3d', wain: '#120a1a', floor: '#463650', floor2: '#3d2e47', boards: '#463650', boards2: '#3d2e47', carpet: '#5a1e3a', trim: '#ff5fa2', door: '#24162f' } },
  },
};

// Item definitions. Art for each id is drawn in art.js (drawIcon).
const ITEMS = {
  fork:         { name: 'Fork', type: 'weapon', desc: 'Weapon and digging tool.' },
  fork_copper:  { name: 'Copper Fork', type: 'weapon', desc: 'Stronger and digs faster.' },
  fork_iron:    { name: 'Iron Fork', type: 'weapon', desc: 'Solid iron prongs.' },
  fork_gold:    { name: 'Gold Fork', type: 'weapon', desc: 'Shiny and powerful.' },
  fork_diamond: { name: 'Diamond Fork', type: 'weapon', desc: 'The ultimate fork.' },
  wood:    { name: 'Wood Scraps', type: 'material', desc: 'Used for crafting.' },
  iron:    { name: 'Iron Scraps', type: 'material', desc: 'Used for keys and upgrades.' },
  copper:  { name: 'Copper Scraps', type: 'material', desc: 'Used for upgrades and keys.' },
  gold:    { name: 'Gold Scraps', type: 'material', desc: 'Used for the Golden Key.' },
  diamond: { name: 'Diamond', type: 'material', desc: 'Very rare!' },
  hotdog: { name: 'Hot Dog', type: 'food', desc: '+1 heart, very filling.' },
  burger: { name: 'Burger', type: 'food', desc: '+1.5 hearts, the most filling.' },
  apple:  { name: 'Apple', type: 'food', desc: '+½ heart.' },
  banana: { name: 'Banana', type: 'food', desc: '+½ heart.' },
  energy: { name: 'Energy Drink', type: 'food', desc: '+½ heart and a speed boost.' },
  cola:   { name: 'Cola', type: 'food', desc: '+½ heart and a small speed boost.' },
  water:  { name: 'Water', type: 'food', desc: '+½ heart, refreshing.' },
  crafting_table: { name: 'Crafting Table', type: 'placeable', desc: 'Click to place it. Press E on it to craft.' },
  hideout_kit:    { name: 'Hideout Kit', type: 'placeable', desc: 'Click to build a cardboard hideout.' },
  key_iron:    { name: 'Iron Key', type: 'key', desc: 'Opens the stairs to Floor 2.' },
  key_gold:    { name: 'Golden Key', type: 'key', desc: 'Opens the stairs to Floor 3.' },
  key_copper:  { name: 'Copper Key', type: 'key', desc: 'Opens the stairs to Floor 4.' },
  key_diamond: { name: 'Diamond Key', type: 'key', desc: 'Opens the stairs to Floor 5.' },
};
