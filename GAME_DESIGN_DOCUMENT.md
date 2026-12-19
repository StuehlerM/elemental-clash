# Elemental Clash — Game Design Document (GDD)

**Title:** Elemental Clash  
**Genre:** 2D Physics-Based Elemental Arena Brawler, Training Dojo & Obstacle Run (1v1 Local, 1P vs AI, Sandbox, Obstacle Run & Adaptive Training Dojo)  
**Target Audience:** Friends & families playing together on one keyboard, plus casual solo play  
**Platform:** Web Browser (HTML5 Canvas + Vanilla JavaScript — zero install, zero build step, works offline by opening `index.html`)

---

## 1. Core Design Pillars

1. **5-Key Simplicity:** No mouse aiming, no 12-button combos, no directional command inputs. Just **Left, Right, Jump, Shield/Special, and Attack**.
2. **Smart Auto-Aim:** Attacks automatically arc toward the opponent so newcomers jump right in cleanly (toggleable to `Directional` on Character Select).
3. **Playable Real-Physics Chemistry:** Elements have mass, gravity, buoyancy, temperature, and live transformations (`Water + Fire → Steam`, `Fire + Stone → Lava`, `Ice + Fire → Water`, `Water + Lava → Stone + Steam`).
4. **Calm, High-Clarity Visuals:** Sunlit-dojo storybook aesthetic with muted layered backdrops, bold ink outlines (`#272c36`) around fighters and stones, capped particle counts, and crisp reaction callouts (`STEAM!`, `LAVA!`, `MELT!`, `FREEZE!`).
5. **Five Play Modes:** **1v1 Duel**, **1P vs AI** (Easy / Normal / Clever), **Sandbox** (no KOs), **Obstacle Run** (3 handcrafted side-scrolling courses for 1P Solo or 2P Couch Co-op), and **Training Dojo** (adaptive per-fighter arenas with 45 live skill drills).

---

## 2. Controls & Accessibility (100% Keyboard, Optional Mouse in Menus)

### 5-Key Control Layout

| Action | Player 1 (Left Side) | Player 2 (Right Side) | Behavior |
| :--- | :--- | :--- | :--- |
| **Move Left** | `A` | `←` | Run left (forgiving acceleration & air control) |
| **Move Right** | `D` | `→` | Run right |
| **Jump** | `W` | `↑` | Jump + Double Jump (with coyote time & jump buffer; Juno has Triple Jump) |
| **Shield / Special** | `S` | `↓` | **Hold to raise an Elemental Shield / Guard** — or **Press Down on Kenji** for **Flame Sweep & Redirect**, **Press Down on Nova** for **Storm Lightning** *(no block!)*, **Press Down mid-air on Petra** for **Seismic Slam**, **Tap Down on Torin** to **Recall Boomerang**, or **Hold Down on ground with Zephyr** to meditate into **Sky Trance** |
| **Attack** | `Space` *(or `F` / `E`)* | `Enter` *(or `Right Shift` / `Numpad 0` / `/`)* | **Tap:** Quick attack.<br>**Hold (~0.45s) & Release:** Charged Super Attack! |

*Global Shortcuts:* `Esc` / `P` = Pause, `M` = Mute/Unmute Sound, `G` = Elements & Controls Guide, `H` = Toggle Controls Ribbon (and Dojo HUD), `R` = Quick Rematch (on victory screen) or Reset Dojo (in Training Dojo).  
*Training Dojo Shortcuts:* `1`–`9` = Instant Live Fighter Switch, `T` = Passive / Active Dummy, `V` = Toggle Low HP (`36%`), `R` = Reset Dojo, `C` = Toggle Chi (On / Unlimited).

### Optional Chi System (Toggle with `C` on Character Select)
- Can be toggled **On** or **Off (Unlimited)** on Character Select.
- Every fighter has a **100 Chi** 4-segment bar below their HP bar.
- **Tap Attack** spends **24 Chi**; **Charged Super** spends **40 Chi**.
- Refills smoothly (`26 Chi/sec`) after a brief `0.65s` pause; blocking a hit with your Shield restores **`+10` Chi**.

---

## 3. Real-Physics Elemental Chemistry System

Every elemental body runs in a unified fixed-timestep (`60 Hz`) 2D physics simulation with position, velocity, mass, gravity scale, restitution, temperature, and elemental state.

### Elemental Reaction Matrix

| Collision / Combination | Result | Physical & Gameplay Effect |
| :--- | :--- | :--- |
| **Water + Fire** | **STEAM!** | Neutralizes both projectiles with a hiss; spawns buoyant rising Steam clouds that give gentle upward thermal lift. |
| **Fire + Stone** *(Rock / Pillar)* | **LAVA!** | Fire heats stones until they melt into heavy dripping **Molten Lava** globs and bubbling floor puddles. |
| **Water + Lava** | **STONE + STEAM!** | Quenches lava back into solid cooled **Stone** chunks plus a burst of rising **Steam**. |
| **Fire + Ice** *(or Lava + Ice)* | **MELT → WATER!** | Melts solid Ice shards and pools into splashing liquid **Water** droplets. |
| **Frost / Ice + Water** | **FREEZE → ICE!** | Maren's Octopus Frost or Frost Lance freezes water droplets and pools into solid **Ice chunks**. |
| **Air / Fans + Projectiles** | **DEFLECT / PARRY!** | Reverses stones, fireballs, water, and projectiles back at the sender! |

---

## 4. Fighter Roster

Four elemental casters plus four martial specialists, displayed in a 4×2 Character Select grid with live portraits, physics-driven hair/capes/braids, and asymmetric stat profiles:

| Fighter | Style / Role | Max HP | Speed | Tap CD | Tap / Hold / Down (Alt) |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Maren** | Water · Tide Weaver | **99** | 350 | 0.43s | Water Whip / Frost Lance / Octopus Frost *(Freeze pools, surf puddles, hold Down in water to heal, hold Jump mid-air for Water Jet Flight)* |
| **Kenji** | Fire · Flame Striker | **97** | 404 | 0.31s | Ember / Fire Daggers / Flame Whip / **Sweep & Redirect** *(No block — low Flame Sweep redirects lightning & blasts!)* |
| **Petra** | Earth · Stone Guardian | **120** | 328 | 0.36s | Seismic Kick / Meteor Rock / Stone Wall / Slam *(Heavy tank, Seismic Sense, shove Stone Walls, warp metal blades, mid-air Seismic Slam)* |
| **Zephyr** | Air · Wind Monk | **92** | 412 | 0.42s | Gale Crescent / Elemental Cyclone / Wind Bubble *(Deflect shots, sprint for Air Scooter, infuse Cyclones, hold Down on ground to meditate into **Sky Trance** & glide)* |
| **Satsuki** | War Fans · Jade Duelist | **105** | 392 | 0.36s | Fan Dance *(3-hit combo)* / Whirlwind Lunge / Jade Parry *(Reflects shots for Riposte dash-cut & throws melee attackers behind you)* |
| **Torin** | Boomerang · Frost Scout | **105** | 382 | 0.35s | Starsteel Sword / Ricochet Boomerang *(1 out at a time; catch refunds Chi & cooldown)* / Iron Brace / Recall *(Zero-push guard; tap Down to snap-recall)* |
| **Vesper** | Blades · Blade Master | **98** | 402 | 0.30s | Stiletto Pair / Sleeve Pin Volley *(Cloak Pin root)* / Blade Counter *(Slice shots & flick a free counter-stiletto; floor blades act as caltrops)* |
| **Juno** | Acrobat · Chi Striker | **95** | **435** | 0.33s | Chi Strike *(Escalating Chi Seal to Limb Lock)* / Circus Vault / Acrobat Flip *(3× Jump, wall-kick & head-vault)* |
| **Nova** *(Secret)* | Blue Fire · Storm Prodigy | **90** | 416 | 0.30s | Azure Bolt / Azure Lance / Inferno / **Storm Lightning** *(2-phase: precision Lance above 45% HP → Unhinged Blue Inferno & Twin Lightning below 45% HP!)* |

*Secret Fighter:* Typing **`NOVA`** (or **`BLITZ`**) on the Title or Character Select screen transforms Kenji's slot into **Nova** — or press **`9`** inside the Training Dojo to switch directly into Nova's adaptive arena. Lock P1 as Kenji first and then enter the code to play a Red-vs-Blue flame duel!

---

## 5. Arenas & Obstacle Courses

### 5 Battle Arenas (Enclosed Safe Walls — Defaults to `Random`)
1. **Sky Temple** — Balanced sandstone dojo courtyard with elevated ledges and misty temple spires.
2. **Twin Falls** — Features an interactive shallow **Water Pool** beneath twin waterfalls (boils to steam, freezes to ice, powers up Maren's Water Whip).
3. **Ember Ridge** — Raised central stone altar beneath a golden-hour volcanic caldera.
4. **Jade Courtyard** — Terraced garden courtyard with jade pavilions, swaying bamboo, and drifting ginkgo leaves.
5. **Moonlit Glacier** — Full-moon glacial sanctuary under Aurora Borealis ribbons, with an interactive central **Glacial Ice Sheet** that lets fighters glide, melts into water under fire, and refreezes in the moonlight.

### Adaptive Training Dojo
- Custom indoor wooden dojo arena that reconfigures its props, pools, hazards, and sparring dummy for each of the **9 fighters** (45 total live drills, 5 per fighter).
- Supports instant `1`–`9` live fighter switching, `T` (Passive / Active Dummy), `V` (Low HP `36%` toggle for testing healing and Nova's Unhinged phase), `R` (Reset Dojo), and `C` (Chi On / Unlimited).

### 3 Obstacle Run Courses (1P Solo or 2P Couch Co-op)
1. **Stepping Falls** *(Easy)* — Waterfall trail with geyser springs, water refill basins, crumbling ledges, and a crystal drawbridge.
2. **Ember Cavern** *(Medium)* — Magma gorge with lava gaps, rolling boulders, flame geysers, and a meltable ice coin vault.
3. **Cloud Summit** *(Hard)* — Sky pagoda climb with wind updrafts, flame turrets, moving platforms, and dual drawbridge switches.

---

## 6. Technical Architecture

```text
ElementalClash/
├── index.html                # Entry point (playable via http:// or double-click file://)
├── favicon.svg               # Four-element emblem favicon
├── style.css                 # Storybook dojo UI & keyboard badge styling
├── README.md                 # Project overview & live GitHub Pages link
├── GAME_DESIGN_DOCUMENT.md   # This document
└── js/
    ├── constants.js          # Tuning, element colors, roster, arenas & AI levels
    ├── icons.js              # Inline SVG icon library
    ├── audio.js              # Zero-asset procedural Web Audio synthesizer
    ├── physics.js            # 2D elemental physics + chemistry reaction solver
    ├── platformer.js         # Side-scrolling obstacle courses & 2P co-op bubbles
    ├── fighter.js            # 5-key controls, auto-aim arc solver & abilities
    ├── ai.js                 # Easy / Normal / Clever AI opponent controller
    ├── dojo.js               # Adaptive Training Dojo arenas, dummy drills & 45 checklists
    ├── renderer.js           # Canvas 2D renderer, animated characters & VFX
    └── game.js               # State machine, menus, 60Hz loop, HUD & input router
```

*Zero Build / Zero Dependencies:* Scripts share a clean `window.ElementalClash` namespace and load via `<script defer>` tags, so the entire game hosts cleanly on static GitHub Pages or runs locally via `index.html`.
