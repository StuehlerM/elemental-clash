/* Elemental Clash — Tunable AI Opponent */
(function () {
  const EB = (window.ElementalClash = window.ElementalClash || {});
  const W = EB.WORLD;

  class AIController {
    constructor(levelConfig) {
      this.level = levelConfig || EB.AI_LEVELS[0];
      this.thinkTimer = 0.25;
      this.moveIntent = 0;
      this.shieldTimer = 0;
      this.holdingBend = false;
      this.chargeTarget = 0;
      this.bendHoldTimer = 0;
      this.attackWait = 0.6;
      this.jumpCooldown = 0;
      this.meditateHold = 0;
      this.flyTargetY = 310;
      this.lightningTap = false;
    }

    setLevel(levelConfig) {
      this.level = levelConfig;
    }

    reset() {
      this.thinkTimer = 0.35;
      this.moveIntent = 0;
      this.shieldTimer = 0;
      this.holdingBend = false;
      this.bendHoldTimer = 0;
      this.attackWait = 0.65;
      this.jumpCooldown = 0;
      this.meditateHold = 0;
      this.flyTargetY = 310;
      this.lightningTap = false;
    }

    computeInput(dt, self, opponent, world, isSandbox) {
      this.thinkTimer -= dt;
      this.attackWait -= dt;
      if (this.jumpCooldown > 0) this.jumpCooldown -= dt;
      if (this.shieldTimer > 0) this.shieldTimer -= dt;
      if (this.meditateHold > 0) this.meditateHold -= dt;

      let pressUp = false;
      this.lightningTap = false;
      const inTrance = self.isSkyTrance && self.isSkyTrance();
      if (inTrance || !self.onGround) {
        this.meditateHold = 0;
      }

      // Active bend holding (tap or charged super)
      if (this.holdingBend) {
        this.bendHoldTimer += dt;
        if (this.bendHoldTimer >= this.chargeTarget) {
          this.holdingBend = false;
          this.bendHoldTimer = 0;
        }
      }

      // Immediate safety reflex: jump out of lava puddles & over floor caltrops!
      for (const pd of world.puddles) {
        if (pd.type === "lava" && Math.abs(self.x - pd.x) < pd.w * 0.5 + 24 && Math.abs(self.y - pd.y) < 28) {
          if (this.jumpCooldown <= 0) {
            pressUp = true;
            this.jumpCooldown = 0.45;
          }
          this.moveIntent = self.x < pd.x ? -1 : 1;
        }
      }
      for (const sb of world.stuckBlades || []) {
        if (!sb.isFloor || sb.owner === self.index || self.airScooterActive) continue;
        const sdx = sb.x - self.x;
        const approaching = (sdx > 0 && this.moveIntent > 0) || (sdx < 0 && this.moveIntent < 0) || Math.abs(sdx) < 28;
        if (approaching && Math.abs(sdx) < 52 && Math.abs(self.y - sb.y) < 26) {
          if (this.jumpCooldown <= 0 && self.onGround) {
            pressUp = true;
            this.jumpCooldown = 0.45;
          }
          break;
        }
      }

      if (this.thinkTimer <= 0) {
        this.thinkTimer = this.level.thinkInterval * (0.8 + Math.random() * 0.4);
        const dx = opponent.x - self.x;
        const dist = Math.abs(dx);
        const dirToOpp = dx >= 0 ? 1 : -1;

        // 1. Check incoming dangerous projectiles & enemy Water Whips!
        let threat = null;
        let threatDist = 9999;
        for (const p of world.particles) {
          if (p.dead || p.owner === self.index || p.type === "steam" || p.type === "spark") continue;
          const px = p.x - self.x;
          const py = p.y - (self.y - 28);
          const d = Math.hypot(px, py);
          const approaching = (px > 0 && p.vx < -40) || (px < 0 && p.vx > 40);
          if (approaching && d < 230 && d < threatDist) {
            threat = p;
            threatDist = d;
          }
        }
        const toSelfX = self.x - opponent.x;
        const toSelfY = self.y - opponent.y;
        const oppDist = Math.hypot(toSelfX, toSelfY);
        for (const w of world.whips) {
          if (w.owner === self.index) continue;
          const aimedAtSelf = Math.cos(w.angle) * toSelfX + Math.sin(w.angle) * toSelfY > -20;
          if (aimedAtSelf && Math.abs(toSelfY) < 120 && oppDist < w.length + 30 && oppDist < threatDist) {
            threat = w;
            threatDist = oppDist;
          }
        }
        for (const s of world.slashes || []) {
          if (s.owner === self.index) continue;
          const sx = self.x - (s.x != null ? s.x : opponent.x);
          const sy = self.y - 28 - (s.y != null ? s.y : opponent.y - 28);
          const sd = Math.hypot(sx, sy);
          const aimedAtSelf = Math.cos(s.angle) * sx + Math.sin(s.angle) * sy > -24 || sd < 55;
          if (aimedAtSelf && Math.abs(sy) < 100 && sd < s.reach + 36 && sd < threatDist) {
            threat = s;
            threatDist = sd;
          }
        }
        for (const l of world.lightnings || []) {
          if (l.owner === self.index) continue;
          const aimedAtSelf = Math.cos(l.angle) * toSelfX + Math.sin(l.angle) * toSelfY > -10;
          if (aimedAtSelf && Math.abs(toSelfY) < 150 && oppDist < l.length + 20 && oppDist < threatDist) {
            threat = l;
            threatDist = oppDist;
          }
        }
        for (const pl of world.pillars) {
          if (pl.dead || !pl.sliding || pl.pushOwner === self.index) continue;
          const px = pl.x - self.x;
          const py = pl.groundY - pl.h * 0.5 - (self.y - 28);
          const d = Math.hypot(px, py);
          const approaching = (px > 0 && pl.vx < -40) || (px < 0 && pl.vx > 40);
          if (approaching && d < 260 && d < threatDist) {
            threat = pl;
            threatDist = d;
          }
        }

        if (threat && Math.random() < this.level.dodgeChance) {
          this.meditateHold = 0;
          const isKenji = self.config.id === "fire";
          const isNova = self.config.id === "bluefire";
          if (isKenji && (self.lightningCooldown || 0) <= 0 && self.chi >= EB.FIGHTER_TUNING.KENJI_SWEEP_CHI_COST && Math.random() < 0.52) {
            // AI Kenji uses Flame Sweep & Redirect stance to catch incoming lightning or shots!
            this.lightningTap = true;
          } else if (!isKenji && !isNova && self.shieldEnergy > 0.45 && Math.random() < 0.62) {
            this.shieldTimer = 0.38;
          } else if (this.jumpCooldown <= 0) {
            pressUp = true;
            this.jumpCooldown = isKenji || isNova ? 0.36 : 0.55;
          }
        } else if (
          !threat &&
          self.config.id === "air" &&
          self.onGround &&
          !inTrance &&
          this.meditateHold <= 0 &&
          dist > 340 &&
          this.level.dodgeChance >= 0.45 &&
          Math.random() < 0.08
        ) {
          // Playful occasional meditation into Sky Trance when safely spaced!
          this.meditateHold = 1.5;
        } else if (
          !threat &&
          self.config.id === "water" &&
          self.onGround &&
          self.inWater &&
          self.hp < self.maxHp * 0.78 &&
          dist > 280 &&
          Math.random() < 0.22
        ) {
          // AI Maren channels Healing Waters briefly when safely standing in a pool!
          this.shieldTimer = 0.9;
        } else if (
          self.config.id === "earth" &&
          !self.onGround &&
          self.vy > 0 &&
          dist < 130 &&
          opponent.y > self.y + 40 &&
          Math.random() < 0.35
        ) {
          // AI Petra uses Aerial Seismic Slam when falling over an opponent!
          this.lightningTap = true;
        } else if (
          self.config.id === "boomerang" &&
          world.hasActiveBoomerang &&
          world.hasActiveBoomerang(self.index) &&
          Math.random() < 0.25
        ) {
          // AI Torin occasionally whistle-recalls his boomerang!
          this.lightningTap = true;
        }

        if (inTrance) {
          this.flyTargetY = 230 + Math.random() * 190;
        }

        // 2. Choose comfortable spacing tailored to each fighter's combat style (nobody hugs walls)
        const id = self.config.id;
        const isMelee = id === "chi" || id === "fan" || id === "boomerang";
        const pref =
          id === "chi"
            ? 110
            : id === "fan"
              ? 135
              : id === "boomerang"
                ? 145
                : id === "fire"
                  ? Math.min(this.level.preferredDist, 205)
                  : id === "water"
                    ? Math.min(this.level.preferredDist, 220)
                    : id === "dagger"
                      ? Math.max(this.level.preferredDist, 320)
                      : this.level.preferredDist;
        const farBand = isMelee ? 40 : 90;
        const closeBand = isMelee ? 60 : 105;
        if (self.x < W.WALL_LEFT + 115) {
          this.moveIntent = 1;
        } else if (self.x > W.WALL_RIGHT - 115) {
          this.moveIntent = -1;
        } else if (dist > pref + farBand) {
          this.moveIntent = dirToOpp;
        } else if (dist < pref - closeBand) {
          this.moveIntent = -dirToOpp;
        } else if (Math.random() < 0.35) {
          this.moveIntent = Math.random() < 0.5 ? -1 : 1;
        } else if (Math.random() < 0.3) {
          this.moveIntent = 0;
        }

        // Occasional playful platform hop (Nova hops a little more erratically!)
        const hopProb = id === "bluefire" ? 0.28 : 0.16;
        if (!pressUp && this.jumpCooldown <= 0 && Math.random() < hopProb) {
          pressUp = true;
          this.jumpCooldown = id === "bluefire" ? 0.65 : 0.9;
        }

        // 3. Decide to Attack (or use Kenji's Flame Sweep / Nova's Storm Lightning!)
        const sandboxSlow = isSandbox ? 1.45 : 1.0;
        const T = EB.FIGHTER_TUNING;
        const dyAbs = Math.abs(opponent.y - self.y);
        const isKenji = id === "fire";
        const isNova = id === "bluefire";
        const downChi = isNova ? T.NOVA_LIGHTNING_CHI_COST : T.KENJI_SWEEP_CHI_COST;
        const downRange = isNova ? 500 : 210;
        const downProb = isNova ? 0.62 : 0.42;
        if (
          (isKenji || isNova) &&
          !this.holdingBend &&
          this.attackWait <= 0 &&
          (self.lightningCooldown || 0) <= 0 &&
          self.chi >= downChi &&
          dist < downRange &&
          dyAbs < (isNova ? 195 : 95) &&
          Math.random() < downProb
        ) {
          this.lightningTap = true;
          this.attackWait = (isNova ? 0.38 : 0.55) * this.level.attackCooldownMult * sandboxSlow;
        } else if (!this.holdingBend && this.attackWait <= 0 && self.bendCooldown <= 0 && self.chi >= T.CHI_TAP_COST) {
          const boomFree = id === "boomerang" && !(world.hasActiveBoomerang && world.hasActiveBoomerang(self.index));
          const chargeProb = boomFree && dist > 165 ? Math.max(this.level.chargeChance, 0.65) : this.level.chargeChance;
          const wantCharge = self.chi >= T.CHI_CHARGE_COST && Math.random() < chargeProb;
          this.holdingBend = true;
          this.bendHoldTimer = 0;
          this.chargeTarget = wantCharge ? 0.56 : 0.08;
          this.attackWait = (0.65 + Math.random() * 0.55) * this.level.attackCooldownMult * sandboxSlow;
        }
      }

      // Gentle speed throttling by duty-cycling movement according to moveSpeedScale
      let moveLeft = this.moveIntent < 0;
      let moveRight = this.moveIntent > 0;
      const moveScale = this.level.moveSpeedScale != null ? this.level.moveSpeedScale : 1.0;
      if (moveScale < 0.99 && (world.time * 8) % 1 > moveScale) {
        moveLeft = false;
        moveRight = false;
      }

      const holdUpFly = inTrance && self.y > this.flyTargetY + 24;
      const holdDown =
        this.lightningTap ||
        (self.config.id !== "fire" && self.config.id !== "bluefire" && this.shieldTimer > 0) ||
        (this.meditateHold > 0 && self.onGround && !inTrance);

      if (holdDown && this.holdingBend) {
        this.holdingBend = false;
        this.bendHoldTimer = 0;
      }

      return {
        left: moveLeft && this.meditateHold <= 0,
        right: moveRight && this.meditateHold <= 0,
        up: pressUp || holdUpFly,
        down: holdDown,
        downTap: this.lightningTap,
        bend: this.holdingBend,
      };
    }
  }

  EB.AIController = AIController;
})();
