/* Elemental Clash — Fighter Physics, Controls, Auto-Aim & Elemental Combat */
(function () {
  const EB = (window.ElementalClash = window.ElementalClash || {});
  const W = EB.WORLD;
  const T = EB.FIGHTER_TUNING;

  class Fighter {
    constructor(index, config, spawn) {
      this.index = index; // 0 = P1, 1 = P2
      this.config = config;
      this.radius = T.RADIUS_W;
      this.height = T.HEIGHT;

      this.x = spawn.x;
      this.y = spawn.y;
      this.vx = 0;
      this.vy = 0;
      this.facing = index === 0 ? 1 : -1;

      this.maxHp = config.maxHp || T.MAX_HP;
      this.hp = this.maxHp;
      this.displayHp = this.maxHp;
      this.regenDelay = 0;

      // Chi energy (prevents attack spamming & rewards tactical rhythm!)
      this.chi = T.CHI_MAX;
      this.chiRegenDelay = 0;
      this.chiFlash = 0;

      // Movement state
      this.maxJumps = config.maxJumps || T.MAX_JUMPS;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.jumpsLeft = this.maxJumps;
      this.onIce = false;
      this.inWater = false;

      // Combat & timing state
      this.aimAngle = index === 0 ? 0 : Math.PI;
      this.bendCooldown = 0;
      this.bendBuffer = 0;
      this.charging = false;
      this.chargeTime = 0;
      this.chargeNotified = false;

      // Hold-Down Elemental Shield state (stay planted & block cleanly!)
      this.shielding = false;
      this.shieldEnergy = T.SHIELD_MAX_ENERGY;
      this.shieldPulseCooldown = 0;
      this.shieldBrokenCooldown = 0;
      this.shieldSuppressUntilRelease = false;
      this.shieldFlash = 0;
      this.lightningCooldown = 0;

      this.iFrames = 0;
      this.hitFlash = 0;
      this.lavaCooldown = 0;
      this.castAnim = 0;
      this.earthStompAnim = 0;
      this.kickAnim = 0;
      this.kickDir = this.facing;
      this.hitstun = 0;
      this.chiBlockedTimer = 0;
      this.pinnedTimer = 0;
      this.parryBoostTimer = 0;
      this.flipAnim = 0;
      this.flipDir = this.facing;

      // Zephyr's Meditation -> Sky Trance & Wind Glider flight state
      this.tranceTimer = 0;
      this.meditateTime = 0;
      this.meditating = false;
      this.tranceDownSuppress = false;
      this.gliderOpen = 0;
      this.gliderTilt = 0;

      // Maren's pressurized Water Jet hover/flight state (Obstacle Run & Sandbox!)
      this.waterJetFuel = T.WATER_JET_MAX_FUEL;
      this.waterJetActive = false;
      this.waterJetVisual = 0;
      this.inBubble = false;
      this.bubbleTimer = 0;
      this.platformVelX = 0;

      // Input edge tracking
      this.prevUp = false;
      this.prevDown = false;
      this.prevBend = false;

      // Visual polish (squash & stretch + flowing scarf)
      this.scaleX = 1;
      this.scaleY = 1;
      this.animTime = index * 1.7;
      this.scarf = [];
      for (let i = 0; i < 6; i++) {
        this.scarf.push({ x: this.x - this.facing * i * 7, y: this.y - 36 });
      }
    }

    getActiveElement() {
      return this.config.id;
    }

    isSkyTrance() {
      return this.config.id === "air" && this.tranceTimer > 0;
    }

    isGliding() {
      return this.isSkyTrance() && !this.onGround && this.hitstun <= 0;
    }

    _enterSkyTrance(world, refreshOnly = false) {
      if (this.config.id !== "air") return;
      const wasActive = this.tranceTimer > 0;
      this.tranceTimer = T.TRANCE_DURATION;
      this.meditating = false;
      this.meditateTime = 0;
      this.shielding = false;
      if (!wasActive && !refreshOnly) {
        // Prevent the still-held Down meditation key from immediately diving back down or re-shielding!
        this.tranceDownSuppress = true;
        this.shieldSuppressUntilRelease = true;
        // Gentle Sky Trance levitation lift so the Wind Glider opens right away!
        if (this.onGround) {
          this.onGround = false;
          this.vy = -340;
          this.coyoteTimer = 0;
        } else {
          this.vy = Math.min(this.vy, -180);
        }
        this.jumpsLeft = Math.max(1, this.jumpsLeft);
        world.addRing(this.x, this.y - 34, 76, "#7cf2ff", 4.5, 0.44);
        world.addRing(this.x, this.y - 34, 50, "#ffffff", 3, 0.34);
        world.addCallout(this.x, this.y - 88, "SKY TRANCE!", "#0e4d63", "#cffbff");
        if (EB.audio.skyTrance) EB.audio.skyTrance();
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2;
          world.spawnParticle({
            type: "spark",
            x: this.x + Math.cos(ang) * 20,
            y: this.y - 32 + Math.sin(ang) * 20,
            vx: Math.cos(ang) * 145,
            vy: Math.sin(ang) * 115 - 65,
            radius: 3.8,
            color: i % 2 === 0 ? "#aef8ff" : "#ffffff",
            gravityScale: -0.1,
            maxAge: 0.48,
          });
        }
      }
    }

    resetForRound(spawn) {
      this.x = spawn.x;
      this.y = spawn.y;
      this.vx = 0;
      this.vy = 0;
      this.facing = this.index === 0 ? 1 : -1;
      this.hp = this.maxHp;
      this.displayHp = this.maxHp;
      this.chi = T.CHI_MAX;
      this.chiRegenDelay = 0;
      this.chiFlash = 0;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.jumpsLeft = this.maxJumps;
      this.bendCooldown = 0.25;
      this.bendBuffer = 0;
      this.charging = false;
      this.chargeTime = 0;
      this.chargeNotified = false;
      this.shielding = false;
      this.shieldEnergy = T.SHIELD_MAX_ENERGY;
      this.shieldPulseCooldown = 0;
      this.shieldBrokenCooldown = 0;
      this.shieldSuppressUntilRelease = false;
      this.shieldFlash = 0;
      this.lightningCooldown = 0;
      this.iFrames = 0;
      this.hitFlash = 0;
      this.lavaCooldown = 0;
      this.castAnim = 0;
      this.earthStompAnim = 0;
      this.kickAnim = 0;
      this.kickDir = this.facing;
      this.hitstun = 0;
      this.chiBlockedTimer = 0;
      this.pinnedTimer = 0;
      this.parryBoostTimer = 0;
      this.flipAnim = 0;
      this.flipDir = this.facing;
      this.tranceTimer = 0;
      this.meditateTime = 0;
      this.meditating = false;
      this.tranceDownSuppress = false;
      this.gliderOpen = 0;
      this.gliderTilt = 0;
      this.waterJetFuel = T.WATER_JET_MAX_FUEL;
      this.waterJetActive = false;
      this.waterJetVisual = 0;
      this.inBubble = false;
      this.bubbleTimer = 0;
      this.platformVelX = 0;
      this.scaleX = 1;
      this.scaleY = 1;
      for (let i = 0; i < this.scarf.length; i++) {
        this.scarf[i].x = this.x - this.facing * i * 7;
        this.scarf[i].y = this.y - 36;
      }
    }

    takeHit(damage, kbX, kbY, elemType, chipOnly = false) {
      if (chipOnly) {
        this.hp = Math.max(0, this.hp - damage);
        this.regenDelay = T.SANDBOX_REGEN_DELAY;
        this.hitFlash = Math.max(this.hitFlash, 0.14);
        EB.audio.hit(false);
        return;
      }
      if (this.iFrames > 0) return;
      this.hp = Math.max(0, this.hp - damage);
      this.regenDelay = T.SANDBOX_REGEN_DELAY;
      this.iFrames = T.HIT_IFRAMES;
      this.hitFlash = 0.22;
      this.hitstun = 0.14;
      this.vx = kbX;
      this.vy = Math.min(this.vy, kbY);
      this.onGround = false;
      this.scaleX = 1.24;
      this.scaleY = 0.78;
      EB.audio.hit(damage >= 11);
    }

    applyChiBlock(duration) {
      this.chiBlockedTimer = Math.max(this.chiBlockedTimer, duration);
      this.chi = Math.max(0, this.chi - T.CHI_BLOCK_DRAIN);
      this.chiRegenDelay = Math.max(this.chiRegenDelay, duration * 0.65);
      this.charging = false;
      this.chargeTime = 0;
      this.chargeNotified = false;
    }

    applyPinned(duration) {
      this.pinnedTimer = Math.max(this.pinnedTimer, duration);
    }

    blockHit(drain, pushX) {
      this.shieldEnergy = Math.max(0, this.shieldEnergy - drain);
      this.shieldFlash = 0.2;
      // Smart defense rewards a small Chi boost!
      this.chi = Math.min(T.CHI_MAX, this.chi + T.CHI_BLOCK_BONUS);
      this.vx += pushX * 0.2;
      this.scaleX = 1.12;
      this.scaleY = 0.9;
      EB.audio.shieldBlock();
      if (this.shieldEnergy <= 0) {
        this.shielding = false;
        this.shieldBrokenCooldown = 0.85;
      }
    }

    update(dt, input, opponent, world, options) {
      this.animTime += dt;
      this.displayHp += (this.hp - this.displayHp) * Math.min(1, dt * 8);

      // Playground gentle HP recovery (only after a calm pause out of combat, no KOs)
      if (options.sandbox) {
        this.regenDelay = Math.max(0, this.regenDelay - dt);
        if (this.hp < 15) this.hp = 15;
        if (this.regenDelay <= 0 && this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + dt * T.SANDBOX_REGEN_RATE);
        }
      }

      // Tick timers
      if (this.bendCooldown > 0) this.bendCooldown -= dt;
      if (this.chiRegenDelay > 0) this.chiRegenDelay -= dt;
      if (this.chiFlash > 0) this.chiFlash -= dt;
      if (this.shieldPulseCooldown > 0) this.shieldPulseCooldown -= dt;
      if (this.shieldBrokenCooldown > 0) this.shieldBrokenCooldown -= dt;
      if (this.shieldFlash > 0) this.shieldFlash -= dt;
      if (this.lightningCooldown > 0) this.lightningCooldown -= dt;
      if (this.iFrames > 0) this.iFrames -= dt;
      if (this.hitFlash > 0) this.hitFlash -= dt;
      if (this.lavaCooldown > 0) this.lavaCooldown -= dt;
      if (this.castAnim > 0) this.castAnim -= dt;
      if (this.earthStompAnim > 0) this.earthStompAnim -= dt;
      if (this.kickAnim > 0) this.kickAnim -= dt;
      if (this.hitstun > 0) this.hitstun -= dt;
      if (this.chiBlockedTimer > 0) this.chiBlockedTimer = Math.max(0, this.chiBlockedTimer - dt);
      if (this.pinnedTimer > 0) this.pinnedTimer = Math.max(0, this.pinnedTimer - dt);
      if (this.parryBoostTimer > 0) this.parryBoostTimer = Math.max(0, this.parryBoostTimer - dt);
      if (this.flipAnim > 0) this.flipAnim = Math.max(0, this.flipAnim - dt);
      if (this.tranceTimer > 0) this.tranceTimer = Math.max(0, this.tranceTimer - dt);

      // Spring squash-and-stretch back to 1,1
      this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
      this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);

      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const upPressed = (input.up && !this.prevUp) || !!input.upTap;
      const downPressed = (input.down && !this.prevDown) || !!input.downTap;
      const bendPressed = (input.bend && !this.prevBend) || !!input.bendTap;
      const bendReleased = !input.bend && this.prevBend;

      this.prevUp = !!input.up;
      this.prevDown = !!input.down;
      this.prevBend = !!input.bend;

      // Update Auto-Aim or Directional Aim (supports Solo Platformer target-locking too!)
      this._updateAim(opponent, moveDir, input.up, options.autoAim, world);

      // Jump buffer & Coyote time
      if (upPressed) this.jumpBuffer = T.JUMP_BUFFER;
      else if (this.jumpBuffer > 0) this.jumpBuffer -= dt;

      if (bendPressed) this.bendBuffer = 0.16;
      else if (this.bendBuffer > 0) this.bendBuffer -= dt;

      if (this.onGround) {
        this.coyoteTimer = T.COYOTE_TIME;
        this.jumpsLeft = this.maxJumps;
      } else if (this.coyoteTimer > 0) {
        this.coyoteTimer -= dt;
      }

      if (!input.down && !downPressed) {
        this.shieldSuppressUntilRelease = false;
        this.tranceDownSuppress = false;
      }

      // ZEPHYR MEDITATION -> SKY TRANCE (hold Down on the ground to sit cross-legged & awaken Sky Trance!)
      const canMeditate =
        this.config.id === "air" &&
        !!input.down &&
        this.onGround &&
        !this.isSkyTrance() &&
        this.hitstun <= 0 &&
        this.jumpBuffer <= 0;

      if (canMeditate) {
        const wasMeditating = this.meditating;
        this.meditateTime += dt;
        if (this.meditateTime >= T.TRANCE_MEDITATE_DELAY) {
          this.meditating = true;
          this.charging = false;
          this.chargeTime = 0;
          if (!wasMeditating && EB.audio.meditateStart) {
            EB.audio.meditateStart();
          }
          // Gentle rising spirit motes swirling around Zephyr while meditating
          if (Math.random() < dt * 11) {
            const ang = Math.random() * Math.PI * 2;
            const r = 18 + Math.random() * 18;
            world.spawnParticle({
              type: "spark",
              x: this.x + Math.cos(ang) * r,
              y: this.y - 10 - Math.random() * 24,
              vx: -Math.cos(ang) * 24,
              vy: -55 - Math.random() * 55,
              radius: 2.5 + Math.random() * 1.6,
              color: Math.random() < 0.65 ? "#9cf4ff" : "#ffffff",
              gravityScale: -0.08,
              maxAge: 0.42,
            });
          }
          if (this.meditateTime >= T.TRANCE_MEDITATE_TIME) {
            this._enterSkyTrance(world, false);
          }
        }
      } else {
        this.meditateTime = 0;
        this.meditating = false;
      }

      // KENJI & SECRET NOVA OFFENSIVE DOWN ABILITY: Lightning Bolt replaces defensive shield!
      const useChiNow = options.useChi !== false;
      const isNoBlockFire = this.config.id === "fire" || this.config.id === "bluefire";
      if (isNoBlockFire && (downPressed || input.down) && this.hitstun <= 0) {
        if (this.lightningCooldown <= 0) {
          this._castLightning(opponent, world, options.autoAim, useChiNow, downPressed);
        }
      }

      // Nova's crackling blue-electric sparks (wilder when under 45% HP!)
      if (this.config.id === "bluefire") {
        const unhinged = this.hp < this.maxHp * 0.45;
        if (Math.random() < dt * (unhinged ? 15 : 5)) {
          world.spawnParticle({
            type: "spark",
            x: this.x + (Math.random() - 0.5) * 30,
            y: this.y - 26 - Math.random() * 34,
            vx: (Math.random() - 0.5) * (unhinged ? 170 : 95),
            vy: -40 - Math.random() * 90,
            radius: unhinged ? 3.2 : 2.4,
            color: Math.random() < 0.55 ? EB.COLORS.lightningCore : EB.COLORS.blueFire,
            gravityScale: -0.05,
            maxAge: 0.26,
          });
        }
      }

      // HOLD-DOWN ELEMENTAL SHIELD (predictable, stays firmly planted; Fire/Bluefire have NO shield — pure offense!)
      const wantsShield =
        !isNoBlockFire &&
        (!!input.down || downPressed) &&
        !this.meditating &&
        this.hitstun <= 0 &&
        this.shieldBrokenCooldown <= 0 &&
        !this.shieldSuppressUntilRelease;
      if (wantsShield && (this.shielding || this.shieldEnergy >= T.SHIELD_MIN_TO_START)) {
        if (!this.shielding) {
          this.shielding = true;
          this.charging = false;
          this.chargeTime = 0;
          this.scaleX = 1.14;
          this.scaleY = 0.86;
          EB.audio.shieldRaise();
          if (this.shieldPulseCooldown <= 0) {
            this._triggerShieldPulse(opponent, world, options.fighters);
            this.shieldPulseCooldown = T.SHIELD_PULSE_COOLDOWN;
          }
        }
        this.shieldEnergy = Math.max(0, this.shieldEnergy - dt);
        if (this.shieldEnergy <= 0) {
          this.shielding = false;
          this.shieldBrokenCooldown = 0.85;
        }
      } else {
        this.shielding = false;
        const shieldRegen = this.config.id === "chi" ? T.SHIELD_REGEN_RATE * 1.35 : T.SHIELD_REGEN_RATE;
        this.shieldEnergy = Math.min(T.SHIELD_MAX_ENERGY, this.shieldEnergy + shieldRegen * dt);
      }

      const inTrance = this.isSkyTrance();
      const wasGliding = this.isGliding();
      const pinMult = this.pinnedTimer > 0 ? 0.5 : 1.0;
      const parryMult = this.parryBoostTimer > 0 ? 1.24 : 1.0;

      // Horizontal Movement (calm & controlled; seated calmly while meditating; soaring on Glider or Water Jet!)
      const allowWaterJet = !!(options.allowWaterJet || options.sandbox || options.platformer);
      const canWaterJetNow =
        allowWaterJet &&
        this.config.id === "water" &&
        !this.onGround &&
        !this.shielding &&
        this.hitstun <= 0 &&
        !!input.up &&
        this.waterJetFuel > 0.03 &&
        (this.waterJetActive || this.jumpsLeft === 0 || this.vy > -110);

      if (canWaterJetNow) {
        this.waterJetActive = true;
        this.waterJetFuel = Math.max(0, this.waterJetFuel - dt);
        if (EB.audio.waterJetPulse) EB.audio.waterJetPulse();
        if (Math.random() < dt * 24) {
          world.spawnParticle({
            type: "spark",
            x: this.x + (Math.random() - 0.5) * 18,
            y: this.y + 4,
            vx: -this.vx * 0.18 + (Math.random() - 0.5) * 85,
            vy: 290 + Math.random() * 190,
            radius: 3.4 + Math.random() * 2.4,
            color: Math.random() < 0.55 ? EB.COLORS.waterLight : "#ffffff",
            gravityScale: 0.45,
            maxAge: 0.28 + Math.random() * 0.14,
          });
        }
      } else {
        this.waterJetActive = false;
        if (this.inWater) {
          this.waterJetFuel = Math.min(T.WATER_JET_MAX_FUEL, this.waterJetFuel + T.WATER_JET_REFILL_WATER * dt);
        } else if (this.onGround) {
          this.waterJetFuel = Math.min(T.WATER_JET_MAX_FUEL, this.waterJetFuel + T.WATER_JET_REFILL_GROUND * dt);
        }
      }

      if (this.hitstun <= 0) {
        if (this.meditating) {
          this.vx += (0 - this.vx) * Math.min(1, 18 * dt);
        } else if (inTrance && !this.onGround) {
          const shieldScale = this.shielding ? 0.78 : 1.0;
          const targetVx = moveDir * T.TRANCE_FLIGHT_SPEED_X * (this.charging ? 0.85 : 1.0) * shieldScale * pinMult;
          this.vx += (targetVx - this.vx) * Math.min(1, 10.5 * dt);
        } else if (this.waterJetActive) {
          const targetVx = moveDir * T.WATER_JET_AIR_SPEED * (this.charging ? 0.82 : 1.0) * pinMult;
          this.vx += (targetVx - this.vx) * Math.min(1, 10.5 * dt);
        } else {
          const shieldScale = this.shielding ? 0.25 : 1.0;
          const speedMult = (this.inWater ? 0.88 : 1.0) * (this.charging ? 0.72 : 1.0) * shieldScale * pinMult * parryMult;
          const targetVx = moveDir * this.config.speed * speedMult;
          const accel = this.onGround ? (this.onIce && !this.shielding ? 6.5 : 22) : 13;
          this.vx += (targetVx - this.vx) * Math.min(1, accel * dt);
        }

        if (!this.meditating) {
          if (moveDir !== 0 && (!options.autoAim || !opponent)) {
            this.facing = moveDir;
          } else if (moveDir !== 0 && this.castAnim <= 0) {
            this.facing = opponent && Math.abs(opponent.x - this.x) > 25
              ? Math.sign(opponent.x - this.x)
              : moveDir;
          }
        }
      }

      // Execute Jump / Sky Trance Glider Takeoff (normal, double-jump, or smooth upward takeoff!)
      if (inTrance && this.hitstun <= 0) {
        if ((this.jumpBuffer > 0 || input.up) && this.onGround) {
          this.shielding = false;
          this.vy = -Math.max(T.TRANCE_FLIGHT_SPEED_UP, this.config.jumpVel * 0.62);
          this.onGround = false;
          this.coyoteTimer = 0;
          this.jumpBuffer = 0;
          this.jumpsLeft = 1;
          this.scaleX = 0.86;
          this.scaleY = 1.16;
          world.addRing(this.x, this.y - 10, 38, "#9ef4ff", 2.8, 0.26);
          if (EB.audio.gliderOpen) EB.audio.gliderOpen();
        } else if (!this.onGround) {
          // Keep 1 reserve double-jump so Zephyr lands safely when Sky Trance ends mid-air
          this.jumpsLeft = Math.max(1, this.jumpsLeft);
          this.jumpBuffer = 0;
        }
      } else if (this.jumpBuffer > 0) {
        if (this.coyoteTimer > 0) {
          this.shielding = false;
          this.vy = -this.config.jumpVel;
          this.onGround = false;
          this.coyoteTimer = 0;
          this.jumpBuffer = 0;
          this.jumpsLeft = this.maxJumps - 1;
          this.scaleX = 0.8;
          this.scaleY = 1.24;
          EB.audio.jump(false);
        } else if (this.jumpsLeft > 0) {
          this.shielding = false;
          this.vy = -this.config.jumpVel * 0.88;
          this.jumpsLeft--;
          this.jumpBuffer = 0;
          this.scaleX = 0.82;
          this.scaleY = 1.2;
          if (this.config.id === "chi") {
            this.flipAnim = 0.26;
            this.flipDir = this.facing;
          }
          world.addRing(this.x, this.y - 6, 30, this.config.accent, 3, 0.22);
          EB.audio.jump(true);
        }
      }

      const useChi = options.useChi !== false;

      // Chi regeneration (when Chi is enabled; disabled mode keeps Chi full for unlimited bending!)
      if (!useChi) {
        this.chi = T.CHI_MAX;
        this.chiRegenDelay = 0;
        this.chiFlash = 0;
      } else if (!this.charging && this.chiRegenDelay <= 0 && this.chi < T.CHI_MAX) {
        this.chi = Math.min(T.CHI_MAX, this.chi + T.CHI_REGEN_RATE * dt);
      }

      // Smooth Earth combo: pressing Attack while guarding behind a Stone Wall drops shield to launch it!
      if (
        this.shielding &&
        this.config.id === "earth" &&
        this.bendBuffer > 0 &&
        !this.charging &&
        this.bendCooldown <= 0 &&
        (!useChi || this.chi >= T.CHI_TAP_COST)
      ) {
        const pushDir = options.autoAim && opponent ? (opponent.x >= this.x ? 1 : -1) : this.facing;
        if (world.findPushablePillar(this, pushDir)) {
          this.shielding = false;
          this.shieldSuppressUntilRelease = true;
        }
      }

      // Bending Charge / Tap-vs-Hold (single button, drop-proof, optionally Chi-gated!)
      if (this.bendBuffer > 0 && !this.charging && !this.shielding && !this.meditating && this.bendCooldown <= 0) {
        this.bendBuffer = 0;
        if (this.chiBlockedTimer > 0) {
          this.chiFlash = 0.34;
          EB.audio.lowChi();
        } else if (useChi && this.chi < T.CHI_TAP_COST) {
          this.chiFlash = 0.34;
          EB.audio.lowChi();
        } else if (input.bend) {
          this.charging = true;
          this.chargeTime = 0;
          this.chargeNotified = false;
        } else {
          this._releaseBend(false, opponent, world, options.autoAim, useChi);
        }
      }
      if (this.charging) {
        if (this.chiBlockedTimer > 0) {
          this.charging = false;
          this.chargeTime = 0;
          this.chargeNotified = false;
        } else if (input.bend && !this.shielding) {
          const canSuper = !useChi || this.chi >= T.CHI_CHARGE_COST;
          if (canSuper) {
            this.chargeTime += dt;
            // While Petra charges Meteor Rock (or a super Stone Wall shove / ground-rock kick!), tremor pebbles vibrate up from the earth!
            if (this.config.id === "earth" && Math.random() < dt * 16) {
              const chargeDir = options.autoAim && opponent ? (opponent.x >= this.x ? 1 : -1) : this.facing;
              const pushTarget = world.findPushablePillar(this, chargeDir);
              const kickTargets = pushTarget ? [] : world.findKickableGroundRocks(this, chargeDir, true);
              const gSpot = pushTarget
                ? { x: pushTarget.x, y: pushTarget.groundY }
                : kickTargets.length > 0
                  ? { x: kickTargets[0].x, y: kickTargets[0].y + kickTargets[0].radius }
                  : this._findEarthDrawSpot(this.facing, world);
              world.spawnParticle({
                type: "spark",
                x: gSpot.x + (Math.random() - 0.5) * 34,
                y: gSpot.y - 3,
                vx: (Math.random() - 0.5) * 40,
                vy: -70 - Math.random() * 90,
                radius: 2.8 + Math.random() * 2.2,
                color: Math.random() < 0.5 ? EB.COLORS.earthLight : EB.COLORS.earth,
                gravityScale: 0.45,
                maxAge: 0.34,
              });
            }
            if (!this.chargeNotified && this.chargeTime >= T.CHARGE_READY_TIME) {
              this.chargeNotified = true;
              world.addRing(this.x, this.y - 28, 42, this.config.color, 3, 0.25);
            }
            if (this.chargeTime >= T.CHARGE_MAX_TIME) {
              this._releaseBend(true, opponent, world, options.autoAim, useChi);
            }
          } else {
            // Enough Chi for a normal bend, not yet enough for a Charged Super -> release clean tap bend immediately!
            this._releaseBend(false, opponent, world, options.autoAim, useChi);
          }
        } else if (bendReleased || !input.bend || this.shielding) {
          const isCharged = this.chargeTime >= T.CHARGE_READY_TIME && (!useChi || this.chi >= T.CHI_CHARGE_COST);
          this._releaseBend(isCharged, opponent, world, options.autoAim, useChi);
        }
      }

      // Gravity / Glider Flight / Maren Water Jet & Integration
      const prevY = this.y;
      const glidingNow = this.isGliding();
      const wantsGlideDive = !!input.down && !this.tranceDownSuppress;
      if (glidingNow) {
        let targetVy = T.TRANCE_GLIDE_DRIFT + Math.sin(this.animTime * 4.5) * 18;
        if (input.up) {
          targetVy = -T.TRANCE_FLIGHT_SPEED_UP;
        } else if (wantsGlideDive) {
          targetVy = T.TRANCE_FLIGHT_SPEED_DOWN;
        }
        const vRate = input.up || wantsGlideDive ? 10.5 : 7.5;
        this.vy += (targetVy - this.vy) * Math.min(1, vRate * dt);
      } else if (this.waterJetActive) {
        // Pressurized Water Jet smoothly catches falls and lifts Maren upward!
        const targetVy = T.WATER_JET_CLIMB_VY + Math.sin(this.animTime * 11) * 16;
        this.vy += (targetVy - this.vy) * Math.min(1, 10.5 * dt);
      } else {
        const gravScale = this.shielding && this.config.id === "air" ? 0.35 : this.config.id === "air" ? 0.9 : 1.0;
        this.vy += W.GRAVITY * gravScale * dt;
        const maxFall = this.shielding && this.config.id === "air" ? 185 : 1100;
        if (this.vy > maxFall) this.vy = maxFall;
      }

      this.x += (this.vx + (this.platformVelX || 0)) * dt;
      this.y += this.vy * dt;
      this.platformVelX = 0;

      // Resolve Arena Walls, Platforms, Pillars, and Floor (or side-scrolling Platformer course!)
      this._resolveCollisions(prevY, world, glidingNow && wantsGlideDive);

      // Smooth Water Jet visual spring
      this.waterJetVisual += ((this.waterJetActive ? 1 : 0) - this.waterJetVisual) * Math.min(1, dt * 16);

      // Smooth glider wing unfold & banking tilt + subtle wingtip wind sparkles
      const isGlidingAfter = this.isGliding();
      if (isGlidingAfter && !wasGliding && EB.audio.gliderOpen) {
        EB.audio.gliderOpen();
      }
      const targetOpen = isGlidingAfter ? 1 : 0;
      this.gliderOpen += (targetOpen - this.gliderOpen) * Math.min(1, dt * 15);
      const targetTilt = isGlidingAfter ? Math.max(-0.34, Math.min(0.34, this.vx / 1150)) : 0;
      this.gliderTilt += (targetTilt - this.gliderTilt) * Math.min(1, dt * 12);

      if (isGlidingAfter && Math.random() < dt * 11) {
        const wingSide = Math.random() < 0.5 ? -1 : 1;
        const wingX = this.x + wingSide * 46 * Math.cos(this.gliderTilt);
        const wingY = this.y - 80 + wingSide * 46 * Math.sin(this.gliderTilt);
        world.spawnParticle({
          type: "spark",
          x: wingX,
          y: wingY,
          vx: -this.vx * 0.25 + (Math.random() - 0.5) * 30,
          vy: -this.vy * 0.15 + (Math.random() - 0.5) * 20,
          radius: 2.6 + Math.random() * 1.8,
          color: Math.random() < 0.6 ? "#d8fbff" : "#ffffff",
          gravityScale: -0.04,
          maxAge: 0.32,
        });
      }

      // Update flowing hair/cape/ribbon trail
      this._updateScarf(dt, world);
    }

    _updateAim(opponent, moveDir, holdingUp, autoAim, world) {
      if (autoAim && opponent) {
        const dx = opponent.x - this.x;
        const dy = opponent.y - opponent.height * 0.52 - (this.y - this.height * 0.56);
        const targetAngle = Math.atan2(dy, dx);
        // Smooth angular interpolation
        let diff = targetAngle - this.aimAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.aimAngle += diff * 0.35;
        if (Math.abs(dx) > 16) {
          this.facing = dx >= 0 ? 1 : -1;
        }
      } else {
        if (moveDir !== 0) this.facing = moveDir;
        let targetAngle = this.facing === 1 ? 0 : Math.PI;
        if (holdingUp && !this.waterJetActive) {
          targetAngle = this.facing === 1 ? -0.42 : Math.PI + 0.42;
        }
        // In Platformer mode with Auto-Aim ON, gently lock onto nearby switches/ice walls/flame traps ahead!
        if (autoAim && world && world.findNearestTarget) {
          const tgt = world.findNearestTarget(this);
          if (tgt) {
            targetAngle = Math.atan2(tgt.y - (this.y - this.height * 0.56), tgt.x - this.x);
          }
        }
        this.aimAngle = targetAngle;
      }
    }

    _triggerShieldPulse(opponent, world, fighters) {
      const elem = this.getActiveElement();

      if (elem === "earth") {
        // Plant bare feet & raise a solid Stone Wall right in front of Petra (no involuntary jump/dash!)
        if (this.onGround) {
          const wallDir = opponent ? (opponent.x >= this.x ? 1 : -1) : this.facing;
          world.addRing(this.x, this.y - 4, 62, "#d8e8c8", 2.5, 0.3);
          world.spawnPillar(this.x + wallDir * 68, this.y, this.index, this.x, wallDir);
          EB.audio.castEarth(false);
        }
        return;
      }

      if (elem === "water") {
        // Frost Shield pulse: freezes nearby water into Ice or quenches Lava!
        world.triggerFrostPulse(this.x, this.y - 26, 118, this.index);
      } else if (elem === "air") {
        // Air Bubble pulse: deflects incoming rocks, fire, and water right back!
        world.triggerWindPulse(this.x, this.y - 28, 134, this.facing, this.index, fighters);
        EB.audio.castAir(false);
      } else if (elem === "fan") {
        // Jade Parry pulse: crisp war-fan parry burst that reflects nearby shots!
        world.addRing(this.x, this.y - 28, 86, EB.COLORS.fanGold, 3.2, 0.24);
        if (EB.audio.fanSlash) EB.audio.fanSlash(false);
        for (const p of world.particles) {
          if (p.dead || p.owner === this.index || p.type === "spark" || p.type === "steam" || p.type === "cyclone") continue;
          if (Math.hypot(p.x - this.x, p.y - (this.y - 28)) <= 88 + p.radius) {
            const away = p.x >= this.x ? 1 : -1;
            const spd = Math.max(460, Math.hypot(p.vx, p.vy));
            p.vx = away * spd;
            p.vy = -100;
            p.owner = this.index;
            p.deflected = true;
            this.parryBoostTimer = T.PARRY_BOOST_DURATION;
            world.stats.deflect++;
            world.addCallout(p.x, p.y - 24, "PARRY!", "#1c5234", "#dff7e7");
          }
        }
      } else if (elem === "boomerang") {
        // Iron Guard pulse: sturdy brace ring
        world.addRing(this.x, this.y - 28, 68, EB.COLORS.boomerang, 3, 0.24);
        if (EB.audio.bladeClink) EB.audio.bladeClink();
      } else if (elem === "dagger") {
        // Blade Parry pulse: slices nearby enemy light projectiles cleanly into sparks!
        world.addRing(this.x, this.y - 28, 92, EB.COLORS.dagger, 3, 0.22);
        if (EB.audio.bladeClink) EB.audio.bladeClink();
        for (const p of world.particles) {
          if (p.dead || p.owner === this.index || p.owner === -1) continue;
          if (p.type !== "fire" && p.type !== "water" && p.type !== "ice" && p.type !== "dagger" && p.type !== "air") continue;
          if (Math.hypot(p.x - this.x, p.y - (this.y - 28)) <= 92 + p.radius) {
            p.dead = true;
            world._spawnSparks(p.x, p.y, EB.COLORS.steel, 5);
          }
        }
      } else if (elem === "chi") {
        // Acrobat Guard pulse: nimble pink spring-aura
        world.addRing(this.x, this.y - 28, 72, EB.COLORS.chiLight, 3, 0.24);
      }
    }

    _computeBallisticVelocity(originX, originY, target, speed, gravityScale, autoAim) {
      if (!autoAim || !target) {
        const vx = Math.cos(this.aimAngle) * speed;
        const vy = Math.sin(this.aimAngle) * speed - 180 * gravityScale;
        return { vx, vy };
      }

      const tx = target.x + target.vx * 0.14;
      const ty = target.y - target.height * 0.55;
      const dx = tx - originX;
      const dy = ty - originY;
      const dist = Math.hypot(dx, dy);
      const g = W.GRAVITY * gravityScale;

      // Estimate flight time nicely clamped so arcs look heroic and dodgeable
      const flightT = Math.max(0.24, Math.min(0.82, dist / speed));
      let vx = dx / flightT;
      let vy = (dy - 0.5 * g * flightT * flightT) / flightT;

      // Clamp total speed smoothly
      const mag = Math.hypot(vx, vy);
      const maxSpeed = speed * 1.38;
      if (mag > maxSpeed) {
        const s = maxSpeed / mag;
        vx *= s;
        vy *= s;
      }
      return { vx, vy };
    }

    _findEarthDrawSpot(dir, world) {
      const gx = Math.max(W.WALL_LEFT + 34, Math.min(W.WALL_RIGHT - 34, this.x + dir * 44));
      let surfaceY = W.FLOOR_Y;
      // Draw from an elevated stone platform if Petra is standing on or right above it!
      for (const plat of world.arena.platforms) {
        if (gx >= plat.x + 10 && gx <= plat.x + plat.w - 10 && plat.y >= this.y - 8 && plat.y < surfaceY) {
          surfaceY = plat.y;
        }
      }
      return { x: gx, y: surfaceY };
    }

    _castLightning(opponent, world, autoAim, useChi, notifyLowChi) {
      const isNova = this.config.id === "bluefire";
      const unhinged = isNova && this.hp < this.maxHp * 0.45;
      const chiCost = isNova ? T.NOVA_LIGHTNING_CHI_COST : T.LIGHTNING_CHI_COST;
      const cd = isNova ? (unhinged ? 0.78 : T.NOVA_LIGHTNING_COOLDOWN) : T.LIGHTNING_COOLDOWN;

      if (this.chiBlockedTimer > 0 || (useChi && this.chi < chiCost)) {
        if (notifyLowChi) {
          this.chiFlash = 0.34;
          EB.audio.lowChi();
        }
        return false;
      }

      if (useChi) {
        this.chi = Math.max(0, this.chi - chiCost);
        this.chiRegenDelay = T.CHI_REGEN_DELAY;
      }

      this.charging = false;
      this.chargeTime = 0;
      this.chargeNotified = false;
      this.lightningCooldown = cd;
      this.bendCooldown = Math.max(this.bendCooldown, isNova ? 0.2 : 0.24);
      this.castAnim = 0.28;
      this.scaleX = 1.2;
      this.scaleY = 0.86;

      if (autoAim && opponent) {
        this.facing = opponent.x >= this.x ? 1 : -1;
      }

      const ox = this.x + Math.cos(this.aimAngle) * 26;
      const oy = this.y - this.height * 0.56 + Math.sin(this.aimAngle) * 12;

      if (EB.audio.castLightning) EB.audio.castLightning();
      world.addRing(ox, oy, isNova ? 44 : 38, EB.COLORS.lightning, 3.4, 0.24);
      world._spawnSparks(ox, oy, EB.COLORS.lightningCore, isNova ? 8 : 5);

      if (isNova) {
        // Nova: wild twin-forked Storm Lightning + agile recoil hop!
        const jitter = (Math.random() - 0.5) * (unhinged ? 0.1 : 0.06);
        const sideSign = Math.random() < 0.5 ? -1 : 1;
        const wildOffset = sideSign * (0.24 + Math.random() * 0.12);
        world.spawnLightning({
          owner: this.index,
          angle: this.aimAngle + jitter,
          length: 515,
          damage: 12.5,
          knockback: 310,
          telegraph: 0.05,
        });
        world.spawnLightning({
          owner: this.index,
          angle: this.aimAngle + wildOffset,
          length: 410,
          damage: 9,
          knockback: 240,
          telegraph: 0.065,
        });
        this.vx -= this.facing * 125;
        this.vy = Math.min(this.vy, -95);
        if (Math.random() < 0.3) {
          const quips = ["ZAP-HA!", "MORE LIGHTNING!", "BLUE FIRE!", "HEHE!"];
          world.addCallout(this.x, this.y - 76, quips[Math.floor(Math.random() * quips.length)], "#0d3b66", "#d4f2ff");
        }
      } else {
        world.spawnLightning({
          owner: this.index,
          angle: this.aimAngle,
          length: 490,
          damage: 14,
          knockback: 315,
          telegraph: 0.055,
        });
      }
      return true;
    }

    _releaseBend(charged, opponent, world, autoAim, useChi = true) {
      this.charging = false;
      this.chargeTime = 0;
      this.chargeNotified = false;

      if (useChi) {
        // Spend Chi (fall back cleanly to tap if somehow below charged cost)
        const useCharged = charged && this.chi >= T.CHI_CHARGE_COST;
        const cost = useCharged ? T.CHI_CHARGE_COST : T.CHI_TAP_COST;
        if (this.chi < cost) {
          this.chiFlash = 0.34;
          EB.audio.lowChi();
          return;
        }
        this.chi = Math.max(0, this.chi - cost);
        this.chiRegenDelay = useCharged ? T.CHI_REGEN_DELAY + 0.15 : T.CHI_REGEN_DELAY;
        charged = useCharged;
      }

      const baseCd = this.config.tapCooldown || T.BEND_COOLDOWN;
      this.bendCooldown = charged ? baseCd * 1.25 : baseCd;
      this.castAnim = 0.24;
      this.scaleX = 1.18;
      this.scaleY = 0.88;

      if (autoAim && opponent) {
        this.facing = opponent.x >= this.x ? 1 : -1;
      }

      const elem = this.getActiveElement();
      const ox = this.x + Math.cos(this.aimAngle) * 28;
      const oy = this.y - this.height * 0.56 + Math.sin(this.aimAngle) * 14;

      if (elem === "water") {
        if (charged) {
          // Charged Water -> Frost Lance (3 crisp Ice Shards with volley follow-up chip!)
          EB.audio.castIce();
          for (let i = -1; i <= 1; i++) {
            const ang = this.aimAngle + i * 0.1;
            const spd = 720;
            world.spawnParticle({
              type: "ice",
              owner: this.index,
              x: ox,
              y: oy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 28,
              radius: 12,
              damage: 10,
              volleyChip: 3,
              charged: true,
              angVel: 0,
              rotation: ang,
            });
          }
          world.addRing(ox, oy, 38, EB.COLORS.ice, 3, 0.25);
        } else {
          // Tap Water -> Iconic flowing Water Whip! (Extra reach & splash when standing in water!)
          EB.audio.castWaterWhip();
          const empowered = !!this.inWater;
          world.spawnWaterWhip({
            owner: this.index,
            angle: this.aimAngle,
            length: empowered ? 285 : 250,
            damage: empowered ? 10 : 8.5,
            knockback: empowered ? 300 : 265,
            empowered,
          });
          if (empowered) {
            world.addRing(this.x, this.y - 6, 48, EB.COLORS.waterLight, 3, 0.24);
          }
        }
      } else if (elem === "fire") {
        if (charged) {
          // Charged Fire -> Solar Stream (blazing 4-orb volley with multi-hit chip that melts stones into Lava!)
          EB.audio.castFire(true);
          for (let i = 0; i < 4; i++) {
            const spread = (i - 1.5) * 0.08;
            const ang = this.aimAngle + spread;
            const spd = 685 + i * 27;
            world.spawnParticle({
              type: "fire",
              owner: this.index,
              x: ox,
              y: oy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              radius: 15,
              damage: 11.5,
              volleyChip: 4,
              charged: true,
              maxAge: 1.55,
            });
          }
          world.addRing(ox, oy, 46, EB.COLORS.fire, 4, 0.26);
        } else {
          // Tap Fire -> Bright snappy Ember Bolt
          EB.audio.castFire(false);
          const spd = 725;
          world.spawnParticle({
            type: "fire",
            owner: this.index,
            x: ox,
            y: oy,
            vx: Math.cos(this.aimAngle) * spd,
            vy: Math.sin(this.aimAngle) * spd,
            radius: 14,
            damage: 11.5,
          });
        }
      } else if (elem === "bluefire") {
        // Secret Nova: Intense blazing BLUE FIRE with slightly wild spread!
        const unhinged = this.hp < this.maxHp * 0.45;
        const chaos = unhinged ? 0.13 : 0.085;
        if (charged) {
          EB.audio.castFire(true, true);
          for (let i = -2; i <= 2; i++) {
            const ang = this.aimAngle + i * 0.085 + (Math.random() - 0.5) * chaos;
            const spd = 735 + Math.abs(i) * 18;
            world.spawnParticle({
              type: "fire",
              blueFlame: true,
              owner: this.index,
              x: ox,
              y: oy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              radius: 14.5,
              damage: 11,
              volleyChip: 3.5,
              charged: true,
              maxAge: 1.5,
            });
          }
          world.addRing(ox, oy, 48, EB.COLORS.blueFire, 4, 0.26);
          if (Math.random() < 0.26) {
            world.addCallout(this.x, this.y - 76, "BLUE INFERNO!", "#0c3a80", "#d4f0ff");
          }
        } else {
          EB.audio.castFire(false, true);
          const ang = this.aimAngle + (Math.random() - 0.5) * chaos;
          const spd = 785;
          world.spawnParticle({
            type: "fire",
            blueFlame: true,
            owner: this.index,
            x: ox,
            y: oy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 13.5,
            damage: 11,
          });
        }
      } else if (elem === "earth") {
        // If Petra already has a raised Stone Wall in front of her, shove it forward!
        const dir = autoAim && opponent ? (opponent.x >= this.x ? 1 : -1) : this.facing;
        const pushPillar = world.findPushablePillar(this, dir);
        if (pushPillar) {
          this.facing = dir;
          world.pushPillar(pushPillar, dir, charged, this);
          return;
        }

        // If there are rocks on the ground near Petra, kick them instead of raising a new one!
        const groundRocks = world.findKickableGroundRocks(this, dir, charged);
        if (groundRocks.length > 0) {
          this.facing = dir;
          world.kickGroundRocks(groundRocks, dir, charged, this, opponent, autoAim);
          return;
        }

        // Otherwise draw real rock straight up from the ground, then KICK it!
        const spot = this._findEarthDrawSpot(dir, world);
        this.facing = dir;
        this.earthStompAnim = charged ? 0.17 : 0.13;
        this.scaleX = 1.15;
        this.scaleY = 0.85;
        EB.audio.earthRaise();
        world.addRing(spot.x, spot.y - 4, charged ? 54 : 38, EB.COLORS.earthLight, 2.8, 0.25);
        world.spawnRisingRock({
          owner: this.index,
          groundX: spot.x,
          surfaceY: spot.y,
          radius: charged ? 24 : 16,
          charged,
          dir,
          autoAim,
        });
      } else if (elem === "air") {
        if (charged) {
          // Charged Air -> Swirling Mini Cyclone!
          EB.audio.castAir(true);
          const dirX = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
          world.spawnParticle({
            type: "cyclone",
            owner: this.index,
            x: ox + dirX * 14,
            y: this.y - 44,
            vx: dirX * 270,
            vy: 0,
            radius: 38,
            damage: 9,
            knockback: 430,
            charged: true,
            maxAge: 2.0,
          });
          world.addRing(ox, oy, 48, EB.COLORS.air, 3, 0.28);
        } else {
          // Tap Air -> Fast deflecting Gale Crescent!
          EB.audio.castAir(false);
          const spd = 760;
          world.spawnParticle({
            type: "air",
            owner: this.index,
            x: ox,
            y: oy,
            vx: Math.cos(this.aimAngle) * spd,
            vy: Math.sin(this.aimAngle) * spd,
            radius: 21,
            damage: 7,
            knockback: 400,
            rotation: this.aimAngle,
            angVel: 0,
          });
        }
      } else if (elem === "fan") {
        if (charged) {
          // Charged Satsuki -> Cyclone Fan Throw (spinning golden war fan + deflecting gust!)
          if (EB.audio.fanSlash) EB.audio.fanSlash(true);
          const spd = 665;
          world.spawnParticle({
            type: "fan_blade",
            owner: this.index,
            x: ox,
            y: oy,
            vx: Math.cos(this.aimAngle) * spd,
            vy: Math.sin(this.aimAngle) * spd,
            radius: 23,
            damage: 12.5,
            knockback: 375,
            charged: true,
          });
          world.addRing(ox, oy, 44, EB.COLORS.fanGold, 3.5, 0.26);
        } else {
          // Tap Satsuki -> Fan Slash (crisp martial arc that cuts & deflects incoming projectiles!)
          if (EB.audio.fanSlash) EB.audio.fanSlash(false);
          const dirX = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
          this.vx += dirX * 185;
          world.spawnSlash({
            owner: this.index,
            kind: "fan_slash",
            x: this.x,
            y: this.y - this.height * 0.52,
            angle: this.aimAngle,
            reach: 128,
            arcHalf: 0.96,
            damage: 10.5,
            knockback: 295,
            deflects: true,
            pillarDamage: 10,
            duration: 0.23,
          });
          world.addRing(ox, oy, 34, EB.COLORS.fanGold, 2.8, 0.2);
        }
      } else if (elem === "boomerang") {
        const hasBoomerangOut = world.hasActiveBoomerang && world.hasActiveBoomerang(this.index);
        if (charged && !hasBoomerangOut) {
          // Charged Torin -> Single Returning Boomerang (cannot spam — only 1 boomerang exists at a time!)
          if (EB.audio.boomerangThrow) EB.audio.boomerangThrow();
          const spd = 795;
          world.spawnParticle({
            type: "boomerang",
            owner: this.index,
            originOwner: this.index,
            x: ox,
            y: oy,
            vx: Math.cos(this.aimAngle) * spd,
            vy: Math.sin(this.aimAngle) * spd - 16,
            radius: 20,
            mass: 2.8,
            damage: 14,
            knockback: 310,
            charged: true,
            returnTime: 0.58,
          });
          world.addRing(ox, oy, 38, EB.COLORS.boomerang, 3.2, 0.24);
        } else {
          // Tap Torin (or Charged while Boomerang is already mid-flight!) -> Dark-Iron Starsteel Sword Slash!
          const heavySword = charged && hasBoomerangOut;
          if (EB.audio.fanSlash) EB.audio.fanSlash(heavySword);
          if (EB.audio.bladeClink) EB.audio.bladeClink();
          const dirX = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
          if (heavySword) {
            this.vx = dirX * 485;
            this.vy = Math.min(this.vy, -135);
          } else {
            this.vx += dirX * 260;
          }
          world.spawnSlash({
            owner: this.index,
            kind: "meteor_sword",
            x: this.x,
            y: this.y - this.height * 0.52,
            angle: this.aimAngle,
            reach: heavySword ? 146 : 132,
            arcHalf: heavySword ? 1.02 : 0.96,
            damage: heavySword ? 16 : 11.5,
            knockback: heavySword ? 365 : 300,
            kbY: heavySword ? -260 : -235,
            cutsFire: true,
            pillarDamage: heavySword ? 18 : 12,
            duration: heavySword ? 0.27 : 0.24,
          });
          world.addRing(ox, oy, heavySword ? 46 : 36, EB.COLORS.meteorGlow, heavySword ? 3.6 : 2.8, 0.24);
        }
      } else if (elem === "dagger") {
        if (charged) {
          // Charged Vesper -> 5-blade Pinning Volley (tight deadly spread + multi-hit chip + PINNED slow!)
          if (EB.audio.bladeThrow) EB.audio.bladeThrow(true);
          for (let i = -2; i <= 2; i++) {
            const ang = this.aimAngle + i * 0.052;
            const spd = 865 - Math.abs(i) * 16;
            world.spawnParticle({
              type: "dagger",
              owner: this.index,
              x: ox,
              y: oy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              radius: 12,
              damage: 10,
              volleyChip: 5,
              knockback: 195,
              pins: true,
              charged: true,
              rotation: ang,
            });
          }
          world.addRing(ox, oy, 42, EB.COLORS.dagger, 3.2, 0.24);
        } else {
          // Tap Vesper -> Stiletto Pair (2 razor-fast knives; landing both deals 15.5 crisp dmg!)
          if (EB.audio.bladeThrow) EB.audio.bladeThrow(false);
          for (let i = 0; i < 2; i++) {
            const ang = this.aimAngle + (i === 0 ? -0.016 : 0.016);
            const spd = i === 0 ? 910 : 850;
            world.spawnParticle({
              type: "dagger",
              owner: this.index,
              x: ox - Math.cos(ang) * (i * 12),
              y: oy - Math.sin(ang) * (i * 12) + (i === 0 ? -2.5 : 2.5),
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              radius: 12,
              damage: 9.5,
              volleyChip: 6,
              knockback: 165,
              pins: false,
              rotation: ang,
            });
          }
        }
      } else if (elem === "chi") {
        const dirX = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
        if (charged) {
          // Charged Juno -> Cartwheel Flurry (blazing acrobat rush + long Chi Seal!)
          if (EB.audio.fanSlash) EB.audio.fanSlash(true);
          this.vx = dirX * 580;
          this.vy = Math.min(this.vy, -160);
          this.flipAnim = 0.34;
          this.flipDir = dirX;
          world.spawnSlash({
            owner: this.index,
            kind: "chi_flurry",
            x: this.x,
            y: this.y - this.height * 0.52,
            angle: this.aimAngle,
            reach: 130,
            arcHalf: 1.06,
            damage: 14,
            knockback: 340,
            kbY: -255,
            chiBlockDur: T.CHI_BLOCK_CHARGE_DURATION,
            pillarDamage: 9,
            duration: 0.32,
          });
          world.addRing(ox, oy, 44, EB.COLORS.chi, 3.4, 0.26);
        } else {
          // Tap Juno -> Chi Strike (fast acrobatic somersault jab + Chi Seal!)
          if (EB.audio.fanSlash) EB.audio.fanSlash(false);
          this.vx = dirX * 475;
          this.vy = Math.min(this.vy, -125);
          this.flipAnim = 0.24;
          this.flipDir = dirX;
          world.spawnSlash({
            owner: this.index,
            kind: "chi_strike",
            x: this.x,
            y: this.y - this.height * 0.52,
            angle: this.aimAngle,
            reach: 112,
            arcHalf: 0.96,
            damage: 10.5,
            knockback: 255,
            kbY: -225,
            chiBlockDur: T.CHI_BLOCK_TAP_DURATION,
            pillarDamage: 7,
            duration: 0.25,
          });
          world.addRing(ox, oy, 32, EB.COLORS.chiLight, 2.8, 0.2);
        }
      }
    }

    _resolveCollisions(prevY, world, dropThroughPlatforms = false) {
      if (world && world.isPlatformer && world.resolveFighterCollisions) {
        world.resolveFighterCollisions(this, prevY, dropThroughPlatforms);
        return;
      }
      // Side Walls (safe enclosed arena!)
      if (this.x - this.radius < W.WALL_LEFT) {
        this.x = W.WALL_LEFT + this.radius;
        if (this.vx < 0) this.vx = -this.vx * 0.25;
      } else if (this.x + this.radius > W.WALL_RIGHT) {
        this.x = W.WALL_RIGHT - this.radius;
        if (this.vx > 0) this.vx = -this.vx * 0.25;
      }

      // Ceiling (leave clean room above head when flying on Wind Glider!)
      const minFeetY = W.CEIL_Y + this.height + (this.gliderOpen > 0.2 ? 38 : 0);
      if (this.y < minFeetY) {
        this.y = minFeetY;
        if (this.vy < 0) this.vy = 0;
      }

      let landed = false;

      // One-way Arena Platforms (skip while deliberately diving downward on Sky Trance Glider!)
      if (this.vy >= 0 && !dropThroughPlatforms) {
        for (const plat of world.arena.platforms) {
          if (this.x + this.radius * 0.65 > plat.x && this.x - this.radius * 0.65 < plat.x + plat.w) {
            if (prevY <= plat.y + 8 && this.y >= plat.y) {
              this.y = plat.y;
              this.vy = 0;
              landed = true;
              break;
            }
          }
        }
      }

      // Raised Earth Pillars (stand on top OR solid block on sides!)
      for (const pl of world.pillars) {
        if (pl.dead || pl.h < 12) continue;
        const left = pl.x - pl.w * 0.5;
        const right = pl.x + pl.w * 0.5;
        const top = pl.groundY - pl.h;
        if (this.x + this.radius > left && this.x - this.radius < right && this.y > top && this.y - this.height < pl.groundY) {
          if (prevY <= top + 12 && this.vy >= 0) {
            this.y = top;
            this.vy = 0;
            landed = true;
          } else {
            // Gently push fighter outside pillar wall without ever pushing past arena walls
            if (this.x < pl.x) {
              const pushedX = left - this.radius;
              if (pushedX >= W.WALL_LEFT + this.radius) {
                this.x = pushedX;
                if (this.vx > 0) this.vx = 0;
              } else {
                this.y = top;
                this.vy = 0;
                landed = true;
              }
            } else {
              const pushedX = right + this.radius;
              if (pushedX <= W.WALL_RIGHT - this.radius) {
                this.x = pushedX;
                if (this.vx < 0) this.vx = 0;
              } else {
                this.y = top;
                this.vy = 0;
                landed = true;
              }
            }
          }
        }
      }

      // Main Arena Floor
      if (this.y >= W.FLOOR_Y) {
        this.y = W.FLOOR_Y;
        if (!this.onGround && this.vy > 220) {
          this.scaleX = 1.18;
          this.scaleY = 0.84;
        }
        this.vy = 0;
        landed = true;
      }

      this.onGround = landed;
    }

    _updateScarf(dt, world) {
      const id = this.config.id;
      const anchorOffsetY =
        id === "water" || id === "chi"
          ? 50
          : id === "earth"
            ? 56
            : id === "boomerang"
              ? 55
              : 38;
      const anchorOffsetX = id === "water" || id === "chi" || id === "boomerang" ? 9 : 6;
      const anchorX = this.x - this.facing * anchorOffsetX;
      const anchorY = this.y - anchorOffsetY;
      this.scarf[0].x = anchorX;
      this.scarf[0].y = anchorY;

      const windX = -this.facing * (id === "air" ? 65 : id === "chi" ? 54 : 42) + Math.sin(this.animTime * 4.2) * 18;
      const segLen = id === "air" ? 8.5 : id === "boomerang" ? 5.2 : id === "water" || id === "chi" ? 6.8 : 7.0;
      for (let i = 1; i < this.scarf.length; i++) {
        const prev = this.scarf[i - 1];
        const curr = this.scarf[i];
        curr.x += (windX - this.vx * 0.14) * dt;
        curr.y += ((id === "water" || id === "chi" ? 92 : 55) + Math.cos(this.animTime * 5 + i) * 14) * dt;
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        curr.x = prev.x + (dx / dist) * segLen;
        curr.y = prev.y + (dy / dist) * segLen;
      }
    }
  }

  EB.Fighter = Fighter;
})();
