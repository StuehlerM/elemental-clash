# Elemental Clash

**[Play Elemental Clash in your browser →](https://stuehlerm.github.io/elemental-clash/)**

A 2D elemental physics brawler and side-scrolling obstacle run built with pure HTML5 Canvas, CSS, and vanilla JavaScript — zero installs, zero build step, and instant play right in your browser.

## Modes

- **1v1 Duel** — Local 2-player showdown on a shared keyboard (best of 3 rounds across 5 arenas, defaulting to `Random`).
- **1P vs AI** — Solo duels against an **Easy**, **Normal**, or **Clever** AI rival.
- **Sandbox** — No KOs; mix Water, Fire, Earth, Air, Ice, Steam, and Lava freely.
- **Obstacle Run** — 3 side-scrolling courses (*Stepping Falls*, *Ember Cavern*, *Cloud Summit*) playable **1P Solo** or **2P Couch Co-op**.
- **Training Dojo** — Adaptive per-fighter training arena with **45 live skill drills** (5 per fighter across all 9 fighters), instant `1`–`9` fighter switching, and live dummy/HP controls.

## Controls

| Action | Player 1 | Player 2 |
| :--- | :---: | :---: |
| **Move** | `A` / `D` | `←` / `→` |
| **Jump / Double-Jump** | `W` | `↑` |
| **Shield / Special / Meditate** | `S` | `↓` |
| **Quick Attack / Charged Super** | `Space` *(tap / hold)* | `Enter` *(tap / hold)* |

- `G` — Open Elements & Controls Guide
- `M` — Mute / Unmute Procedural Web Audio
- `H` — Show / Hide Bottom Controls Ribbon (and Dojo HUD overlays)
- `Esc` / `P` — Pause
- **Training Dojo shortcuts:** `1`–`9` Switch Fighter live · `T` Passive / Active Dummy · `V` Toggle Low HP (`36%`) · `R` Reset Dojo · `C` Toggle Chi (On / Unlimited)

## Elemental Reactions

- **Water + Fire → Steam** (rising mist clouds that give thermal lift)
- **Fire + Earth → Molten Lava** (melts boulders and stone walls into bubbling lava)
- **Water + Lava → Cooled Stone + Steam**
- **Frost + Water → Flash Freeze** (freezes puddles and pools into ice)
- **Fire + Ice → Thermal Melt** (melts ice walls and frozen pools back into water)
- **Wind / War Fans → Deflect & Parry** (reverses incoming projectiles)

## Fighters

| Fighter | Element / Style | Role | Signature Kit |
| :--- | :--- | :--- | :--- |
| **Maren** | Water | Tide Weaver | Water Whip, Frost Lance, Octopus Frost *(freeze pools, surf puddles, hold Down in water to heal, hold Jump mid-air for Water Jet Flight)* |
| **Kenji** | Fire | Flame Striker | Ember / Fire Daggers, Flame Whip, Sweep & Redirect *(no block — low Flame Sweep redirects lightning & blasts)* |
| **Petra** | Earth | Stone Guardian | Seismic Kick, Meteor Rock, Stone Wall / Slam *(heavy tank, shove Stone Walls, warp metal blades, mid-air Seismic Slam)* |
| **Zephyr** | Air | Wind Monk | Gale Crescent, Elemental Cyclone, Wind Bubble *(sprint for Air Scooter, infuse Cyclones with elements, hold Down to meditate into Sky Trance)* |
| **Satsuki** | War Fans | Jade Duelist | Fan Dance *(3-hit combo)*, Whirlwind Lunge, Jade Parry *(Riposte dash-cut & throw melee attackers behind you)* |
| **Torin** | Boomerang | Frost Scout | Starsteel Sword, Ricochet Boomerang, Iron Brace / Recall *(zero-push guard; tap Down to snap-recall Boomerang)* |
| **Vesper** | Blades | Blade Master | Stiletto Pair, Sleeve Pin Volley *(Cloak Pin root)*, Blade Counter *(slice shots & flick counter-stiletto; floor blades act as caltrops)* |
| **Juno** | Acrobat | Chi Striker | Chi Strike *(escalating Chi Seal to Limb Lock)*, Circus Vault, Acrobat Flip *(triple jump, wall-kick & head-vault)* |
| **Nova** *(Secret)* | Blue Fire | Storm Prodigy | Azure Bolt, Azure Lance / Inferno, Storm Lightning *(2-phase: precision Lance above 45% HP → Unhinged Inferno & Twin Lightning below)* |

*Tip:* Try typing **`NOVA`** (or **`BLITZ`**) on the title or character select screen — or press **`9`** inside the Training Dojo — to play the hidden blue-fire prodigy.

## Run Locally

Just open `index.html` in any modern browser — no build tools or server required.
