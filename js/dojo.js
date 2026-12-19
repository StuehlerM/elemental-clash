/* Elemental Clash — Adaptive Fighter Training Dojo (Terrain, Drills & Live Skill Tracker) */
(function () {
  const EB = (window.ElementalClash = window.ElementalClash || {});
  const W = EB.WORLD;
  const T = EB.FIGHTER_TUNING;

  // Base Training Dojo visual palette (terrain & props adapt dynamically per fighter!)
  EB.DOJO_ARENA_BASE = {
    id: "dojo",
    name: "Training Dojo",
    skyTop: "#f3e3c8",
    skyMid: "#f9efdd",
    skyBottom: "#f5e4c6",
    sunColor: "#fff8de",
    mountainFar: "#d8c3a3",
    mountainNear: "#c2ab89",
    floorTop: "#d9c297",
    floorBody: "#b89b6a",
    floorTrim: "#755b38",
    platforms: [
      { x: 185, y: 472, w: 215, h: 20 },
      { x: 880, y: 472, w: 215, h: 20 },
      { x: 530, y: 365, w: 220, h: 20 },
    ],
    waterPool: null,
    icePool: null,
    spawnP1: { x: 250, y: 580 },
    spawnP2: { x: 890, y: 580 },
  };

  // Per-fighter adaptive Dojo configurations: terrain, sparring partner, drill script & 5 live skills!
  EB.DOJO_CONFIGS = {
    water: {
      subtitle: "Water Basin · Ice Strip · Boulder Sparring",
      setupDesc: "Spawns a central Water Basin, Glacial Ice strip, and a Stone sparring bot that steps into water and lobs boulders for Octopus Parry.",
      dummyCharId: "earth",
      startHpRatio: 0.68,
      p1Spawn: { x: 260, y: 580 },
      p2Spawn: { x: 760, y: 580 },
      waterPool: { x: 380, w: 460, y: 612, depth: 18 },
      icePool: { x: 880, w: 260, y: 612, depth: 18 },
      platforms: [
        { x: 145, y: 472, w: 200, h: 20 },
        { x: 530, y: 372, w: 220, h: 20 },
        { x: 915, y: 472, w: 200, h: 20 },
      ],
      drills: [
        { id: "water_surf", label: "Water Whip (in Pool)", hint: "Stand in water + Tap Space" },
        { id: "water_spout", label: "Duel Water Spout", hint: "Jump, then Hold W mid-air" },
        { id: "water_heal", label: "Healing Waters", hint: "Hold S while standing in water" },
        { id: "water_freeze", label: "Flash-Freeze Trap", hint: "Frost Shield / Lance on wet dummy" },
        { id: "water_octopus", label: "Octopus Parry", hint: "Hold S near water vs incoming shot" },
      ],
    },
    fire: {
      subtitle: "Storm Partner · Ice Sheet · Melting Boulders",
      setupDesc: "Pairs you with Nova firing telegraphed Lightning Bolts for Redirection practice, plus ice & stone props to melt.",
      dummyCharId: "bluefire",
      startHpRatio: 1.0,
      p1Spawn: { x: 280, y: 580 },
      p2Spawn: { x: 820, y: 580 },
      waterPool: null,
      icePool: { x: 780, w: 300, y: 612, depth: 18 },
      platforms: [
        { x: 185, y: 472, w: 215, h: 20 },
        { x: 530, y: 365, w: 220, h: 20 },
        { x: 880, y: 472, w: 215, h: 20 },
      ],
      drills: [
        { id: "fire_daggers", label: "Twin Fire Daggers", hint: "Move close + Tap Space" },
        { id: "fire_whip", label: "Blazing Flame Whip", hint: "Hold Space & release" },
        { id: "fire_jet", label: "Flame-Jet Double Jump", hint: "Double-tap W while moving" },
        { id: "fire_sweep", label: "Low Flame Sweep", hint: "Press S on the ground" },
        { id: "fire_redirect", label: "Lightning Redirect!", hint: "Press S right into Nova's bolt" },
      ],
    },
    bluefire: {
      subtitle: "2-Phase Switch [V] · Boulders · Light Shots",
      setupDesc: "Spawns boulders for 1-hit Blue Lava melts and a Water bot firing light shots to pierce. Press V to toggle <45% Unhinged!",
      dummyCharId: "water",
      startHpRatio: 1.0,
      p1Spawn: { x: 250, y: 580 },
      p2Spawn: { x: 920, y: 580 },
      waterPool: null,
      icePool: null,
      platforms: [
        { x: 185, y: 472, w: 215, h: 20 },
        { x: 530, y: 365, w: 220, h: 20 },
        { x: 880, y: 472, w: 215, h: 20 },
      ],
      drills: [
        { id: "nova_lance", label: "Precision Azure Lance", hint: "Hold Space while >= 45% HP" },
        { id: "nova_lava", label: "1-Hit Blue Lava Melt", hint: "Hit a stone boulder with Blue Fire" },
        { id: "nova_jet", label: "Blue-Flame Jet Jump", hint: "Double-tap W + A/D" },
        { id: "nova_unhinged", label: "Enter Unhinged (<45%)", hint: "Press V to drop HP below 45%" },
        { id: "nova_inferno", label: "Blue Inferno & Twin Bolts", hint: "Hold Space or Press S while Unhinged" },
      ],
    },
    earth: {
      subtitle: "Loose Boulders · High Ledge · Blade Sparring",
      setupDesc: "Drops loose ground boulders to kick, a high platform for Aerial Slam, and Vesper throwing metal knives for Metal Warp.",
      dummyCharId: "dagger",
      startHpRatio: 1.0,
      p1Spawn: { x: 310, y: 580 },
      p2Spawn: { x: 640, y: 580 },
      waterPool: null,
      icePool: null,
      platforms: [
        { x: 185, y: 465, w: 230, h: 20 },
        { x: 515, y: 365, w: 250, h: 20 },
        { x: 865, y: 465, w: 230, h: 20 },
      ],
      drills: [
        { id: "earth_seismic", label: "Seismic Sense Pop", hint: "Tap Space while ripple locks dummy" },
        { id: "earth_wall_shove", label: "Stone Wall Shove", hint: "Press S on ground, then Tap Space" },
        { id: "earth_kick", label: "Ground-Rock Kick", hint: "Tap Space beside loose floor rocks" },
        { id: "earth_slam", label: "Aerial Seismic Slam", hint: "Jump high, then Press S mid-air" },
        { id: "earth_metal", label: "Metal Warp!", hint: "Press S near Vesper's metal knives" },
      ],
    },
    air: {
      subtitle: "Lava Runway · Floating Element Orbs · Open Sky",
      setupDesc: "Places a Lava Strip to skim over with Air Scooter and floating Fire/Water/Ice orbs to infuse your Elemental Cyclone.",
      dummyCharId: "fire",
      startHpRatio: 1.0,
      p1Spawn: { x: 190, y: 580 },
      p2Spawn: { x: 1010, y: 580 },
      waterPool: null,
      icePool: null,
      platforms: [
        { x: 185, y: 472, w: 200, h: 20 },
        { x: 895, y: 472, w: 200, h: 20 },
      ],
      drills: [
        { id: "air_scooter", label: "Air Scooter over Lava", hint: "Hold D to sprint right across Lava" },
        { id: "air_cyclone", label: "Elemental Cyclone", hint: "Hold Space into floating Fire/Water/Ice" },
        { id: "air_deflect", label: "Wind Bubble Deflect", hint: "Press S or Gale Crescent vs shot" },
        { id: "air_trance", label: "Sky Trance Glider", hint: "Hold S on ground to meditate & fly" },
        { id: "air_twin", label: "Twin Gale Crescent", hint: "Tap Space while in Sky Trance" },
      ],
    },
    fan: {
      subtitle: "Melee Rush & Shot Alternator · Open Tatami",
      setupDesc: "Sparring partner alternates between rushing in for Melee Strikes (Judo Throw!) and lobbing shots (Jade Parry -> Riposte!).",
      dummyCharId: "chi",
      startHpRatio: 1.0,
      p1Spawn: { x: 340, y: 580 },
      p2Spawn: { x: 620, y: 580 },
      waterPool: null,
      icePool: null,
      platforms: [
        { x: 185, y: 472, w: 215, h: 20 },
        { x: 530, y: 372, w: 220, h: 20 },
        { x: 880, y: 472, w: 215, h: 20 },
      ],
      drills: [
        { id: "fan_dance", label: "3-Hit Fan Dance", hint: "Tap Space 3 times in quick rhythm" },
        { id: "fan_whirl", label: "Whirlwind Lunge", hint: "Hold Space & release" },
        { id: "fan_parry", label: "Jade Parry", hint: "Press/Hold S as shot arrives" },
        { id: "fan_riposte", label: "Golden Riposte!", hint: "Attack while fans glow gold" },
        { id: "fan_judo", label: "Judo Throw!", hint: "Hold S when dummy rushes melee" },
      ],
    },
    boomerang: {
      subtitle: "Bank-Shot Wall · Shatter Pillar · Target Dummy",
      setupDesc: "Raises a Stone Wall for Trick Shot bank bounces and Starsteel Cleave shattering, with a dummy lobbing stones at Iron Brace.",
      dummyCharId: "earth",
      startHpRatio: 1.0,
      p1Spawn: { x: 240, y: 580 },
      p2Spawn: { x: 920, y: 580 },
      waterPool: null,
      icePool: null,
      platforms: [
        { x: 185, y: 472, w: 215, h: 20 },
        { x: 530, y: 365, w: 220, h: 20 },
        { x: 880, y: 472, w: 215, h: 20 },
      ],
      drills: [
        { id: "boom_trick", label: "Trick Shot Ricochet", hint: "Hold Space to throw & bounce off wall" },
        { id: "boom_recall", label: "Tactical Recall", hint: "Tap S while Boomerang flies out" },
        { id: "boom_catch", label: "Catch -> Cleave Ready", hint: "Hit dummy & catch returning Boomerang" },
        { id: "boom_cleave", label: "Starsteel Cleave!", hint: "Tap Space with glowing sword" },
        { id: "boom_heavy", label: "Heavy Sword Lunge", hint: "Throw boomerang, then Hold Space" },
      ],
    },
    dagger: {
      subtitle: "Wall-Pin Target · Patrolling Floor Dummy · Shots",
      setupDesc: "A patrolling dummy walks near the right wall (for Cloak Pinning & Floor Caltrops) and lobs shots (for Counter-Flick!).",
      dummyCharId: "boomerang",
      startHpRatio: 1.0,
      p1Spawn: { x: 300, y: 580 },
      p2Spawn: { x: 960, y: 580 },
      waterPool: null,
      icePool: null,
      platforms: [
        { x: 185, y: 472, w: 215, h: 20 },
        { x: 530, y: 372, w: 220, h: 20 },
        { x: 880, y: 472, w: 215, h: 20 },
      ],
      drills: [
        { id: "dag_air", label: "Agile Air-Throw", hint: "Jump, then Tap Space mid-air" },
        { id: "dag_pin", label: "Cloak Pin (Sleeve Dart)", hint: "Hold Space to root dummy" },
        { id: "dag_bullseye", label: "Bullseye Precision Crit", hint: "Tap Space on a pinned dummy" },
        { id: "dag_caltrop", label: "Floor Caltrop Trip", hint: "Stick knives in floor along patrol" },
        { id: "dag_counter", label: "Blade Counter-Flick", hint: "Press/Hold S as shot arrives" },
      ],
    },
    chi: {
      subtitle: "Parkour Stone Wall · Guarding Dummy · High Sky",
      setupDesc: "Places a central Stone Wall to Wall-Kick & Circus Vault over, plus a guarding dummy to Head-Vault and Limb Lock.",
      dummyCharId: "boomerang",
      startHpRatio: 1.0,
      p1Spawn: { x: 260, y: 580 },
      p2Spawn: { x: 840, y: 580 },
      waterPool: null,
      icePool: null,
      platforms: [
        { x: 165, y: 465, w: 205, h: 20 },
        { x: 540, y: 350, w: 200, h: 20 },
        { x: 910, y: 465, w: 205, h: 20 },
      ],
      drills: [
        { id: "chi_wallkick", label: "Circus Wall-Kick", hint: "Jump against Arena or Stone Wall" },
        { id: "chi_vault_head", label: "Head-Vault Bounce", hint: "Drop onto dummy's shoulders" },
        { id: "chi_circus", label: "Circus Vault Cross-Up", hint: "Hold Space to leap over wall/dummy" },
        { id: "chi_limblock", label: "Chi Seal -> Limb Lock!", hint: "Land 2 quick Chi Strikes in a row" },
        { id: "chi_flip", label: "Directional Guard Flip", hint: "Hold A/D + S as shot arrives" },
      ],
    },
  };

  class DojoController {
    constructor() {
      this.charId = "water";
      this.config = EB.DOJO_CONFIGS.water;
      this.drillsActive = true; // Toggleable with [T] between Active Drills and Passive Dummy!
      this.lowHpMode = false; // Toggleable with [V] (helpful for Nova <45% & Maren Heal!)
      this.completed = new Set();
      this.masteredNotified = false;
      this.drillTimer = 1.6;
      this.drillPhase = 0;
      this.propTimer = 0.6;
      this.dummyShieldTimer = 0;
      this.dummyApproachTimer = 0;
      this.onChecklistChange = null;
    }

    getArenaForChar(charConfig) {
      const id = charConfig ? charConfig.id : "water";
      const cfg = EB.DOJO_CONFIGS[id] || EB.DOJO_CONFIGS.water;
      return Object.assign({}, EB.DOJO_ARENA_BASE, {
        accentColor: charConfig ? charConfig.color : "#c85038",
        accentBg: charConfig ? charConfig.bg : "#f5e4c6",
        fighterName: charConfig ? charConfig.name : "Dojo",
        platforms: cfg.platforms || EB.DOJO_ARENA_BASE.platforms,
        waterPool: cfg.waterPool || null,
        icePool: cfg.icePool || null,
        spawnP1: cfg.p1Spawn || EB.DOJO_ARENA_BASE.spawnP1,
        spawnP2: cfg.p2Spawn || EB.DOJO_ARENA_BASE.spawnP2,
      });
    }

    getDummyConfig(charId) {
      const cfg = EB.DOJO_CONFIGS[charId] || EB.DOJO_CONFIGS.water;
      if (cfg.dummyCharId === "bluefire" && EB.SECRET_FIGHTERS && EB.SECRET_FIGHTERS.nova) {
        return EB.SECRET_FIGHTERS.nova;
      }
      return EB.ROSTER.find((c) => c.id === cfg.dummyCharId) || EB.ROSTER[0];
    }

    setup(charConfig, world, p1, p2) {
      this.charId = charConfig.id;
      this.config = EB.DOJO_CONFIGS[this.charId] || EB.DOJO_CONFIGS.water;
      this.completed.clear();
      this.masteredNotified = false;
      this.drillTimer = 1.45;
      this.drillPhase = 0;
      this.propTimer = 0.4;
      this.dummyShieldTimer = 0;
      this.dummyApproachTimer = 0;
      this.lowHpMode = false;

      // Apply starting HP (e.g., Maren starts slightly wounded so Healing Waters works immediately!)
      p1.hp = Math.round(p1.maxHp * (this.config.startHpRatio || 1.0));
      p1.displayHp = p1.hp;

      // Seed immediate character-specific training props!
      this._seedProps(world, p1, p2, true);
      if (this.onChecklistChange) this.onChecklistChange(this.getChecklistState());
    }

    toggleDrills() {
      this.drillsActive = !this.drillsActive;
      this.drillTimer = 1.1;
      this.dummyShieldTimer = 0;
      this.dummyApproachTimer = 0;
      return this.drillsActive;
    }

    toggleLowHp(p1, world) {
      this.lowHpMode = !this.lowHpMode;
      const targetHp = this.lowHpMode ? Math.round(p1.maxHp * 0.36) : p1.maxHp;
      p1.hp = targetHp;
      p1.displayHp = targetHp;
      if (!this.lowHpMode) p1.unhingedNotified = false;
      if (world) {
        world.addRing(p1.x, p1.y - 30, 46, this.lowHpMode ? "#e05a2b" : "#3da35d", 3.2, 0.28);
        world.addCallout(
          p1.x,
          p1.y - 78,
          this.lowHpMode ? "HP SET TO 36%" : "FULL HP!",
          "#ffffff",
          this.lowHpMode ? "#b83227" : "#2f8e5b"
        );
      }
      return this.lowHpMode;
    }

    getChecklistState() {
      const drills = (this.config && this.config.drills) || [];
      return {
        charId: this.charId,
        subtitle: this.config ? this.config.subtitle : "",
        doneCount: this.completed.size,
        total: drills.length,
        drillsActive: this.drillsActive,
        lowHpMode: this.lowHpMode,
        items: drills.map((d) => ({
          id: d.id,
          label: d.label,
          hint: d.hint,
          done: this.completed.has(d.id),
        })),
      };
    }

    _markDone(id, world, p1) {
      if (this.completed.has(id)) return;
      this.completed.add(id);
      if (EB.audio && EB.audio.coinPickup) EB.audio.coinPickup();
      if (world && p1) {
        world.addRing(p1.x, p1.y - 34, 52, "#ffd55c", 3.4, 0.3);
      }
      const total = (this.config && this.config.drills.length) || 5;
      if (this.completed.size >= total && !this.masteredNotified) {
        this.masteredNotified = true;
        if (EB.audio && EB.audio.courseClear) EB.audio.courseClear();
        if (world && p1) {
          world.addCallout(p1.x, p1.y - 94, "DOJO MASTERED!", "#5c3900", "#ffe99e");
        }
      }
      if (this.onChecklistChange) this.onChecklistChange(this.getChecklistState());
    }

    _seedProps(world, p1, p2, initial = false) {
      const id = this.charId;
      if (id === "earth") {
        // Keep 2-3 kickable loose stones near Petra so Ground-Rock Kick is always testable
        // Initial stones start at x=455 (>115px from Petra's x=310 spawn) so Seismic Pop works at spawn
        const stones = world.particles.filter((p) => !p.dead && p.type === "stone");
        if (stones.length < 2) {
          const count = initial ? 3 : 1;
          for (let i = 0; i < count; i++) {
            let sx = initial ? 455 + i * 50 : 455;
            if (!initial && stones.some((s) => Math.abs(s.x - sx) < 36)) {
              sx += 60;
            }
            world.spawnParticle({
              type: "stone",
              owner: -1,
              x: sx,
              y: W.FLOOR_Y - 16,
              vx: 0,
              vy: 0,
              radius: 14,
              mass: 2.6,
              damage: 10,
              shatterable: false,
              maxAge: 14,
            });
          }
        }
      } else if (id === "fire" || id === "bluefire") {
        // Keep a couple of boulders ready to melt into Lava!
        const stones = world.particles.filter((p) => !p.dead && p.type === "stone");
        if (stones.length < 2) {
          const baseX = id === "bluefire" ? 660 : 620;
          const freeX = stones.some((s) => Math.abs(s.x - baseX) < 36) ? baseX + 60 : baseX;
          world.spawnParticle({
            type: "stone",
            owner: -1,
            x: freeX,
            y: W.FLOOR_Y - 18,
            vx: 0,
            vy: 0,
            radius: 17,
            mass: 3.2,
            damage: 10,
            shatterable: false,
            maxAge: 14,
          });
        }
      } else if (id === "air") {
        // Keep a permanent Lava Strip in center for Air Scooter skimming!
        const hasLava = world.puddles.some((pd) => pd.type === "lava");
        if (!hasLava) {
          const pd = world.spawnPuddle(620, W.FLOOR_Y, 155, "lava", -1);
          if (pd) {
            pd.maxAge = 9999;
            pd.permanent = true;
          }
        }
        // Gently dispense hovering elemental orbs in independent left/right slots for Elemental Cyclone infusion!
        const orbs = world.particles.filter(
          (p) => !p.dead && p.owner === -1 && (p.type === "fire" || p.type === "water" || p.type === "ice")
        );
        const orbSlots = [455, 785];
        const types = ["fire", "water", "ice"];
        orbSlots.forEach((orbX, slotIdx) => {
          if (!orbs.some((o) => Math.abs(o.x - orbX) < 42)) {
            const pick = types[Math.floor(world.time * 0.7 + slotIdx) % types.length];
            world.spawnParticle({
              type: pick,
              owner: -1,
              x: orbX,
              y: W.FLOOR_Y - 76,
              vx: 0,
              vy: 0,
              gravityScale: 0,
              radius: 13,
              damage: 0,
              maxAge: 6.5,
            });
          }
        });
      } else if (id === "boomerang") {
        // Keep a standing Stone Wall on the left-center (x=500) for Trick Shot bank bounces & Starsteel Cleave, leaving a wide open lane to the dummy!
        const hasWall = world.pillars.some((pl) => !pl.dead && pl.owner === 1);
        if (!hasWall) {
          const pl = world.spawnPillar(500, W.FLOOR_Y, 1, 500, 1);
          if (pl) {
            pl.maxAge = 24;
            pl.maxHp = 32;
            pl.hp = 32;
          }
        }
      } else if (id === "chi") {
        // Keep a central Stone Wall for Wall-Kick & Circus Vault practice!
        const hasWall = world.pillars.some((pl) => !pl.dead && pl.owner === 1);
        if (!hasWall) {
          const pl = world.spawnPillar(580, W.FLOOR_Y, 1, 580, 1);
          if (pl) {
            pl.maxAge = 24;
            pl.maxHp = 40;
            pl.hp = 40;
          }
        }
      }
    }

    // Compute purposeful, friendly training-dummy inputs tailored to P1's fighter!
    computeDummyInput(dt, dummy, p1, world) {
      const empty = { left: false, right: false, up: false, down: false, bend: false };
      if (!dummy || !p1) return empty;

      // Always keep dummy alive and recover cleanly (keep Nova dummy above 45% Unhinged threshold!)
      const minDummyHp = dummy.config && dummy.config.id === "bluefire" ? Math.ceil(dummy.maxHp * 0.52) : 15;
      if (dummy.hp < minDummyHp) dummy.hp = minDummyHp;
      if (dummy.hp < dummy.maxHp * 0.55) {
        dummy.hp = Math.min(dummy.maxHp * 0.55, dummy.hp + dt * 34);
      } else if (dummy.regenDelay <= T.SANDBOX_REGEN_DELAY - 1.4 && dummy.hp < dummy.maxHp) {
        dummy.hp = Math.min(dummy.maxHp, dummy.hp + dt * 34);
      }

      if (!this.drillsActive) {
        // Passive Target mode: stand calmly in a convenient training spot
        return empty;
      }

      this.drillTimer -= dt;
      if (this.dummyShieldTimer > 0) this.dummyShieldTimer = Math.max(0, this.dummyShieldTimer - dt);
      if (this.dummyApproachTimer > 0) this.dummyApproachTimer = Math.max(0, this.dummyApproachTimer - dt);

      const id = this.charId;
      const dx = p1.x - dummy.x;
      const dist = Math.abs(dx);
      const dirToP1 = dx >= 0 ? 1 : -1;
      const dummyDisabled =
        dummy.hitstun > 0 || dummy.frozenTimer > 0 || dummy.chiBlockedTimer > 0 || dummy.limbLockTimer > 0;

      // 1. Maren Dojo: Stone bot steps through the water pool & lobs stones (great for Flash-Freeze & Octopus Parry!)
      if (id === "water") {
        const targetX = 640 + Math.sin(world.time * 0.9) * 100;
        const move = Math.abs(dummy.x - targetX) > 22 ? Math.sign(targetX - dummy.x) : 0;
        if (this.drillTimer <= 0) {
          this.drillTimer = 3.0;
          this._lobTrainingShot(world, dummy, p1, "stone", 430);
        }
        return { left: move < 0, right: move > 0, up: false, down: false, bend: false };
      }

      // 2. Kenji Dojo: Nova fires a telegraphed Lightning Bolt every ~3.4s for Lightning Redirection!
      if (id === "fire") {
        const anchorX = 820;
        const move = Math.abs(dummy.x - anchorX) > 36 ? Math.sign(anchorX - dummy.x) : 0;
        if (this.drillTimer <= 0 && dist < 640 && !dummyDisabled) {
          this.drillTimer = 3.4;
          const ang = Math.atan2(p1.y - p1.height * 0.56 - (dummy.y - dummy.height * 0.56), p1.x - dummy.x);
          dummy.aimAngle = ang;
          dummy.facing = dirToP1;
          world.addCallout(dummy.x, dummy.y - 82, "LIGHTNING INCOMING!", "#0d3b66", "#d4f2ff");
          if (EB.audio && EB.audio.castLightning) EB.audio.castLightning();
          world.spawnLightning({
            owner: dummy.index,
            angle: ang,
            length: 620,
            damage: 10,
            knockback: 260,
            telegraph: 0.34, // Generous readable telegraph for practicing Redirection!
          });
        }
        return { left: move < 0, right: move > 0, up: false, down: false, bend: false };
      }

      // 3. Nova Dojo: Water dummy lobs gentle water droplets for Azure Lance piercing!
      if (id === "bluefire") {
        const anchorX = 920;
        const move = Math.abs(dummy.x - anchorX) > 34 ? Math.sign(anchorX - dummy.x) : 0;
        if (this.drillTimer <= 0) {
          this.drillTimer = 2.6;
          this._lobTrainingShot(world, dummy, p1, "water", 430);
        }
        return { left: move < 0, right: move > 0, up: false, down: false, bend: false };
      }

      // 4. Petra Dojo: Grounded Vesper dummy stays on floor inside Seismic Sense range & throws knives (Metal Warp!)
      if (id === "earth") {
        const anchorX = 590 + Math.sin(world.time * 0.6) * 55;
        const move = Math.abs(dummy.x - anchorX) > 26 ? Math.sign(anchorX - dummy.x) : 0;
        if (this.drillTimer <= 0) {
          this.drillTimer = 2.9;
          this._lobTrainingShot(world, dummy, p1, "dagger", 470);
        }
        return { left: move < 0, right: move > 0, up: false, down: false, bend: false };
      }

      // 5. Zephyr Dojo: Calm dummy lobs occasional stones/fireballs for Wind Bubble deflect
      if (id === "air") {
        const anchorX = 1020;
        const move = Math.abs(dummy.x - anchorX) > 36 ? Math.sign(anchorX - dummy.x) : 0;
        if (this.drillTimer <= 0) {
          this.drillTimer = 3.1;
          this._lobTrainingShot(world, dummy, p1, "fire", 440);
        }
        return { left: move < 0, right: move > 0, up: false, down: false, bend: false };
      }

      // 6. Satsuki Dojo: Alternates Melee Rush (Judo Throw!) and Shot (Jade Parry -> Riposte!)
      if (id === "fan") {
        if (this.dummyApproachTimer > 0) {
          if (dist < 105 && dummy.bendCooldown <= 0 && !dummyDisabled) {
            this.dummyApproachTimer = 0;
            return { left: false, right: false, up: false, down: false, bend: true, bendTap: true };
          }
          return { left: dirToP1 < 0, right: dirToP1 > 0, up: false, down: false, bend: false };
        }
        const anchorX = 620;
        const move = Math.abs(dummy.x - anchorX) > 34 ? Math.sign(anchorX - dummy.x) : 0;
        if (this.drillTimer <= 0) {
          this.drillTimer = 3.1;
          this.drillPhase = (this.drillPhase + 1) % 2;
          if (this.drillPhase === 0) {
            world.addCallout(dummy.x, dummy.y - 80, "MELEE RUSH! (HOLD S)", "#5c3900", "#ffe99e");
            this.dummyApproachTimer = 1.6;
          } else {
            this._lobTrainingShot(world, dummy, p1, "fire", 430);
          }
        }
        return { left: move < 0, right: move > 0, up: false, down: false, bend: false };
      }

      // 7. Torin Dojo: Stands cleanly on the open right lane, occasionally lobs slow stone for Iron Brace
      if (id === "boomerang") {
        const anchorX = 920;
        const move = Math.abs(dummy.x - anchorX) > 32 ? Math.sign(anchorX - dummy.x) : 0;
        if (this.drillTimer <= 0) {
          this.drillTimer = 3.4;
          this._lobTrainingShot(world, dummy, p1, "stone", 420);
        }
        return { left: move < 0, right: move > 0, up: false, down: false, bend: false };
      }

      // 8. Vesper Dojo: Patrols back and forth along floor near right wall (hits Caltrops & Cloak Pin!) + lobs shots
      if (id === "dagger") {
        const patrolX = 930 + Math.sin(world.time * 1.35) * 240;
        const move = Math.abs(dummy.x - patrolX) > 18 ? Math.sign(patrolX - dummy.x) : 0;
        if (this.drillTimer <= 0) {
          this.drillTimer = 3.2;
          this._lobTrainingShot(world, dummy, p1, "fire", 435);
        }
        return { left: move < 0, right: move > 0, up: false, down: false, bend: false };
      }

      // 9. Juno Dojo: Stands calmly right of Stone Wall, periodically shields (test Limb Lock & Directional Flip!)
      if (id === "chi") {
        const anchorX = 830;
        const move = Math.abs(dummy.x - anchorX) > 32 ? Math.sign(anchorX - dummy.x) : 0;
        if (this.drillTimer <= 0) {
          this.drillTimer = 2.3;
          this.drillPhase = (this.drillPhase + 1) % 2;
          if (this.drillPhase === 0) {
            if (!this.completed.has("chi_flip")) {
              world.addCallout(dummy.x, dummy.y - 80, "FIREBALL! (A/D+S)", "#7a1d3d", "#ffdbe8");
            }
            this._lobTrainingShot(world, dummy, p1, "fire", 425);
          } else {
            this.dummyShieldTimer = 1.2;
          }
        }
        return {
          left: move < 0,
          right: move > 0,
          up: false,
          down: this.dummyShieldTimer > 0,
          bend: false,
        };
      }

      return empty;
    }

    _lobTrainingShot(world, dummy, target, type, spd) {
      if (
        !dummy ||
        !target ||
        dummy.hitstun > 0 ||
        dummy.frozenTimer > 0 ||
        dummy.chiBlockedTimer > 0 ||
        dummy.limbLockTimer > 0
      ) {
        return;
      }
      const ox = dummy.x + (target.x >= dummy.x ? 26 : -26);
      const oy = dummy.y - dummy.height * 0.56;
      const tx = target.x;
      const ty = target.y - target.height * 0.52;
      const dx = tx - ox;
      const dy = ty - oy;
      const dist = Math.hypot(dx, dy);

      // Check whether a central Stone Wall sits between dummy and P1 (e.g. Juno / Torin Dojo)
      const minX = Math.min(ox, tx);
      const maxX = Math.max(ox, tx);
      const wallBetween =
        world.pillars &&
        world.pillars.some((pl) => !pl.dead && pl.x > minX + 20 && pl.x < maxX - 20);

      let gScale =
        type === "stone" ? 1.0 : type === "water" ? 0.85 : type === "dagger" ? 0.14 : 0;
      if (type === "fire" && wallBetween) {
        // Loft training fireballs high over the central Stone Wall so Juno can Guard Flip them cleanly
        gScale = 0.9;
      }
      const g = W.GRAVITY * gScale;
      let flightT = Math.max(0.28, Math.min(0.85, dist / Math.max(180, spd)));
      if (wallBetween && flightT < 0.88) flightT = 0.88;

      const vx = dx / flightT;
      const vy = (dy - 0.5 * g * flightT * flightT) / flightT;
      const ang = Math.atan2(vy, vx);

      dummy.aimAngle = ang;
      dummy.facing = target.x >= dummy.x ? 1 : -1;
      dummy.castAnim = 0.22;
      world.spawnParticle({
        type,
        owner: dummy.index,
        x: ox,
        y: oy,
        vx,
        vy,
        gravityScale: gScale,
        radius: type === "dagger" ? 12 : 13,
        damage: 5,
        knockback: 180,
        rotation: ang,
        maxAge: Math.max(2.2, flightT + 1.0),
      });
      if (EB.audio) {
        if (type === "fire" && EB.audio.castFire) EB.audio.castFire(false);
        else if (type === "water" && EB.audio.castWater) EB.audio.castWater(false);
        else if (type === "dagger" && EB.audio.bladeThrow) EB.audio.bladeThrow(false);
        else if (type === "stone" && EB.audio.castEarth) EB.audio.castEarth(false);
      }
    }

    // Observe newly-spawned projectiles/slashes before world.step() removes point-blank despawns
    observeBeforeStep(world, p1, p2) {
      if (!world || !p1 || !p2) return;
      this._checkDrills(world, p1, p2);
    }

    // Tick adaptive prop maintenance & automatic live Skill Checklist tracking!
    step(dt, world, p1, p2) {
      if (!world || !p1 || !p2) return;
      this.propTimer -= dt;
      if (this.propTimer <= 0) {
        this.propTimer = 1.6;
        this._seedProps(world, p1, p2, false);
      }

      // Keep P1 comfortably alive in Dojo (never KO'd!), pausing auto-regen in Low HP mode or before Maren completes Healing Waters
      if (p1.hp < 15) p1.hp = 15;
      const pauseRegen = this.lowHpMode || (this.charId === "water" && !this.completed.has("water_heal"));
      if (!pauseRegen && p1.regenDelay <= 0 && p1.hp < p1.maxHp) {
        p1.hp = Math.min(p1.maxHp, p1.hp + dt * 10);
      }

      this._checkDrills(world, p1, p2);
    }

    _checkDrills(world, p1, p2) {
      const id = this.charId;
      const hasCallout = (txt) => world.callouts.some((c) => c.age < 0.2 && c.text === txt);

      if (id === "water") {
        if (world.whips.some((w) => w.owner === 0 && w.empowered)) this._markDone("water_surf", world, p1);
        if (p1.waterJetActive) this._markDone("water_spout", world, p1);
        if (p1.waterHealing) this._markDone("water_heal", world, p1);
        if (p2.frozenTimer > 0) this._markDone("water_freeze", world, p1);
        if (hasCallout("OCTOPUS PARRY!")) this._markDone("water_octopus", world, p1);
      } else if (id === "fire") {
        if (world.slashes.some((s) => s.owner === 0 && s.kind === "fire_dagger" && s.arcHalf < 2)) {
          this._markDone("fire_daggers", world, p1);
        }
        if (world.whips.some((w) => w.owner === 0 && w.kind === "fire")) this._markDone("fire_whip", world, p1);
        if (p1.fireJetAnim > 0) this._markDone("fire_jet", world, p1);
        if (p1.flameSweepAnim > 0) this._markDone("fire_sweep", world, p1);
        if (hasCallout("LIGHTNING REDIRECT!") || hasCallout("REDIRECT!")) this._markDone("fire_redirect", world, p1);
      } else if (id === "bluefire") {
        if (world.particles.some((p) => p.owner === 0 && p.lance)) this._markDone("nova_lance", world, p1);
        if (world.stats.lava > 0) this._markDone("nova_lava", world, p1);
        if (p1.fireJetAnim > 0) this._markDone("nova_jet", world, p1);
        if (p1.hp < p1.maxHp * T.NOVA_UNHINGED_RATIO) {
          this._markDone("nova_unhinged", world, p1);
          const unhingedVolley = world.particles.filter((p) => p.owner === 0 && p.blueFlame && !p.lance && p.charged).length >= 3;
          const twinBolts = world.lightnings.filter((l) => l.owner === 0).length >= 2;
          if (unhingedVolley || twinBolts) this._markDone("nova_inferno", world, p1);
        }
      } else if (id === "earth") {
        if (world.risingRocks.some((r) => r.owner === 0 && r.erupting) || hasCallout("SEISMIC POP!")) {
          this._markDone("earth_seismic", world, p1);
        }
        if (world.pillars.some((pl) => pl.sliding && pl.pushOwner === 0)) this._markDone("earth_wall_shove", world, p1);
        if (world.particles.some((p) => p.type === "stone" && p.owner === 0 && p.kickedFromGround && Math.hypot(p.vx, p.vy) > 160)) {
          this._markDone("earth_kick", world, p1);
        }
        if (hasCallout("SEISMIC SLAM!")) this._markDone("earth_slam", world, p1);
        if (hasCallout("METAL WARP!")) this._markDone("earth_metal", world, p1);
      } else if (id === "air") {
        if (
          p1.airScooterActive &&
          world.puddles.some((pd) => pd.type === "lava" && Math.abs(p1.x - pd.x) < pd.w * 0.5 + 26)
        ) {
          this._markDone("air_scooter", world, p1);
        }
        if (world.particles.some((p) => p.type === "cyclone" && p.owner === 0 && p.infused)) {
          this._markDone("air_cyclone", world, p1);
        }
        if (world.stats.deflect > 0) this._markDone("air_deflect", world, p1);
        if (p1.isSkyTrance && p1.isSkyTrance()) {
          this._markDone("air_trance", world, p1);
          if (world.particles.filter((p) => p.type === "air" && p.owner === 0).length >= 2) {
            this._markDone("air_twin", world, p1);
          }
        }
      } else if (id === "fan") {
        if (world.slashes.some((s) => s.owner === 0 && s.kind === "fan_slash" && s.comboStep === 2)) {
          this._markDone("fan_dance", world, p1);
        }
        if (world.slashes.some((s) => s.owner === 0 && s.kind === "fan_whirlwind")) {
          this._markDone("fan_whirl", world, p1);
        }
        if (hasCallout("JADE PARRY!")) this._markDone("fan_parry", world, p1);
        if (hasCallout("RIPOSTE!")) this._markDone("fan_riposte", world, p1);
        if (hasCallout("JUDO THROW!")) this._markDone("fan_judo", world, p1);
      } else if (id === "boomerang") {
        if (hasCallout("TRICK SHOT!")) this._markDone("boom_trick", world, p1);
        if (hasCallout("RECALL!")) this._markDone("boom_recall", world, p1);
        if (p1.cleaveBuffTimer > 0) this._markDone("boom_catch", world, p1);
        if (hasCallout("STARSTEEL CLEAVE!")) this._markDone("boom_cleave", world, p1);
        if (world.slashes.some((s) => s.owner === 0 && s.kind === "meteor_sword" && s.heavy)) {
          this._markDone("boom_heavy", world, p1);
        }
      } else if (id === "dagger") {
        if (world.particles.some((p) => p.type === "dagger" && p.owner === 0 && !p.pins && p.airThrown)) {
          this._markDone("dag_air", world, p1);
        }
        if (p2.rootedTimer > 0 || hasCallout("CLOAK PINNED!")) this._markDone("dag_pin", world, p1);
        if (hasCallout("BULLSEYE!")) this._markDone("dag_bullseye", world, p1);
        if (hasCallout("CALTROP!")) this._markDone("dag_caltrop", world, p1);
        if (hasCallout("COUNTER FLICK!")) this._markDone("dag_counter", world, p1);
      } else if (id === "chi") {
        if (hasCallout("WALL KICK!")) this._markDone("chi_wallkick", world, p1);
        if (hasCallout("HEAD VAULT!")) this._markDone("chi_vault_head", world, p1);
        if (world.slashes.some((s) => s.owner === 0 && s.kind === "chi_flurry")) this._markDone("chi_circus", world, p1);
        if (p2.limbLockTimer > 0 || hasCallout("LIMB LOCK!")) this._markDone("chi_limblock", world, p1);
        if (p1.shieldFlash > 0 && p1.flipAnim > 0 && p1.lastFlipWasDirectional) this._markDone("chi_flip", world, p1);
      }
    }
  }

  EB.DojoController = DojoController;
})();
