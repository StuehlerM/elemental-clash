/* Elemental Clash — 2D Elemental Physics & Real Chemistry Reaction Engine */
(function () {
  const EB = (window.ElementalClash = window.ElementalClash || {});
  const W = EB.WORLD;

  let nextId = 1;

  class PhysicsWorld {
    constructor(arena) {
      this.arena = arena;
      this.particles = [];
      this.pillars = [];
      this.puddles = [];
      this.whips = [];
      this.slashes = [];
      this.lightnings = [];
      this.stuckBlades = [];
      this.risingRocks = [];
      this.groundCracks = [];
      this.rings = [];
      this.callouts = [];
      this.calloutThrottle = [];
      this.stats = {
        steam: 0,
        lava: 0,
        freeze: 0,
        melt: 0,
        stone: 0,
        deflect: 0,
      };
      this.time = 0;
      this.noFriendlyFire = false;
      this.worldRight = W.WALL_RIGHT;
      this._initArenaFeatures();
    }

    _initArenaFeatures() {
      if (this.arena.waterPool) {
        const wp = this.arena.waterPool;
        this.puddles.push({
          id: nextId++,
          x: wp.x + wp.w * 0.5,
          y: W.FLOOR_Y,
          w: wp.w,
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
      if (this.arena.icePool) {
        const ip = this.arena.icePool;
        this.puddles.push({
          id: nextId++,
          x: ip.x + ip.w * 0.5,
          y: W.FLOOR_Y,
          w: ip.w,
          type: "ice",
          baseType: "ice",
          owner: -1,
          age: 0,
          maxAge: Infinity,
          permanent: true,
          freezeTimer: 0,
          meltTimer: 0,
        });
      }
    }

    reset(arena) {
      this.arena = arena || this.arena;
      this.particles = [];
      this.pillars = [];
      this.puddles = [];
      this.whips = [];
      this.slashes = [];
      this.lightnings = [];
      this.stuckBlades = [];
      this.risingRocks = [];
      this.groundCracks = [];
      this.rings = [];
      this.callouts = [];
      this.calloutThrottle = [];
      this.time = 0;
      this.noFriendlyFire = false;
      this.worldRight = W.WALL_RIGHT;
      this._initArenaFeatures();
    }

    resetStats() {
      this.stats = { steam: 0, lava: 0, freeze: 0, melt: 0, stone: 0, deflect: 0 };
    }

    addRing(x, y, maxRadius, color, lineWidth = 4, duration = 0.35) {
      if (this.rings.length > 24) this.rings.shift();
      this.rings.push({ x, y, radius: 10, maxRadius, color, lineWidth, age: 0, duration });
    }

    addCallout(x, y, text, color, bg) {
      const now = this.time;
      // Clean stale throttle entries
      this.calloutThrottle = this.calloutThrottle.filter((c) => now - c.t < 1.05);
      for (const c of this.calloutThrottle) {
        if (c.text === text && Math.hypot(c.x - x, c.y - y) < 130) {
          return;
        }
      }
      this.calloutThrottle.push({ x, y, text, t: now });
      if (this.callouts.length > 10) this.callouts.shift();
      let cy = Math.max(95, Math.min(W.FLOOR_Y - 40, y));
      for (const existing of this.callouts) {
        if (Math.abs(existing.x - x) < 120 && Math.abs(existing.y - cy) < 26) {
          cy = Math.max(70, cy - 28);
        }
      }
      const rightBound = this.worldRight || W.WALL_RIGHT;
      const clampedX = this.isPlatformer
        ? Math.max(100, Math.min(rightBound - 60, x))
        : Math.max(100, Math.min(W.WIDTH - 100, x));
      this.callouts.push({
        x: clampedX,
        y: cy,
        vy: -42,
        text,
        color,
        bg,
        age: 0,
        maxAge: 1.15,
      });
    }

    spawnParticle(cfg) {
      // Soft cap: mark oldest recyclable spark/steam dead without splicing mid-loop (compacted at end of step)
      if (this.particles.length >= W.MAX_PARTICLES) {
        const recyclable = this.particles.find((p) => !p.dead && (p.type === "spark" || p.type === "steam"));
        if (recyclable) {
          recyclable.dead = true;
        } else if (this.particles.length >= W.MAX_PARTICLES + 40) {
          const fallback = this.particles.find((p) => !p.dead && p.type !== "boomerang");
          if (fallback) fallback.dead = true;
        }
      }

      const defaults = this._defaultsForType(cfg.type);
      const p = Object.assign(
        {
          id: nextId++,
          owner: -1,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          age: 0,
          heat: 0,
          chill: 0,
          rotation: Math.random() * Math.PI * 2,
          angVel: (Math.random() - 0.5) * 6,
          shapeSeed: Math.floor(Math.random() * 1000),
          onGround: false,
          hitMap: {},
          charged: false,
          dead: false,
          deflected: false,
          phaseCycles: 0,
          phaseCooldown: 0,
        },
        defaults,
        cfg
      );
      this.particles.push(p);
      return p;
    }

    _defaultsForType(type) {
      switch (type) {
        case "water":
          return {
            radius: 10,
            mass: 1.0,
            gravityScale: 0.85,
            restitution: 0.25,
            drag: 0.994,
            damage: 5,
            knockback: 185,
            maxAge: 2.8,
            solid: false,
          };
        case "fire":
          return {
            radius: 12,
            mass: 0.5,
            gravityScale: -0.06,
            restitution: 0.2,
            drag: 0.992,
            damage: 9,
            knockback: 230,
            maxAge: 1.45,
            solid: false,
          };
        case "stone":
          return {
            radius: 17,
            mass: 3.4,
            gravityScale: 1.0,
            restitution: 0.38,
            drag: 0.997,
            damage: 13,
            knockback: 310,
            maxAge: 7.0,
            solid: true,
            shatterable: true,
          };
        case "ice":
          return {
            radius: 12,
            mass: 1.5,
            gravityScale: 0.42,
            restitution: 0.32,
            drag: 0.996,
            damage: 10,
            knockback: 240,
            maxAge: 4.5,
            solid: true,
            shatterable: false,
          };
        case "steam":
          return {
            radius: 22,
            mass: 0.2,
            gravityScale: -0.14,
            restitution: 0.1,
            drag: 0.965,
            damage: 0,
            knockback: 0,
            maxAge: 3.2,
            solid: false,
          };
        case "lava":
          return {
            radius: 14,
            mass: 2.2,
            gravityScale: 0.95,
            restitution: 0.16,
            drag: 0.994,
            damage: 14,
            knockback: 270,
            maxAge: 4.2,
            solid: false,
          };
        case "air":
          return {
            radius: 26,
            mass: 0.6,
            gravityScale: 0,
            restitution: 0,
            drag: 0.985,
            damage: 5,
            knockback: 440,
            maxAge: 0.9,
            solid: false,
          };
        case "cyclone":
          return {
            radius: 42,
            mass: 1.0,
            gravityScale: 0,
            restitution: 0,
            drag: 0.992,
            damage: 7,
            knockback: 460,
            maxAge: 2.2,
            solid: false,
          };
        case "boomerang":
          return {
            radius: 17,
            mass: 1.8,
            gravityScale: 0,
            restitution: 0.55,
            drag: 1.0,
            damage: 10,
            knockback: 265,
            maxAge: 2.8,
            solid: false,
            angVel: 20,
            returning: false,
            returnTime: 0.44,
          };
        case "dagger":
          return {
            radius: 9,
            mass: 0.55,
            gravityScale: 0.14,
            restitution: 0.1,
            drag: 0.998,
            damage: 6,
            knockback: 165,
            maxAge: 1.65,
            solid: false,
            angVel: 0,
            pins: false,
          };
        case "fan_blade":
          return {
            radius: 23,
            mass: 1.3,
            gravityScale: 0,
            restitution: 0.35,
            drag: 0.992,
            damage: 11,
            knockback: 380,
            maxAge: 1.35,
            solid: false,
            angVel: 22,
          };
        case "spark":
        default:
          return {
            radius: 4,
            mass: 0.1,
            gravityScale: -0.12,
            restitution: 0.2,
            drag: 0.94,
            damage: 0,
            knockback: 0,
            maxAge: 0.45,
            solid: false,
          };
      }
    }

    spawnPuddle(x, y, w, type, owner = -1, phaseCycles = 0) {
      const rightBound = this.worldRight || W.WALL_RIGHT;
      // Merge with existing nearby puddle of the same type or react with opposite-element puddle
      for (const pd of this.puddles) {
        if (!pd.permanent && pd.age >= pd.maxAge) continue;
        if (Math.abs(pd.y - y) < 8 && Math.abs(pd.x - x) < (pd.w + w) * 0.48) {
          if (pd.type === type) {
            if (!pd.permanent) {
              pd.w = Math.min(180, pd.w + w * 0.42);
              pd.age = Math.max(0, pd.age - 1.5);
            }
            return pd;
          }
          if (type === "water" && pd.type === "lava") {
            this._quenchLavaPuddle(pd);
            return null;
          }
          if (type === "lava" && pd.type === "water") {
            this._spawnSteamBurst(x, y - 12, 3);
            this.spawnParticle({
              type: "stone",
              owner: -1,
              x,
              y: y - 12,
              vx: (Math.random() - 0.5) * 140,
              vy: -170 - Math.random() * 90,
              radius: 9 + Math.random() * 3,
              mass: 1.5,
              damage: 5,
              shatterable: false,
              maxAge: 4.5,
            });
            this.stats.stone++;
            this.stats.steam++;
            EB.audio.reactionStone();
            this.addCallout(x, y - 34, "STONE!", "#f5f5f5", "#5c564f");
            return null;
          }
          if (type === "lava" && pd.type === "ice") {
            this._meltIcePuddle(pd);
            return null;
          }
        }
      }
      const nonPerm = this.puddles.filter((p) => !p.permanent);
      if (nonPerm.length >= W.MAX_PUDDLES) {
        const idx = this.puddles.findIndex((p) => !p.permanent);
        if (idx !== -1) this.puddles.splice(idx, 1);
      }
      const pd = {
        id: nextId++,
        x: Math.max(W.WALL_LEFT + w * 0.5, Math.min(rightBound - w * 0.5, x)),
        y,
        w,
        type,
        owner,
        age: 0,
        maxAge: type === "lava" ? 6.5 : type === "ice" ? 7.5 : 5.5,
        permanent: false,
        freezeTimer: 0,
        phaseCycles,
        phaseCooldown: 0,
      };
      this.puddles.push(pd);
      return pd;
    }

    spawnGroundCrack(x, y, width = 44) {
      if (this.groundCracks.length > 14) this.groundCracks.shift();
      const rightBound = this.worldRight || W.WALL_RIGHT;
      this.groundCracks.push({
        id: nextId++,
        x: Math.max(W.WALL_LEFT + 22, Math.min(rightBound - 22, x)),
        y,
        width,
        age: 0,
        maxAge: 1.05,
        seed: Math.floor(Math.random() * 1000),
      });
    }

    spawnWaterWhip(cfg) {
      // Replace any older active whip by same owner cleanly so rapid taps snap crisply
      this.whips = this.whips.filter((w) => w.owner !== cfg.owner);
      const whip = {
        id: nextId++,
        owner: cfg.owner,
        kind: cfg.kind || "water",
        angle: cfg.angle,
        length: cfg.length || 315,
        damage: cfg.damage || 11,
        knockback: cfg.knockback || 300,
        empowered: !!cfg.empowered,
        age: 0,
        duration: cfg.kind === "fire" ? 0.38 : 0.36,
        cracked: false,
        blockedByPillar: false,
        hitFighters: {},
        hitPillars: {},
        hitStones: {},
        points: [],
      };
      this.whips.push(whip);
      return whip;
    }

    spawnRisingRock(cfg) {
      const rightBound = this.worldRight || W.WALL_RIGHT;
      const clampedX = Math.max(W.WALL_LEFT + cfg.radius + 8, Math.min(rightBound - cfg.radius - 8, cfg.groundX));
      this.spawnGroundCrack(clampedX, cfg.surfaceY, cfg.charged ? 58 : cfg.erupting ? 52 : 42);
      // Puff of earthy pebbles & dust popping up out of the non-destructible ground!
      for (let i = 0; i < (cfg.charged ? 7 : 5); i++) {
        this.spawnParticle({
          type: "spark",
          x: clampedX + (Math.random() - 0.5) * (cfg.charged ? 36 : 24),
          y: cfg.surfaceY - 3,
          vx: (Math.random() - 0.5) * 165,
          vy: -120 - Math.random() * 165,
          radius: 3.5 + Math.random() * 3,
          color: i % 2 === 0 ? EB.COLORS.earthLight : EB.COLORS.earthDeep,
          gravityScale: 0.72,
          maxAge: 0.36 + Math.random() * 0.22,
        });
      }

      const rr = {
        id: nextId++,
        owner: cfg.owner,
        groundX: clampedX,
        x: clampedX,
        surfaceY: cfg.surfaceY,
        startY: cfg.surfaceY + cfg.radius * 0.7,
        y: cfg.surfaceY + cfg.radius * 0.7,
        targetOffsetY: cfg.charged ? 38 : 30,
        radius: cfg.radius,
        charged: !!cfg.charged,
        erupting: !!cfg.erupting,
        dir: cfg.dir,
        autoAim: !!cfg.autoAim,
        age: 0,
        duration: cfg.erupting ? 0.24 : cfg.charged ? 0.17 : 0.13,
        shapeSeed: Math.floor(Math.random() * 1000),
        heat: 0,
        dead: false,
      };
      this.risingRocks.push(rr);
      return rr;
    }

    spawnPillar(x, groundY, owner, ownerX = null, wallDir = 0) {
      // Limit active pillars cleanly (prefer crumbling an older stationary pillar over a sliding one)
      const sameOwner = this.pillars.filter((pl) => !pl.dead && pl.owner === owner);
      if (sameOwner.length >= 2) {
        const toCrumble = sameOwner.find((pl) => !pl.sliding) || sameOwner[0];
        this._crumblePillar(toCrumble, false);
      }
      const activePillars = this.pillars.filter((pl) => !pl.dead);
      if (activePillars.length >= W.MAX_PILLARS) {
        const toCrumble = activePillars.find((pl) => !pl.sliding) || activePillars[0];
        this._crumblePillar(toCrumble, false);
      }

      const w = 44;
      const halfW = w * 0.5;
      let finalGroundY = this.isPlatformer ? groundY : W.FLOOR_Y;
      let supportPlat = null;
      const rightBound = this.worldRight || W.WALL_RIGHT;
      let clampedX = Math.max(W.WALL_LEFT + halfW, Math.min(rightBound - halfW, x));

      // Anchor cleanly onto an elevated platform or platformer solid island (never floating past the edge!)
      if (this.isPlatformer || groundY < W.FLOOR_Y - 2) {
        let bestPlat = null;
        const candidates = this.isPlatformer
          ? [...(this.solids || []), ...(this.arena.platforms || [])]
          : this.arena.platforms;
        for (const plat of candidates) {
          if (Math.abs(plat.y - groundY) > 6) continue;
          const refX = ownerX != null ? ownerX : x;
          if (refX >= plat.x - 16 && refX <= plat.x + plat.w + 16) {
            bestPlat = plat;
            break;
          }
        }
        if (bestPlat) {
          const minPlatX = Math.max(W.WALL_LEFT + halfW, bestPlat.x + halfW);
          const maxPlatX = Math.min(rightBound - halfW, bestPlat.x + bestPlat.w - halfW);
          if (clampedX >= minPlatX && clampedX <= maxPlatX) {
            supportPlat = bestPlat;
            finalGroundY = bestPlat.y;
          } else if (ownerX != null) {
            const dir = wallDir || Math.sign(x - ownerX) || 1;
            if (dir > 0 && maxPlatX - ownerX >= 28) {
              supportPlat = bestPlat;
              finalGroundY = bestPlat.y;
              clampedX = maxPlatX;
            } else if (dir < 0 && ownerX - minPlatX >= 28) {
              supportPlat = bestPlat;
              finalGroundY = bestPlat.y;
              clampedX = minPlatX;
            } else if (this.isPlatformer && maxPlatX >= minPlatX) {
              supportPlat = bestPlat;
              finalGroundY = bestPlat.y;
              clampedX = Math.max(minPlatX, Math.min(maxPlatX, clampedX));
            }
          } else if (this.isPlatformer && maxPlatX >= minPlatX) {
            supportPlat = bestPlat;
            finalGroundY = bestPlat.y;
            clampedX = Math.max(minPlatX, Math.min(maxPlatX, clampedX));
          }
        }
      }

      this.spawnGroundCrack(clampedX, finalGroundY, 58);
      for (let i = 0; i < 6; i++) {
        this.spawnParticle({
          type: "spark",
          x: clampedX + (Math.random() - 0.5) * 40,
          y: finalGroundY - 4,
          vx: (Math.random() - 0.5) * 160,
          vy: -100 - Math.random() * 150,
          radius: 3.5 + Math.random() * 2.5,
          color: i % 2 === 0 ? EB.COLORS.earthLight : EB.COLORS.earth,
          gravityScale: 0.65,
          maxAge: 0.35 + Math.random() * 0.2,
        });
      }
      const pillar = {
        id: nextId++,
        x: clampedX,
        groundY: finalGroundY,
        platform: supportPlat,
        w,
        h: 8,
        targetH: 88,
        owner,
        pushOwner: owner,
        hp: 32,
        maxHp: 32,
        heat: 0,
        age: 0,
        maxAge: 7.5,
        dead: false,
        vx: 0,
        sliding: false,
        slideDir: 0,
        chargedSlide: false,
        hitFighters: {},
        hitFlash: 0,
        slideDustTimer: 0,
      };
      this.pillars.push(pillar);
      this.addRing(clampedX, finalGroundY - 8, 44, EB.COLORS.earthMoss, 3, 0.28);
      return pillar;
    }

    _pillarHasRoomToSlide(pl, dir) {
      const halfW = pl.w * 0.5;
      const minClear = 12;
      const worldRight = this.worldRight || W.WALL_RIGHT;
      if (dir > 0) {
        const rightBound = pl.platform
          ? Math.min(worldRight - halfW, pl.platform.x + pl.platform.w - halfW)
          : worldRight - halfW;
        if (rightBound - pl.x < minClear) return false;
      } else {
        const leftBound = pl.platform
          ? Math.max(W.WALL_LEFT + halfW, pl.platform.x + halfW)
          : W.WALL_LEFT + halfW;
        if (pl.x - leftBound < minClear) return false;
      }
      for (const other of this.pillars) {
        if (other === pl || other.dead || other.h < 12) continue;
        if (pl.groundY <= other.groundY - other.h || pl.groundY - pl.targetH >= other.groundY) continue;
        const gap = (other.x - pl.x) * dir - (pl.w + other.w) * 0.5;
        if (gap >= -4 && gap < minClear) return false;
      }
      return true;
    }

    findPushablePillar(fighter, dir) {
      let best = null;
      let bestDist = Infinity;
      for (const pl of this.pillars) {
        if (pl.dead || pl.sliding || pl.owner !== fighter.index) continue;
        const forward = (pl.x - fighter.x) * dir;
        if (forward < 16 || forward > 240) continue;
        // Skip if fighter is standing directly on top of the pillar
        const standingOnTop =
          fighter.y <= pl.groundY - pl.h + 10 &&
          Math.abs(fighter.x - pl.x) < pl.w * 0.5 + fighter.radius;
        if (standingOnTop) continue;
        // Must be on roughly the same vertical level as the pillar
        if (Math.abs(fighter.y - pl.groundY) > 72) continue;
        // Must have room to slide forward (not already flush against edge/wall)
        if (!this._pillarHasRoomToSlide(pl, dir)) continue;
        if (forward < bestDist) {
          bestDist = forward;
          best = pl;
        }
      }
      return best;
    }

    pushPillar(pillar, dir, charged, ownerFighter) {
      if (!pillar || pillar.dead) return false;
      pillar.h = Math.max(pillar.h, pillar.targetH * 0.72);
      pillar.sliding = true;
      pillar.slideDir = dir;
      pillar.chargedSlide = !!charged;
      pillar.vx = dir * (charged ? 700 : 540);
      pillar.pushOwner = ownerFighter.index;
      pillar.hitFighters = {};
      pillar.slideDustTimer = 0;
      // Ensure enough lifetime left to glide all the way to the wall or edge!
      pillar.age = Math.min(pillar.age, pillar.maxAge - 3.2);

      ownerFighter.facing = dir;
      ownerFighter.kickAnim = 0.25;
      ownerFighter.kickDir = dir;
      ownerFighter.castAnim = 0.24;
      ownerFighter.scaleX = 1.24;
      ownerFighter.scaleY = 0.84;

      EB.audio.castEarth(!!charged);
      this.spawnGroundCrack(pillar.x, pillar.groundY, charged ? 64 : 48);
      this.addRing(
        pillar.x - dir * pillar.w * 0.5,
        pillar.groundY - pillar.h * 0.5,
        charged ? 58 : 42,
        EB.COLORS.earthMoss,
        charged ? 4.5 : 3.2,
        0.26
      );
      for (let i = 0; i < (charged ? 9 : 6); i++) {
        this.spawnParticle({
          type: "spark",
          x: pillar.x - dir * (pillar.w * 0.45),
          y: pillar.groundY - 6 - Math.random() * pillar.h * 0.65,
          vx: -dir * (110 + Math.random() * 160),
          vy: -60 - Math.random() * 140,
          radius: 3.5 + Math.random() * 2.8,
          color: i % 2 === 0 ? EB.COLORS.earthLight : EB.COLORS.earthDeep,
          gravityScale: 0.7,
          maxAge: 0.34 + Math.random() * 0.18,
        });
      }
      return true;
    }

    findKickableGroundRocks(fighter, dir, charged = false) {
      const maxForward = charged ? 135 : 115;
      const maxCount = charged ? 4 : 3;
      const matches = [];
      for (const p of this.particles) {
        if (p.dead || p.type !== "stone") continue;
        // Must be resting/rolling on the ground (or low bounce right at foot height)
        const bottomY = p.y + p.radius;
        const nearFootLevel = Math.abs(bottomY - fighter.y) <= 44;
        if (!nearFootLevel) continue;
        const groundedOrLow = p.onGround || (Math.abs(bottomY - fighter.y) <= 22 && Math.abs(p.vy) < 160);
        if (!groundedOrLow) continue;
        // Skip rocks Petra already kicked fast in the same direction
        if (p.owner === fighter.index && p.vx * dir > 280) continue;
        // Must be at Petra's feet or in front of her within kick reach
        const forward = (p.x - fighter.x) * dir;
        if (forward + p.radius < -24 || forward - p.radius > maxForward) continue;
        matches.push({ p, dist: Math.abs(forward - 36) });
      }
      matches.sort((a, b) => a.dist - b.dist);
      return matches.slice(0, maxCount).map((m) => m.p);
    }

    kickGroundRocks(rocks, dir, charged, ownerFighter, opponent, autoAim) {
      if (!rocks || rocks.length === 0) return false;
      ownerFighter.facing = dir;
      ownerFighter.kickAnim = 0.25;
      ownerFighter.kickDir = dir;
      ownerFighter.castAnim = 0.24;
      ownerFighter.scaleX = 1.22;
      ownerFighter.scaleY = 0.86;
      EB.audio.castEarth(!!charged);

      const baseSpeed = charged ? 660 : 635;
      const multi = rocks.length > 1;
      for (let i = 0; i < rocks.length; i++) {
        const rock = rocks[i];
        // Lift slightly off the surface so the kicked rock launches cleanly without floor drag
        rock.y = Math.min(rock.y, ownerFighter.y - rock.radius - 6);
        rock.onGround = false;
        rock.kickedFromGround = true;
        rock.owner = ownerFighter.index;
        rock.hitMap = {};
        rock.deflected = false;
        rock.age = 0;
        rock.maxAge = Math.max(rock.maxAge, charged ? 7.5 : 6.5);
        if (charged) {
          rock.charged = true;
          rock.shatterable = rock.radius >= 20;
        }
        const minDmg = charged ? (rock.radius >= 15 ? 18.5 : 13) : rock.radius >= 15 ? 13 : 9;
        rock.damage = Math.max(rock.damage || 0, minDmg);
        rock.knockback = Math.max(rock.knockback || 260, charged ? 370 : 310);

        const speed = baseSpeed + (multi ? (i - (rocks.length - 1) * 0.5) * 35 : 0);
        const arc = ownerFighter._computeBallisticVelocity(
          rock.x,
          rock.y,
          opponent,
          speed,
          rock.gravityScale || 1.0,
          autoAim
        );
        // Subtle vertical fan when kicking multiple rocks at once
        const fanVy = multi ? (i - (rocks.length - 1) * 0.5) * -55 : 0;
        rock.vx = arc.vx;
        rock.vy = arc.vy + fanVy;
        rock.angVel = dir * (10 + Math.random() * 5);

        if (i === 0) {
          this.addRing(rock.x, rock.y, charged ? 48 : 34, EB.COLORS.earthMoss, charged ? 4 : 3, 0.24);
        }
        this._spawnSparks(
          rock.x - dir * rock.radius * 0.6,
          rock.y + 4,
          EB.COLORS.earthLight,
          i === 0 ? (charged ? 6 : 4) : 2
        );
      }
      return true;
    }

    _stopSlidingPillar(pl, reason) {
      const dir = pl.slideDir || (pl.vx >= 0 ? 1 : -1);
      pl.sliding = false;
      pl.vx = 0;
      pl.slideDir = 0;
      pl.chargedSlide = false;
      pl.hitFighters = {};

      const impactX = pl.x + dir * pl.w * 0.5;
      const impactY = pl.groundY - pl.h * 0.48;
      EB.audio.rockBounce(reason === "edge" ? 0.55 : 0.92);
      this.spawnGroundCrack(pl.x, pl.groundY, 54);
      this.addRing(impactX, impactY, reason === "edge" ? 32 : 48, EB.COLORS.earthLight, 3.2, 0.25);
      for (let i = 0; i < (reason === "edge" ? 5 : 8); i++) {
        this.spawnParticle({
          type: "spark",
          x: impactX,
          y: reason === "edge" ? pl.groundY - 4 : impactY + (Math.random() - 0.5) * pl.h * 0.6,
          vx: -dir * (70 + Math.random() * 150) + (Math.random() - 0.5) * 60,
          vy: -80 - Math.random() * 150,
          radius: 3.2 + Math.random() * 2.5,
          color: i % 2 === 0 ? EB.COLORS.earthLight : EB.COLORS.earth,
          gravityScale: 0.72,
          maxAge: 0.34 + Math.random() * 0.18,
        });
      }
      if (reason === "wall" || reason === "pillar") {
        pl.hp -= 6;
        pl.hitFlash = 0.14;
      }
    }

    _intersectSegmentAABB(x1, y1, x2, y2, minX, minY, maxX, maxY) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      let tmin = 0;
      let tmax = 1;
      let hitNx = 0;
      let hitNy = 0;

      if (Math.abs(dx) < 1e-8) {
        if (x1 < minX || x1 > maxX) return null;
      } else {
        const invD = 1 / dx;
        let t1 = (minX - x1) * invD;
        let t2 = (maxX - x1) * invD;
        let nx = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          nx = 1;
        }
        if (t1 > tmin) {
          tmin = t1;
          hitNx = nx;
          hitNy = 0;
        }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return null;
      }

      if (Math.abs(dy) < 1e-8) {
        if (y1 < minY || y1 > maxY) return null;
      } else {
        const invD = 1 / dy;
        let t1 = (minY - y1) * invD;
        let t2 = (maxY - y1) * invD;
        let ny = -1;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
          ny = 1;
        }
        if (t1 > tmin) {
          tmin = t1;
          hitNx = 0;
          hitNy = ny;
        }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return null;
      }

      return {
        t: tmin,
        x: x1 + dx * tmin,
        y: y1 + dy * tmin,
        nx: hitNx,
        ny: hitNy,
      };
    }

    _crumblePillar(pillar, toLava) {
      if (pillar.dead) return;
      pillar.dead = true;
      const count = toLava ? 4 : 5;
      for (let i = 0; i < count; i++) {
        const py = pillar.groundY - 12 - (pillar.h * i) / count;
        if (toLava) {
          this.spawnParticle({
            type: "lava",
            owner: -1,
            x: pillar.x + (Math.random() - 0.5) * pillar.w,
            y: py,
            vx: (Math.random() - 0.5) * 200,
            vy: -140 - Math.random() * 140,
            radius: 13 + Math.random() * 4,
            damage: 12,
          });
        } else {
          this.spawnParticle({
            type: "stone",
            owner: -1,
            x: pillar.x + (Math.random() - 0.5) * pillar.w,
            y: py,
            vx: (Math.random() - 0.5) * 180,
            vy: -120 - Math.random() * 120,
            radius: 8 + Math.random() * 4,
            mass: 1.4,
            damage: 5,
            shatterable: false,
            maxAge: 3.4,
          });
        }
      }
      if (toLava) {
        this.stats.lava++;
        EB.audio.reactionLava();
        this.addCallout(pillar.x, pillar.groundY - pillar.h - 14, "LAVA!", "#fff7e0", "#e64a19");
        this.addRing(pillar.x, pillar.groundY - pillar.h * 0.5, 76, EB.COLORS.lava, 4, 0.35);
      } else {
        EB.audio.rockBounce(0.75);
      }
    }

    _deflectProjectile(p, newOwner, vx, vy) {
      p.vx = vx;
      p.vy = vy;
      p.owner = newOwner;
      p.deflected = true;
      p.hitMap = {};
      p.age = Math.min(p.age, 0.12);
      if (p.type === "boomerang") {
        p.returning = false;
        p.recalled = false;
        p.returnTime = 0.58;
      }
    }

    hasWaterNearby(x, y, radius = 145, includeIce = true) {
      for (const pd of this.puddles) {
        if (!pd.permanent && pd.age >= pd.maxAge) continue;
        if (pd.type !== "water" && !(includeIce && pd.type === "ice")) continue;
        if (Math.abs(pd.x - x) <= pd.w * 0.5 + radius && Math.abs(pd.y - y) <= radius) return true;
      }
      for (const p of this.particles) {
        if (!p.dead && (p.type === "water" || (includeIce && p.type === "ice")) && Math.hypot(p.x - x, p.y - y) <= radius) return true;
      }
      return false;
    }

    triggerFireJetBurst(fighter, isBlue = false) {
      const colCore = isBlue ? EB.COLORS.blueFireCore : EB.COLORS.fireCore;
      const colMain = isBlue ? EB.COLORS.blueFire : EB.COLORS.fire;
      for (let i = 0; i < 8; i++) {
        this.spawnParticle({
          type: "spark",
          x: fighter.x + (Math.random() - 0.5) * 18,
          y: fighter.y - 2,
          vx: -fighter.vx * 0.22 + (Math.random() - 0.5) * 110,
          vy: 230 + Math.random() * 190,
          radius: 3.4 + Math.random() * 2.4,
          color: i % 2 === 0 ? colCore : colMain,
          gravityScale: 0.25,
          maxAge: 0.28 + Math.random() * 0.12,
        });
      }
      // Melt ice puddles & heat stones directly underneath the Flame-Jet Double Jump!
      for (const pd of this.puddles) {
        if (pd.type === "ice" && Math.abs(pd.x - fighter.x) < pd.w * 0.5 + 48 && pd.y >= fighter.y - 10 && pd.y - fighter.y < 165) {
          this._meltIcePuddle(pd);
        }
      }
      for (const p of this.particles) {
        if (p.dead || p.type !== "stone") continue;
        if (Math.abs(p.x - fighter.x) < 62 && p.y > fighter.y - 12 && p.y - fighter.y < 150) {
          p.heat += isBlue ? 0.9 : 0.5;
          this._spawnSparks(p.x, p.y, colCore, 3);
          if (p.heat >= 1.0) this._meltStoneToLava(p, fighter.index);
        }
      }
    }

    triggerSeismicSlam(fighter, fighters) {
      if (EB.audio.seismicStomp) EB.audio.seismicStomp();
      this.spawnGroundCrack(fighter.x, fighter.y, 96);
      this.addRing(fighter.x, fighter.y - 4, 136, EB.COLORS.earthLight, 4.2, 0.34);
      this.addCallout(fighter.x, fighter.y - 72, "SEISMIC SLAM!", "#2c4228", "#e2f0d8");
      for (let i = 0; i < 10; i++) {
        this.spawnParticle({
          type: "spark",
          x: fighter.x + (Math.random() - 0.5) * 60,
          y: fighter.y - 4,
          vx: (Math.random() - 0.5) * 290,
          vy: -130 - Math.random() * 180,
          radius: 3.6 + Math.random() * 3,
          color: i % 2 === 0 ? EB.COLORS.earthLight : EB.COLORS.earthDeep,
          gravityScale: 0.78,
          maxAge: 0.42,
        });
      }
      // Pop 2 loose kickable stones out of the floor on either side of Petra!
      for (const side of [-1, 1]) {
        const sx = Math.max(W.WALL_LEFT + 24, Math.min((this.worldRight || W.WALL_RIGHT) - 24, fighter.x + side * 46));
        this.spawnParticle({
          type: "stone",
          owner: fighter.index,
          x: sx,
          y: fighter.y - 16,
          vx: side * 85,
          vy: -215 - Math.random() * 60,
          radius: 13,
          mass: 2.2,
          damage: 9,
          shatterable: false,
          maxAge: 5.5,
        });
      }
      // Shockwave hits nearby grounded opponents!
      for (const f of fighters || []) {
        if (!f || this.noFriendlyFire || f.inBubble || f.index === fighter.index) continue;
        const dx = f.x - fighter.x;
        if (Math.abs(dx) <= 142 && (f.onGround || Math.abs(f.y - fighter.y) <= 40)) {
          const dir = dx >= 0 ? 1 : -1;
          if (f.shielding) {
            f.blockHit(0.32, dir * 340);
          } else if (f.iFrames <= 0) {
            f.takeHit(10, dir * 330, -345, "stone");
          }
        }
      }
    }

    triggerMetalWarp(fighter, opponent) {
      let warped = false;
      // Warp nearby enemy metallic weapons (stilettos, boomerangs, steel war fans) away!
      for (const p of this.particles) {
        if (p.dead || p.owner === fighter.index || p.owner === -1) continue;
        if (p.type !== "dagger" && p.type !== "boomerang" && p.type !== "fan_blade") continue;
        if (Math.hypot(p.x - fighter.x, p.y - (fighter.y - 28)) <= 148 + p.radius) {
          const ang = opponent
            ? Math.atan2(opponent.y - opponent.height * 0.5 - p.y, opponent.x - p.x)
            : (p.x >= fighter.x ? 0 : Math.PI);
          const spd = Math.max(540, Math.hypot(p.vx, p.vy) * 1.08);
          this._deflectProjectile(
            p,
            fighter.index,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd - (p.sleeveArrow ? 0 : 45)
          );
          this._spawnSparks(p.x, p.y, EB.COLORS.steel, 6);
          warped = true;
        }
      }
      // Also rip any stuck metal blades off Petra's Stone Walls and fling them back!
      for (const sb of this.stuckBlades) {
        if (!sb.pillarRef || sb.pillarRef.dead || sb.age >= sb.maxAge || sb.pillarRef.owner !== fighter.index) continue;
        sb.age = sb.maxAge + 1;
        const ang = opponent
          ? Math.atan2(opponent.y - opponent.height * 0.5 - sb.y, opponent.x - sb.x)
          : (fighter.facing >= 0 ? 0 : Math.PI);
        const sx = sb.x + Math.cos(ang) * 14;
        const sy = sb.y + Math.sin(ang) * 14;
        this.spawnParticle({
          type: "dagger",
          owner: fighter.index,
          x: sx,
          y: sy,
          vx: Math.cos(ang) * 820,
          vy: Math.sin(ang) * 820,
          radius: 11,
          damage: 8,
          knockback: 185,
          pins: false,
          rotation: ang,
        });
        this._spawnSparks(sx, sy, EB.COLORS.steel, 5);
        warped = true;
      }
      if (warped) {
        this.stats.deflect++;
        if (EB.audio.metalWarp) EB.audio.metalWarp();
        this.addRing(fighter.x, fighter.y - 28, 128, EB.COLORS.steel, 3.2, 0.28);
        this.addCallout(fighter.x, fighter.y - 76, "METAL WARP!", "#26332e", "#e4edf5");
      }
    }

    recallBoomerang(ownerIdx) {
      for (const p of this.particles) {
        if (
          !p.dead &&
          p.type === "boomerang" &&
          !p.returning &&
          (p.originOwner === ownerIdx || (p.originOwner == null && p.owner === ownerIdx))
        ) {
          p.returning = true;
          p.recalled = true;
          p.owner = ownerIdx;
          p.hitMap = {};
          this.addRing(p.x, p.y, 40, EB.COLORS.boomerang, 3.2, 0.22);
          this._spawnSparks(p.x, p.y, EB.COLORS.steel, 6);
          if (EB.audio.boomerangRecall) EB.audio.boomerangRecall();
          this.addCallout(p.x, p.y - 26, "RECALL!", "#143d6b", "#d8eeff");
          return true;
        }
      }
      return false;
    }

    triggerFrostPulse(x, y, radius, owner, fighters = null) {
      this.addRing(x, y, radius, EB.COLORS.ice, 4, 0.34);
      let frozeAny = false;

      // Flash-Freeze trap on wet opponents caught inside Frost Pulse!
      for (const f of fighters || []) {
        if (!f || this.noFriendlyFire || f.inBubble || f.index === owner) continue;
        const dist = Math.hypot(f.x - x, f.y - f.height * 0.5 - y);
        if (dist <= radius + 24 && (f.inWater || this.hasWaterNearby(f.x, f.y, 46, false))) {
          if (f.applyFrozen && !f.shielding) {
            f.applyFrozen(EB.FIGHTER_TUNING.FROZEN_TRAP_DURATION);
            this.addRing(f.x, f.y - 16, 46, EB.COLORS.ice, 3.6, 0.3);
            this.addCallout(f.x, f.y - 74, "FROZEN!", "#0d4a6b", "#ccf2ff");
            frozeAny = true;
          }
        }
      }

      // Snapshot count so newly spawned chunks aren't re-processed in the same pulse
      const particleCount = this.particles.length;
      for (let idx = 0; idx < particleCount; idx++) {
        const p = this.particles[idx];
        if (p.dead) continue;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d > radius + p.radius) continue;
        if (p.type === "water") {
          if (p.phaseCooldown > 0.15) continue;
          p.type = "ice";
          p.owner = owner;
          // Conserve droplet size instead of inflating radius on repeated freeze-melt cycles!
          p.radius = Math.min(12, Math.max(7, p.radius));
          p.mass = 1.5;
          p.gravityScale = 0.45;
          p.solid = true;
          p.damage = 9;
          p.age = 0;
          p.maxAge = Math.max(2.2, 4.2 - (p.phaseCycles || 0) * 0.5);
          p.phaseCooldown = 0.25;
          p.vx *= 1.15;
          p.vy = Math.min(p.vy, -80);
          frozeAny = true;
        } else if (p.type === "lava") {
          this._quenchLavaToStone(p);
        } else if (p.type === "fire") {
          this._spawnSteamBurst(p.x, p.y, 1);
          p.dead = true;
        }
      }

      // Freeze water puddles into ice or quench lava puddles!
      const activeWaterIce = this.particles.filter(
        (p) => !p.dead && (p.type === "water" || p.type === "ice")
      ).length;
      for (const pd of this.puddles) {
        if (!pd.permanent && pd.age >= pd.maxAge) continue;
        if (Math.abs(pd.x - x) < pd.w * 0.5 + radius && Math.abs(pd.y - y) < radius + 30) {
          if (pd.type === "water") {
            if (pd.permanent && pd.baseType === "ice") {
              pd.type = "ice";
              pd.meltTimer = 0;
              frozeAny = true;
            } else if (pd.permanent) {
              // Only pop ice chunks when newly freezing an unfrozen pool (and stay safely capped!)
              const wasFrozen = pd.freezeTimer > 0;
              if (!wasFrozen && activeWaterIce < 20) {
                for (let i = -1; i <= 1; i++) {
                  this.spawnParticle({
                    type: "ice",
                    owner,
                    x: x + i * 24,
                    y: pd.y - 16,
                    vx: i * 110,
                    vy: -150,
                    radius: 11,
                    phaseCycles: 1,
                    phaseCooldown: 0.25,
                  });
                }
              }
              pd.freezeTimer = 3.5;
              pd.type = "ice";
              if (!wasFrozen) frozeAny = true;
            } else if ((pd.phaseCooldown || 0) <= 0.15) {
              pd.phaseCycles = (pd.phaseCycles || 0) + 1;
              pd.phaseCooldown = 0.35;
              if (pd.phaseCycles > 4) {
                pd.age = pd.maxAge + 1;
              } else {
                pd.type = "ice";
                pd.age = 0;
                pd.maxAge = Math.max(2.5, 6.5 - pd.phaseCycles * 0.8);
              }
              frozeAny = true;
            }
          } else if (pd.type === "ice" && pd.permanent && pd.baseType === "water") {
            pd.freezeTimer = Math.max(pd.freezeTimer, 3.5);
          } else if (pd.type === "lava") {
            this._quenchLavaPuddle(pd);
          }
        }
      }

      if (frozeAny) {
        this.stats.freeze++;
        EB.audio.reactionFreeze();
        this.addCallout(x, y - 34, "FREEZE!", "#134b66", "#bfefff");
      }
    }

    triggerWindPulse(x, y, radius, dirX, owner, fighters) {
      this.addRing(x, y, radius, EB.COLORS.air, 4, 0.3);
      let deflected = false;

      for (const p of this.particles) {
        if (p.dead || p.type === "air" || p.type === "cyclone" || p.type === "spark") continue;
        const dx = p.x - x;
        const dy = p.y - y;
        const dist = Math.hypot(dx, dy);
        if (dist > radius + p.radius) continue;
        const nx = dist > 2 ? dx / dist : dirX;
        const ny = dist > 2 ? dy / dist : -0.35;
        const impulse = 560 / Math.max(0.5, Math.sqrt(p.mass));
        const nvx = nx * impulse + dirX * 160;
        const nvy = ny * impulse - 110;
        if (p.owner !== owner && p.owner !== -1 && !(this.noFriendlyFire && p.owner >= 0)) {
          this._deflectProjectile(p, owner, nvx, nvy);
          deflected = true;
        } else {
          p.vx = nvx;
          p.vy = nvy;
        }
      }

      for (const f of fighters) {
        if (this.noFriendlyFire || f.inBubble || f.index === owner) continue;
        const dx = f.x - x;
        const dy = f.y - f.height * 0.5 - y;
        const dist = Math.hypot(dx, dy);
        if (dist < radius + 30) {
          const nx = dist > 2 ? dx / dist : dirX;
          f.vx += nx * 360;
          f.vy = Math.min(f.vy, -220);
        }
      }

      // Air Bubble pulse can also deflect an incoming sliding Stone Wall right back!
      for (const pl of this.pillars) {
        if (this.noFriendlyFire || pl.dead || !pl.sliding || pl.pushOwner === owner) continue;
        const dist = Math.hypot(pl.x - x, pl.groundY - pl.h * 0.5 - y);
        if (dist < radius + pl.w * 0.6) {
          const newDir = pl.x >= x ? 1 : -1;
          pl.vx = newDir * Math.max(520, Math.abs(pl.vx));
          pl.slideDir = newDir;
          pl.pushOwner = owner;
          pl.hitFighters = { [owner]: true };
          deflected = true;
        }
      }

      if (deflected) {
        this.stats.deflect++;
        this.addCallout(x, y - 36, "DEFLECT!", "#144f46", "#cff5ec");
      }
    }

    _spawnSteamBurst(x, y, count = 2) {
      for (let i = 0; i < count; i++) {
        this.spawnParticle({
          type: "steam",
          owner: -1,
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 75,
          vy: -45 - Math.random() * 55,
          radius: 18 + Math.random() * 12,
          maxAge: 2.4 + Math.random() * 1.1,
        });
      }
    }

    _spawnSparks(x, y, color, count = 4) {
      for (let i = 0; i < count; i++) {
        this.spawnParticle({
          type: "spark",
          x,
          y,
          vx: (Math.random() - 0.5) * 210,
          vy: -40 - Math.random() * 170,
          radius: 3 + Math.random() * 2.5,
          color,
          maxAge: 0.28 + Math.random() * 0.25,
        });
      }
    }

    _quenchLavaToStone(lavaP) {
      lavaP.type = "stone";
      lavaP.owner = -1;
      lavaP.solid = true;
      lavaP.shatterable = false;
      lavaP.mass = 2.4;
      lavaP.gravityScale = 1.0;
      lavaP.restitution = 0.32;
      lavaP.radius = Math.max(10, lavaP.radius - 1);
      lavaP.heat = 0;
      lavaP.damage = 7;
      lavaP.age = 0;
      lavaP.maxAge = 5.0;
      lavaP.vy = Math.min(lavaP.vy, -120);
      this._spawnSteamBurst(lavaP.x, lavaP.y, 2);
      this.stats.stone++;
      this.stats.steam++;
      EB.audio.reactionStone();
      this.addCallout(lavaP.x, lavaP.y - 24, "STONE!", "#f5f5f5", "#5c564f");
    }

    _quenchLavaPuddle(pd) {
      this._spawnSteamBurst(pd.x, pd.y - 12, 3);
      const stoneCount = pd.w >= 90 ? 2 : 1;
      for (let i = 0; i < stoneCount; i++) {
        this.spawnParticle({
          type: "stone",
          owner: -1,
          x: pd.x + (Math.random() - 0.5) * pd.w * 0.6,
          y: pd.y - 12,
          vx: (Math.random() - 0.5) * 140,
          vy: -170 - Math.random() * 90,
          radius: 9 + Math.random() * 3,
          mass: 1.5,
          damage: 5,
          shatterable: false,
          maxAge: 4.5,
        });
      }
      pd.age = pd.maxAge + 1;
      this.stats.stone++;
      this.stats.steam++;
      EB.audio.reactionStone();
      this.addCallout(pd.x, pd.y - 34, "STONE!", "#f5f5f5", "#5c564f");
    }

    _meltStoneToLava(stoneP, fireOwner) {
      if (stoneP.dead) return;
      const wasLarge = stoneP.radius >= 19;
      stoneP.dead = true;
      const count = wasLarge ? 2 : 1;
      for (let i = 0; i < count; i++) {
        this.spawnParticle({
          type: "lava",
          owner: fireOwner,
          x: stoneP.x + (i - (count - 1) * 0.5) * 14,
          y: stoneP.y - 4,
          vx: stoneP.vx * 0.5 + (Math.random() - 0.5) * 130,
          vy: Math.min(stoneP.vy * 0.5, -130) - Math.random() * 70,
          radius: wasLarge ? 15 : Math.max(12, stoneP.radius * 0.9),
          damage: 14,
        });
      }
      this._spawnSparks(stoneP.x, stoneP.y, EB.COLORS.lavaCore, 5);
      this.addRing(stoneP.x, stoneP.y, 44, EB.COLORS.lava, 3, 0.28);
      this.stats.lava++;
      EB.audio.reactionLava();
      this.addCallout(stoneP.x, stoneP.y - 26, "LAVA!", "#fff7e0", "#e64a19");
    }

    _meltIceToWater(iceP, silentExpiry = false) {
      if (iceP.dead) return;
      iceP.dead = true;
      // Strict 1-to-1 mass conservation + slight steam evaporation so freeze/melt can NEVER multiply water!
      const nextCycles = (iceP.phaseCycles || 0) + 1;
      const nextRadius = Math.min(10.5, iceP.radius - 1.2);
      if (nextCycles <= 3 && nextRadius >= 6.0) {
        this.spawnParticle({
          type: "water",
          owner: -1,
          x: iceP.x,
          y: iceP.y,
          vx: iceP.vx * 0.4 + (Math.random() - 0.5) * 90,
          vy: -85 - Math.random() * 65,
          radius: nextRadius,
          damage: 4,
          maxAge: Math.max(1.1, 2.2 - nextCycles * 0.28),
          phaseCycles: nextCycles,
          phaseCooldown: 0.45,
        });
      }
      if (!silentExpiry) {
        this._spawnSteamBurst(iceP.x, iceP.y - 6, 1);
        this.stats.melt++;
        EB.audio.reactionMelt();
        this.addCallout(iceP.x, iceP.y - 24, "MELT!", "#0d4a6b", "#a9e4ff");
      }
    }

    _meltIcePuddle(pd) {
      pd.type = "water";
      if (pd.permanent) {
        if (pd.baseType === "water") {
          pd.freezeTimer = 0;
        } else {
          pd.meltTimer = 6.5;
        }
      } else {
        pd.phaseCycles = (pd.phaseCycles || 0) + 1;
        pd.phaseCooldown = 0.35;
        pd.w -= 10;
        if (pd.w < 20 || pd.phaseCycles > 4) {
          pd.age = pd.maxAge + 1;
        } else {
          pd.age = 0;
          pd.maxAge = Math.max(2.0, 4.5 - pd.phaseCycles * 0.5);
        }
      }
      this._spawnSteamBurst(pd.x, pd.y - 12, 1);
      this.stats.melt++;
      EB.audio.reactionMelt();
      this.addCallout(pd.x, pd.y - 30, "MELT!", "#0d4a6b", "#a9e4ff");
    }

    step(dt, fighters) {
      this.time += dt;

      // 1. Update pillars (rising, sliding into edges/walls/fighters, cooling, crumbling)
      this._stepPillars(dt, fighters);

      // 2. Update puddles
      for (const pd of this.puddles) {
        if (pd.permanent) {
          if (pd.freezeTimer > 0) {
            pd.freezeTimer = Math.max(0, pd.freezeTimer - dt);
            if (pd.freezeTimer === 0 && pd.baseType === "water") {
              pd.type = "water";
            }
          }
          if (pd.meltTimer > 0) {
            pd.meltTimer = Math.max(0, pd.meltTimer - dt);
            if (pd.meltTimer === 0 && pd.baseType === "ice") {
              pd.type = "ice";
            }
          }
          continue;
        }
        pd.age += dt;
        if (pd.phaseCooldown > 0) pd.phaseCooldown = Math.max(0, pd.phaseCooldown - dt);
        // Ambient lava embers
        if (pd.type === "lava" && Math.random() < dt * 3.5) {
          this._spawnSparks(pd.x + (Math.random() - 0.5) * pd.w * 0.7, pd.y - 5, EB.COLORS.lavaCore, 1);
        }
        // Cooling lava turns back into a little stone!
        if (pd.type === "lava" && pd.age >= pd.maxAge) {
          this.spawnParticle({
            type: "stone",
            owner: -1,
            x: pd.x,
            y: pd.y - 10,
            vx: (Math.random() - 0.5) * 60,
            vy: -90,
            radius: 9,
            mass: 1.4,
            damage: 3,
            shatterable: false,
            maxAge: 3.5,
          });
        }
        // Melting ice puddle turns into water puddle (shrinking slightly until it evaporates!)
        if (pd.type === "ice" && pd.age >= pd.maxAge) {
          pd.phaseCycles = (pd.phaseCycles || 0) + 1;
          pd.w -= 8;
          if (pd.w < 20 || pd.phaseCycles > 4) {
            pd.age = pd.maxAge + 1;
          } else {
            pd.type = "water";
            pd.age = 0;
            pd.maxAge = Math.max(1.8, 3.5 - pd.phaseCycles * 0.4);
          }
        }
      }
      this.puddles = this.puddles.filter((pd) => pd.permanent || pd.age < pd.maxAge);

      // 3. Integrate particles & arena collisions (snapshot count so mid-step spawns integrate cleanly next tick)
      const stepParticleCount = this.particles.length;
      for (let i = 0; i < stepParticleCount; i++) {
        const p = this.particles[i];
        if (p.dead) continue;
        p.age += dt;
        if (p.phaseCooldown > 0) p.phaseCooldown = Math.max(0, p.phaseCooldown - dt);

        // Ice gradually melts into water at end of life!
        if (p.type === "ice" && p.age >= p.maxAge) {
          this._meltIceToWater(p, true);
          continue;
        }
        if (p.age >= p.maxAge) {
          p.dead = true;
          continue;
        }

        // Steam softly expands as it rises
        if (p.type === "steam") {
          p.radius = Math.min(44, p.radius + dt * 7);
        }

        // Cool heated stones slowly if not being roasted
        if (p.type === "stone" && p.heat > 0) {
          p.heat = Math.max(0, p.heat - dt * 0.08);
          if (p.heat > 0.35 && Math.random() < dt * 5) {
            this._spawnSparks(p.x, p.y - p.radius * 0.4, EB.COLORS.fireCore, 1);
          }
        }

        // Ambient flame/lava/cyclone trails (kept light and clean — bright blue sparks for Nova!)
        if (p.type === "fire" && Math.random() < dt * 8) {
          this._spawnSparks(p.x, p.y, p.blueFlame ? EB.COLORS.blueFireCore : EB.COLORS.fireCore, 1);
        } else if (p.type === "lava" && Math.random() < dt * 6) {
          this._spawnSparks(p.x, p.y, EB.COLORS.lavaCore, 1);
        }

        // Cyclone swirling lift field on nearby particles & fighters
        if (p.type === "cyclone") {
          this._applyCycloneField(p, dt, fighters);
        }

        // Satsuki's spinning Cyclone Fan creates a tight deflecting wind pocket
        if (p.type === "fan_blade") {
          this._applyFanGust(p, dt);
          if (Math.random() < dt * 12) {
            this._spawnSparks(p.x, p.y, EB.COLORS.fanGold, 1);
          }
        }

        // Torin's Boomerang curves smoothly outbound -> back to his hand!
        if (p.type === "boomerang") {
          this._stepBoomerangMotion(p, dt, fighters);
          if (p.dead) continue;
        }

        const prevY = p.y;
        p.vy += W.GRAVITY * p.gravityScale * dt;
        const dragPow = Math.pow(p.drag, dt * 60);
        p.vx *= dragPow;
        p.vy *= dragPow;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.type === "dagger") {
          p.rotation = Math.atan2(p.vy, p.vx);
        } else {
          p.rotation += p.angVel * dt;
        }
        p.onGround = false;

        this._resolvePuddleCollision(p);
        this._resolveWorldCollision(p, prevY);
        this._resolvePillarCollision(p);
      }

      // 4. Pairwise Elemental Chemistry & Solid Collisions
      this._solvePairwiseInteractions(dt);

      // 5. Fighter <-> Particle & Puddle Interactions
      this._resolveFighterInteractions(dt, fighters);

      // 6. Active Water Whips (Maren's fluid snapping lash + full chemistry!)
      this._stepWaterWhips(dt, fighters);

      // 6b. Active Martial Weapon & Acrobat Slashes (Satsuki, Torin, Juno!)
      this._stepSlashes(dt, fighters);

      // 6c. Active Kenji Lightning Bolts (high-voltage offensive Down attack!)
      this._stepLightnings(dt, fighters);

      // 7. Ground-Drawn Rising Earth Rocks (Petra draws from ground -> kicks!)
      this._stepRisingRocks(dt, fighters);

      // 8. Non-destructible temporary ground crack & stuck-blade decals (Floor blades act as Vesper's Caltrops!)
      for (const gc of this.groundCracks) gc.age += dt;
      this.groundCracks = this.groundCracks.filter((gc) => gc.age < gc.maxAge);
      for (const sb of this.stuckBlades) {
        sb.age += dt;
        if (sb.pillarRef) {
          if (sb.pillarRef.dead) {
            sb.age = sb.maxAge + 1;
          } else {
            sb.x = sb.pillarRef.x + sb.pillarOffX;
            sb.y = sb.pillarRef.groundY + sb.pillarOffY;
          }
        } else if (sb.isFloor && sb.age > 0.14 && !this.noFriendlyFire) {
          // Floor Caltrop check: enemies sprinting across embedded blades get chipped & slowed!
          for (const f of fighters) {
            if (!f || f.index === sb.owner || f.shielding || f.airScooterActive) continue;
            if (f.onGround && Math.abs(f.x - sb.x) < 22 && Math.abs(f.y - sb.y) < 16 && Math.abs(f.vx) > 65) {
              sb.age = sb.maxAge + 1;
              f.takeHit(4, 0, 0, "dagger", true);
              f.caltropSlowTimer = Math.max(f.caltropSlowTimer || 0, 0.65);
              this._spawnSparks(sb.x, sb.y - 4, EB.COLORS.steel, 5);
              if (EB.audio.bladeClink) EB.audio.bladeClink();
              this.addCallout(sb.x, sb.y - 44, "CALTROP!", "#ffffff", "#8f2740");
              break;
            }
          }
        }
      }
      this.stuckBlades = this.stuckBlades.filter((sb) => sb.age < sb.maxAge);

      // Cleanup dead objects
      this.particles = this.particles.filter((p) => !p.dead);
      this.pillars = this.pillars.filter((pl) => !pl.dead);
      this.whips = this.whips.filter((w) => w.age < w.duration);
      this.slashes = this.slashes.filter((s) => s.age < s.duration);
      this.lightnings = this.lightnings.filter((l) => l.age < l.duration);
      this.risingRocks = this.risingRocks.filter((rr) => !rr.dead);

      // Update rings & callouts
      for (const r of this.rings) {
        r.age += dt;
        const t = Math.min(1, r.age / r.duration);
        r.radius = 8 + (r.maxRadius - 8) * (1 - Math.pow(1 - t, 3));
      }
      this.rings = this.rings.filter((r) => r.age < r.duration);

      for (const c of this.callouts) {
        c.age += dt;
        c.y += c.vy * dt;
        c.vy *= 0.95;
      }
      this.callouts = this.callouts.filter((c) => c.age < c.maxAge);
    }

    _applyCycloneField(cyc, dt, fighters) {
      const pullRadius = 132;
      for (const other of this.particles) {
        if (other.dead || other.id === cyc.id || other.type === "cyclone" || other.type === "spark") continue;
        const dx = other.x - cyc.x;
        const dy = other.y - cyc.y;
        const dist = Math.hypot(dx, dy);
        if (dist < pullRadius && dist > 1) {
          // Elemental Cyclone Infusion: absorbing Fire, Water, Ice, or Stone transforms Zephyr's Cyclone!
          if (!cyc.infused && dist < 74 && (other.type === "fire" || other.type === "lava" || other.type === "water" || other.type === "ice" || other.type === "stone")) {
            const inf = other.type === "lava" ? "fire" : other.type;
            cyc.infused = inf;
            cyc.damage = (cyc.damage || 9) + 3.5;
            cyc.age = Math.max(0, cyc.age - 0.35);
            if (other.type === "fire" || other.type === "water") other.dead = true;
            const labels = {
              fire: ["FIRE WHIRL!", "#fff3d6", "#e64a19"],
              water: ["WATER SPOUT!", "#e8f8ff", "#1c78c2"],
              ice: ["ICE TWISTER!", "#0d4a6b", "#b8eeff"],
              stone: ["ROCK STORM!", "#f7f3eb", "#665c4f"],
            };
            const lbl = labels[inf];
            if (lbl) this.addCallout(cyc.x, cyc.y - 54, lbl[0], lbl[1], lbl[2]);
            this.addRing(cyc.x, cyc.y, 64, EB.COLORS[inf] || EB.COLORS.air, 3.5, 0.3);
          }

          const falloff = 1 - dist / pullRadius;
          const massDiv = Math.max(0.55, Math.sqrt(other.mass));
          // Tangential swirl + upward lift + slight inward pull
          const swirlX = -dy / dist;
          const pullX = -dx / dist;
          other.vx += (swirlX * 420 + pullX * 260 + cyc.vx * 0.4) * (falloff / massDiv) * dt * 5;
          other.vy += (-620 * falloff / massDiv) * dt * 4.5;
          if (other.owner !== cyc.owner && other.owner !== -1 && !(this.noFriendlyFire && other.owner >= 0)) {
            this._deflectProjectile(other, cyc.owner, other.vx, other.vy);
          }
        }
      }

      // Infused Elemental Cyclone ambient sparks & puddle/pillar chemistry!
      if (cyc.infused) {
        if (Math.random() < dt * 14) {
          const sparkCol =
            cyc.infused === "fire"
              ? EB.COLORS.fireCore
              : cyc.infused === "water"
                ? EB.COLORS.waterLight
                : cyc.infused === "ice"
                  ? EB.COLORS.iceCore
                  : EB.COLORS.earthLight;
          this._spawnSparks(cyc.x + (Math.random() - 0.5) * 38, cyc.y + (Math.random() - 0.5) * 48, sparkCol, 1);
        }
        if (cyc.infused === "fire") {
          for (const pl of this.pillars) {
            if (!pl.dead && Math.hypot(pl.x - cyc.x, pl.groundY - pl.h * 0.5 - cyc.y) < 84) {
              pl.heat += dt * 0.7;
            }
          }
        } else if (cyc.infused === "water") {
          for (const pd of this.puddles) {
            if (!pd.permanent && pd.age >= pd.maxAge) continue;
            if (pd.type === "lava" && Math.abs(pd.x - cyc.x) < pd.w * 0.5 + 52 && Math.abs(cyc.y - pd.y) < 130) {
              this._quenchLavaPuddle(pd);
            }
          }
        }
      }

      for (const f of fighters) {
        if (this.noFriendlyFire || f.inBubble || f.index === cyc.owner) continue;
        const dx = f.x - cyc.x;
        const dy = f.y - f.height * 0.5 - cyc.y;
        const dist = Math.hypot(dx, dy);
        if (dist < pullRadius * 0.78) {
          const falloff = 1 - dist / (pullRadius * 0.78);
          f.vx += ((cyc.vx >= 0 ? 1 : -1) * 320 + (-dx * 1.4)) * falloff * dt * 3;
          f.vy -= 920 * falloff * dt;
          if (f.vy < -430) f.vy = -430;
          if (cyc.infused === "ice" && (f.inWater || this.hasWaterNearby(f.x, f.y, 46, false)) && !f.shielding && f.frozenTimer <= 0 && f.applyFrozen) {
            f.applyFrozen(0.75);
            this.addCallout(f.x, f.y - 72, "FROZEN!", "#0d4a6b", "#ccf2ff");
          }
        }
      }
    }

    _resolveWorldCollision(p, prevY) {
      // Side walls
      if (p.x - p.radius < W.WALL_LEFT) {
        p.x = W.WALL_LEFT + p.radius;
        if (p.type === "air" || p.type === "fire" || p.type === "fan_blade") {
          p.dead = true;
          return;
        }
        if (p.type === "dagger") {
          this.spawnStuckBlade(W.WALL_LEFT + 2, p.y, p.rotation, null, p.pins, p.owner, false);
          if (EB.audio.bladeClink) EB.audio.bladeClink();
          p.dead = true;
          return;
        }
        if (p.type === "boomerang") {
          if (!p.returning && (p.ricochetsLeft || 0) > 0) {
            p.ricochetsLeft--;
            p.vx = Math.abs(p.vx) * 1.06;
            p.vy = (p.vy || -120) * 0.85 - 55;
            p.returnTime = p.age + 0.36;
            p.hitMap = {};
            if (EB.audio.bladeClink) EB.audio.bladeClink();
            this._spawnSparks(W.WALL_LEFT + 6, p.y, EB.COLORS.steel, 6);
            this.addCallout(W.WALL_LEFT + 44, p.y - 22, "TRICK SHOT!", "#143d6b", "#d8eeff");
            return;
          }
          p.vx = Math.abs(p.vx) * 0.7;
          p.returning = true;
          p.hitMap = {};
          EB.audio.rockBounce(0.5);
          this._spawnSparks(W.WALL_LEFT + 6, p.y, EB.COLORS.steel, 4);
          return;
        }
        p.vx = Math.abs(p.vx) * p.restitution;
        if (p.type === "stone" && Math.abs(p.vx) > 90) EB.audio.rockBounce(0.4);
      } else if (p.x + p.radius > W.WALL_RIGHT) {
        p.x = W.WALL_RIGHT - p.radius;
        if (p.type === "air" || p.type === "fire" || p.type === "fan_blade") {
          p.dead = true;
          return;
        }
        if (p.type === "dagger") {
          this.spawnStuckBlade(W.WALL_RIGHT - 2, p.y, p.rotation, null, p.pins, p.owner, false);
          if (EB.audio.bladeClink) EB.audio.bladeClink();
          p.dead = true;
          return;
        }
        if (p.type === "boomerang") {
          if (!p.returning && (p.ricochetsLeft || 0) > 0) {
            p.ricochetsLeft--;
            p.vx = -Math.abs(p.vx) * 1.06;
            p.vy = (p.vy || -120) * 0.85 - 55;
            p.returnTime = p.age + 0.36;
            p.hitMap = {};
            if (EB.audio.bladeClink) EB.audio.bladeClink();
            this._spawnSparks(W.WALL_RIGHT - 6, p.y, EB.COLORS.steel, 6);
            this.addCallout(W.WALL_RIGHT - 44, p.y - 22, "TRICK SHOT!", "#143d6b", "#d8eeff");
            return;
          }
          p.vx = -Math.abs(p.vx) * 0.7;
          p.returning = true;
          p.hitMap = {};
          EB.audio.rockBounce(0.5);
          this._spawnSparks(W.WALL_RIGHT - 6, p.y, EB.COLORS.steel, 4);
          return;
        }
        p.vx = -Math.abs(p.vx) * p.restitution;
        if (p.type === "stone" && Math.abs(p.vx) > 90) EB.audio.rockBounce(0.4);
      }

      // Ceiling
      if (p.y - p.radius < W.CEIL_Y) {
        p.y = W.CEIL_Y + p.radius;
        if (p.type === "steam") {
          p.vy = Math.abs(p.vy) * 0.2;
        } else {
          p.vy = Math.abs(p.vy) * p.restitution;
        }
      }

      // Arena Platforms (landing on top for stones, water, ice, lava)
      if (p.gravityScale > 0 && p.vy >= 0) {
        for (const plat of this.arena.platforms) {
          if (p.x + p.radius * 0.6 > plat.x && p.x - p.radius * 0.6 < plat.x + plat.w) {
            if (prevY + p.radius <= plat.y + 10 && p.y + p.radius >= plat.y) {
              p.y = plat.y - p.radius;
              this._onSurfaceImpact(p, plat.y);
              return;
            }
          }
        }
      }

      // Main Floor
      if (p.y + p.radius >= W.FLOOR_Y) {
        p.y = W.FLOOR_Y - p.radius;
        this._onSurfaceImpact(p, W.FLOOR_Y);
      }
    }

    _onSurfaceImpact(p, surfaceY) {
      const impactSpeed = Math.abs(p.vy);
      p.onGround = true;

      if (p.type === "water") {
        // Splash into puddle on impact (width scales down with prior evaporation cycles)
        if (impactSpeed > 130 || p.age > 0.35) {
          const cycles = p.phaseCycles || 0;
          if (cycles <= 3) {
            this.spawnPuddle(p.x, surfaceY, Math.max(24, 44 - cycles * 6), "water", p.owner, cycles);
          }
          p.dead = true;
          return;
        }
        p.vy = -impactSpeed * 0.2;
        p.vx *= 0.88;
      } else if (p.type === "lava") {
        this.spawnPuddle(p.x, surfaceY, 54, "lava", p.owner);
        this._spawnSparks(p.x, surfaceY - 4, EB.COLORS.lavaCore, 4);
        p.dead = true;
      } else if (p.type === "fire") {
        this._spawnSparks(p.x, surfaceY - 4, EB.COLORS.fireCore, 3);
        p.dead = true;
      } else if (p.type === "dagger") {
        this.spawnStuckBlade(p.x, surfaceY - 1, p.rotation, null, p.pins, p.owner, true);
        if (EB.audio.bladeClink) EB.audio.bladeClink();
        p.dead = true;
      } else if (p.type === "boomerang") {
        p.vy = -Math.max(120, impactSpeed * 0.6);
        p.returning = true;
        p.hitMap = {};
        EB.audio.rockBounce(0.4);
      } else if (p.type === "stone") {
        if (p.shatterable && p.radius >= 20 && impactSpeed > 360) {
          // Big boulder shatters into smaller falling stones!
          p.dead = true;
          EB.audio.rockBounce(0.95);
          this.addRing(p.x, surfaceY - 4, 46, EB.COLORS.earthLight, 3, 0.25);
          for (let i = 0; i < 3; i++) {
            this.spawnParticle({
              type: "stone",
              owner: p.owner,
              x: p.x + (i - 1) * 14,
              y: surfaceY - 14,
              vx: p.vx * 0.45 + (i - 1) * 145 + (Math.random() - 0.5) * 40,
              vy: -220 - Math.random() * 140,
              radius: 10 + Math.random() * 2,
              mass: 1.6,
              damage: 7,
              heat: p.heat,
              shatterable: false,
              maxAge: 4.4,
            });
          }
          return;
        }
        if (impactSpeed > 110) {
          p.vy = -impactSpeed * p.restitution;
          p.angVel = p.vx * 0.04;
          EB.audio.rockBounce(Math.min(1, impactSpeed / 550));
        } else {
          p.vy = 0;
        }
        p.vx *= 0.92;
        if (Math.abs(p.vx) < 12) {
          p.vx = 0;
          p.angVel = 0;
        }
      } else if (p.type === "ice") {
        // Ice glides smoothly across surfaces!
        if (impactSpeed > 130) {
          p.vy = -impactSpeed * 0.28;
        } else {
          p.vy = 0;
        }
        p.vx *= 0.985;
      } else {
        p.vy = -impactSpeed * p.restitution;
      }
    }

    _resolvePillarCollision(p) {
      if (p.dead || p.type === "steam" || p.type === "spark" || p.type === "cyclone") return;
      for (const pl of this.pillars) {
        if (pl.dead) continue;
        const left = pl.x - pl.w * 0.5;
        const right = pl.x + pl.w * 0.5;
        const top = pl.groundY - pl.h;
        const bottom = pl.groundY;

        const cx = Math.max(left, Math.min(p.x, right));
        const cy = Math.max(top, Math.min(p.y, bottom));
        const dx = p.x - cx;
        const dy = p.y - cy;
        if (dx * dx + dy * dy > p.radius * p.radius) continue;

        if (p.type === "fire") {
          pl.heat += p.blueFlame ? (p.lance ? 1.05 : 0.8) : p.charged ? 0.55 : 0.34;
          if (p.owner !== pl.owner) pl.hp -= p.lance ? 12 : 5;
          this._spawnSparks(cx, cy, p.blueFlame ? EB.COLORS.blueFireCore : EB.COLORS.fireCore, 5);
          p.dead = true;
          return;
        } else if (p.type === "water") {
          if (pl.heat > 0.2) this._spawnSteamBurst(cx, cy, 1);
          pl.heat = Math.max(0, pl.heat - 0.35);
          p.dead = true;
          return;
        } else if (p.type === "lava") {
          pl.heat += 0.65;
          if (p.owner !== pl.owner) pl.hp -= 8;
          p.dead = true;
          return;
        } else if (p.type === "air") {
          if (p.owner !== pl.owner) pl.hp -= 4;
          p.dead = true;
          return;
        } else if (p.type === "dagger") {
          if (p.owner === pl.owner) continue;
          pl.hp -= 4;
          pl.hitFlash = 0.1;
          this.spawnStuckBlade(cx, cy, p.rotation, pl, p.pins, p.owner, false);
          this._spawnSparks(cx, cy, EB.COLORS.steel, 4);
          if (EB.audio.bladeClink) EB.audio.bladeClink();
          p.dead = true;
          return;
        } else if (p.type === "boomerang") {
          if (p.owner !== pl.owner) pl.hp -= 6;
          pl.hitFlash = 0.14;
          p.x = p.x < pl.x ? left - p.radius : right + p.radius;
          if (!p.returning && (p.ricochetsLeft || 0) > 0) {
            p.ricochetsLeft--;
            p.vx = -p.vx * 1.04;
            p.vy = -145;
            p.returnTime = p.age + 0.36;
            p.hitMap = {};
            this._spawnSparks(cx, cy, EB.COLORS.steel, 6);
            if (EB.audio.bladeClink) EB.audio.bladeClink();
            this.addCallout(cx, cy - 22, "TRICK SHOT!", "#143d6b", "#d8eeff");
            return;
          }
          p.vx = -p.vx * 0.65;
          p.vy = -120;
          p.returning = true;
          p.hitMap = {};
          this._spawnSparks(cx, cy, EB.COLORS.steel, 5);
          EB.audio.rockBounce(0.6);
          return;
        } else if (p.type === "fan_blade") {
          if (p.owner !== pl.owner) pl.hp -= 9;
          pl.hitFlash = 0.14;
          this._spawnSparks(cx, cy, EB.COLORS.fanGold, 5);
          if (EB.audio.bladeClink) EB.audio.bladeClink();
          p.dead = true;
          return;
        } else if (p.type === "stone" || p.type === "ice") {
          // Bounce off pillar side or land on top (sliding stone walls sweep loose stones!)
          if (p.y < top + 12 && p.vy >= 0) {
            p.y = top - p.radius;
            p.vy = -Math.abs(p.vy) * 0.3;
            if (Math.abs(p.vy) < 40) p.vy = 0;
            p.onGround = true;
          } else {
            p.x = p.x < pl.x ? left - p.radius : right + p.radius;
            if (pl.sliding && Math.sign(p.x - pl.x) === Math.sign(pl.vx)) {
              p.vx = pl.vx * 0.85;
              p.vy = Math.min(p.vy, -190);
              if (p.owner !== pl.owner) pl.hp -= 4;
            } else {
              p.vx = -p.vx * 0.45;
              if (p.owner !== pl.owner) pl.hp -= p.type === "stone" ? 11 : 6;
            }
            pl.hitFlash = 0.12;
            EB.audio.rockBounce(0.6);
          }
          return;
        }
      }
    }

    _resolvePuddleCollision(p) {
      if (p.dead || p.type === "steam" || p.type === "spark" || p.type === "air" || p.type === "cyclone") return;
      for (const pd of this.puddles) {
        if (!pd.permanent && pd.age >= pd.maxAge) continue;
        if (Math.abs(p.x - pd.x) > pd.w * 0.5 + p.radius) continue;
        if (p.y + p.radius < pd.y - 14 || p.y - p.radius > pd.y + 8) continue;

        if (pd.type === "water") {
          if (p.type === "fire") {
            p.dead = true;
            this._spawnSteamBurst(p.x, pd.y - 12, 3);
            if (!pd.permanent) pd.w -= 14;
            if (!pd.permanent && pd.w < 20) pd.age = pd.maxAge;
            this.stats.steam++;
            EB.audio.reactionSteam();
            this.addCallout(p.x, pd.y - 34, "STEAM!", "#2c4c63", "#eef7fc");
            return;
          } else if (p.type === "lava") {
            this._quenchLavaToStone(p);
            return;
          } else if (p.type === "ice") {
            if (pd.permanent && pd.baseType === "ice") {
              pd.type = "ice";
              pd.meltTimer = 0;
              this.stats.freeze++;
              EB.audio.reactionFreeze();
              this.addCallout(pd.x, pd.y - 30, "FREEZE!", "#134b66", "#bfefff");
            } else if (pd.permanent && pd.baseType === "water") {
              pd.freezeTimer = 3.5;
              pd.type = "ice";
              this.stats.freeze++;
              EB.audio.reactionFreeze();
              this.addCallout(pd.x, pd.y - 30, "FREEZE!", "#134b66", "#bfefff");
            } else if (!pd.permanent && (pd.phaseCooldown || 0) <= 0) {
              pd.phaseCycles = (pd.phaseCycles || 0) + 1;
              pd.phaseCooldown = 0.4;
              if (pd.phaseCycles > 4) {
                pd.age = pd.maxAge + 1;
              } else {
                pd.type = "ice";
                pd.age = 0;
                pd.maxAge = Math.max(2.5, 6.5 - pd.phaseCycles * 0.8);
              }
              this.stats.freeze++;
              EB.audio.reactionFreeze();
              this.addCallout(pd.x, pd.y - 30, "FREEZE!", "#134b66", "#bfefff");
            }
          } else if (p.type === "stone" && Math.abs(p.vy) > 170) {
            // Stone splashes real water droplets out of water pool!
            for (let i = 0; i < 2; i++) {
              this.spawnParticle({
                type: "water",
                owner: -1,
                x: p.x + (i === 0 ? -10 : 10),
                y: pd.y - 14,
                vx: (i === 0 ? -1 : 1) * (90 + Math.random() * 70),
                vy: -220 - Math.random() * 90,
                radius: 8,
                damage: 2,
                maxAge: 1.5,
              });
            }
            EB.audio.castWater(false);
          }
        } else if (pd.type === "lava") {
          if (p.type === "water") {
            p.dead = true;
            this._quenchLavaPuddle(pd);
            return;
          } else if (p.type === "ice") {
            this._meltIceToWater(p);
            this._quenchLavaPuddle(pd);
            return;
          }
        } else if (pd.type === "ice") {
          if (p.type === "fire" || p.type === "lava") {
            p.dead = true;
            this._meltIcePuddle(pd);
            return;
          }
        }
      }
    }

    _solvePairwiseInteractions() {
      const list = this.particles;
      const len = list.length;

      for (let i = 0; i < len; i++) {
        const a = list[i];
        if (a.dead || a.type === "spark" || a.type === "steam") continue;

        for (let j = i + 1; j < len; j++) {
          if (a.dead) break;
          const b = list[j];
          if (b.dead || b.type === "spark" || b.type === "steam") continue;

          const minDist = a.radius + b.radius;
          const dx = b.x - a.x;
          if (Math.abs(dx) > minDist) continue;
          const dy = b.y - a.y;
          if (Math.abs(dy) > minDist) continue;
          const distSq = dx * dx + dy * dy;
          if (distSq > minDist * minDist) continue;

          // Sort pair by type name for clean symmetric matching
          let p1 = a;
          let p2 = b;
          if (p1.type > p2.type) {
            p1 = b;
            p2 = a;
          }

          // 0. PIERCING PRECISION SHOTS (Nova's Azure Lance & Vesper's Concealed Sleeve Dart slice light enemy shots!)
          if ((a.pierceLight || b.pierceLight) && a.owner !== b.owner) {
            const piercer = a.pierceLight ? a : b;
            const other = piercer === a ? b : a;
            if (!other.pierceLight && (other.type === "water" || other.type === "dagger" || other.type === "air" || (piercer.type === "fire" && other.type === "fire"))) {
              other.dead = true;
              if (piercer.type === "fire" && other.type === "water") {
                const mx = (piercer.x + other.x) * 0.5;
                const my = (piercer.y + other.y) * 0.5;
                this._spawnSteamBurst(mx, my, 3);
                this.stats.steam++;
                EB.audio.reactionSteam();
                this.addCallout(mx, my - 22, "STEAM!", "#2c4c63", "#eef7fc");
              } else {
                this._spawnSparks(other.x, other.y, piercer.blueFlame ? EB.COLORS.blueFireCore : EB.COLORS.steel, 5);
              }
              continue;
            }
          }

          // 1. AIR + ANY ELEMENT -> Kinetic Deflection / Fanning Flames! (Massive Meteor Rocks resist tap-reversal!)
          if (p1.type === "air" && p2.type !== "air" && p2.type !== "cyclone") {
            const speed = Math.hypot(p1.vx, p1.vy) || 500;
            const nx = p1.vx / speed;
            const ny = p1.vy / speed;
            if (p2.type === "stone" && p2.charged) {
              p2.vx *= 0.45;
              p2.vy = Math.min(p2.vy, -120);
              this._spawnSparks(p2.x, p2.y, EB.COLORS.earthLight, 4);
              continue;
            }
            const boost = 560 / Math.max(0.55, Math.sqrt(p2.mass));
            const nvx = nx * boost;
            const nvy = ny * boost - (p2.type === "stone" ? 130 : 50);
            if (p2.owner !== p1.owner && p2.owner !== -1 && !(this.noFriendlyFire && p2.owner >= 0)) {
              this._deflectProjectile(p2, p1.owner, nvx, nvy);
              this.stats.deflect++;
              this.addCallout(p2.x, p2.y - 24, "DEFLECT!", "#144f46", "#cff5ec");
            } else {
              p2.vx = nvx;
              p2.vy = nvy;
            }
            if (p2.type === "fire") {
              p2.radius = Math.min(20, p2.radius + 2);
              p2.age = Math.max(0, p2.age - 0.35);
              this._spawnSparks(p2.x, p2.y, EB.COLORS.fireCore, 3);
            }
            continue;
          }

          // 2. FIRE + WATER -> STEAM!
          if (p1.type === "fire" && p2.type === "water") {
            const mx = (p1.x + p2.x) * 0.5;
            const my = (p1.y + p2.y) * 0.5;
            p2.dead = true;
            if (p1.lance) {
              // Nova's precision Azure Lance vaporizes water without stopping!
              this._spawnSteamBurst(mx, my, 3);
            } else if (p1.charged && p1.radius > 14) {
              p1.radius -= 4;
              this._spawnSteamBurst(mx, my, 3);
            } else {
              p1.dead = true;
              this._spawnSteamBurst(mx, my, 3);
            }
            this.stats.steam++;
            EB.audio.reactionSteam();
            this.addCallout(mx, my - 22, "STEAM!", "#2c4c63", "#eef7fc");
            continue;
          }

          // 3. FIRE + STONE -> HEAT UP & MELT INTO LAVA! (Nova's superheated Blue Fire melts rocks in 1 hit!)
          if (p1.type === "fire" && p2.type === "stone") {
            p2.heat += p1.blueFlame ? 1.05 : p1.charged ? 0.9 : 0.58;
            p1.dead = true;
            this._spawnSparks(p2.x, p2.y, p1.blueFlame ? EB.COLORS.blueFireCore : EB.COLORS.fireCore, 4);
            if (p2.heat >= 1.0 || p2.radius <= 12) {
              this._meltStoneToLava(p2, p1.owner);
            } else {
              EB.audio.castFire(false);
            }
            continue;
          }

          // 4. LAVA + WATER -> COOLED STONE + STEAM!
          if (p1.type === "lava" && p2.type === "water") {
            p2.dead = true;
            this._quenchLavaToStone(p1);
            continue;
          }

          // 5. FIRE + ICE or ICE + LAVA -> MELT INTO WATER!
          if ((p1.type === "fire" && p2.type === "ice") || (p1.type === "ice" && p2.type === "lava")) {
            const iceP = p1.type === "ice" ? p1 : p2;
            const hotP = p1.type === "ice" ? p2 : p1;
            if (hotP.type === "fire") hotP.dead = true;
            this._meltIceToWater(iceP);
            continue;
          }

          // 6. ICE + WATER -> FREEZE WATER INTO ICE! (respect phaseCooldown to stop instant melt-refreeze loops)
          if (p1.type === "ice" && p2.type === "water") {
            if (p2.phaseCooldown > 0) continue;
            p2.type = "ice";
            p2.owner = p1.owner;
            p2.solid = true;
            p2.mass = 1.4;
            p2.gravityScale = 0.45;
            p2.damage = 8;
            p2.age = 0;
            p2.maxAge = Math.max(2.0, 3.8 - (p2.phaseCycles || 0) * 0.45);
            p2.phaseCooldown = 0.35;
            this.stats.freeze++;
            EB.audio.reactionFreeze();
            this.addCallout(p2.x, p2.y - 22, "FREEZE!", "#134b66", "#bfefff");
            continue;
          }

          // 7. SOLID RIGID BODY COLLISION (Stone <-> Stone, Ice <-> Stone, Ice <-> Ice)
          if (a.solid && b.solid) {
            const dist = Math.sqrt(distSq) || 0.001;
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            const totalMass = a.mass + b.mass;
            a.x -= nx * overlap * (b.mass / totalMass);
            a.y -= ny * overlap * (b.mass / totalMass);
            b.x += nx * overlap * (a.mass / totalMass);
            b.y += ny * overlap * (a.mass / totalMass);

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const e = Math.min(a.restitution, b.restitution) + 0.15;
              const jImp = (-(1 + e) * velAlongNormal) / (1 / a.mass + 1 / b.mass);
              a.vx -= (jImp / a.mass) * nx;
              a.vy -= (jImp / a.mass) * ny;
              b.vx += (jImp / b.mass) * nx;
              b.vy += (jImp / b.mass) * ny;
              if (Math.abs(velAlongNormal) > 150) {
                EB.audio.rockBounce(Math.min(1, Math.abs(velAlongNormal) / 500));
              }
            }
          }
        }
      }
    }

    _resolveFighterInteractions(dt, fighters) {
      for (const f of fighters) {
        if (f.inBubble) {
          f.onIce = false;
          f.inWater = false;
          continue;
        }
        const fCx = f.x;
        const fCy = f.y - f.height * 0.5;
        const fRad = 25;

        // Check particles
        for (const p of this.particles) {
          if (p.dead || p.type === "spark") continue;
          const dx = fCx - p.x;
          const dy = fCy - p.y;
          const shieldExtra = f.shielding ? 15 : 0;
          const hitDist = fRad + shieldExtra + p.radius;
          if (dx * dx + dy * dy > hitDist * hitDist) continue;

          // Steam thermal lift! (Friendly to everyone!)
          if (p.type === "steam") {
            if (!f.onGround) {
              f.vy -= 420 * dt;
              if (f.vy < -460) f.vy = -460;
            }
            continue;
          }

          // Don't hit self, purely decorative droplets, or non-course-hazard projectiles in Co-op Platformer mode!
          if (p.owner === f.index) continue;
          if (p.owner === -1 && (p.damage || 0) <= 0) continue;
          if (this.noFriendlyFire && p.owner !== -2) continue;
          // Stationary resting pebbles on ground shouldn't hurt unless moving!
          const speed = Math.hypot(p.vx, p.vy);
          if (p.type === "stone" && p.onGround && speed < 80) continue;

          // Per-particle cooldown so one stone/cyclone doesn't multi-hit every frame
          const lastHit = p.hitMap[f.index] || -99;
          if (this.time - lastHit < 0.35) continue;

          const kbDir = dx >= 0 ? 1 : -1;
          const kbX = (p.vx ? Math.sign(p.vx) : kbDir) * p.knockback;

          // KENJI ENERGY REDIRECTION WINDOW (Down Flame Sweep catches & blasts enemy projectiles back!)
          if (f.redirectTimer > 0 && f.config.id === "fire") {
            p.hitMap[f.index] = this.time;
            f.redirectTimer = 0;
            f.iFrames = Math.max(f.iFrames, 0.22);
            f.redirectIFrames = 0.22;
            const opp = this.noFriendlyFire ? null : fighters[1 - f.index];
            const ang = opp
              ? Math.atan2(opp.y - opp.height * 0.5 - p.y, opp.x - p.x)
              : (f.facing >= 0 ? 0 : Math.PI);
            const spd = Math.max(660, Math.hypot(p.vx, p.vy) * 1.32);
            this._deflectProjectile(
              p,
              f.index,
              Math.cos(ang) * spd,
              Math.sin(ang) * spd - (p.type === "stone" ? 110 : 0)
            );
            if (p.type === "stone") p.heat = Math.min(1, (p.heat || 0) + 0.7);
            f.chi = Math.min(EB.FIGHTER_TUNING.CHI_MAX, f.chi + 12);
            this.stats.deflect++;
            if (EB.audio.fireRedirect) EB.audio.fireRedirect();
            this.addRing(fCx, fCy, 56, EB.COLORS.fireCore, 4, 0.28);
            this._spawnSparks(p.x, p.y, EB.COLORS.fireCore, 8);
            this.addCallout(f.x, f.y - 74, "REDIRECT!", "#5e1508", "#ffe8a6");
            continue;
          }

          // HOLD-DOWN ELEMENTAL SHIELD BLOCK + CHEMISTRY!
          if (f.shielding) {
            p.hitMap[f.index] = this.time;
            const shieldElem = f.getActiveElement();
            const blockDrain = shieldElem === "boomerang" ? 0.17 : shieldElem === "air" ? 0.26 : 0.22;
            f.blockHit(blockDrain, kbX);
            const awayDir = p.x >= fCx ? 1 : -1;

            if (shieldElem === "air") {
              // Air Bubble reflects incoming shots right back!
              const spd = Math.max(460, Math.hypot(p.vx, p.vy) * 1.05);
              this._deflectProjectile(p, f.index, awayDir * spd, -120);
              this.stats.deflect++;
              this.addCallout(p.x, p.y - 26, "DEFLECT!", "#144f46", "#cff5ec");
            } else if (shieldElem === "water" && f.octopusActive && p.type !== "fire" && p.type !== "lava") {
              // Maren's Octopus Form: swirling water tendrils slap incoming shots straight back!
              const spd = Math.max(480, Math.hypot(p.vx, p.vy) * 1.05);
              this._deflectProjectile(p, f.index, awayDir * spd, -110);
              this.stats.deflect++;
              this.addRing(p.x, p.y, 40, EB.COLORS.waterLight, 3.2, 0.24);
              this.addCallout(p.x, p.y - 26, "OCTOPUS PARRY!", "#0e466e", "#d6f2ff");
            } else if (shieldElem === "fan") {
              // Satsuki's Jade Parry reflects projectiles faster + triggers Golden Riposte!
              const spd = Math.max(520, Math.hypot(p.vx, p.vy) * 1.22);
              this._deflectProjectile(p, f.index, awayDir * spd, -90);
              f.parryBoostTimer = EB.FIGHTER_TUNING.PARRY_BOOST_DURATION;
              f.riposteTimer = EB.FIGHTER_TUNING.RIPOSTE_DURATION;
              f.chi = Math.min(EB.FIGHTER_TUNING.CHI_MAX, f.chi + 12);
              this.stats.deflect++;
              if (EB.audio.bladeClink) EB.audio.bladeClink();
              this._spawnSparks(p.x, p.y, EB.COLORS.fanGold, 6);
              this.addCallout(p.x, p.y - 26, "JADE PARRY!", "#1c5234", "#fff4c2");
            } else if (shieldElem === "dagger") {
              // Vesper's Blade Counter slices light shots & effortlessly flicks a free counter-stiletto back!
              if (EB.audio.bladeClink) EB.audio.bladeClink();
              this._spawnSparks(p.x, p.y, EB.COLORS.steel, 6);
              if ((f.counterFlickCooldown || 0) <= 0) {
                f.counterFlickCooldown = 0.35;
                const opp = this.noFriendlyFire ? null : fighters[1 - f.index];
                const cAng = opp
                  ? Math.atan2(opp.y - opp.height * 0.52 - fCy, opp.x - fCx)
                  : (awayDir >= 0 ? 0 : Math.PI);
                this.spawnParticle({
                  type: "dagger",
                  owner: f.index,
                  x: fCx + Math.cos(cAng) * 26,
                  y: fCy + Math.sin(cAng) * 12,
                  vx: Math.cos(cAng) * 940,
                  vy: Math.sin(cAng) * 940,
                  radius: 12,
                  damage: 8,
                  knockback: 180,
                  pins: false,
                  counterFlick: true,
                  rotation: cAng,
                });
                if (EB.audio.bladeThrow) EB.audio.bladeThrow(false);
                this.addCallout(f.x, f.y - 70, "COUNTER FLICK!", "#ffffff", "#8f2740");
              }
              if (p.type === "stone" || p.type === "ice" || p.type === "boomerang") {
                p.vx = awayDir * Math.max(240, Math.abs(p.vx) * 0.65);
                p.vy = -160;
                if (p.type === "boomerang") p.returning = true;
              } else if (p.type !== "cyclone") {
                p.dead = true;
              }
            } else if (shieldElem === "chi") {
              // Juno's Acrobat Flip Guard: holding Left/Right chooses front-flip over shot OR backflip away!
              const flipDir = f.lastMoveDir !== 0 ? f.lastMoveDir : kbDir;
              f.vx = flipDir * 295;
              f.vy = Math.min(f.vy, flipDir === -kbDir ? -255 : -195);
              f.onGround = false;
              f.flipAnim = 0.28;
              f.flipDur = 0.28;
              f.flipDir = flipDir;
              f.lastFlipWasDirectional = f.lastMoveDir !== 0;
              if (f.lastFlipWasDirectional) {
                this.addCallout(f.x, f.y - 72, "ACROBAT FLIP!", "#ffffff", "#de5d87");
              }
              this._spawnSparks(p.x, p.y, EB.COLORS.chiLight, 5);
              if (p.type === "stone" || p.type === "ice" || p.type === "boomerang") {
                p.vx = awayDir * Math.max(210, Math.abs(p.vx) * 0.55);
                p.vy = -150;
                if (p.type === "boomerang") p.returning = true;
              } else if (p.type !== "cyclone") {
                p.dead = true;
              }
            } else if (shieldElem === "earth" && (p.type === "dagger" || p.type === "boomerang" || p.type === "fan_blade")) {
              // Petra's Metal Warp: blocking metal weapons with Earth stance bends & flings them right back!
              const opp = this.noFriendlyFire ? null : fighters[1 - f.index];
              const mAng = opp
                ? Math.atan2(opp.y - opp.height * 0.5 - p.y, opp.x - p.x)
                : (awayDir >= 0 ? 0 : Math.PI);
              const spd = Math.max(540, Math.hypot(p.vx, p.vy) * 1.08);
              this._deflectProjectile(
                p,
                f.index,
                Math.cos(mAng) * spd,
                Math.sin(mAng) * spd - (p.sleeveArrow ? 0 : 45)
              );
              this.stats.deflect++;
              if (EB.audio.metalWarp) EB.audio.metalWarp();
              this._spawnSparks(p.x, p.y, EB.COLORS.steel, 6);
              this.addRing(f.x, f.y - 28, 92, EB.COLORS.steel, 3.2, 0.26);
              this.addCallout(f.x, f.y - 76, "METAL WARP!", "#26332e", "#e4edf5");
            } else if (shieldElem === "water" && p.type === "fire") {
              p.dead = true;
              this._spawnSteamBurst(p.x, p.y, 3);
              this.stats.steam++;
              EB.audio.reactionSteam();
              this.addCallout(p.x, p.y - 26, "STEAM!", "#2c4c63", "#eef7fc");
            } else if (shieldElem === "water" && p.type === "lava") {
              this._quenchLavaToStone(p);
              p.vx = awayDir * 240;
            } else if (p.type === "stone" || p.type === "ice" || p.type === "boomerang") {
              p.vx = awayDir * Math.max(220, Math.abs(p.vx) * 0.6);
              p.vy = -170;
              if (p.type === "boomerang") p.returning = true;
              EB.audio.rockBounce(0.65);
            } else {
              this._spawnSparks(p.x, p.y, f.config.color, 4);
              if (p.type !== "cyclone") p.dead = true;
            }
            continue;
          }

          if (f.iFrames > 0) {
            // Allow multi-projectile volleys (Stiletto Pair, Pinning Volley, Solar Stream, Frost Lance) to deal clean follow-up chip!
            if (p.volleyChip > 0 && (f.redirectIFrames || 0) <= 0) {
              p.hitMap[f.index] = this.time;
              f.takeHit(p.volleyChip, 0, 0, p.type, true);
              if (p.type === "dagger" && p.pins && f.applyPinned) {
                f.applyPinned(EB.FIGHTER_TUNING.PINNED_DURATION);
              }
              this._spawnSparks(p.x, p.y, EB.COLORS[p.type] || "#fff", 3);
              p.dead = true;
            }
            continue;
          }

          p.hitMap[f.index] = this.time;
          if (this.isPlatformer && this.onPlayerHazardHit) {
            this.onPlayerHazardHit(f, p.x, fighters);
            if (p.type === "fire" || p.type === "lava") p.dead = true;
            continue;
          }
          const kbY = p.type === "air" || p.type === "cyclone" || p.type === "fan_blade" ? -295 : -210;

          let hitDamage = p.type === "boomerang" && p.returning ? Math.max(7, p.damage - 2) : p.damage;
          // Vesper Precision Crit: hitting an already pinned/rooted opponent with Stiletto Pair deals +4 bonus dmg!
          let bullseye = false;
          if (p.type === "dagger" && !p.pins && (f.rootedTimer > 0 || f.pinnedTimer > 0)) {
            hitDamage += 4;
            bullseye = true;
          }
          const wasOnGround = f.onGround;
          f.takeHit(hitDamage, kbX, kbY, p.type);
          if (bullseye) {
            this.addRing(f.x, f.y - 30, 40, EB.COLORS.dagger, 3.2, 0.24);
            this.addCallout(f.x, f.y - 74, "BULLSEYE!", "#ffffff", "#8f2740");
          }

          // Particle reaction upon hitting fighter
          if (p.type === "fire" || p.type === "water" || p.type === "lava" || p.type === "ice") {
            if (p.type === "water" || p.type === "lava") {
              const groundY = this.isPlatformer && this.getGroundBelow ? this.getGroundBelow(p.x, f.y - 4) : W.FLOOR_Y;
              if (groundY <= W.HEIGHT) {
                if (p.type === "water") this.spawnPuddle(p.x, groundY, 36, "water", -1);
                if (p.type === "lava") this.spawnPuddle(p.x, groundY, 44, "lava", -1);
              }
            }
            // Maren's Ice Shard hitting a wet opponent triggers Flash-Freeze Ice Trap!
            if (p.type === "ice" && (f.inWater || this.hasWaterNearby(f.x, f.y, 46, false)) && f.applyFrozen) {
              f.applyFrozen(EB.FIGHTER_TUNING.FROZEN_TRAP_DURATION);
              this.addRing(f.x, f.y - 16, 46, EB.COLORS.ice, 3.6, 0.3);
              this.addCallout(f.x, f.y - 72, "FROZEN!", "#0d4a6b", "#ccf2ff");
              EB.audio.reactionFreeze();
            }
            this._spawnSparks(p.x, p.y, EB.COLORS[p.type] || "#fff", 4);
            p.dead = true;
          } else if (p.type === "dagger") {
            this._spawnSparks(p.x, p.y, EB.COLORS.steel, 5);
            if (p.pins && f.applyPinned) {
              f.applyPinned(EB.FIGHTER_TUNING.PINNED_DURATION);
              // True Surface Cloak-Pinning: pins target in place if near a wall, Stone Wall, or grounded!
              const rightBound = this.worldRight || W.WALL_RIGHT;
              const nearWall = f.x - W.WALL_LEFT <= 76 || rightBound - f.x <= 76;
              const nearPillar = this.pillars.some(
                (pl) => !pl.dead && pl.h >= 24 && Math.abs(f.x - pl.x) <= pl.w * 0.5 + 48 && Math.abs(f.y - pl.groundY) <= pl.h + 20
              );
              if ((nearWall || nearPillar || wasOnGround || p.sleeveArrow) && f.applyRooted) {
                f.applyRooted(EB.FIGHTER_TUNING.ROOTED_PIN_DURATION);
                this.addRing(f.x, f.y - 26, 42, EB.COLORS.dagger, 3.6, 0.3);
                this.addCallout(f.x, f.y - 72, "CLOAK PINNED!", "#ffffff", "#8f2740");
              } else {
                this.addRing(f.x, f.y - 26, 36, EB.COLORS.dagger, 3, 0.28);
                this.addCallout(f.x, f.y - 68, "PINNED!", "#ffffff", "#8f2740");
              }
            }
            p.dead = true;
          } else if (p.type === "boomerang") {
            // Boomerang curves cleanly back toward Torin after bonking the opponent (marks scoredHit for Starsteel Cleave!)
            p.scoredHit = true;
            p.returning = true;
            p.vx = -p.vx * 0.35;
            p.vy = -130;
            this._spawnSparks(p.x, p.y, EB.COLORS.steel, 5);
          } else if (p.type === "fan_blade") {
            this._spawnSparks(p.x, p.y, EB.COLORS.fanGold, 6);
            p.dead = true;
          } else if (p.type === "stone") {
            p.vx = -p.vx * 0.35;
            p.vy = -170;
            EB.audio.rockBounce(0.8);
          } else if (p.type === "air") {
            p.dead = true;
          }
        }

        // Check surface puddles (Lava burns playfully — skipped on Zephyr's hovering Air Scooter! Ice makes feet glide!)
        f.onIce = false;
        f.inWater = false;
        for (const pd of this.puddles) {
          if (!pd.permanent && pd.age >= pd.maxAge) continue;
          if (Math.abs(f.x - pd.x) > pd.w * 0.5 + 10) continue;
          if (Math.abs(f.y - pd.y) > 10) continue;

          if (pd.type === "lava" && f.lavaCooldown <= 0 && f.iFrames <= 0 && !f.airScooterActive) {
            f.lavaCooldown = 0.7;
            f.takeHit(6, (f.x < pd.x ? -1 : 1) * 160, -340, "lava");
            this._spawnSparks(f.x, pd.y - 6, EB.COLORS.lavaCore, 5);
          } else if (pd.type === "ice" || (pd.permanent && pd.freezeTimer > 0)) {
            f.onIce = true;
          } else if (pd.type === "water") {
            f.inWater = true;
            if (Math.abs(f.vx) > 160 && Math.random() < dt * 7) {
              this.spawnParticle({
                type: "water",
                owner: -1,
                x: f.x,
                y: pd.y - 8,
                vx: -f.vx * 0.35 + (Math.random() - 0.5) * 80,
                vy: -130 - Math.random() * 60,
                radius: 6,
                damage: 0,
                knockback: 0,
                maxAge: 0.85,
              });
            }
          }
        }

        // JUNO HEAD-VAULT BOUNCE: Falling cleanly onto an opponent's shoulders springs Juno high overhead!
        if (f.config.id === "chi" && !f.onGround && f.vy > 40 && f.headBounceCooldown <= 0 && !this.noFriendlyFire) {
          for (const opp of fighters) {
            if (!opp || opp.index === f.index) continue;
            if (
              Math.abs(f.x - opp.x) < 34 &&
              f.y >= opp.y - opp.height - 14 &&
              f.y <= opp.y - opp.height + 26
            ) {
              f.vy = -660;
              f.vx = (f.vx >= 0 ? 1 : -1) * Math.max(240, Math.abs(f.vx));
              f.jumpsLeft = Math.max(1, f.jumpsLeft);
              f.flipAnim = 0.34;
              f.flipDur = 0.34;
              f.flipDir = f.vx >= 0 ? 1 : -1;
              f.headBounceCooldown = 0.55;
              opp.scaleX = 1.24;
              opp.scaleY = 0.76;
              opp.vx *= 0.4;
              this.addRing(opp.x, opp.y - opp.height, 40, EB.COLORS.chiLight, 3.2, 0.24);
              this._spawnSparks(opp.x, opp.y - opp.height, EB.COLORS.chiLight, 6);
              if (EB.audio.wallKick) EB.audio.wallKick();
              this.addCallout(f.x, f.y - 68, "HEAD VAULT!", "#ffffff", "#de5d87");
              break;
            }
          }
        }
      }
    }

    _stepPillars(dt, fighters) {
      for (const pl of this.pillars) {
        if (pl.dead) continue;
        pl.age += dt;
        pl.h += (pl.targetH - pl.h) * Math.min(1, dt * 16);
        pl.heat = Math.max(0, pl.heat - dt * 0.08);
        if (pl.hitFlash > 0) pl.hitFlash = Math.max(0, pl.hitFlash - dt);

        if (pl.sliding) {
          const prevX = pl.x;
          const dir = pl.slideDir || (pl.vx >= 0 ? 1 : -1);
          const halfW = pl.w * 0.5;
          const top = pl.groundY - pl.h;
          const worldRight = this.worldRight || W.WALL_RIGHT;

          // Track fighters standing cleanly on top BEFORE moving so they ride smoothly
          const riders = [];
          for (const f of fighters) {
            if (f.inBubble) continue;
            if (
              Math.abs(f.y - top) <= 7 &&
              f.vy >= -5 &&
              f.x + f.radius > prevX - halfW &&
              f.x - f.radius < prevX + halfW
            ) {
              riders.push(f);
            }
          }

          pl.x += pl.vx * dt;

          // Stop cleanly when reaching a platform edge ("Kante") or arena wall ("Wand")
          let stopReason = null;
          if (pl.platform) {
            const minPlatX = Math.max(W.WALL_LEFT + halfW, pl.platform.x + halfW);
            const maxPlatX = Math.min(worldRight - halfW, pl.platform.x + pl.platform.w - halfW);
            if (pl.vx < 0 && pl.x <= minPlatX) {
              pl.x = minPlatX;
              stopReason = pl.x <= W.WALL_LEFT + halfW + 1 ? "wall" : "edge";
            } else if (pl.vx > 0 && pl.x >= maxPlatX) {
              pl.x = maxPlatX;
              stopReason = pl.x >= worldRight - halfW - 1 ? "wall" : "edge";
            }
          } else {
            if (pl.vx < 0 && pl.x <= W.WALL_LEFT + halfW) {
              pl.x = W.WALL_LEFT + halfW;
              stopReason = "wall";
            } else if (pl.vx > 0 && pl.x >= worldRight - halfW) {
              pl.x = worldRight - halfW;
              stopReason = "wall";
            }
          }

          // Stop cleanly when slamming into another standing/sliding Stone Wall
          if (!stopReason) {
            for (const other of this.pillars) {
              if (other === pl || other.dead || other.h < 12) continue;
              if (pl.groundY <= other.groundY - other.h || pl.groundY - pl.h >= other.groundY) continue;
              const minSep = (pl.w + other.w) * 0.5;
              const dx = other.x - pl.x;
              if (Math.abs(dx) < minSep && ((pl.vx > 0 && other.x >= prevX) || (pl.vx < 0 && other.x <= prevX))) {
                pl.x = pl.vx > 0 ? other.x - minSep : other.x + minSep;
                other.hp -= pl.chargedSlide ? 20 : 14;
                other.hitFlash = 0.16;
                if (other.sliding && other.vx * pl.vx < 0) {
                  this._stopSlidingPillar(other, "pillar");
                }
                stopReason = "pillar";
                break;
              }
            }
          }

          const movedX = pl.x - prevX;
          for (const r of riders) {
            r.x = Math.max(W.WALL_LEFT + r.radius, Math.min(worldRight - r.radius, r.x + movedX));
          }

          // Swept collision check against fighters (rams opponent cleanly while keeping walls safe)
          const sweepLeft = Math.min(prevX, pl.x) - halfW;
          const sweepRight = Math.max(prevX, pl.x) + halfW;
          for (const f of fighters) {
            if (f.inBubble || riders.includes(f)) continue;
            const shieldExtra = f.shielding ? 15 : 0;
            const overlapsX = f.x + f.radius + shieldExtra > sweepLeft && f.x - f.radius - shieldExtra < sweepRight;
            const overlapsY = f.y > top + 12 && f.y - f.height < pl.groundY;
            if (!overlapsX || !overlapsY) continue;

            if (!this.noFriendlyFire && f.index !== pl.pushOwner && !pl.hitFighters[f.index]) {
              const dmg = pl.chargedSlide ? 17 : 13;
              const kbX = dir * (pl.chargedSlide ? 440 : 360);

              if (f.shielding) {
                pl.hitFighters[f.index] = true;
                f.blockHit(pl.chargedSlide ? 0.36 : 0.26, kbX);
                const sElem = f.getActiveElement();
                if (sElem === "air") {
                  pl.vx = -pl.vx;
                  pl.slideDir = -dir;
                  pl.pushOwner = f.index;
                  pl.hitFighters = { [f.index]: true };
                  this.stats.deflect++;
                  this.addRing(pl.x, pl.groundY - pl.h * 0.5, 48, EB.COLORS.air, 3.5, 0.28);
                  this.addCallout(pl.x, top - 16, "DEFLECT!", "#144f46", "#cff5ec");
                  stopReason = null;
                  break;
                } else {
                  this._spawnSparks(f.x, f.y - f.height * 0.5, f.config.color, 6);
                }
              } else if (f.iFrames <= 0) {
                pl.hitFighters[f.index] = true;
                f.takeHit(dmg, kbX, pl.chargedSlide ? -295 : -255, "stone");
                this.addRing(f.x, f.y - f.height * 0.5, pl.chargedSlide ? 50 : 38, EB.COLORS.earthLight, 3.5, 0.24);
                this._spawnSparks(f.x, f.y - f.height * 0.5, EB.COLORS.earthLight, 7);
              }
            }

            // Keep fighter outside pillar body without ever clipping through arena walls
            const curLeft = pl.x - halfW;
            const curRight = pl.x + halfW;
            if (f.x + f.radius > curLeft && f.x - f.radius < curRight && f.y > top + 12 && f.y - f.height < pl.groundY) {
              const pushSide = f.index === pl.pushOwner ? (f.x < pl.x ? -1 : 1) : dir;
              if (pushSide > 0) {
                const targetX = curRight + f.radius;
                if (targetX <= worldRight - f.radius) {
                  f.x = targetX;
                } else {
                  f.y = top;
                  f.vy = Math.min(f.vy, -120);
                }
              } else {
                const targetX = curLeft - f.radius;
                if (targetX >= W.WALL_LEFT + f.radius) {
                  f.x = targetX;
                } else {
                  f.y = top;
                  f.vy = Math.min(f.vy, -120);
                }
              }
            }
          }

          // Grinding dust trail & surface puddle chemistry while sliding!
          if (pl.sliding) {
            pl.slideDustTimer += dt;
            if (pl.slideDustTimer >= 0.045) {
              pl.slideDustTimer = 0;
              this.spawnParticle({
                type: "spark",
                x: pl.x - dir * (halfW * 0.8),
                y: pl.groundY - 4,
                vx: -dir * (70 + Math.random() * 90),
                vy: -55 - Math.random() * 95,
                radius: 3 + Math.random() * 2.5,
                color: Math.random() < 0.5 ? EB.COLORS.earthLight : EB.COLORS.earth,
                gravityScale: 0.65,
                maxAge: 0.32,
              });
            }
            for (const pd of this.puddles) {
              if (Math.abs(pl.groundY - pd.y) > 10) continue;
              if (Math.abs(pl.x - pd.x) > pd.w * 0.5 + halfW) continue;
              if (pd.type === "water") {
                pl.heat = Math.max(0, pl.heat - dt * 1.1);
                if (Math.random() < dt * 12) {
                  this.spawnParticle({
                    type: "water",
                    owner: -1,
                    x: pl.x + dir * (halfW * 0.7),
                    y: pd.y - 10,
                    vx: dir * (110 + Math.random() * 80),
                    vy: -170 - Math.random() * 90,
                    radius: 6.5,
                    damage: 0,
                    knockback: 0,
                    maxAge: 0.95,
                  });
                }
              } else if (pd.type === "lava") {
                pl.heat += dt * 0.55;
                if (Math.random() < dt * 10) {
                  this._spawnSparks(pl.x, pd.y - 6, EB.COLORS.lavaCore, 1);
                }
              } else if (pd.type === "ice") {
                if (Math.random() < dt * 10) {
                  this._spawnSparks(pl.x - dir * halfW * 0.5, pd.y - 5, EB.COLORS.iceCore, 1);
                }
              }
            }
          }

          if (stopReason && pl.sliding) {
            this._stopSlidingPillar(pl, stopReason);
          }
        }

        if (pl.heat >= 1) {
          this._crumblePillar(pl, true);
        } else if (pl.hp <= 0 || pl.age >= pl.maxAge) {
          this._crumblePillar(pl, false);
        }
      }
    }

    _stepWaterWhips(dt, fighters) {
      for (const whip of this.whips) {
        whip.age += dt;
        const ownerF = fighters[whip.owner];
        if (!ownerF) continue;

        const t = Math.min(1, whip.age / whip.duration);
        const ext = t < 0.48
          ? Math.pow(t / 0.48, 0.58)
          : Math.max(0.08, 1 - Math.pow((t - 0.48) / 0.52, 1.55) * 0.92);
        const curLen = whip.length * ext;

        const fx = Math.cos(whip.angle);
        const fy = Math.sin(whip.angle);
        const px = -fy;
        const py = fx;
        const ax = ownerF.x + fx * 18;
        const ay = ownerF.y - ownerF.height * 0.54 + fy * 10;

        // Compute graceful snapping S-curve whip spline (scales wave smoothly with length so it never kinks!)
        const segs = 14;
        const rawPts = [];
        const waveScale = Math.min(1, curLen / 240);
        const rightBound = this.worldRight || W.WALL_RIGHT;
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const wavePhase = u * Math.PI * 1.65 - t * Math.PI * 3.8;
          const waveAmp = (28 * Math.sin(u * Math.PI) + 10 * u) * waveScale * (1 - t * 0.42);
          const sweepArc = Math.sin(t * Math.PI) * -18 * u * waveScale;
          const lat = Math.sin(wavePhase) * waveAmp + sweepArc;
          let wx = ax + fx * (curLen * u) + px * lat;
          let wy = ay + fy * (curLen * u) + py * lat;
          wx = Math.max(W.WALL_LEFT + 6, Math.min(rightBound - 6, wx));
          wy = Math.max(W.CEIL_Y + 6, Math.min(W.FLOOR_Y - 4, wy));
          rawPts.push({ x: wx, y: wy });
        }

        // Solid Earth Stone Walls physically block the Water Whip spline!
        const pts = [rawPts[0]];
        let blockedPillar = null;
        let blockHit = null;
        for (let i = 1; i < rawPts.length; i++) {
          const a = rawPts[i - 1];
          const b = rawPts[i];
          let bestHit = null;
          let bestPl = null;
          for (const pl of this.pillars) {
            if (pl.dead || pl.h < 12) continue;
            const hit = this._intersectSegmentAABB(
              a.x,
              a.y,
              b.x,
              b.y,
              pl.x - pl.w * 0.5 - 4,
              pl.groundY - pl.h - 4,
              pl.x + pl.w * 0.5 + 4,
              pl.groundY
            );
            if (hit && (!bestHit || hit.t < bestHit.t)) {
              bestHit = hit;
              bestPl = pl;
            }
          }
          if (bestHit) {
            pts.push({ x: bestHit.x, y: bestHit.y });
            blockedPillar = bestPl;
            blockHit = bestHit;
            break;
          }
          pts.push(b);
        }
        // Keep at least 3 points so the tapered whip ribbon draws cleanly right up to the stone face
        if (pts.length === 2) {
          pts.splice(1, 0, {
            x: (pts[0].x + pts[1].x) * 0.5,
            y: (pts[0].y + pts[1].y) * 0.5,
          });
        }

        whip.points = pts;
        const tip = pts[pts.length - 1];

        // Trigger stone-wall block splash/scorch, cooling/heating & chip damage when the whip strikes a Stone Wall!
        const isFireWhip = whip.kind === "fire";
        if (blockedPillar && t >= 0.06 && t <= 0.82) {
          whip.blockedByPillar = true;
          if (!whip.hitPillars[blockedPillar.id]) {
            whip.hitPillars[blockedPillar.id] = true;
            blockedPillar.hitFlash = 0.16;
            if (isFireWhip) {
              blockedPillar.heat = Math.min(1.0, blockedPillar.heat + 0.65);
              if (blockedPillar.owner !== whip.owner) blockedPillar.hp -= 10;
              this.addRing(blockHit.x, blockHit.y, 38, EB.COLORS.fireCore, 3.2, 0.22);
              this._spawnSparks(blockHit.x, blockHit.y, EB.COLORS.fireCore, 7);
              EB.audio.castFire(false);
            } else {
              if (blockedPillar.heat > 0.15) {
                blockedPillar.heat = Math.max(0, blockedPillar.heat - 0.5);
                this._spawnSteamBurst(blockHit.x, blockHit.y, 2);
              }
              if (blockedPillar.owner !== whip.owner) {
                blockedPillar.hp -= 6;
              }
              this.addRing(blockHit.x, blockHit.y, 32, EB.COLORS.waterLight, 3, 0.22);
              this._spawnSparks(blockHit.x, blockHit.y, EB.COLORS.waterLight, 6);
              EB.audio.shieldBlock();
              const bx = blockHit.nx !== 0 ? blockHit.nx : fx >= 0 ? -1 : 1;
              for (let k = 0; k < 2; k++) {
                this.spawnParticle({
                  type: "water",
                  owner: -1,
                  x: blockHit.x + bx * 6,
                  y: blockHit.y - 4,
                  vx: bx * (115 + Math.random() * 85) + (k === 0 ? -25 : 25),
                  vy: -135 - Math.random() * 105,
                  radius: 6.5,
                  damage: 0,
                  knockback: 0,
                  maxAge: 0.95,
                });
              }
            }
          }
        }

        // Snap apex: crack forward 1 splashing water droplet OR blazing ember fireball (unless blocked by a Stone Wall!)
        if (!whip.cracked && t >= 0.46) {
          whip.cracked = true;
          if (blockedPillar || whip.blockedByPillar) {
            this._spawnSparks(tip.x, tip.y, isFireWhip ? EB.COLORS.fireCore : EB.COLORS.waterLight, 4);
          } else if (isFireWhip) {
            this.addRing(tip.x, tip.y, 44, EB.COLORS.fireCore, 3.4, 0.24);
            this._spawnSparks(tip.x, tip.y, EB.COLORS.fireCore, 7);
            this.spawnParticle({
              type: "fire",
              owner: whip.owner,
              x: tip.x,
              y: tip.y,
              vx: Math.cos(whip.angle) * 520,
              vy: Math.sin(whip.angle) * 520,
              radius: 13,
              damage: 7.5,
              charged: true,
              maxAge: 0.9,
            });
          } else {
            this.addRing(tip.x, tip.y, whip.empowered ? 40 : 30, EB.COLORS.waterLight, 3, 0.22);
            this._spawnSparks(tip.x, tip.y, EB.COLORS.waterLight, 5);
            this.spawnParticle({
              type: "water",
              owner: whip.owner,
              x: tip.x,
              y: tip.y,
              vx: Math.cos(whip.angle) * (whip.empowered ? 380 : 320),
              vy: Math.sin(whip.angle) * 290 - 115,
              radius: whip.empowered ? 8.5 : 7.5,
              damage: 2.5,
              maxAge: 1.2,
            });
          }
        }

        // Sweep active (clipped!) whip ribbon against opponents, projectiles, and puddles
        if (t < 0.06 || t > 0.82) continue;

        // 1. Hit opponent fighter (never reaches through a blocking Stone Wall!)
        for (const f of fighters) {
          if (this.noFriendlyFire || f.inBubble || f.index === whip.owner || whip.hitFighters[f.index]) continue;
          const fCx = f.x;
          const fCy = f.y - f.height * 0.5;
          const hitR = 25 + (f.shielding ? 15 : 0) + 13;
          let hitPt = null;
          for (let i = 2; i < pts.length; i++) {
            const dx = pts[i].x - fCx;
            const dy = pts[i].y - fCy;
            if (dx * dx + dy * dy <= hitR * hitR) {
              let sheltered = false;
              for (const pl of this.pillars) {
                if (pl.dead || pl.h < 12) continue;
                if (
                  this._intersectSegmentAABB(
                    pts[i].x,
                    pts[i].y,
                    fCx,
                    fCy,
                    pl.x - pl.w * 0.5,
                    pl.groundY - pl.h,
                    pl.x + pl.w * 0.5,
                    pl.groundY
                  )
                ) {
                  sheltered = true;
                  break;
                }
              }
              if (!sheltered) {
                hitPt = pts[i];
                break;
              }
            }
          }
          if (!hitPt) continue;

          const kbDir = fx >= 0 ? 1 : -1;
          if (f.shielding) {
            whip.hitFighters[f.index] = true;
            f.blockHit(isFireWhip ? 0.3 : 0.24, kbDir * whip.knockback);
            const sElem = f.getActiveElement();
            if (isFireWhip && sElem === "water") {
              this._spawnSteamBurst(hitPt.x, hitPt.y, 3);
              this.stats.steam++;
              EB.audio.reactionSteam();
              this.addCallout(hitPt.x, hitPt.y - 26, "STEAM!", "#2c4c63", "#eef7fc");
            } else if (sElem === "air") {
              this.addRing(hitPt.x, hitPt.y, 38, EB.COLORS.air, 3, 0.24);
              this._spawnSparks(hitPt.x, hitPt.y, isFireWhip ? EB.COLORS.fireCore : EB.COLORS.waterLight, 5);
            } else if (sElem === "fan") {
              f.parryBoostTimer = EB.FIGHTER_TUNING.PARRY_BOOST_DURATION;
              f.riposteTimer = EB.FIGHTER_TUNING.RIPOSTE_DURATION;
              this.addRing(hitPt.x, hitPt.y, 36, EB.COLORS.fanGold, 3, 0.24);
              this._spawnSparks(hitPt.x, hitPt.y, EB.COLORS.fanGold, 5);
              this.addCallout(f.x, f.y - 66, "JADE PARRY!", "#1c5234", "#fff4c2");
            } else if (sElem === "chi") {
              const flipDir = f.lastMoveDir !== 0 ? f.lastMoveDir : kbDir;
              f.vx = flipDir * 285;
              f.vy = Math.min(f.vy, -210);
              f.onGround = false;
              f.flipAnim = 0.26;
              f.flipDur = 0.26;
              f.flipDir = flipDir;
              f.lastFlipWasDirectional = f.lastMoveDir !== 0;
              if (f.lastFlipWasDirectional) {
                this.addCallout(f.x, f.y - 72, "ACROBAT FLIP!", "#ffffff", "#de5d87");
              }
              this._spawnSparks(hitPt.x, hitPt.y, EB.COLORS.chiLight, 5);
            } else {
              this._spawnSparks(hitPt.x, hitPt.y, isFireWhip ? EB.COLORS.fireCore : EB.COLORS.waterLight, 5);
            }
          } else if (f.iFrames <= 0) {
            whip.hitFighters[f.index] = true;
            f.takeHit(whip.damage, kbDir * whip.knockback, -245, isFireWhip ? "fire" : "water");
            this.addRing(hitPt.x, hitPt.y, 36, isFireWhip ? EB.COLORS.fire : EB.COLORS.water, 3.2, 0.22);
            this._spawnSparks(hitPt.x, hitPt.y, isFireWhip ? EB.COLORS.fireCore : EB.COLORS.waterLight, 6);
            if (!isFireWhip) {
              const groundY = this.isPlatformer && this.getGroundBelow ? this.getGroundBelow(hitPt.x, f.y - 4) : W.FLOOR_Y;
              if (groundY <= W.HEIGHT) {
                this.spawnPuddle(hitPt.x, groundY, 44, "water", whip.owner);
              }
            }
          }
        }

        // 2. Real Elemental Chemistry along the entire clipped Whip arc! (snapshot count so melted ice isn't vaporized same tick)
        const pLen = this.particles.length;
        for (let pi = 0; pi < pLen; pi++) {
          const p = this.particles[pi];
          if (p.dead || p.type === "spark" || p.type === "steam") continue;
          if (!isFireWhip && p.type === "water") continue;
          if (isFireWhip && p.type === "fire") continue;
          const touchR = p.radius + 16;
          const touchRSq = touchR * touchR;
          let touched = null;
          for (let i = 2; i < pts.length; i += 2) {
            const dx = pts[i].x - p.x;
            const dy = pts[i].y - p.y;
            if (dx * dx + dy * dy <= touchRSq) {
              touched = pts[i];
              break;
            }
          }
          if (!touched) continue;

          if (isFireWhip) {
            if (p.type === "water") {
              p.dead = true;
              this._spawnSteamBurst(p.x, p.y, 3);
              this.stats.steam++;
              EB.audio.reactionSteam();
              this.addCallout(p.x, p.y - 24, "STEAM!", "#2c4c63", "#eef7fc");
            } else if (p.type === "ice") {
              this._meltIceToWater(p);
            } else if (p.type === "stone" && !whip.hitStones[p.id]) {
              whip.hitStones[p.id] = true;
              p.heat += 0.72;
              this._spawnSparks(p.x, p.y, EB.COLORS.fireCore, 5);
              if (p.heat >= 1.0) this._meltStoneToLava(p, whip.owner);
            }
          } else {
            if (p.type === "fire") {
              p.dead = true;
              this._spawnSteamBurst(p.x, p.y, 3);
              this.stats.steam++;
              EB.audio.reactionSteam();
              this.addCallout(p.x, p.y - 24, "STEAM!", "#2c4c63", "#eef7fc");
            } else if (p.type === "lava") {
              this._quenchLavaToStone(p);
            } else if (p.type === "stone" && !whip.hitStones[p.id]) {
              whip.hitStones[p.id] = true;
              if (p.heat > 0.15) {
                p.heat = Math.max(0, p.heat - 0.55);
                this._spawnSteamBurst(p.x, p.y, 1);
              }
              if (p.owner !== whip.owner) {
                p.vx += fx * 220;
                p.vy = Math.min(p.vy, -120);
                this._spawnSparks(p.x, p.y, EB.COLORS.waterLight, 4);
              }
            }
          }
        }

        // 3. Quench Lava puddles (Water Whip) OR Boil Water / Melt Ice puddles (Kenji Flame Whip)!
        for (const pd of this.puddles) {
          if (!pd.permanent && pd.age >= pd.maxAge) continue;
          for (let i = 4; i < pts.length; i += 2) {
            if (Math.abs(pts[i].x - pd.x) < pd.w * 0.5 + 16 && Math.abs(pts[i].y - pd.y) < 28) {
              if (!isFireWhip && pd.type === "lava") {
                this._quenchLavaPuddle(pd);
              } else if (isFireWhip && pd.type === "ice") {
                this._meltIcePuddle(pd);
              } else if (isFireWhip && pd.type === "water" && Math.random() < 0.35) {
                this._spawnSteamBurst(pts[i].x, pd.y - 12, 2);
                this.stats.steam++;
                EB.audio.reactionSteam();
                this.addCallout(pts[i].x, pd.y - 34, "STEAM!", "#2c4c63", "#eef7fc");
              }
              break;
            }
          }
        }
      }
    }

    spawnLightning(cfg) {
      const telegraph = cfg && cfg.telegraph != null ? cfg.telegraph : 0.06;
      const activeDur = cfg && cfg.activeDur != null ? cfg.activeDur : 0.16;
      const defaultDur = telegraph + activeDur + 0.08;
      const bolt = Object.assign(
        {
          id: nextId++,
          owner: -1,
          angle: 0,
          length: 485,
          damage: 13,
          knockback: 315,
          age: 0,
          duration: defaultDur,
          telegraph,
          activeEnd: telegraph + activeDur,
          points: [],
          branches: [],
          jitterTimer: 0,
          hitFighters: {},
          hitPillars: {},
          hitParticles: {},
          electrifiedPuddles: {},
          blockedByPillar: false,
          endX: 0,
          endY: 0,
        },
        cfg
      );
      if (bolt.duration < bolt.activeEnd + 0.04) {
        bolt.duration = bolt.activeEnd + 0.06;
      }
      this.lightnings.push(bolt);
      return bolt;
    }

    _stepLightnings(dt, fighters) {
      const lLen = this.lightnings.length;
      for (let li = 0; li < lLen; li++) {
        const bolt = this.lightnings[li];
        bolt.age += dt;
        bolt.jitterTimer -= dt;
        const ownerF = fighters[bolt.owner];
        if (!ownerF) {
          bolt.age = bolt.duration;
          continue;
        }

        const fx = Math.cos(bolt.angle);
        const fy = Math.sin(bolt.angle);
        const px = -fy;
        const py = fx;

        const sx = ownerF.x + fx * 26;
        const sy = ownerF.y - ownerF.height * 0.56 + fy * 12;

        // Compute max travel distance clipped by Arena bounds & Petra's Stone Walls!
        let maxLen = bolt.length;
        const rightWall = this.worldRight || W.WALL_RIGHT;
        if (fx > 1e-4) maxLen = Math.min(maxLen, (rightWall - sx) / fx);
        else if (fx < -1e-4) maxLen = Math.min(maxLen, (W.WALL_LEFT - sx) / fx);
        if (fy > 1e-4) maxLen = Math.min(maxLen, (W.FLOOR_Y - sy) / fy);
        else if (fy < -1e-4) maxLen = Math.min(maxLen, (W.CEIL_Y - sy) / fy);
        maxLen = Math.max(24, maxLen);

        let ex = sx + fx * maxLen;
        let ey = sy + fy * maxLen;
        let blockedPillar = null;
        let blockHit = null;
        let bestT = 1.01;
        bolt.blockedByPillar = false;

        for (const pl of this.pillars) {
          if (pl.dead || pl.h < 12) continue;
          const hit = this._intersectSegmentAABB(
            sx,
            sy,
            ex,
            ey,
            pl.x - pl.w * 0.5,
            pl.groundY - pl.h,
            pl.x + pl.w * 0.5,
            pl.groundY
          );
          if (hit && hit.t < bestT) {
            bestT = hit.t;
            blockedPillar = pl;
            blockHit = hit;
          }
        }
        if (this.isPlatformer) {
          for (const s of this.solids || []) {
            const hit = this._intersectSegmentAABB(sx, sy, ex, ey, s.x, s.y, s.x + s.w, s.y + s.h);
            if (hit && hit.t < bestT) {
              bestT = hit.t;
              blockedPillar = null;
              blockHit = hit;
            }
          }
          for (const iw of this.iceWalls || []) {
            if (iw.melted) continue;
            const hit = this._intersectSegmentAABB(sx, sy, ex, ey, iw.x, iw.y, iw.x + iw.w, iw.y + iw.h);
            if (hit && hit.t < bestT) {
              bestT = hit.t;
              blockedPillar = null;
              blockHit = hit;
            }
          }
        }
        if (blockHit) {
          ex = blockHit.x;
          ey = blockHit.y;
          maxLen = Math.hypot(ex - sx, ey - sy);
          if (blockedPillar) bolt.blockedByPillar = true;
        }

        bolt.startX = sx;
        bolt.startY = sy;
        bolt.endX = ex;
        bolt.endY = ey;

        // Rebuild jagged crackling lightning path periodically so it dances vividly!
        if (bolt.points.length < 3 || bolt.jitterTimer <= 0) {
          bolt.jitterTimer = 0.042;
          const segs = Math.max(5, Math.min(13, Math.round(maxLen / 38)));
          const pts = [{ x: sx, y: sy }];
          const branches = [];
          for (let i = 1; i < segs; i++) {
            const u = i / segs;
            const env = Math.sin(u * Math.PI);
            const jag = (Math.random() - 0.5) * 26 * env;
            const bx = sx + fx * maxLen * u + px * jag;
            const by = sy + fy * maxLen * u + py * jag;
            pts.push({ x: bx, y: by });

            if (i >= 2 && i <= segs - 2 && branches.length < 3 && Math.random() < 0.42) {
              const side = Math.random() < 0.5 ? 1 : -1;
              const bLen = 28 + Math.random() * 34;
              const bAng = bolt.angle + side * (0.42 + Math.random() * 0.35);
              const mx = bx + Math.cos(bAng) * bLen * 0.55;
              const my = by + Math.sin(bAng) * bLen * 0.55;
              branches.push([
                { x: bx, y: by },
                { x: mx + (Math.random() - 0.5) * 10, y: my + (Math.random() - 0.5) * 10 },
                { x: bx + Math.cos(bAng) * bLen, y: by + Math.sin(bAng) * bLen },
              ]);
            }
          }
          pts.push({ x: ex, y: ey });
          bolt.points = pts;
          bolt.branches = branches;
        }

        // Wait until telegraph crackle finishes before discharging full voltage!
        const activeEnd = bolt.activeEnd != null ? bolt.activeEnd : bolt.telegraph + 0.16;
        if (bolt.age < bolt.telegraph || bolt.age > activeEnd) continue;

        // 1. Stone Wall grounds the Lightning Bolt cleanly (superheating & chipping the rock!)
        if (blockedPillar && !bolt.hitPillars[blockedPillar.id]) {
          bolt.hitPillars[blockedPillar.id] = true;
          blockedPillar.hitFlash = 0.18;
          if (blockedPillar.owner !== bolt.owner) {
            blockedPillar.hp -= 12;
          }
          blockedPillar.heat = Math.min(1.0, blockedPillar.heat + 0.45);
          this.addRing(ex, ey, 38, EB.COLORS.lightning, 3.2, 0.22);
          this._spawnSparks(ex, ey, EB.COLORS.lightningCore, 7);
          EB.audio.shieldBlock();
          if (blockedPillar.heat >= 1.0) {
            this._crumblePillar(blockedPillar, true);
          }
        }

        // 2. Strike opponent fighter along the unblocked lightning path!
        const pts = bolt.points;
        for (const f of fighters) {
          if (this.noFriendlyFire || f.inBubble || f.index === bolt.owner || bolt.hitFighters[f.index]) continue;
          const fCx = f.x;
          const fCy = f.y - f.height * 0.5;
          const hitR = 26 + (f.shielding ? 15 : 0) + 12;
          let hitPt = null;
          for (let i = 1; i < pts.length; i++) {
            const dx = pts[i].x - fCx;
            const dy = pts[i].y - fCy;
            if (dx * dx + dy * dy <= hitR * hitR) {
              let sheltered = false;
              for (const pl of this.pillars) {
                if (pl.dead || pl.h < 12) continue;
                if (
                  this._intersectSegmentAABB(
                    sx,
                    sy,
                    fCx,
                    fCy,
                    pl.x - pl.w * 0.5,
                    pl.groundY - pl.h,
                    pl.x + pl.w * 0.5,
                    pl.groundY
                  )
                ) {
                  sheltered = true;
                  break;
                }
              }
              if (!sheltered) {
                hitPt = pts[i];
                break;
              }
            }
          }
          if (!hitPt) continue;

          const kbDir = fx >= 0 ? 1 : -1;
          // KENJI LIGHTNING REDIRECTION! Catching Nova's Lightning blasts a supercharged bolt straight back!
          if (f.redirectTimer > 0 && f.config.id === "fire") {
            bolt.hitFighters[f.index] = true;
            f.redirectTimer = 0;
            f.iFrames = Math.max(f.iFrames, 0.24);
            f.redirectIFrames = 0.24;
            bolt.endX = f.x;
            bolt.endY = f.y - f.height * 0.52;
            bolt.age = Math.max(bolt.age, activeEnd + 0.01);
            const retAng = Math.atan2(ownerF.y - ownerF.height * 0.54 - (f.y - f.height * 0.56), ownerF.x - f.x);
            f.facing = ownerF.x >= f.x ? 1 : -1;
            f.castAnim = 0.3;
            f.chi = Math.min(EB.FIGHTER_TUNING.CHI_MAX, f.chi + 18);
            this.stats.deflect++;
            if (EB.audio.fireRedirect) EB.audio.fireRedirect();
            this.addRing(f.x, f.y - 30, 62, EB.COLORS.lightningCore, 4.2, 0.32);
            this.addRing(f.x, f.y - 30, 44, EB.COLORS.fireCore, 3.2, 0.26);
            this.addCallout(f.x, f.y - 80, "LIGHTNING REDIRECT!", "#0d3b66", "#ffe99e");
            this.spawnLightning({
              owner: f.index,
              angle: retAng,
              length: 560,
              damage: 18,
              knockback: 380,
              telegraph: 0.04,
              redirected: true,
            });
            continue;
          }
          if (f.shielding) {
            bolt.hitFighters[f.index] = true;
            f.blockHit(0.45, kbDir * bolt.knockback);
            const sElem = f.getActiveElement();
            if (sElem === "fan") {
              f.parryBoostTimer = EB.FIGHTER_TUNING.PARRY_BOOST_DURATION;
              f.riposteTimer = EB.FIGHTER_TUNING.RIPOSTE_DURATION;
              this.addRing(hitPt.x, hitPt.y, 40, EB.COLORS.fanGold, 3.2, 0.24);
              this._spawnSparks(hitPt.x, hitPt.y, EB.COLORS.lightningCore, 6);
              this.addCallout(f.x, f.y - 66, "JADE PARRY!", "#1c5234", "#fff4c2");
            } else if (sElem === "chi") {
              const flipDir = f.lastMoveDir !== 0 ? f.lastMoveDir : kbDir;
              f.vx = flipDir * 285;
              f.vy = Math.min(f.vy, -210);
              f.onGround = false;
              f.flipAnim = 0.26;
              f.flipDur = 0.26;
              f.flipDir = flipDir;
              f.lastFlipWasDirectional = f.lastMoveDir !== 0;
              if (f.lastFlipWasDirectional) {
                this.addCallout(f.x, f.y - 72, "ACROBAT FLIP!", "#ffffff", "#de5d87");
              }
              this._spawnSparks(hitPt.x, hitPt.y, EB.COLORS.lightning, 6);
            } else {
              this.addRing(hitPt.x, hitPt.y, 38, EB.COLORS.lightning, 3, 0.24);
              this._spawnSparks(hitPt.x, hitPt.y, EB.COLORS.lightningCore, 6);
            }
          } else if (f.iFrames <= 0) {
            bolt.hitFighters[f.index] = true;
            f.takeHit(bolt.damage, kbDir * bolt.knockback, -240, "lightning");
            this.addRing(hitPt.x, hitPt.y, 42, EB.COLORS.lightning, 3.8, 0.24);
            this._spawnSparks(hitPt.x, hitPt.y, EB.COLORS.lightningCore, 8);
          }
        }

        // 3. Elemental Chemistry: Ice melts, Stones superheat, Water puddles electrify ("ZAP!")!
        const pLen = this.particles.length;
        for (let pi = 0; pi < pLen; pi++) {
          const p = this.particles[pi];
          if (p.dead || bolt.hitParticles[p.id]) continue;
          if (p.type !== "ice" && p.type !== "stone" && p.type !== "water") continue;
          const touchRSq = (p.radius + 16) * (p.radius + 16);
          let hit = false;
          for (let i = 1; i < pts.length; i++) {
            const dx = pts[i].x - p.x;
            const dy = pts[i].y - p.y;
            if (dx * dx + dy * dy <= touchRSq) {
              hit = true;
              break;
            }
          }
          if (!hit) continue;
          bolt.hitParticles[p.id] = true;
          if (p.type === "ice") {
            this._meltIceToWater(p);
          } else if (p.type === "stone") {
            p.heat += 0.5;
            this._spawnSparks(p.x, p.y, EB.COLORS.lightningCore, 4);
            if (p.heat >= 1.0) this._meltStoneToLava(p, bolt.owner);
          } else if (p.type === "water") {
            p.dead = true;
            this._spawnSteamBurst(p.x, p.y, 1);
            this._spawnSparks(p.x, p.y, EB.COLORS.lightning, 4);
          }
        }

        for (let pi = 0; pi < this.puddles.length; pi++) {
          const pd = this.puddles[pi];
          if (!pd.permanent && pd.age >= pd.maxAge) continue;
          const pdKey = pd.id != null ? pd.id : pi;
          if (pd.type !== "water" || bolt.electrifiedPuddles[pdKey]) continue;
          let nearWater = false;
          for (let i = 1; i < pts.length; i++) {
            if (Math.abs(pts[i].x - pd.x) < pd.w * 0.5 + 16 && Math.abs(pts[i].y - pd.y) < 58) {
              nearWater = true;
              break;
            }
          }
          if (!nearWater) continue;
          bolt.electrifiedPuddles[pdKey] = true;
          this._spawnSparks(pd.x, pd.y - 6, EB.COLORS.lightningCore, 6);
          this.addCallout(pd.x, pd.y - 34, "ZAP!", "#0d3b66", "#d8f6ff");
          // Shock any opponent standing in the electrified water pool/puddle!
          for (const f of fighters) {
            if (this.noFriendlyFire || f.inBubble || f.index === bolt.owner || bolt.hitFighters[f.index]) continue;
            if (Math.abs(f.x - pd.x) < pd.w * 0.5 + 14 && Math.abs(f.y - pd.y) < 26) {
              if (f.shielding) {
                bolt.hitFighters[f.index] = true;
                f.blockHit(0.28, (f.x >= ownerF.x ? 1 : -1) * 190);
              } else if (f.iFrames <= 0) {
                bolt.hitFighters[f.index] = true;
                f.takeHit(8, (f.x >= ownerF.x ? 1 : -1) * 190, -210, "lightning");
                this.addRing(f.x, f.y - 24, 38, EB.COLORS.lightning, 3.2, 0.24);
              }
            }
          }
        }
      }
    }

    _stepRisingRocks(dt, fighters) {
      for (const rr of this.risingRocks) {
        if (rr.dead) continue;
        rr.age += dt;
        const ownerF = fighters[rr.owner];
        const oppF = this.noFriendlyFire ? null : fighters[1 - rr.owner];
        if (!ownerF) {
          rr.dead = true;
          continue;
        }

        // If Petra gets knocked back mid-rise (without Stone-Armor Poise!), drop the rock naturally!
        if (ownerF.hitstun > 0 && (ownerF.stonePoiseTimer || 0) <= 0 && !rr.erupting) {
          rr.dead = true;
          this.spawnParticle({
            type: "stone",
            owner: -1,
            x: rr.x,
            y: Math.min(rr.surfaceY - rr.radius, rr.y),
            vx: (Math.random() - 0.5) * 90,
            vy: -80,
            radius: rr.radius * 0.85,
            mass: rr.charged ? 3.8 : 2.4,
            damage: 5,
            shatterable: false,
            shapeSeed: rr.shapeSeed,
            maxAge: 3.5,
          });
          continue;
        }

        // SEISMIC SENSE UPHEAVAL ROCK: vibrates under the opponent's ground fissure, then erupts straight up!
        if (rr.erupting) {
          rr.x = rr.groundX;
          const u = Math.min(1, rr.age / rr.duration);
          rr.y = rr.startY - u * (rr.radius * 0.6);
          if (Math.random() < dt * 32) {
            this.spawnParticle({
              type: "spark",
              x: rr.groundX + (Math.random() - 0.5) * 34,
              y: rr.surfaceY - 3,
              vx: (Math.random() - 0.5) * 95,
              vy: -95 - Math.random() * 135,
              radius: 2.8 + Math.random() * 2.4,
              color: "#d8e8c8",
              gravityScale: 0.7,
              maxAge: 0.3,
            });
          }
          if (rr.age >= rr.duration) {
            rr.dead = true;
            EB.audio.castEarth(false);
            this.addRing(rr.groundX, rr.surfaceY - 6, 54, EB.COLORS.earthMoss, 3.6, 0.28);
            this._spawnSparks(rr.groundX, rr.surfaceY - 8, EB.COLORS.earthLight, 7);
            // Launch any enemy still standing on the fissure!
            for (const f of fighters) {
              if (!f || this.noFriendlyFire || f.inBubble || f.index === rr.owner) continue;
              if (Math.abs(f.x - rr.groundX) <= 44 && Math.abs(f.y - rr.surfaceY) <= 48) {
                const kbDir = f.x >= ownerF.x ? 1 : -1;
                if (f.shielding) {
                  f.blockHit(0.28, kbDir * 260);
                } else if (f.iFrames <= 0) {
                  f.takeHit(11.5, kbDir * 240, -370, "stone");
                  this.addCallout(f.x, f.y - 74, "SEISMIC POP!", "#2c4228", "#e2f0d8");
                }
              }
            }
            // Also leaves a real physical boulder popping upward that Petra can kick next!
            this.spawnParticle({
              type: "stone",
              owner: rr.owner,
              x: rr.groundX,
              y: rr.surfaceY - rr.radius - 4,
              vx: (ownerF.facing || 1) * 75,
              vy: -390,
              radius: rr.radius,
              mass: 3.0,
              damage: 11,
              knockback: 290,
              shapeSeed: rr.shapeSeed,
              maxAge: 5.8,
            });
          }
          continue;
        }

        // Keep rock visually anchored right above its ground fissure (with tiny follow toward Petra's foot)
        const footAnchorX = ownerF.x + rr.dir * 42;
        const deltaX = Math.max(-20, Math.min(20, footAnchorX - rr.groundX));
        rr.x = rr.groundX + deltaX * Math.min(1, rr.age / rr.duration);

        // Smooth brisk rise straight out of the earth to Petra's kick height!
        const kickY = Math.min(rr.surfaceY - rr.radius - 6, ownerF.y - rr.targetOffsetY);
        const u = Math.min(1, rr.age / rr.duration);
        const ease = 1 - Math.pow(1 - u, 2.5);
        rr.y = rr.startY + (kickY - rr.startY) * ease;

        // Rising dust & pebble crumbs trailing from the ground crack
        if (Math.random() < dt * 26) {
          this.spawnParticle({
            type: "spark",
            x: rr.groundX + (Math.random() - 0.5) * rr.radius * 1.4,
            y: rr.surfaceY - 4,
            vx: (Math.random() - 0.5) * 85,
            vy: -85 - Math.random() * 120,
            radius: 2.8 + Math.random() * 2.2,
            color: EB.COLORS.earthLight,
            gravityScale: 0.7,
            maxAge: 0.3,
          });
        }

        // Rock reaches kick height -> PETRA KICKS IT FORWARD!
        if (rr.age >= rr.duration) {
          rr.dead = true;
          const kickDir = rr.autoAim && oppF ? (oppF.x >= ownerF.x ? 1 : -1) : rr.dir;
          ownerF.facing = kickDir;
          ownerF.kickAnim = 0.25;
          ownerF.kickDir = kickDir;
          ownerF.castAnim = 0.24;
          ownerF.scaleX = 1.22;
          ownerF.scaleY = 0.86;

          const speed = rr.charged ? 595 : 635;
          const arc = ownerF._computeBallisticVelocity(rr.x, rr.y, oppF, speed, 1.0, rr.autoAim);
          EB.audio.castEarth(rr.charged);

          this.spawnParticle({
            type: "stone",
            owner: rr.owner,
            x: rr.x,
            y: rr.y,
            vx: arc.vx,
            vy: arc.vy,
            radius: rr.radius,
            mass: rr.charged ? 5.2 : 3.2,
            damage: rr.charged ? 18.5 : 13,
            knockback: rr.charged ? 370 : 310,
            shatterable: rr.charged,
            charged: rr.charged,
            shapeSeed: rr.shapeSeed,
            heat: rr.heat,
            maxAge: rr.charged ? 7.5 : 6.5,
          });

          this.addRing(rr.x, rr.y, rr.charged ? 48 : 34, EB.COLORS.earthMoss, rr.charged ? 4 : 3, 0.24);
          this._spawnSparks(rr.x - kickDir * rr.radius * 0.6, rr.y + 4, EB.COLORS.earthLight, rr.charged ? 6 : 4);
        }
      }
    }

    spawnStuckBlade(x, y, rotation, pillarRef = null, isPin = false, owner = -1, isFloor = false) {
      if (this.stuckBlades.length >= 18) this.stuckBlades.shift();
      this.stuckBlades.push({
        id: nextId++,
        x,
        y,
        rotation,
        pillarRef: pillarRef || null,
        pillarOffX: pillarRef ? x - pillarRef.x : 0,
        pillarOffY: pillarRef ? y - pillarRef.groundY : 0,
        isPin: !!isPin,
        owner,
        isFloor: !!isFloor,
        age: 0,
        maxAge: 4.2,
      });
    }

    spawnSlash(cfg) {
      const slash = {
        id: nextId++,
        owner: cfg.owner,
        kind: cfg.kind || "fan_slash",
        comboStep: cfg.comboStep || 0,
        riposte: !!cfg.riposte,
        cleave: !!cfg.cleave,
        heavy: !!cfg.heavy,
        angle: cfg.angle || 0,
        reach: cfg.reach || 105,
        arcHalf: cfg.arcHalf || 0.92,
        damage: cfg.damage || 10,
        knockback: cfg.knockback || 280,
        kbY: cfg.kbY != null ? cfg.kbY : -230,
        deflects: !!cfg.deflects,
        cutsFire: !!cfg.cutsFire,
        chiBlockDur: cfg.chiBlockDur || 0,
        pillarDamage: cfg.pillarDamage || 8,
        age: 0,
        duration: cfg.duration || 0.22,
        hitFighters: {},
        hitPillars: {},
        hitParticles: {},
        x: cfg.x || 0,
        y: cfg.y || 0,
      };
      this.slashes.push(slash);
      return slash;
    }

    hasActiveBoomerang(ownerIdx) {
      return this.particles.some(
        (p) => !p.dead && p.type === "boomerang" && (p.originOwner === ownerIdx || (p.originOwner == null && p.owner === ownerIdx))
      );
    }

    _stepBoomerangMotion(p, dt, fighters) {
      const isDeflected = p.originOwner != null && p.owner !== p.originOwner;
      if (!p.returning) {
        // Gentle deceleration so Boomerang travels ~350px smoothly before curving cleanly back!
        const decel = Math.pow(0.977, dt * 60);
        p.vx *= decel;
        p.vy *= decel;
        if (p.age >= (p.returnTime || 0.58)) {
          p.returning = true;
          p.hitMap = {}; // Can clip opponents on the return arc from behind!
          if (isDeflected) {
            p.owner = p.originOwner;
            p.scoredHit = false;
          }
        }
      }
      const homeIdx = p.originOwner != null ? p.originOwner : p.owner;
      const ownerF = fighters[homeIdx];
      if (p.returning && ownerF) {
        if (p.originOwner != null && p.owner !== p.originOwner) {
          p.owner = p.originOwner;
          p.scoredHit = false;
        }
        const tx = ownerF.x;
        const ty = ownerF.y - ownerF.height * 0.52;
        const dx = tx - p.x;
        const dy = ty - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        // Catch smoothly on return!
        if (p.age > 0.24 && dist < 44) {
          p.dead = true;
          p.caught = true;
          ownerF.chi = Math.min(EB.FIGHTER_TUNING.CHI_MAX, ownerF.chi + EB.FIGHTER_TUNING.BOOMERANG_CATCH_CHI);
          ownerF.shieldEnergy = Math.min(EB.FIGHTER_TUNING.SHIELD_MAX_ENERGY, ownerF.shieldEnergy + 0.4);
          ownerF.bendCooldown = 0;
          if (p.scoredHit && ownerF.config.id === "boomerang") {
            ownerF.cleaveBuffTimer = EB.FIGHTER_TUNING.CLEAVE_BUFF_DURATION;
            this.addCallout(tx, ty - 42, "CLEAVE READY!", "#e6f0ff", "#3b4668");
          }
          this.addRing(tx, ty, 32, EB.COLORS.boomerang, 3, 0.22);
          this._spawnSparks(tx, ty, EB.COLORS.steel, 5);
          if (EB.audio.boomerangCatch) EB.audio.boomerangCatch();
          return;
        }
        const targetSpd = p.recalled ? 850 : 660;
        const desiredVx = (dx / dist) * targetSpd;
        const desiredVy = (dy / dist) * targetSpd;
        const steer = Math.min(1, dt * (p.recalled ? 12.5 : 8.5));
        p.vx += (desiredVx - p.vx) * steer;
        p.vy += (desiredVy - p.vy) * steer;
      }
    }

    _applyFanGust(fanP, dt) {
      const gustRadius = 64;
      const spd = Math.hypot(fanP.vx, fanP.vy) || 500;
      const nx = fanP.vx / spd;
      const ny = fanP.vy / spd;
      for (const other of this.particles) {
        if (other.dead || other.id === fanP.id || other.type === "spark" || other.type === "fan_blade" || other.type === "cyclone") continue;
        const dist = Math.hypot(other.x - fanP.x, other.y - fanP.y);
        if (dist > gustRadius + other.radius) continue;
        if (other.owner !== fanP.owner && other.owner !== -1 && !(this.noFriendlyFire && other.owner >= 0)) {
          if (other.type === "stone" && other.charged) {
            other.vx *= 0.6;
            continue;
          }
          const push = 480 / Math.max(0.6, Math.sqrt(other.mass));
          this._deflectProjectile(other, fanP.owner, nx * push, ny * push - 70);
          this.stats.deflect++;
        } else if (other.type === "stone" || other.type === "fire" || other.type === "steam") {
          other.vx += nx * 380 * dt;
          other.vy += (ny * 260 - 110) * dt;
        }
      }
    }

    _stepSlashes(dt, fighters) {
      for (const s of this.slashes) {
        s.age += dt;
        const ownerF = fighters[s.owner];
        if (!ownerF) continue;
        s.x = ownerF.x;
        s.y = ownerF.y - ownerF.height * 0.52;

        const t = Math.min(1, s.age / s.duration);
        if (t < 0.08 || t > 0.86) continue;

        const fx = Math.cos(s.angle);
        const fy = Math.sin(s.angle);
        const kbDir = fx >= 0 ? 1 : -1;

        const inCone = (px, py, extraR) => {
          const dx = px - s.x;
          const dy = py - s.y;
          const dist = Math.hypot(dx, dy);
          if (dist > s.reach + extraR) return false;
          if (dist < 28) return true;
          let diff = Math.atan2(dy, dx) - s.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          return Math.abs(diff) <= s.arcHalf;
        };

        // 1. Chip Stone Walls in front of the slash
        for (const pl of this.pillars) {
          if (pl.dead || pl.h < 12 || s.hitPillars[pl.id]) continue;
          const cx = Math.max(pl.x - pl.w * 0.5, Math.min(s.x, pl.x + pl.w * 0.5));
          const cy = Math.max(pl.groundY - pl.h, Math.min(s.y, pl.groundY));
          if (inCone(cx, cy, 14)) {
            s.hitPillars[pl.id] = true;
            if (pl.owner !== s.owner) {
              pl.hp -= s.pillarDamage;
              if (s.kind === "fire_dagger") pl.heat = Math.min(1, pl.heat + 0.42);
              pl.hitFlash = 0.14;
            }
            const sparkCol =
              s.kind === "meteor_sword"
                ? EB.COLORS.meteorGlow
                : s.kind === "fire_dagger"
                  ? EB.COLORS.fireCore
                  : EB.COLORS.fanGold;
            this._spawnSparks(cx, cy, sparkCol, 5);
            if (EB.audio.bladeClink) EB.audio.bladeClink();
          }
        }

        // 1b. Fire Dagger slash melts nearby ice puddles & heats loose stones in cone!
        if (s.kind === "fire_dagger") {
          for (const pd of this.puddles) {
            if (!pd.permanent && pd.age >= pd.maxAge) continue;
            if (pd.type === "ice" && inCone(pd.x, pd.y, pd.w * 0.5)) {
              this._meltIcePuddle(pd);
            }
          }
          for (const p of this.particles) {
            if (p.dead || p.type !== "stone" || s.hitParticles[p.id]) continue;
            if (inCone(p.x, p.y, p.radius)) {
              s.hitParticles[p.id] = true;
              p.heat += 0.55;
              this._spawnSparks(p.x, p.y, EB.COLORS.fireCore, 4);
              if (p.heat >= 1.0) this._meltStoneToLava(p, s.owner);
            }
          }
        }

        // 2. Deflect or slice enemy projectiles inside the arc!
        if (s.deflects || s.cutsFire) {
          for (const p of this.particles) {
            if (p.dead || p.owner === s.owner || p.type === "spark" || p.type === "steam" || p.type === "cyclone") continue;
            if (this.noFriendlyFire && p.owner >= 0) continue;
            if (s.hitParticles[p.id]) continue;
            if (!inCone(p.x, p.y, p.radius)) continue;
            s.hitParticles[p.id] = true;
            if (s.deflects) {
              if (p.type === "stone" && p.charged) {
                p.vx *= 0.45;
                p.vy = Math.min(p.vy, -110);
                this._spawnSparks(p.x, p.y, EB.COLORS.fanGold, 5);
                if (EB.audio.bladeClink) EB.audio.bladeClink();
                continue;
              }
              const boost = 540 / Math.max(0.6, Math.sqrt(p.mass));
              this._deflectProjectile(p, s.owner, fx * boost, fy * boost - 90);
              this.stats.deflect++;
              this._spawnSparks(p.x, p.y, EB.COLORS.fanGold, 5);
              if (EB.audio.bladeClink) EB.audio.bladeClink();
              this.addCallout(p.x, p.y - 24, "DEFLECT!", "#1c5234", "#dff7e7");
            } else if (s.cutsFire && (p.type === "fire" || p.type === "water" || p.type === "ice" || p.type === "dagger")) {
              p.dead = true;
              this._spawnSparks(p.x, p.y, EB.COLORS.meteorGlow, 6);
              if (EB.audio.bladeClink) EB.audio.bladeClink();
            }
          }
        }

        // 3. Hit opponent fighter (respecting Petra's Stone Wall shelter!)
        for (const f of fighters) {
          if (this.noFriendlyFire || f.inBubble || f.index === s.owner || s.hitFighters[f.index]) continue;
          const fCx = f.x;
          const fCy = f.y - f.height * 0.5;
          const extraR = 24 + (f.shielding ? 12 : 0);
          if (!inCone(fCx, fCy, extraR)) continue;

          let sheltered = false;
          for (const pl of this.pillars) {
            if (pl.dead || pl.h < 12) continue;
            if (
              this._intersectSegmentAABB(
                s.x,
                s.y,
                fCx,
                fCy,
                pl.x - pl.w * 0.5,
                pl.groundY - pl.h,
                pl.x + pl.w * 0.5,
                pl.groundY
              )
            ) {
              sheltered = true;
              break;
            }
          }
          if (sheltered) continue;

          if (f.shielding) {
            s.hitFighters[f.index] = true;
            f.blockHit(0.24, kbDir * s.knockback);
            if (f.getActiveElement() === "fan") {
              // Satsuki's Martial Judo Throw: flips melee attackers cleanly over her shoulder behind her!
              f.parryBoostTimer = EB.FIGHTER_TUNING.PARRY_BOOST_DURATION;
              f.riposteTimer = EB.FIGHTER_TUNING.RIPOSTE_DURATION;
              f.chi = Math.min(EB.FIGHTER_TUNING.CHI_MAX, f.chi + 6);
              this.stats.deflect++;
              const throwDir = kbDir;
              const rightBound = this.worldRight || W.WALL_RIGHT;
              let destX = Math.max(W.WALL_LEFT + ownerF.radius + 6, Math.min(rightBound - ownerF.radius - 6, f.x + throwDir * 56));
              for (const pl of this.pillars) {
                if (pl.dead || pl.h < 12) continue;
                if (ownerF.y > pl.groundY - pl.h && ownerF.y - ownerF.height < pl.groundY) {
                  const left = pl.x - pl.w * 0.5 - ownerF.radius - 2;
                  const right = pl.x + pl.w * 0.5 + ownerF.radius + 2;
                  if (destX > left && destX < right) {
                    destX = throwDir > 0 ? Math.min(destX, left) : Math.max(destX, right);
                  }
                }
              }
              if (ownerF.iFrames <= 0) {
                ownerF.x = destX;
                ownerF.y = Math.min(ownerF.y, f.y - 12);
                ownerF.takeHit(6, throwDir * 440, -315, "fan_slash");
                ownerF.hitstun = 0.28;
                ownerF.flipAnim = 0.34;
                ownerF.flipDur = 0.34;
                ownerF.flipDir = throwDir;
              }
              if (EB.audio.judoThrow) EB.audio.judoThrow();
              this.addRing(f.x, f.y - 30, 52, EB.COLORS.fanGold, 3.6, 0.28);
              this.addCallout(f.x, f.y - 72, "JUDO THROW!", "#1c5234", "#fff4c2");
            } else if (f.getActiveElement() === "chi") {
              const flipDir = f.lastMoveDir !== 0 ? f.lastMoveDir : kbDir;
              f.vx = flipDir * 285;
              f.vy = Math.min(f.vy, -210);
              f.onGround = false;
              f.flipAnim = 0.26;
              f.flipDur = 0.26;
              f.flipDir = flipDir;
              f.lastFlipWasDirectional = f.lastMoveDir !== 0;
              if (f.lastFlipWasDirectional) {
                this.addCallout(f.x, f.y - 72, "ACROBAT FLIP!", "#ffffff", "#de5d87");
              }
            }
            this._spawnSparks(fCx, fCy, f.config.color, 5);
          } else if (f.iFrames <= 0) {
            s.hitFighters[f.index] = true;
            f.takeHit(s.damage, kbDir * s.knockback, s.kbY, s.kind);
            const ringCol =
              s.kind === "meteor_sword"
                ? EB.COLORS.meteorGlow
                : s.kind === "fire_dagger"
                  ? EB.COLORS.fireCore
                  : s.kind === "chi_strike" || s.kind === "chi_flurry"
                    ? EB.COLORS.chi
                    : EB.COLORS.fanGold;
            this.addRing(fCx, fCy, 38, ringCol, 3.2, 0.24);
            this._spawnSparks(fCx, fCy, ringCol, 6);

            // Juno's Escalating Chi Block (CHI SEALED! -> LIMB LOCK!)
            if (s.chiBlockDur > 0 && f.applyChiBlock) {
              const res = f.applyChiBlock(s.chiBlockDur);
              if (res === "limb_lock") {
                if (EB.audio.limbLock) EB.audio.limbLock();
                this.addRing(fCx, fCy, 62, EB.COLORS.chi, 4.2, 0.38);
                this.addCallout(fCx, f.y - 76, "LIMB LOCK!", "#ffffff", "#a82452");
              } else {
                if (EB.audio.chiBlock) EB.audio.chiBlock();
                this.addRing(fCx, fCy, 52, EB.COLORS.chiLight, 3.6, 0.34);
                this.addCallout(fCx, f.y - 72, "CHI SEALED!", "#ffffff", "#de5d87");
              }
            }
          }
        }
      }
    }
  }

  EB.PhysicsWorld = PhysicsWorld;
})();
