# Girpy's Quest

A cartoon 2.5D top-down adventure game for the browser, built with plain HTML, CSS and JavaScript (canvas + Web Audio, no libraries, no build step).

Guide Girpy, the black-suited hero, through a spooky five-floor school: dig for treasure, craft keys and fork upgrades, hide from creatures in lockers, and defeat the Giant Baby Dragon on Floor 5.

## Running it

Open `index.html` in a modern desktop browser, or serve the folder with any static server:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Click once on the page so the chiptune music and sound effects can start. Progress saves automatically in the browser (localStorage).

## Controls

| Key | Action |
|---|---|
| W A S D / Arrows | Move |
| Shift | Sprint |
| Space | Jump (double jump with Bouncy Boots) |
| E or left click | Interact: doors, lockers, shop, dig, rest, craft |
| Left click | Attack when nothing is in reach |
| Hold click or F | Eat selected food |
| R | Pick up / put down sleeping bags, crafting tables, hideouts |
| 1–8 / mouse wheel | Select hotbar slot |
| I or B | Backpack and recipes |
| M | Map |
| Esc | Pause |

On touchscreens there is a joystick and on-screen buttons (play with the device sideways).

## How to progress

1. Buy the fork from the shop bag on the desk in the starting classroom (1 coin).
2. Dig sparkly floor spots with E to find coins, wood, iron, copper, gold and diamonds.
3. Collect 15 wood and craft a Crafting Table from the backpack, then place it.
4. Craft the floor's key at the table (Floor 1: Iron Key, 20 iron) and reach the required level (Floor 2 needs Level 15).
5. Unlock the stairs in the Safe Room at the end of each corridor.
6. Defeat the Giant Baby Dragon in the Boss Arena on Floor 5.

## Code layout

| File | Purpose |
|---|---|
| `js/config.js` | Every tunable value: speeds, damage, spawning, recipes, loot, boss, items |
| `js/util.js` | Math helpers, seeded random, keyboard/mouse/touch input |
| `js/audio.js` | Chiptune sound effects and music sequencer (Web Audio) |
| `js/art.js` | All procedural cartoon artwork: characters, furniture, icons, rooms |
| `js/world.js` | Floors, rooms, doors, collisions, pathfinding grid |
| `js/inventory.js` | Hotbar, backpack, crafting, loot |
| `js/player.js` | Movement, jumping, combat, eating, digging, hiding |
| `js/enemies.js` | Enemy AI (wander/search/chase), spawning, the dragon boss |
| `js/interactions.js` | Doors, lockers, shop, vending, resting, moving objects |
| `js/ui.js` | HUD and menus |
| `js/save.js` | Autosave with localStorage |
| `js/game.js` | Main loop, rendering, lighting, room and floor flow |
