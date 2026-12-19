'use strict';
// =============================================================
// GURPY — config.js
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
    walkSpeed: 150,          // a little faster than Gurpy walking
    sprintSpeed: 196,        // slower than Gurpy sprinting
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
    // extra weapons from Cassidy's drawing (they can't dig — only forks dig)
    kunai:      { damage: 2.5, cooldown: 0.13, range: 50, tier: 0, digSpeed: 0 },
    spear:      { damage: 4,   cooldown: 0.30, range: 86, tier: 0, digSpeed: 0 },
    cleaver:    { damage: 5,   cooldown: 0.24, range: 56, tier: 0, digSpeed: 0 },
    battle_axe: { damage: 9,   cooldown: 0.40, range: 70, tier: 0, digSpeed: 0 },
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
    { out: 'kunai',      needs: { iron: 8, wood: 2 }, table: true },
    { out: 'spear',      needs: { wood: 8, iron: 6 }, table: true },
    { out: 'cleaver',    needs: { iron: 12, copper: 4 }, table: true },
    { out: 'battle_axe', needs: { wood: 10, gold: 6, diamond: 1 }, table: true },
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
      pal: { wall: '#ffe04a', ceil: '#a9a9a9', curtain: '#c2337a', wain: '#c2337a', floor: '#f7f2e6', floor2: '#ece5d3', boards: '#f3e2bd', boards2: '#ead5a8', carpet: '#c2337a', trim: '#151515', door: '#b0703a' } },
    2: { name: 'Christmas School', light: 0.95, music: 'f2',
      pal: { wall: '#5cbf60', ceil: '#eeeeee', curtain: '#d8322b', wain: '#d8322b', floor: '#f8f8f8', floor2: '#eaeef0', boards: '#efd3a6', boards2: '#e4c48f', carpet: '#2f8f46', trim: '#151515', door: '#8a3b2a' } },
    3: { name: 'Kitty Cat School', light: 0.78, music: 'f3',
      pal: { wall: '#a989db', ceil: '#5a5a5a', curtain: '#202020', wain: '#3d2c5a', floor: '#ece4f3', floor2: '#ddd2e8', boards: '#d9c4ae', boards2: '#ccb59c', carpet: '#3b2b55', trim: '#ffd23f', door: '#4a3566' } },
    4: { name: 'Kitty Cat School (Lights Out)', light: 0.6, music: 'f4',
      pal: { wall: '#7a5cad', ceil: '#3a3a3a', curtain: '#151515', wain: '#2a1d3a', floor: '#d8cfe3', floor2: '#cbc0d8', boards: '#b9a48d', boards2: '#ab957d', carpet: '#2a1d3a', trim: '#c6ff4f', door: '#2e2242' } },
    5: { name: 'Giant Kitty Cat Floor', light: 0.66, music: 'f5',
      pal: { wall: '#4b3566', ceil: '#262626', curtain: '#ff5fa2', wain: '#ff5fa2', floor: '#cdc2d8', floor2: '#c0b4cc', boards: '#a998b6', boards2: '#9d8bab', carpet: '#c2337a', trim: '#ff5fa2', door: '#24162f' } },
  },
};

// Item definitions. Art for each id is drawn in art.js (drawIcon).
const ITEMS = {
  fork:         { name: 'Fork', type: 'weapon', desc: 'Weapon and digging tool.' },
  fork_copper:  { name: 'Copper Fork', type: 'weapon', desc: 'Stronger and digs faster.' },
  fork_iron:    { name: 'Iron Fork', type: 'weapon', desc: 'Solid iron prongs.' },
  fork_gold:    { name: 'Gold Fork', type: 'weapon', desc: 'Shiny and powerful.' },
  fork_diamond: { name: 'Diamond Fork', type: 'weapon', desc: 'The ultimate fork.' },
  kunai:      { name: 'Kunai', type: 'weapon', desc: 'Super fast little blade. Can\'t dig.' },
  spear:      { name: 'Double Spear', type: 'weapon', desc: 'Long reach, pointy at both ends. Can\'t dig.' },
  cleaver:    { name: 'Cleaver', type: 'weapon', desc: 'Strong and quick. Can\'t dig.' },
  battle_axe: { name: 'Battle Axe', type: 'weapon', desc: 'Huge damage, slower swing. Can\'t dig.' },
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
