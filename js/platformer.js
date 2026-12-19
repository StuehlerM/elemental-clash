/* Elemental Clash — Side-Scrolling Elemental Obstacle Courses & Physics */
(function () {
  const EB = (window.ElementalClash = window.ElementalClash || {});
  const W = EB.WORLD;
  const C = EB.COLORS;
  const T = EB.FIGHTER_TUNING;

  // Helper to generate neat Mario-style Spirit Coin arcs & rows
  function coinRow(x, y, count, dx = 44, dy = 0) {
    const arr = [];
    for (let i = 0; i < count; i++) arr.push({ x: x + i * dx, y: y + i * dy });
    return arr;
  }
  function coinArc(cx, cy, count, spanX, heightY) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0.5 : i / (count - 1);
      const x = cx - spanX * 0.5 + spanX * u;
      const y = cy - Math.sin(u * Math.PI) * heightY;
      arr.push({ x: Math.round(x), y: Math.round(y) });
    }
    return arr;
  }

  EB.COURSES = [
    {
      id: "falls_course",
      name: "Stepping Falls",
      subtitle: "Waterfall Trail · Easy",
      difficulty: "Easy",
      highlight: "Geyser springs, water pools & drawbridges",
      theme: "falls",
      width: 3740,
      parTime: 48,
      skyTop: "#7abce3",
      skyMid: "#cae8f4",
      skyBottom: "#f5f4e4",
      sunColor: "#fffbe8",
      mountainFar: "#93bccb",
      mountainNear: "#72a09c",
      groundTop: "#6ca667",
      groundBody: "#9a8d7a",
      groundTrim: "#596a53",
      spawnP1: { x: 130, y: 580 },
      spawnP2: { x: 205, y: 580 },
      goalX: 3540,
      goalY: 604,
      // Solid ground islands & stone blocks
      solids: [
        { x: 0, y: 604, w: 560, h: 140 },
        { x: 910, y: 604, w: 500, h: 140 },
        { x: 1410, y: 556, w: 300, h: 190 }, // Checkpoint 1 terrace
        { x: 2040, y: 604, w: 300, h: 140 },
        { x: 2560, y: 572, w: 340, h: 170 }, // Checkpoint 2 terrace
        { x: 3260, y: 604, w: 480, h: 140 }, // Goal sanctuary
      ],
      // One-way stepping ledges
      platforms: [
        { x: 635, y: 540, w: 195, h: 20 },
        { x: 1090, y: 458, w: 180, h: 20 },
        { x: 1290, y: 382, w: 170, h: 20 },
        { x: 2370, y: 520, w: 155, h: 20 },
        { x: 2940, y: 500, w: 140, h: 20 },
        { x: 3110, y: 446, w: 135, h: 20 },
      ],
      // Moving cloud / stone sky-platforms
      movingPlatforms: [
        { x: 645, y: 410, w: 140, h: 20, ampX: 90, ampY: 0, speed: 1.5, phase: 0 },
        { x: 3005, y: 590, w: 145, h: 20, ampX: 85, ampY: 0, speed: 1.65, phase: 1.2 },
      ],
      // Crumbling stepping stones (shake -> drop -> respawn!)
      crumbleBlocks: [
        { x: 1755, y: 560, w: 105, h: 22 },
        { x: 1895, y: 582, w: 105, h: 22 },
      ],
      // Shallow Water Refill Basins (instant refill for Maren's Water Jet!)
      waterBasins: [
        { x: 350, y: 604, w: 170 },
        { x: 1470, y: 556, w: 120 },
        { x: 2630, y: 572, w: 140 },
      ],
      // Bouncing Water Geyser Springs!
      springs: [
        { x: 1015, y: 604, power: 920 },
        { x: 2265, y: 604, power: 880 },
      ],
      // Gentle upward wind drafts
      windZones: [
        { x: 3120, y: 350, w: 105, h: 260 },
      ],
      lavaPits: [],
      flameGeysers: [
        { x: 2150, y: 604, period: 3.1, activeDur: 1.15, phase: 0.4 },
      ],
      boulderSpawners: [],
      turrets: [],
      iceWalls: [],
      // Crystal Drawbridge Switch (hit with ANY attack or touch!)
      switches: [
        {
          id: "sw_falls_1",
          x: 1665,
          y: 472,
          bridge: { x: 1720, y: 500, w: 300, h: 20 },
        },
      ],
      checkpoints: [
        { x: 1585, y: 556 },
        { x: 2770, y: 572 },
      ],
      coins: [
        ...coinRow(245, 540, 3, 44),
        ...coinArc(735, 495, 5, 220, 95),
        ...coinRow(1125, 405, 3, 46),
        ...coinRow(1320, 326, 3, 46),
        ...coinArc(1880, 480, 4, 210, 60),
        ...coinRow(2395, 462, 3, 44),
        ...coinArc(3065, 395, 5, 240, 80),
        ...coinRow(3340, 542, 3, 44),
      ],
    },

    {
      id: "ember_course",
      name: "Ember Cavern",
      subtitle: "Magma Gorge · Medium",
      difficulty: "Medium",
      highlight: "Lava gaps, rolling boulders & ice coin vault",
      theme: "ember",
      width: 3980,
      parTime: 56,
      skyTop: "#c98b73",
      skyMid: "#ecc5ab",
      skyBottom: "#fcecd8",
      sunColor: "#fff0c4",
      mountainFar: "#b68879",
      mountainNear: "#8d6359",
      groundTop: "#a88470",
      groundBody: "#755c52",
      groundTrim: "#4a3833",
      spawnP1: { x: 120, y: 580 },
      spawnP2: { x: 190, y: 580 },
      goalX: 3780,
      goalY: 604,
      solids: [
        { x: 0, y: 604, w: 460, h: 140 },
        { x: 780, y: 604, w: 340, h: 140 },
        { x: 1420, y: 568, w: 420, h: 180 }, // Oasis Checkpoint 1
        { x: 2300, y: 604, w: 460, h: 140 }, // Rolling boulder terrace + ice vault
        { x: 2880, y: 556, w: 310, h: 190 }, // Checkpoint 2
        { x: 3500, y: 604, w: 480, h: 140 }, // Goal platform
      ],
      platforms: [
        { x: 540, y: 528, w: 165, h: 20 },
        { x: 1185, y: 516, w: 165, h: 20 },
        { x: 1910, y: 512, w: 130, h: 20 },
        { x: 2110, y: 462, w: 135, h: 20 },
        { x: 2490, y: 460, w: 220, h: 20 },
        { x: 3250, y: 488, w: 155, h: 20 },
      ],
      movingPlatforms: [
        { x: 1970, y: 562, w: 135, h: 20, ampX: 110, ampY: 0, speed: 1.75, phase: 0.4 },
        { x: 3320, y: 544, w: 135, h: 20, ampX: 0, ampY: 64, speed: 1.9, phase: 0 },
      ],
      crumbleBlocks: [
        { x: 2775, y: 576, w: 92, h: 22 },
        { x: 3210, y: 586, w: 96, h: 22 },
      ],
      waterBasins: [
        { x: 265, y: 604, w: 145 },
        { x: 1620, y: 568, w: 165 },
        { x: 2945, y: 556, w: 135 },
      ],
      springs: [
        { x: 1055, y: 604, power: 910 },
        { x: 2360, y: 604, power: 890 },
      ],
      windZones: [],
      lavaPits: [
        { x: 460, y: 650, w: 320, h: 74 },
        { x: 1120, y: 650, w: 300, h: 74 },
        { x: 1840, y: 650, w: 460, h: 74 },
        { x: 3190, y: 650, w: 310, h: 74 },
      ],
      flameGeysers: [
        { x: 895, y: 604, period: 2.9, activeDur: 1.2, phase: 0 },
        { x: 1510, y: 568, period: 3.1, activeDur: 1.15, phase: 1.2 },
        { x: 3585, y: 604, period: 2.8, activeDur: 1.1, phase: 0.7 },
      ],
      boulderSpawners: [
        { x: 2720, y: 564, dir: -1, speed: 245, period: 3.3, phase: 1.2 },
      ],
      turrets: [],
      // Melt with Kenji's Fire / Lightning for bonus coin vault!
      iceWalls: [
        { x: 2540, y: 374, w: 36, h: 86 },
      ],
      switches: [
        {
          id: "sw_ember_1",
          x: 1300,
          y: 438,
          bridge: { x: 1130, y: 586, w: 280, h: 20 },
        },
      ],
      checkpoints: [
        { x: 1570, y: 568 },
        { x: 3115, y: 556 },
      ],
      coins: [
        ...coinArc(622, 472, 4, 180, 65),
        ...coinRow(835, 540, 3, 46),
        ...coinArc(1265, 452, 4, 175, 55),
        ...coinArc(2075, 410, 5, 280, 75),
        ...coinRow(2595, 412, 4, 34), // Bonus vault behind Ice Wall!
        ...coinRow(2455, 544, 3, 52),
        ...coinArc(3325, 422, 4, 170, 65),
        ...coinRow(3630, 542, 3, 44),
      ],
    },

    {
      id: "sky_course",
      name: "Cloud Summit",
      subtitle: "Sky Pagoda · Hard",
      difficulty: "Hard",
      highlight: "Wind updrafts, flame turrets & high ledges",
      theme: "temple",
      width: 4220,
      parTime: 62,
      skyTop: "#75acd6",
      skyMid: "#cde2ee",
      skyBottom: "#f9edd9",
      sunColor: "#fff8de",
      mountainFar: "#a7bfd0",
      mountainNear: "#8aa7a4",
      groundTop: "#d9c7a8",
      groundBody: "#b8a280",
      groundTrim: "#796852",
      spawnP1: { x: 120, y: 580 },
      spawnP2: { x: 190, y: 580 },
      goalX: 4020,
      goalY: 500,
      solids: [
        { x: 0, y: 604, w: 430, h: 140 },
        { x: 960, y: 560, w: 300, h: 185 },
        { x: 1510, y: 540, w: 340, h: 200 }, // Checkpoint 1
        { x: 2340, y: 572, w: 310, h: 170 },
        { x: 2820, y: 536, w: 340, h: 200 }, // Checkpoint 2
        { x: 3760, y: 500, w: 460, h: 240 }, // Elevated Summit Shrine!
      ],
      platforms: [
        { x: 495, y: 518, w: 140, h: 20 },
        { x: 725, y: 446, w: 145, h: 20 },
        { x: 1310, y: 472, w: 145, h: 20 },
        { x: 1930, y: 466, w: 145, h: 20 },
        { x: 2135, y: 400, w: 145, h: 20 },
        { x: 3250, y: 468, w: 145, h: 20 },
        { x: 3495, y: 396, w: 165, h: 20 },
      ],
      movingPlatforms: [
        { x: 715, y: 560, w: 135, h: 20, ampX: 90, ampY: 0, speed: 1.7, phase: 0 },
        { x: 2050, y: 556, w: 130, h: 20, ampX: 115, ampY: 0, speed: 1.85, phase: 1.6 },
        { x: 3470, y: 525, w: 135, h: 20, ampX: 125, ampY: 0, speed: 1.9, phase: 0.8 },
      ],
      crumbleBlocks: [
        { x: 2685, y: 548, w: 100, h: 22 },
        { x: 3190, y: 526, w: 96, h: 22 },
      ],
      waterBasins: [
        { x: 240, y: 604, w: 145 },
        { x: 1565, y: 540, w: 140 },
        { x: 2885, y: 536, w: 150 },
      ],
      springs: [
        { x: 1200, y: 560, power: 940 },
        { x: 2585, y: 572, power: 920 },
      ],
      windZones: [
        { x: 590, y: 260, w: 110, h: 350 },
        { x: 1860, y: 250, w: 115, h: 360 },
        { x: 3630, y: 230, w: 110, h: 360 },
      ],
      lavaPits: [
        { x: 2650, y: 655, w: 170, h: 70 },
      ],
      flameGeysers: [
        { x: 1085, y: 560, period: 3.0, activeDur: 1.15, phase: 0.5 },
        { x: 2465, y: 572, period: 2.8, activeDur: 1.15, phase: 1.1 },
      ],
      boulderSpawners: [],
      turrets: [
        { x: 1820, y: 492, dir: 1, period: 2.7, speed: 365, phase: 0.8 },
        { x: 3130, y: 488, dir: 1, period: 2.6, speed: 380, phase: 0.4 },
      ],
      iceWalls: [
        { x: 2155, y: 314, w: 34, h: 86 },
      ],
      switches: [
        {
          id: "sw_sky_1",
          x: 1380,
          y: 392,
          bridge: { x: 1265, y: 552, w: 240, h: 20 },
        },
        {
          id: "sw_sky_2",
          x: 3320,
          y: 382,
          bridge: { x: 3410, y: 472, w: 335, h: 20 },
        },
      ],
      checkpoints: [
        { x: 1690, y: 540 },
        { x: 3010, y: 536 },
      ],
      coins: [
        ...coinArc(645, 360, 5, 220, 85),
        ...coinRow(1015, 494, 3, 46),
        ...coinArc(1920, 325, 5, 230, 80),
        ...coinRow(2200, 352, 3, 32), // Behind Ice Wall!
        ...coinRow(2405, 512, 3, 46),
        ...coinArc(3385, 368, 5, 240, 80),
        ...coinArc(3685, 340, 4, 150, 65),
        ...coinRow(3825, 440, 3, 46),
      ],
    },
  ];

  class PlatformerWorld extends EB.PhysicsWorld {
    constructor(course) {
      // Build a minimal arena-shaped object so inherited PhysicsWorld helpers stay 100% happy!
      const pseudoArena = {
        id: course.theme,
        name: course.name,
        skyTop: course.skyTop,
        skyMid: course.skyMid,
        skyBottom: course.skyBottom,
        sunColor: course.sunColor,
        mountainFar: course.mountainFar,
        mountainNear: course.mountainNear,
        floorTop: course.groundTop,
        floorBody: course.groundBody,
        floorTrim: course.groundTrim,
        platforms: course.platforms || [],
        waterPool: null,
        icePool: null,
        spawnP1: course.spawnP1,
        spawnP2: course.spawnP2,
      };
      super(pseudoArena);
      this.isPlatformer = true;
      this.noFriendlyFire = true;
      this.resetCourse(course);
    }

    resetCourse(course) {
      this.course = course || this.course;
      this.worldRight = this.course.width - 28;
      this.arena = {
        id: this.course.theme,
        name: this.course.name,
        skyTop: this.course.skyTop,
        skyMid: this.course.skyMid,
        skyBottom: this.course.skyBottom,
        sunColor: this.course.sunColor,
        mountainFar: this.course.mountainFar,
        mountainNear: this.course.mountainNear,
        floorTop: this.course.groundTop,
        floorBody: this.course.groundBody,
        floorTrim: this.course.groundTrim,
        platforms: this.course.platforms || [],
        waterPool: null,
        icePool: null,
        spawnP1: this.course.spawnP1,
        spawnP2: this.course.spawnP2,
      };
      this.reset(this.arena);
      this.noFriendlyFire = true;
      this.worldRight = this.course.width - 28;

      this.cameraX = 0;
      this.elapsed = 0;
      this.hearts = 3;
      this.maxHearts = 3;
      this.falls = 0;
      this.completed = false;
      this.goalFlagLift = 0;
      this.finishFighter = null;

      this.checkpointPos = { x: this.course.spawnP1.x, y: this.course.spawnP1.y };

      // Deep-clone dynamic course entities so replays always start sparkling fresh!
      this.solids = (this.course.solids || []).map((s) => ({ ...s }));
      this.oneWayPlatforms = (this.course.platforms || []).map((p) => ({ ...p }));
      this.movingPlatforms = (this.course.movingPlatforms || []).map((mp) => ({
        baseX: mp.x,
        baseY: mp.y,
        x: mp.x,
        y: mp.y,
        prevX: mp.x,
        prevY: mp.y,
        vx: 0,
        vy: 0,
        w: mp.w,
        h: mp.h,
        ampX: mp.ampX || 0,
        ampY: mp.ampY || 0,
        speed: mp.speed || 1.5,
        phase: mp.phase || 0,
      }));
      this.crumbleBlocks = (this.course.crumbleBlocks || []).map((cb) => ({
        ...cb,
        state: "solid", // "solid" | "shaking" | "gone"
        timer: 0,
      }));
      this.waterBasins = (this.course.waterBasins || []).map((wb) => ({ ...wb }));
      this.springs = (this.course.springs || []).map((sp) => ({ ...sp, bounceAnim: 0 }));
      this.windZones = (this.course.windZones || []).map((wz) => ({ ...wz }));
      this.lavaPits = (this.course.lavaPits || []).map((lp) => ({ ...lp }));
      this.flameGeysers = (this.course.flameGeysers || []).map((fg) => ({
        ...fg,
        quenchedTimer: 0,
        active: false,
        telegraph: false,
      }));
      this.boulderSpawners = (this.course.boulderSpawners || []).map((bs) => ({
        ...bs,
        timer: bs.phase || 0,
      }));
      this.turrets = (this.course.turrets || []).map((tr) => ({
        ...tr,
        timer: tr.phase || 0,
        recoil: 0,
      }));
      this.iceWalls = (this.course.iceWalls || []).map((iw) => ({
        ...iw,
        melted: false,
        heat: 0,
      }));
      this.switches = (this.course.switches || []).map((sw) => ({
        id: sw.id,
        x: sw.x,
        y: sw.y,
        activated: false,
        bridgeProgress: 0,
        bridge: sw.bridge ? { ...sw.bridge } : null,
      }));
      this.checkpoints = (this.course.checkpoints || []).map((cp) => ({
        x: cp.x,
        y: cp.y,
        lit: false,
        litAnim: 0,
      }));
      this.coins = (this.course.coins || []).map((c, idx) => ({
        id: idx,
        x: c.x,
        y: c.y,
        collected: false,
        bobPhase: idx * 0.55,
      }));
      this.coinsCollected = 0;
      this.totalCoins = this.coins.length;

      // Sync embedded water basins as permanent water puddles for elemental chemistry (Freeze/Steam/ZAP!)
      for (let idx = 0; idx < this.waterBasins.length; idx++) {
        const wb = this.waterBasins[idx];
        this.puddles.push({
          id: "wb_" + idx,
          x: wb.x + wb.w * 0.5,
          y: wb.y,
          w: wb.w,
          type: "water",
          baseType: "water",
          owner: -1,
          age: 0,
          maxAge: Infinity,
          permanent: true,
          freezeTimer: 0,
          meltTimer: 0,
        });
      }
    }

    getStars() {
      if (!this.completed) return 0;
      let stars = 1;
      if (this.totalCoins > 0 && this.coinsCollected / this.totalCoins >= 0.6) stars++;
      if (this.falls <= 1 && this.elapsed <= this.course.parTime * 1.35) stars++;
      return stars;
    }

    getProgressPct(fighters) {
      let maxX = this.course.spawnP1.x;
      for (const f of fighters) {
        if (f && f.x > maxX) maxX = f.x;
      }
      const span = Math.max(1, this.course.goalX - this.course.spawnP1.x);
      return Math.max(0, Math.min(1, (maxX - this.course.spawnP1.x) / span));
    }

    // Used by Maren's Water Jet renderer to draw the foaming ground splash cleanly!
    getGroundBelow(x, y) {
      let bestY = W.HEIGHT + 40;
      for (const s of this.solids) {
        if (x >= s.x && x <= s.x + s.w && s.y >= y - 4 && s.y < bestY) bestY = s.y;
      }
      for (const p of this.oneWayPlatforms) {
        if (x >= p.x && x <= p.x + p.w && p.y >= y - 4 && p.y < bestY) bestY = p.y;
      }
      for (const mp of this.movingPlatforms) {
        if (x >= mp.x && x <= mp.x + mp.w && mp.y >= y - 4 && mp.y < bestY) bestY = mp.y;
      }
      for (const cb of this.crumbleBlocks) {
        if (cb.state !== "gone" && x >= cb.x && x <= cb.x + cb.w && cb.y >= y - 4 && cb.y < bestY) bestY = cb.y;
      }
      for (const sw of this.switches) {
        if (sw.activated && sw.bridge && sw.bridgeProgress > 0.3) {
          const bw = sw.bridge.w * sw.bridgeProgress;
          if (x >= sw.bridge.x && x <= sw.bridge.x + bw && sw.bridge.y >= y - 4 && sw.bridge.y < bestY) {
            bestY = sw.bridge.y;
          }
        }
      }
      for (const lp of this.lavaPits) {
        if (x >= lp.x && x <= lp.x + lp.w && lp.y >= y - 4 && lp.y < bestY) bestY = lp.y;
      }
      return bestY;
    }

    // Helpful Auto-Aim target finder for switches, ice walls, flame geysers & rolling hazards!
    findNearestTarget(f) {
      let best = null;
      let bestDist = 420;
      const fx = f.x;
      const fy = f.y - f.height * 0.55;
      const tryTarget = (tx, ty) => {
        const dx = tx - fx;
        if (dx * f.facing < -40) return; // prefer targets in front!
        const d = Math.hypot(dx, ty - fy);
        if (d < bestDist) {
          bestDist = d;
          best = { x: tx, y: ty };
        }
      };
      for (const sw of this.switches) {
        if (!sw.activated) tryTarget(sw.x, sw.y);
      }
      for (const iw of this.iceWalls) {
        if (!iw.melted && (f.config.id === "fire" || f.config.id === "bluefire")) {
          tryTarget(iw.x + iw.w * 0.5, iw.y + iw.h * 0.5);
        }
      }
      for (const fg of this.flameGeysers) {
        if (fg.quenchedTimer <= 0) {
          if (f.config.id === "water") {
            tryTarget(fg.x, fg.y - 36);
          } else if (f.config.id === "boomerang") {
            if (Math.hypot(fg.x - fx, fg.y - 36 - fy) < 170) {
              tryTarget(fg.x, fg.y - 36);
            }
          }
        }
      }
      for (const p of this.particles) {
        if (!p.dead && p.owner === -2) tryTarget(p.x, p.y);
      }
      return best;
    }

    onPlayerHazardHit(fighter, sourceX, fighters) {
      if (fighter.iFrames > 0 || fighter.inBubble || this.completed) return;
      this.falls++;
      this.hearts = Math.max(0, this.hearts - 1);
      fighter.iFrames = 1.15;
      fighter.hitFlash = 0.28;
      if (EB.audio.hazardHit) EB.audio.hazardHit();
      this.addRing(fighter.x, fighter.y - 28, 48, "#ff8b5c", 3.5, 0.3);
      this._spawnSparks(fighter.x, fighter.y - 28, "#ffd55c", 7);

      if (this.hearts <= 0) {
        // Gentle kid-friendly checkpoint recovery! Respawn ALL fighters together at checkpoint!
        this.hearts = this.maxHearts;
        const list = fighters || this._lastFighters || [fighter];
        for (const ff of list) {
          if (ff) this._respawnAtCheckpoint(ff, null);
        }
        this.addCallout(this.checkpointPos.x, this.checkpointPos.y - 84, "CHECKPOINT!", "#2c4c63", "#fff5d6");
      } else {
        const pushDir = sourceX != null && fighter.x < sourceX ? -1 : 1;
        fighter.vx = pushDir * 240;
        fighter.vy = -340;
        fighter.onGround = false;
        fighter.hitstun = 0.2;
      }
    }

    _respawnAtCheckpoint(fighter, partner) {
      fighter.waterJetFuel = T.WATER_JET_MAX_FUEL;
      fighter.waterJetActive = false;
      fighter.hitstun = 0;
      fighter.iFrames = 1.25;
      fighter.jumpsLeft = fighter.maxJumps;
      fighter.chi = T.CHI_MAX;
      fighter.stompDiving = false;
      fighter.charging = false;
      fighter.chargeTime = 0;
      fighter.chargeNotified = false;
      fighter.shielding = false;
      fighter.meditating = false;
      fighter.meditateTime = 0;
      fighter.airScooterActive = false;
      fighter.sprintRunTime = 0;
      fighter.platformVelX = 0;
      fighter.waterHealing = false;
      fighter.waterHealTime = 0;
      fighter.frozenTimer = 0;
      fighter.rootedTimer = 0;
      fighter.pinnedTimer = 0;
      const partnerInLava = partner && this.lavaPits.some(
        (lp) => partner.x > lp.x + 6 && partner.x < lp.x + lp.w - 6 && partner.y > lp.y - 16
      );
      const canBubbleToPartner =
        partner && !partner.inBubble && partner.onGround && partner.y < W.HEIGHT - 40 && !partnerInLava;
      if (canBubbleToPartner) {
        // Mario-style friendly Co-op Bubble floating straight to partner!
        fighter.inBubble = true;
        fighter.bubbleTimer = 1.35;
        fighter.vx = 0;
        fighter.vy = 0;
        fighter.x = Math.max(this.cameraX + 40, Math.min(this.cameraX + W.WIDTH - 40, fighter.x));
        fighter.y = Math.min(W.HEIGHT - 90, fighter.y);
      } else {
        fighter.inBubble = false;
        fighter.x = this.checkpointPos.x + (fighter.index === 1 ? 46 : 0);
        fighter.y = this.checkpointPos.y - 24;
        fighter.vx = 0;
        fighter.vy = -120;
        fighter.onGround = false;
      }
    }

    resolveFighterCollisions(f, prevY, dropThroughPlatforms = false) {
      if (f.inBubble) {
        f.onGround = false;
        return;
      }

      // Course horizontal boundaries + Juno wall-kick detection
      if (f.x - f.radius <= W.WALL_LEFT + 4) {
        if (f.x - f.radius < W.WALL_LEFT) {
          f.x = W.WALL_LEFT + f.radius;
          if (f.vx < 0) f.vx = 0;
        }
        f.wallTouchDir = -1;
      } else if (f.x + f.radius >= this.worldRight - 4) {
        if (f.x + f.radius > this.worldRight) {
          f.x = this.worldRight - f.radius;
          if (f.vx > 0) f.vx = 0;
        }
        f.wallTouchDir = 1;
      }

      // Ceiling
      const minFeetY = W.CEIL_Y + f.height + (f.gliderOpen > 0.2 ? 38 : 0);
      if (f.y < minFeetY) {
        f.y = minFeetY;
        if (f.vy < 0) f.vy = 0;
      }

      let landed = false;

      // 1. Solid blocks (ground islands + unmelted ice walls + Juno wall-kick sides!)
      const resolveSolidBlock = (b) => {
        if (f.x + f.radius + 5 > b.x && f.x - f.radius - 5 < b.x + b.w && f.y > b.y + 12 && f.y - f.height < b.y + b.h) {
          if (f.x < b.x + b.w * 0.5) f.wallTouchDir = 1;
          else f.wallTouchDir = -1;
        }
        if (f.x + f.radius > b.x && f.x - f.radius < b.x + b.w && f.y > b.y && f.y - f.height < b.y + b.h) {
          if (prevY <= b.y + 14 && f.vy >= 0) {
            f.y = b.y;
            if (!f.onGround && f.vy > 220) {
              f.scaleX = 1.18;
              f.scaleY = 0.84;
            }
            f.vy = 0;
            landed = true;
          } else if (prevY - f.height >= b.y + b.h - 14 && f.vy < 0) {
            f.y = b.y + b.h + f.height;
            f.vy = 0;
          } else if (f.x < b.x + b.w * 0.5) {
            f.x = b.x - f.radius;
            if (f.vx > 0) f.vx = 0;
          } else {
            f.x = b.x + b.w + f.radius;
            if (f.vx < 0) f.vx = 0;
          }
        }
      };
      for (const b of this.solids) resolveSolidBlock(b);
      for (const iw of this.iceWalls) {
        if (!iw.melted) resolveSolidBlock(iw);
      }

      // 2. One-way ledges + active drawbridges + solid crumbling blocks
      if (f.vy >= 0 && !dropThroughPlatforms) {
        for (const plat of this.oneWayPlatforms) {
          if (f.x + f.radius * 0.65 > plat.x && f.x - f.radius * 0.65 < plat.x + plat.w) {
            if (prevY <= plat.y + 10 && f.y >= plat.y) {
              f.y = plat.y;
              f.vy = 0;
              landed = true;
              break;
            }
          }
        }
        if (!landed) {
          for (const sw of this.switches) {
            if (!sw.activated || !sw.bridge || sw.bridgeProgress < 0.2) continue;
            const bw = sw.bridge.w * sw.bridgeProgress;
            if (f.x + f.radius * 0.65 > sw.bridge.x && f.x - f.radius * 0.65 < sw.bridge.x + bw) {
              if (prevY <= sw.bridge.y + 10 && f.y >= sw.bridge.y) {
                f.y = sw.bridge.y;
                f.vy = 0;
                landed = true;
                break;
              }
            }
          }
        }
        if (!landed) {
          for (const cb of this.crumbleBlocks) {
            if (cb.state === "gone") continue;
            if (f.x + f.radius * 0.65 > cb.x && f.x - f.radius * 0.65 < cb.x + cb.w) {
              if (prevY <= cb.y + 10 && f.y >= cb.y) {
                f.y = cb.y;
                f.vy = 0;
                landed = true;
                if (cb.state === "solid") {
                  cb.state = "shaking";
                  cb.timer = 0.65;
                  EB.audio.rockBounce(0.45);
                }
                break;
              }
            }
          }
        }
        // 3. Moving platforms (carry rider smoothly horizontally & vertically!)
        if (!landed) {
          for (const mp of this.movingPlatforms) {
            if (f.x + f.radius * 0.68 > mp.x && f.x - f.radius * 0.68 < mp.x + mp.w) {
              if (prevY <= mp.prevY + 14 && f.y >= mp.y - 4) {
                f.y = mp.y;
                f.vy = 0;
                f.platformVelX = mp.vx;
                landed = true;
                break;
              }
            }
          }
        }
      }

      // 4. Petra's Raised Stone Walls (use as stepping blocks, shield, or Juno wall-kick!)
      for (const pl of this.pillars) {
        if (pl.dead || pl.h < 12) continue;
        const left = pl.x - pl.w * 0.5;
        const right = pl.x + pl.w * 0.5;
        const top = pl.groundY - pl.h;
        if (f.x + f.radius + 5 > left && f.x - f.radius - 5 < right && f.y > top + 10 && f.y - f.height < pl.groundY) {
          if (f.x < pl.x) f.wallTouchDir = 1;
          else f.wallTouchDir = -1;
        }
        if (f.x + f.radius > left && f.x - f.radius < right && f.y > top && f.y - f.height < pl.groundY) {
          if (prevY <= top + 14 && f.vy >= 0) {
            f.y = top;
            f.vy = 0;
            landed = true;
          } else if (f.x < pl.x) {
            f.x = left - f.radius;
            if (f.vx > 0) f.vx = 0;
          } else {
            f.x = right + f.radius;
            if (f.vx < 0) f.vx = 0;
          }
        }
      }

      f.onGround = landed;
      if (landed) f.wallTouchDir = 0;
    }

    // Override projectile world collision so projectiles collide against scrolling course solids/walls!
    _resolveWorldCollision(p, prevY) {
      if (p.dead) return;
      if (p.x - p.radius < W.WALL_LEFT) {
        p.x = W.WALL_LEFT + p.radius;
        if (p.type === "boomerang") {
          if (!p.returning && (p.ricochetsLeft || 0) > 0) {
            p.ricochetsLeft--;
            p.vx = Math.abs(p.vx) * 1.06;
            p.vy = (p.vy || -120) * 0.85 - 55;
            p.returnTime = p.age + 0.36;
            p.hitMap = {};
            if (EB.audio.bladeClink) EB.audio.bladeClink();
            this._spawnSparks(W.WALL_LEFT + 6, p.y, C.steel, 6);
            this.addCallout(W.WALL_LEFT + 44, p.y - 22, "TRICK SHOT!", "#143d6b", "#d8eeff");
            return;
          }
          p.vx = Math.abs(p.vx) * 0.7;
          p.returning = true;
          p.hitMap = {};
          return;
        }
        p.dead = true;
        return;
      }
      if (p.x + p.radius > this.worldRight) {
        p.x = this.worldRight - p.radius;
        if (p.type === "boomerang") {
          if (!p.returning && (p.ricochetsLeft || 0) > 0) {
            p.ricochetsLeft--;
            p.vx = -Math.abs(p.vx) * 1.06;
            p.vy = (p.vy || -120) * 0.85 - 55;
            p.returnTime = p.age + 0.36;
            p.hitMap = {};
            if (EB.audio.bladeClink) EB.audio.bladeClink();
            this._spawnSparks(this.worldRight - 6, p.y, C.steel, 6);
            this.addCallout(this.worldRight - 44, p.y - 22, "TRICK SHOT!", "#143d6b", "#d8eeff");
            return;
          }
          p.vx = -Math.abs(p.vx) * 0.7;
          p.returning = true;
          p.hitMap = {};
          return;
        }
        p.dead = true;
        return;
      }
      if (p.y > W.HEIGHT + 80 || p.y < W.CEIL_Y - 40) {
        p.dead = true;
        return;
      }

      // Unmelted Ice Walls collision (fire/lava melt them; other projectiles bounce/stick/stop)
      for (const iw of this.iceWalls) {
        if (iw.melted) continue;
        if (p.x + p.radius > iw.x && p.x - p.radius < iw.x + iw.w && p.y + p.radius > iw.y && p.y - p.radius < iw.y + iw.h) {
          if (p.type === "fire" || p.type === "lava") {
            p.dead = true;
            iw.heat += p.charged ? 1.0 : 0.6;
            this._spawnSteamBurst(iw.x + iw.w * 0.5, iw.y + iw.h * 0.5, 2);
            if (iw.heat >= 1.0) this._meltIceWall(iw);
          } else if (p.type === "boomerang") {
            if (!p.returning && (p.ricochetsLeft || 0) > 0) {
              p.ricochetsLeft--;
              p.vx = -p.vx * 1.04;
              p.vy = -125;
              p.returnTime = p.age + 0.36;
              p.hitMap = {};
              if (EB.audio.bladeClink) EB.audio.bladeClink();
              this.addCallout(p.x, p.y - 22, "TRICK SHOT!", "#143d6b", "#d8eeff");
            } else {
              p.vx = -p.vx * 0.7;
              p.returning = true;
              p.hitMap = {};
            }
          } else if (p.type === "dagger") {
            this.spawnStuckBlade(p.x, p.y, p.rotation, null, p.pins, p.owner, false);
            p.dead = true;
          } else if (p.type === "stone") {
            p.vx = -p.vx * 0.55;
          } else {
            p.dead = true;
          }
          return;
        }
      }

      // Solid blocks collision
      for (const s of this.solids) {
        if (p.x + p.radius > s.x && p.x - p.radius < s.x + s.w && p.y + p.radius > s.y && p.y - p.radius < s.y + s.h) {
          if (prevY + p.radius <= s.y + 16 && p.vy >= 0) {
            p.y = s.y - p.radius;
            if (p.type === "stone") {
              if (Math.abs(p.vy) > 120) {
                p.vy = -p.vy * p.restitution;
              } else {
                p.vy = 0;
                p.onGround = true;
              }
            } else if (p.type === "water") {
              p.dead = true;
              this.spawnPuddle(p.x, s.y, 40, "water", p.owner);
            } else if (p.type === "lava") {
              this.spawnPuddle(p.x, s.y, 54, "lava", p.owner);
              this._spawnSparks(p.x, s.y - 4, C.lavaCore, 4);
              p.dead = true;
            } else if (p.type === "boomerang") {
              p.vy = -Math.max(120, Math.abs(p.vy) * 0.6);
              p.returning = true;
              p.hitMap = {};
              EB.audio.rockBounce(0.4);
            } else if (p.type === "dagger") {
              this.spawnStuckBlade(p.x, s.y - 2, p.rotation, null, p.pins, p.owner, true);
              p.dead = true;
            } else if (p.type === "fire" || p.type === "air" || p.type === "fan_blade") {
              p.dead = true;
            } else if (p.type === "ice") {
              p.vy = -p.vy * 0.25;
              p.onGround = true;
            }
          } else {
            if (p.type === "boomerang") {
              if (!p.returning && (p.ricochetsLeft || 0) > 0) {
                p.ricochetsLeft--;
                p.vx = -p.vx * 1.04;
                p.vy = -125;
                p.returnTime = p.age + 0.36;
                p.hitMap = {};
                if (EB.audio.bladeClink) EB.audio.bladeClink();
                this.addCallout(p.x, p.y - 22, "TRICK SHOT!", "#143d6b", "#d8eeff");
              } else {
                p.vx = -p.vx * 0.7;
                p.returning = true;
                p.hitMap = {};
              }
            } else if (p.type === "dagger") {
              this.spawnStuckBlade(p.x, p.y, p.rotation, null, p.pins, p.owner, false);
              p.dead = true;
            } else if (p.type === "stone") {
              p.vx = -p.vx * 0.55;
            } else {
              p.dead = true;
            }
          }
          return;
        }
      }

      // One-way platforms (rolling boulders & falling water land on them cleanly)
      if (p.vy >= 0 && (p.type === "stone" || p.type === "water" || p.type === "ice")) {
        for (const plat of this.oneWayPlatforms) {
          if (p.x > plat.x && p.x < plat.x + plat.w && prevY + p.radius <= plat.y + 10 && p.y + p.radius >= plat.y) {
            p.y = plat.y - p.radius;
            if (p.type === "water") {
              p.dead = true;
            } else {
              p.vy = -p.vy * 0.25;
              if (Math.abs(p.vy) < 40) {
                p.vy = 0;
                p.onGround = true;
              }
            }
            return;
          }
        }
      }
    }

    _slashHitsPoint(s, px, py, extraR) {
      const dx = px - s.x;
      const dy = py - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist > s.reach + extraR) return false;
      if (dist < 28) return true;
      let diff = Math.atan2(dy, dx) - s.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return Math.abs(diff) <= s.arcHalf;
    }

    _stepPlatformerEntities(dt, fighters) {
      if (!this.completed) {
        this.elapsed += dt;
      } else {
        this.goalFlagLift = Math.min(1, this.goalFlagLift + dt * 2.2);
      }

      // 1. Update Moving Platforms
      for (const mp of this.movingPlatforms) {
        mp.prevX = mp.x;
        mp.prevY = mp.y;
        const ang = this.time * mp.speed + mp.phase;
        mp.x = mp.baseX + Math.sin(ang) * mp.ampX;
        mp.y = mp.baseY + Math.sin(ang) * mp.ampY;
        mp.vx = dt > 0 ? (mp.x - mp.prevX) / dt : 0;
        mp.vy = dt > 0 ? (mp.y - mp.prevY) / dt : 0;
      }

      // 2. Update Crumbling Stone Blocks
      for (const cb of this.crumbleBlocks) {
        if (cb.state === "shaking") {
          cb.timer -= dt;
          if (cb.timer <= 0) {
            cb.state = "gone";
            cb.timer = 2.6;
            this._spawnSparks(cb.x + cb.w * 0.5, cb.y + 10, C.earthLight, 6);
            EB.audio.rockBounce(0.6);
          }
        } else if (cb.state === "gone") {
          cb.timer -= dt;
          if (cb.timer <= 0) {
            cb.state = "solid";
            this.addRing(cb.x + cb.w * 0.5, cb.y + 10, 34, C.earthLight, 2.5, 0.24);
          }
        }
      }

      // 3. Update Switches & Drawbridges (hit by players, projectiles, whips, slashes, or lightning!)
      for (const sw of this.switches) {
        if (sw.activated) {
          sw.bridgeProgress = Math.min(1, sw.bridgeProgress + dt * 2.4);
          continue;
        }
        let hit = false;
        for (const f of fighters) {
          if (!f.inBubble && Math.hypot(f.x - sw.x, f.y - f.height * 0.5 - sw.y) < 42) hit = true;
        }
        if (!hit) {
          for (const p of this.particles) {
            if (!p.dead && p.owner >= 0 && Math.hypot(p.x - sw.x, p.y - sw.y) < p.radius + 24) {
              hit = true;
              if (p.type !== "boomerang" && p.type !== "air" && p.type !== "cyclone") p.dead = true;
              break;
            }
          }
        }
        if (!hit) {
          for (const w of this.whips) {
            for (const pt of w.points || []) {
              if (Math.hypot(pt.x - sw.x, pt.y - sw.y) < 30) { hit = true; break; }
            }
          }
        }
        if (!hit) {
          for (const l of this.lightnings) {
            if (l.age >= l.telegraph) {
              for (const pt of l.points || []) {
                if (Math.hypot(pt.x - sw.x, pt.y - sw.y) < 32) { hit = true; break; }
              }
            }
          }
        }
        if (!hit) {
          for (const s of this.slashes) {
            if (this._slashHitsPoint(s, sw.x, sw.y, 24)) { hit = true; break; }
          }
        }
        if (hit) {
          sw.activated = true;
          if (EB.audio.switchActivate) EB.audio.switchActivate();
          this.addRing(sw.x, sw.y, 58, "#ffd55c", 4, 0.36);
          this._spawnSparks(sw.x, sw.y, "#fff3a8", 10);
          this.addCallout(sw.x, sw.y - 38, "BRIDGE OPEN!", "#1c5234", "#dff7e7");
        }
      }

      // 4. Ice Barriers (meltable by Fire / Lightning / Lava!)
      for (const iw of this.iceWalls) {
        if (iw.melted) continue;
        const cx = iw.x + iw.w * 0.5;
        const cy = iw.y + iw.h * 0.5;
        for (const p of this.particles) {
          if (p.dead || (p.type !== "fire" && p.type !== "lava")) continue;
          if (p.x + p.radius > iw.x - 8 && p.x - p.radius < iw.x + iw.w + 8 && p.y + p.radius > iw.y && p.y - p.radius < iw.y + iw.h) {
            p.dead = true;
            iw.heat += p.charged ? 1.0 : 0.6;
            this._spawnSteamBurst(cx, cy, 2);
            if (iw.heat >= 1.0) this._meltIceWall(iw);
          }
        }
        if (!iw.melted) {
          for (const w of this.whips) {
            if (w.kind !== "fire") continue;
            for (const pt of w.points || []) {
              if (pt.x > iw.x - 10 && pt.x < iw.x + iw.w + 10 && pt.y > iw.y - 10 && pt.y < iw.y + iw.h + 10) {
                this._meltIceWall(iw);
                break;
              }
            }
          }
        }
        if (!iw.melted) {
          for (const l of this.lightnings) {
            if (l.age < l.telegraph) continue;
            for (const pt of l.points || []) {
              if (pt.x > iw.x - 10 && pt.x < iw.x + iw.w + 10 && pt.y > iw.y - 10 && pt.y < iw.y + iw.h + 10) {
                this._meltIceWall(iw);
                break;
              }
            }
          }
        }
      }

      // 5. Flame Geysers (periodic bursts; quenchable by Water Whip, Water, Ice, or Meteor Sword!)
      for (const fg of this.flameGeysers) {
        if (fg.quenchedTimer > 0) {
          fg.quenchedTimer = Math.max(0, fg.quenchedTimer - dt);
          fg.active = false;
          fg.telegraph = false;
          continue;
        }
        const cyc = (this.time + (fg.phase || 0)) % fg.period;
        fg.active = cyc < fg.activeDur;
        fg.telegraph = !fg.active && cyc > fg.period - 0.52;

        // Allow Water/Ice/Meteor Sword to quench flame geyser!
        let quenched = false;
        for (const p of this.particles) {
          if (p.dead || (p.type !== "water" && p.type !== "ice")) continue;
          if (Math.abs(p.x - fg.x) < 38 && Math.abs(p.y - (fg.y - 36)) < 56) {
            p.dead = true;
            quenched = true;
            break;
          }
        }
        if (!quenched) {
          for (const w of this.whips) {
            if (w.kind === "fire") continue;
            for (const pt of w.points || []) {
              if (Math.abs(pt.x - fg.x) < 34 && Math.abs(pt.y - (fg.y - 40)) < 54) {
                quenched = true;
                break;
              }
            }
          }
        }
        if (!quenched) {
          for (const s of this.slashes) {
            if (s.cutsFire && this._slashHitsPoint(s, fg.x, fg.y - 32, 20)) {
              quenched = true;
              break;
            }
          }
        }
        if (quenched) {
          fg.quenchedTimer = 4.6;
          fg.active = false;
          this._spawnSteamBurst(fg.x, fg.y - 32, 3);
          EB.audio.reactionSteam();
          this.addCallout(fg.x, fg.y - 68, "QUENCHED!", "#2c4c63", "#eef7fc");
          continue;
        }

        if (fg.active) {
          for (const f of fighters) {
            if (f.inBubble || f.shielding) continue;
            if (Math.abs(f.x - fg.x) < 28 && f.y > fg.y - 102 && f.y - f.height < fg.y) {
              this.onPlayerHazardHit(f, fg.x, fighters);
            }
          }
        }
      }

      // 6. Rolling Boulder Spawners (owner: -2 hazard -> blockable by Stone Wall, deflectable by Wind/Fans!)
      for (const bs of this.boulderSpawners) {
        const nearPlayer = fighters.some((f) => Math.abs(f.x - bs.x) < 760);
        if (nearPlayer) {
          bs.timer += dt;
          if (bs.timer >= bs.period) {
            bs.timer = 0;
            this.spawnParticle({
              type: "stone",
              owner: -2,
              x: bs.x,
              y: bs.y,
              vx: bs.dir * bs.speed,
              vy: -40,
              radius: 19,
              mass: 3.0,
              damage: 12,
              knockback: 280,
              maxAge: 3.8,
            });
            this._spawnSparks(bs.x, bs.y, C.earthLight, 4);
          }
        }
      }

      // 7. Flame Turrets (owner: -2 -> dodge, shield, parry with Satsuki/Zephyr, or quench with Water!)
      for (const tr of this.turrets) {
        if (tr.recoil > 0) tr.recoil = Math.max(0, tr.recoil - dt);
        const nearPlayer = fighters.some((f) => Math.abs(f.x - tr.x) < 680);
        if (nearPlayer) {
          tr.timer += dt;
          if (tr.timer >= tr.period) {
            tr.timer = 0;
            tr.recoil = 0.22;
            this.spawnParticle({
              type: "fire",
              owner: -2,
              x: tr.x + tr.dir * 22,
              y: tr.y,
              vx: tr.dir * tr.speed,
              vy: 0,
              radius: 13,
              damage: 10,
              knockback: 240,
              gravityScale: 0,
              maxAge: 2.3,
            });
            EB.audio.castFire(false);
          }
        }
      }

      // 8. Springs / Water Geysers
      for (const sp of this.springs) {
        if (sp.bounceAnim > 0) sp.bounceAnim = Math.max(0, sp.bounceAnim - dt);
        for (const f of fighters) {
          if (f.inBubble) continue;
          if (Math.abs(f.x - sp.x) < 34 && Math.abs(f.y - sp.y) < 26 && f.vy >= -40) {
            f.vy = -(sp.power || 900);
            f.onGround = false;
            f.stompDiving = false;
            f.jumpsLeft = f.maxJumps;
            f.waterJetFuel = Math.min(T.WATER_JET_MAX_FUEL, f.waterJetFuel + 0.7);
            f.scaleX = 0.78;
            f.scaleY = 1.28;
            sp.bounceAnim = 0.34;
            if (EB.audio.springBounce) EB.audio.springBounce();
            this.addRing(sp.x, sp.y - 10, 44, C.waterLight, 3.2, 0.28);
          }
        }
      }

      // 9. Wind Updraft Zones (gentle soaring lift!)
      for (const wz of this.windZones) {
        for (const f of fighters) {
          if (f.inBubble) continue;
          if (f.x > wz.x && f.x < wz.x + wz.w && f.y > wz.y && f.y - f.height < wz.y + wz.h) {
            f.vy = Math.max(-460, f.vy - 1850 * dt);
            f.onGround = false;
          }
        }
      }

      // 10. Spirit Coins (collected by players OR Torin's Boomerang!)
      for (const c of this.coins) {
        if (c.collected) continue;
        let picked = false;
        for (const f of fighters) {
          if (!f.inBubble && Math.hypot(f.x - c.x, f.y - f.height * 0.5 - c.y) < 34) {
            picked = true;
            break;
          }
        }
        if (!picked) {
          for (const p of this.particles) {
            if (!p.dead && p.type === "boomerang" && Math.hypot(p.x - c.x, p.y - c.y) < p.radius + 22) {
              picked = true;
              break;
            }
          }
        }
        if (picked) {
          c.collected = true;
          this.coinsCollected++;
          if (EB.audio.coinPickup) EB.audio.coinPickup();
          this.addRing(c.x, c.y, 28, "#ffd55c", 2.8, 0.22);
          this._spawnSparks(c.x, c.y, "#fff1a8", 5);
        }
      }

      // 11. Checkpoint Lanterns (light up warm gold + heal +1 Heart!)
      for (const cp of this.checkpoints) {
        if (cp.litAnim > 0) cp.litAnim = Math.max(0, cp.litAnim - dt);
        if (cp.lit) continue;
        for (const f of fighters) {
          if (!f.inBubble && Math.abs(f.x - cp.x) < 42 && Math.abs(f.y - cp.y) < 75) {
            cp.lit = true;
            cp.litAnim = 0.6;
            if (cp.x > this.checkpointPos.x) {
              this.checkpointPos = { x: cp.x, y: cp.y };
            }
            if (this.hearts < this.maxHearts) this.hearts++;
            if (EB.audio.checkpointHit) EB.audio.checkpointHit();
            this.addRing(cp.x, cp.y - 46, 62, "#ffd55c", 4, 0.38);
            this._spawnSparks(cp.x, cp.y - 46, "#ffe896", 10);
            this.addCallout(cp.x, cp.y - 84, "CHECKPOINT!", "#5c3d00", "#fff4c2");
            break;
          }
        }
      }

      // 12. Water Basins, Lava Pits, Bottom Fall & 2P Co-op Bubble Recovery
      for (const f of fighters) {
        const partner = fighters.length > 1 ? fighters[1 - f.index] : null;

        // Active Co-op Bubble drifts gently straight to partner!
        if (f.inBubble) {
          f.bubbleTimer -= dt;
          const partnerInLava = partner && this.lavaPits.some(
            (lp) => partner.x > lp.x + 6 && partner.x < lp.x + lp.w - 6 && partner.y > lp.y - 16
          );
          const partnerSafe = partner && !partner.inBubble && partner.y < W.HEIGHT - 40 && !partnerInLava;
          const tx = partnerSafe ? partner.x : this.checkpointPos.x + (f.index === 1 ? 46 : 0);
          const ty = partnerSafe ? partner.y - 36 : this.checkpointPos.y - 36;
          f.x += (tx - f.x) * Math.min(1, dt * 5.2);
          f.y += (ty - f.y) * Math.min(1, dt * 5.2);
          if (f.bubbleTimer <= 0 || Math.hypot(tx - f.x, ty - f.y) < 38) {
            f.x = tx;
            f.y = ty;
            f.inBubble = false;
            f.vx = 0;
            f.vy = -140;
            f.iFrames = 1.0;
            this.addRing(f.x, f.y - 24, 42, C.waterLight, 3, 0.26);
          }
          continue;
        }

        // Shallow Water Refill Basin check (skip if basin is currently frozen solid!)
        for (const wb of this.waterBasins) {
          if (f.x > wb.x && f.x < wb.x + wb.w && Math.abs(f.y - wb.y) < 22) {
            const frozen = this.puddles.some(
              (pd) => pd.permanent && pd.type === "ice" && Math.abs(f.x - pd.x) < pd.w * 0.5 && Math.abs(f.y - pd.y) < 22
            );
            if (!frozen) f.inWater = true;
          }
        }

        // Lava pit touch
        let fellInHazard = false;
        for (const lp of this.lavaPits) {
          if (f.x > lp.x + 6 && f.x < lp.x + lp.w - 6 && f.y > lp.y - 6) {
            fellInHazard = true;
            break;
          }
        }
        // Bottom abyss fall
        if (f.y > W.HEIGHT + 45) {
          fellInHazard = true;
        }

        if (fellInHazard && !this.completed) {
          this.falls++;
          this.hearts = Math.max(0, this.hearts - 1);
          if (EB.audio.hazardHit) EB.audio.hazardHit();
          this._spawnSparks(f.x, Math.min(f.y, W.HEIGHT - 24), "#ff7e47", 8);
          if (this.hearts <= 0) {
            this.hearts = this.maxHearts;
            this.addCallout(this.checkpointPos.x, this.checkpointPos.y - 84, "CHECKPOINT!", "#2c4c63", "#fff5d6");
            for (const ff of fighters) {
              if (ff) this._respawnAtCheckpoint(ff, null);
            }
          } else {
            this._respawnAtCheckpoint(f, partner);
          }
        }

        // Goal Flagpole check!
        if (!this.completed && f.x >= this.course.goalX - 28 && f.y <= this.course.goalY + 30) {
          this.completed = true;
          this.finishFighter = f;
          if (EB.audio.courseClear) EB.audio.courseClear();
          this.addRing(this.course.goalX, this.course.goalY - 120, 95, "#ffd55c", 5, 0.55);
          this.addCallout(this.course.goalX, this.course.goalY - 160, "COURSE CLEAR!", "#1c5234", "#fff5c2");
        }
      }

      // 13. Smooth Mario Side-Scrolling Camera!
      const active = fighters.filter((f) => !f.inBubble);
      let focusX = this.checkpointPos.x;
      if (active.length === 1) {
        focusX = active[0].x;
      } else if (active.length >= 2) {
        const lead = active[0].x >= active[1].x ? active[0] : active[1];
        const trail = active[0].x >= active[1].x ? active[1] : active[0];
        // If trailing player falls way behind in 2P Co-op, gently bubble them forward!
        if (lead.x - trail.x > 710) {
          this._respawnAtCheckpoint(trail, lead);
          focusX = lead.x;
        } else {
          focusX = lead.x * 0.65 + trail.x * 0.35;
        }
      }
      const targetCam = Math.max(0, Math.min(this.course.width - W.WIDTH, focusX - W.WIDTH * 0.38));
      this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 6.5);
    }

    _meltIceWall(iw) {
      if (iw.melted) return;
      iw.melted = true;
      const cx = iw.x + iw.w * 0.5;
      const cy = iw.y + iw.h * 0.5;
      this.stats.melt++;
      EB.audio.reactionMelt();
      this._spawnSteamBurst(cx, cy, 3);
      for (let i = 0; i < 4; i++) {
        this.spawnParticle({
          type: "water",
          owner: -1,
          x: cx + (Math.random() - 0.5) * 18,
          y: iw.y + i * 20,
          vx: (Math.random() - 0.5) * 140,
          vy: -100 - Math.random() * 80,
          radius: 8,
          damage: 0,
          maxAge: 1.4,
        });
      }
      this.addCallout(cx, iw.y - 18, "MELTED!", "#0d4a6b", "#bfefff");
    }

    step(dt, fighters) {
      this._lastFighters = fighters;
      // Run full elemental physics, whips, lightning, slashes, boomerangs & Stone Walls!
      super.step(dt, fighters);
      // Run Mario-style course obstacles, moving platforms, coins, switches, checkpoints & camera!
      this._stepPlatformerEntities(dt, fighters);
      // Clean up any particles marked dead by platformer switches, ice walls, or geysers
      this.particles = this.particles.filter((p) => !p.dead);
    }
  }

  EB.PlatformerWorld = PlatformerWorld;
})();
