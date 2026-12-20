# Gurpy's Quest

A cartoon 2.5D top-down adventure game for the browser. Guide **Gurpy**, the black-suited hero, through a spooky five-floor school. You'll dig for treasure, craft keys and fork upgrades, hide from creatures in lockers, keep yourself fed, and finally battle the **Giant Baby Dragon**.

It's built with plain HTML, CSS and JavaScript (Canvas 2D and the Web Audio API). There are no libraries, no build step and no image or sound files: all artwork is drawn in code and all music and sound effects are synthesised live as chiptune.

**Art style:** everything is drawn to look like Cassidy's original marker drawing. That means thick wobbly black outlines, coloured-in marker streaks, and Gurpy with a big round head, spiky hair, sleepy eyes and a black suit. It also covers the shaggy brown monster, the hooded red-caped creature, the yellow classroom with pink curtains, and the row of hand-drawn hotbar boxes. The menus look like paper cards on a sheet of lined drawing paper and use a handwritten font (Patrick Hand).

---

## Contents

- [Quick start](#quick-start)
- [Controls](#controls)
- [How to win](#how-to-win)
- [The school](#the-school)
- [Health, food and death](#health-food-and-death)
- [Enemies](#enemies)
- [The final boss](#the-final-boss)
- [Items](#items)
- [Crafting recipes](#crafting-recipes)
- [Shop and vending machines](#shop-and-vending-machines)
- [Levels and XP](#levels-and-xp)
- [Saving](#saving)
- [Settings and accessibility](#settings-and-accessibility)
- [Tuning the game](#tuning-the-game)
- [Code structure](#code-structure)
- [Browser support](#browser-support)

---

## Quick start

**Option 1: open the file.** Download or clone the repo and double-click `index.html`.

**Option 2: run a local server** (recommended):

```sh
git clone https://github.com/jellybiens/girpysquest.git
cd girpysquest
python3 -m http.server 8000
# open http://localhost:8000
```

Press **New Game**, then **click once on the page** so the browser allows sound and music to start.

You can also host it on GitHub Pages or any static host. It only needs the files in this repo.

---

## Install as an app (PWA) with GitHub Pages

The game is a Progressive Web App. Once it's on GitHub Pages it can be installed to a phone, tablet or computer home screen and played offline.

1. On GitHub open **Settings → Pages**.
2. Under **Build and deployment** choose **Source: Deploy from a branch**.
3. Pick branch **`main`** and folder **`/ (root)`**, then **Save**.
4. After a minute the game is live at **https://jellybiens.github.io/girpysquest/**. The entry point is `index.html` in the repo root.
5. Open that link and use **Install app** (Chrome, Edge) or **Share → Add to Home Screen** (Safari on iPhone and iPad).

PWA files:

| File | Purpose |
|---|---|
| `index.html` | Entry point. Links the manifest and icons, and registers the service worker. |
| `manifest.webmanifest` | App name, icons, colours, fullscreen landscape display |
| `sw.js` | Service worker. Caches the game for offline play. |
| `icons/` | App icons drawn from the game's own Gurpy art (192, 512, maskable 512, Apple touch, favicon) |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |

All paths are relative, so the game works from the `/girpysquest/` sub-path or any other folder. **When you change game files, bump `VERSION` at the top of `sw.js`** (for example `gurpy-v2`) so installed copies pick up the update.

## Controls

### Keyboard and mouse

| Input | Action |
|---|---|
| **W A S D** / **Arrow keys** | Move in any direction |
| **Shift** | Sprint (faster than any enemy) |
| **Space** | Jump. Clears desks, tables and the boss's shockwaves. Press twice for a double jump once you own Bouncy Boots. |
| **E** | Interact with whatever is in reach |
| **Left click** | Interact (like E) when something is in reach, otherwise attack toward the mouse or use the selected item |
| **Hold F** | Eat: the selected food, or the first food you carry (holding stops you eating by accident) |
| **Hold left click** | Eat when food is selected in the hotbar |
| **R** | Pick up or put down a sleeping bag, crafting table or hideout |
| **1 – 8** / **Mouse wheel** | Select a hotbar slot |
| **I** or **B** | Open the backpack (items and recipes) |
| **M** | School map |
| **Esc** | Pause menu (also closes menus) |
| **Enter** | On the title screen: Continue, or start a New Game |

### Touchscreen

Turn the device sideways. On-screen controls appear automatically:

- **Joystick** (bottom left): move. Push it all the way to sprint.
- **⚔**: attack, interact or use.
- **Eat** (green): hold it to eat. It eats the selected food, or the first food you carry, and greys out when you have none.
- **E**: interact. **Jump**: jump. **R**: move objects.
- **Bag**, **Map**, **❚❚** (pause): top-left buttons.

On touch devices, attacks auto-aim at the nearest enemy.

---

## How to win

1. **Buy a fork.** You start in the safe Starting Classroom with 1 coin. Walk to the shop bag on the teacher's desk and buy the Fork for 1 coin. It's both your weapon and your digging tool.
2. **Dig.** Look for sparkly marks on carpets, floorboards and tiles. Stand on one and press **E** (or click) to dig up coins, wood, iron, copper, gold and diamonds. Dug spots refill after about 2½ minutes.
3. **Build a Crafting Table.** Collect **15 wood**, open the backpack (**B**), go to **Recipes** and craft it. Click it in the hotbar to place it, then press **E** next to it to open crafting.
4. **Craft the floor's key** at the table and **reach the required level** (see the table below).
5. **Climb.** Every floor has a **Safe Room** at the end of the main corridor with a locked staircase. Press **E** at the stairs with the key in your backpack. Your crafting table comes with you to the next floor.
6. **Defeat the Giant Baby Dragon** in the Boss Arena behind the Floor 5 Safe Room.

| To reach | Key needed | Key recipe | Level needed |
|---|---|---|---|
| Floor 2 | Iron Key | 20 iron | 15 |
| Floor 3 | Golden Key | 10 gold | 20 |
| Floor 4 | Copper Key | 15 copper + 3 gold | 25 |
| Floor 5 | Diamond Key | 3 diamonds + 5 gold | 30 |
| Boss Arena | none | none | none |

The objective line at the top of the screen always tells you what to do next.

---

## The school

Every floor has the same layout, so you can learn it: a long **Main Corridor** lined with lockers, with doors to nine rooms.

| Room | What's there |
|---|---|
| **Starting Classroom** (Floor 1) / **Landing** (Floors 2–5) | Safe. Shop bag, sleeping bags, a warm base. |
| **Classroom**, **Science Class**, **Art Class** | Desks to jump over, dig spots, the odd snack and loose fork |
| **Cafeteria** | Two vending machines, lunch tables, food and bent forks |
| **Gymnasium** | Big open space and wooden floor dig spots |
| **Library** | Tall bookshelves that block line of sight, carpet dig spots |
| **Storage Room** | Dark, with lots of dig spots and loose wood and iron |
| **Safe Room** | Safe. Sleeping bags and the locked staircase (or the Boss Arena door on Floor 5) |

Press **M** for the map. Green rooms are safe.

### Floor themes

| Floor | Theme | Notes |
|---|---|---|
| 1 | **Normal School** | Bright classrooms. Learn the basics. |
| 2 | **Christmas School** | Christmas trees, string lights, presents, snowy windows. Gold is common here. |
| 3 | **Kitty Cat School** | Black cat posters and statues, glowing eyes on the walls, dimmer lights. Copper is common. |
| 4 | **Kitty Cat School (Lights Out)** | Darker still. Extra hiding spot **under the stairs** in the corridor. Diamonds are more common. |
| 5 | **Giant Kitty Cat Floor** | Giant paw prints, a huge cat face in the Boss Arena, the final fight |

Enemies get faster, tougher and more likely to carry forks on each floor, and more of them spawn.

### Hiding

- **Lockers** line the corridor. Press **E** to hide inside. Enemies can't see you and give up the chase. Press **E** or click to come out.
- **Hideouts:** craft or buy a Hideout Kit and place it anywhere to make your own cardboard fort.
- **Under the stairs** (Floor 4 corridor): another place to hide.
- **Safe rooms:** enemies never enter, never spawn inside, and won't follow you in.

---

## Health, food and death

**Hearts.** Gurpy has **3 hearts**, shown top left. Damage can take half a heart at a time. Food and resting heal, but the maximum is always 3.

**Food bar.** It slowly empties as you play, faster while sprinting and slower in safe rooms or while hiding. At **0** you start losing ½ heart every 8 seconds, so keep snacks in your hotbar. To eat, **hold F** (or the green **Eat** button on a touchscreen), or select food and hold click.

**Resting.** In a safe room, press **E** on a sleeping bag to rest. It heals 1 heart, costs some food, saves the game, and has a 25-second cooldown. You can carry sleeping bags (**R**) to set up your own base.

**When Gurpy faints** you get two choices:

| Option | What happens |
|---|---|
| **Restart Level** | The current floor starts again from its beginning, with your items as they were when you arrived. You stay on the same floor. |
| **Pay to Revive** | Costs **25 coins**. Gurpy gets back up right where they fell, with full hearts and a moment of protection. |

If you don't choose within 15 seconds, the baby dragon gets hungry and gobbles Gurpy up in a cartoon animation. Gurpy is fine, and the floor restarts.

---

## Enemies

| | Brown Creature | Red-Caped Creature |
|---|---|---|
| Looks | Small, brown, big toothy mouth | Red cape, red pointy hat, jagged grin |
| Base health | 4 | 5 |
| Damage | ½ heart, or **1 heart with a fork** | ½ heart, or **1 heart with a fork** |

**Behaviour.** Each enemy is always in one of three moods:

1. **Wandering:** strolling around a room.
2. **Chasing (!):** it spotted you within about half a classroom and you're in its line of sight. It walks a little faster than you walk, and if you sprint it sprints too, but your sprint is faster.
3. **Searching (?):** it lost you round a corner, behind a bookshelf or because you hid. It checks where it last saw you, looks around, then goes back to wandering.

Enemies find their way around furniture. A chasing enemy close behind you will **follow you through doors**, but never into a safe room. They can **pick up bent forks** lying on the floor, so grab those yourself first (each gives 1 iron).

**Spawning.**
- A wave of **10 enemies** (+2 per floor) arrives every **3 minutes**, spread across the floor's rooms, never in safe rooms and never right on top of you.
- Defeated enemies come back after **5 minutes**. That's a separate timer from the waves.
- Enemies roam between rooms even when you can't see them.

**Rewards.** Defeating an enemy gives XP, usually a coin or two, and sometimes a scrap of material.

---

## The final boss

The **Giant Baby Dragon** lives in the Boss Arena on Floor 5. It doesn't breathe fire. It swipes with its **clawed wings**.

- **Wing swipe:** when a wing rises, a **red zone** flashes on the floor showing exactly where it will hit. Get out of it. A swipe does 1 heart.
- **Dizzy:** after attacking, the dragon gets dizzy (spinning eyes and stars). Hit it now for **1.5× damage**.
- **Phase 2** (below ⅔ health): faster wind-ups and double swipes, one with each wing.
- **Phase 3** (below ⅓ health): it also **leaps and slams** down, sending out a shockwave ring. **Jump** over the ring as it passes.
- Touching its body does ½ heart.

It has 160 health. A better fork makes a huge difference: the Diamond Fork does 8 damage per hit. Bring plenty of food. You can leave the arena to heal, and the dragon keeps its damage.

---

## Items

The hotbar has 8 slots and the backpack holds 24 in total (slots 1–8 are the hotbar). In the backpack, click an item and then another slot to move it.

### Weapons

| Weapon | Damage | Swing every | Dig speed |
|---|---|---|---|
| Fists | 1 | 0.25 s | can't dig |
| Fork | 2 | 0.24 s | ×1 |
| Copper Fork | 3 | 0.22 s | ×1.25 |
| Iron Fork | 4 | 0.21 s | ×1.5 |
| Gold Fork | 5.5 | 0.19 s | ×1.8 |
| Diamond Fork | 8 | 0.17 s | ×2.3 |
| Kunai | 2.5 | 0.13 s | can't dig |
| Double Spear | 4 (long reach) | 0.30 s | can't dig |
| Cleaver | 5 | 0.24 s | can't dig |
| Battle Axe | 9 | 0.40 s | can't dig |

The Kunai, Double Spear, Cleaver and Battle Axe come from Cassidy's drawing and are crafted at a Crafting Table. Only forks can dig, so keep one in your backpack.

### Food

| Food | Hearts | Food bar | Extra |
|---|---|---|---|
| Burger | +1½ | +45 | |
| Hot Dog | +1 | +35 | |
| Apple | +½ | +20 | |
| Banana | +½ | +20 | |
| Water | +½ | +15 | |
| Cola | +½ | +15 | Small speed boost (8 s) |
| Energy Drink | +½ | +15 | Speed boost (15 s) |

Food turns up around the school and comes back after a while. The cafeteria vending machines always have some.

### Materials

Wood, Iron, Copper, Gold and Diamonds come from digging, enemies and loose pickups. Each floor's dig spots favour the material its key needs.

### Other items

| Item | Use |
|---|---|
| Crafting Table | Click to place, **E** to craft, **R** to pack it up again |
| Hideout Kit | Click to place a hideout, **E** to hide inside |
| Keys | Unlock the staircase in each floor's Safe Room |

---

## Crafting recipes

The Crafting Table itself is made by hand from the backpack. Everything else needs a placed Crafting Table.

| Result | Ingredients |
|---|---|
| Crafting Table | 15 wood (hand-craft) |
| Iron Key | 20 iron |
| Golden Key | 10 gold |
| Copper Key | 15 copper + 3 gold |
| Diamond Key | 3 diamonds + 5 gold |
| Copper Fork | any weaker fork + 6 copper |
| Iron Fork | any weaker fork + 10 iron |
| Gold Fork | any weaker fork + 8 gold |
| Diamond Fork | any weaker fork + 3 diamonds |
| Hideout Kit | 6 wood + 2 iron |
| Kunai | 8 iron + 2 wood |
| Double Spear | 8 wood + 6 iron |
| Cleaver | 12 iron + 4 copper |
| Battle Axe | 10 wood + 6 gold + 1 diamond |

Upgrades keep your fork in the same slot and make it stronger. For example, Fork + Gold = Gold Fork. You can't craft anything you don't have the materials for.

---

## Shop and vending machines

**Shop bag** (Starting Classroom, and the Landing on every later floor):

| Item | Price | Available from |
|---|---|---|
| Fork | 1 coin | Floor 1 |
| Hideout Kit | 6 coins | Floor 2 |
| Bouncy Boots (double jump) | 30 coins | Floor 2 |

The shop bag also has a **Tutorial** button that explains every system.

**Vending machines** (Cafeteria): each holds 3 of every snack and restocks 2 minutes after you buy something.

| Snack | Price |
|---|---|
| Apple, Banana, Water | 1 coin |
| Hot Dog, Cola | 2 coins |
| Energy Drink, Burger | 3 coins |

---

## Levels and XP

Your **level** is separate from the **floor** you're on. You earn XP by:

| Action | XP |
|---|---|
| Digging a spot | 25 |
| Defeating an enemy | 35 |
| Crafting | 60 |
| Picking something up | 3 |

Each level needs a little more XP than the last (20 + 3 × current level). The XP bar sits under your hearts.

---

## Saving

- The game **saves automatically** every 20 seconds, on every room change, after crafting or buying, when you rest, and when you leave the tab.
- Saves are stored in the browser's **localStorage**, so they're kept per browser and per device.
- The title screen offers **Continue**, **New Game** and **Reset Game** (deletes the save after you confirm).
- The pause menu has **Save game** and **Save & quit to title**.
- A small "✓ Saved" badge appears bottom right after each save.

The save holds your floor, room and position, hearts, food, coins, XP and level, inventory, crafted items, placed objects, dig spot timers, progress flags, unlocked floors, stats and the boss's health.

---

## Settings and accessibility

- **Music** and **sound effect** volume sliders, plus a **screen shake** toggle (pause menu → Settings).
- The game pauses automatically when you switch tabs.
- Everything you can interact with gets a soft glowing outline and a prompt such as **"[E] Open Locker"** when you're close enough. Interaction ranges are forgiving.
- Important information never relies on colour alone: hearts show "2.5 / 3", the food bar says "Hungry!", recipes mark ingredients with ✓ and ✗.
- Food has to be held to eat, so you won't use it up by accident.
- Short tips appear the first time you meet each new system.
- Exits glow slightly in dark rooms so you can always find the way out.
- Animations are skipped when the system has "reduce motion" turned on.

---

## Tuning the game

Every number lives in **`js/config.js`**, so you can rebalance without touching game logic:

- Player walk and sprint speed, jump height, hunger drain, resting
- Enemy speed, detection range, damage, health, fork chance and per-floor scaling
- Spawn wave size and timing, the defeated-enemy respawn timer, max enemies alive
- Weapon damage and cooldowns, food values, vending prices and stock
- Loot tables per floor, dig time and refill time
- Crafting recipes, keys per floor, level requirements, XP rewards
- Boss health, speed, telegraph and recovery times, damage
- Revival cost, starting coins and floor colour palettes

All artwork is in **`js/art.js`** as drawing functions, so you can swap in sprite images later without changing anything else.

---

## Code structure

```
index.html          entry point, loads the scripts in order
styles.css          page frame, menus, touch controls
js/
  config.js         all tunable values and item definitions
  util.js           math helpers, seeded random, keyboard/mouse/touch input
  audio.js          chiptune synth: sound effects and per-floor music
  art.js            marker-style art: wobbly outlines, characters, dragon, weapons, furniture, rooms, icons
  world.js          floor and room builder, doors, collisions, line of sight, BFS pathfinding
  inventory.js      hotbar and backpack, crafting, loot rolls
  player.js         movement, jumping, attacks, digging, eating, hiding, XP
  enemies.js        enemy AI states, spawning, door-following, the dragon boss
  interactions.js   doors, stairs, lockers, shop, vending, crafting table, resting, moving objects
  ui.js             canvas HUD and all DOM menus
  save.js           localStorage save/load and settings
  game.js           main loop, rendering, lighting, camera, room and floor flow, effects
```

**How it fits together**

- Rendering happens on one canvas at 960×600 logical pixels, scaled to fit the window and sharp on high-DPI screens. Room backgrounds are drawn once and cached. Furniture, characters and pickups are sorted by their y position each frame for the 2.5D overlap.
- Each room has a tile grid. Enemies use breadth-first-search distance fields to path around furniture toward Gurpy.
- Floors are built from a seeded random generator, so a floor's layout is the same every time you play it.
- Menus are HTML overlays, so the keyboard, screen readers and buttons all work normally.

---

## Browser support

Any modern desktop browser (Chrome, Edge, Firefox, Safari) works, as do phones and tablets in landscape. No internet connection is needed once the files are loaded. The only thing it fetches is the Patrick Hand font from Google Fonts, and it falls back to a system font without it.
