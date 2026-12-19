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
      this.maxHp = config.maxHp || T.MAX_HP;
      this.maxJumps = config.maxJumps || T.MAX_JUMPS;
      this.animTime = index * 1.7;
      this.scarf = [];
      for (let i = 0; i < 6; i++) {
        this.scarf.push({ x: spawn.x, y: spawn.y - 36 });
      }
      this._initRuntimeState(spawn, 0);
    }

    _initRuntimeState(spawn, initialBendCooldown = 0) {
      this.x = spawn.x;
      this.y = spawn.y;
      this.vx = 0;
      this.vy = 0;
      this.facing = this.index === 0 ? 1 : -1;

      this.hp = this.maxHp;
      this.displayHp = this.maxHp;
      this.regenDelay = 0;

      // Chi energy (prevents attack spamming & rewards tactical rhythm!)
      this.chi = T.CHI_MAX;
      this.chiRegenDelay = 0;
      this.chiFlash = 0;

      // Movement state
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.jumpsLeft = this.maxJumps;
      this.onIce = false;
      this.inWater = false;

      // Combat & timing state
      this.aimAngle = this.index === 0 ? 0 : Math.PI;
      this.bendCooldown = initialBendCooldown;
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
      this.limbLockTimer = 0;
      this.pinnedTimer = 0;
      this.rootedTimer = 0;
      this.frozenTimer = 0;
      this.caltropSlowTimer = 0;
      this.parryBoostTimer = 0;
      this.riposteTimer = 0;
      this.cleaveBuffTimer = 0;
      this.fanComboStep = 0;
      this.fanComboResetTimer = 0;
      this.whirlwindAnim = 0;
      this.flipAnim = 0;
      this.flipDur = 0.34;
      this.flipDir = this.facing;
      this.lastFlipWasDirectional = false;
      this.lastMoveDir = 0;

      // Elemental & martial specialty states
      this.redirectTimer = 0;
      this.redirectIFrames = 0;
      this.flameSweepAnim = 0;
      this.fireJetAnim = 0;
      this.unhingedNotified = false;
      this.seismicPulseTimer = 0;
      this.seismicTarget = null;
      this.stompDiving = false;
      this.slamCooldown = 0;
      this.stonePoiseTimer = 0;
      this.counterFlickCooldown = 0;
      this.sprintRunTime = 0;
      this.sprintDir = 0;
      this.airScooterActive = false;
      this.waterHealTime = 0;
      this.waterHealing = false;
      this.octopusActive = false;
      this.wallTouchDir = 0;
      this.headBounceCooldown = 0;

      // Zephyr's Meditation -> Sky Trance & Wind Glider flight state
      this.tranceTimer = 0;
      this.meditateTime = 0;
      this.meditating = false;
      this.tranceDownSuppress = false;
      this.gliderOpen = 0;
      this.gliderTilt = 0;

      // Maren's pressurized Water Jet hover/flight state (full tank in Obstacle Run/Sandbox, compact spout in Duels!)
      this.waterJetMaxFuel = T.WATER_JET_MAX_FUEL;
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
      for (let i = 0; i < this.scarf.length; i++) {
        this.scarf[i].x = this.x - this.facing * i * 7;
        this.scarf[i].y = this.y - 36;
      }
    }

    getActiveElement() {
      return this.config.id;
    }

    isSkyTrance() {
      return this.config.id === "air" && this.tranceTimer > 0;
    }

    isGliding() {
      return this.isSkyTrance() && !this.onGround && this.hitstun <= 0 && this.frozenTimer <= 0 && this.rootedTimer <= 0;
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
      this._initRuntimeState(spawn, 0.25);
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

      // Fire, Lava, Lightning, or Cyclone instantly melts Maren's Flash-Freeze trap!
      if (
        this.frozenTimer > 0 &&
        (elemType === "fire" || elemType === "lava" || elemType === "lightning" || elemType === "fire_dagger" || elemType === "cyclone")
      ) {
        this.frozenTimer = 0;
      }

      // Petra's Heavy Tank mass & Stone-Armor poise reduce knockback and resist light flinch!
      const isHeavyEarth = this.config.id === "earth";
      const hasPoise = isHeavyEarth && this.stonePoiseTimer > 0 && damage < 13;
      const kbScale = isHeavyEarth ? (hasPoise ? 0.35 : T.PETRA_KB_MULT) : 1.0;

      if (!hasPoise) {
        this.hitstun = 0.14;
        this.vx = kbX * kbScale;
        this.vy = Math.min(this.vy, kbY * (isHeavyEarth ? 0.86 : 1.0));
        this.onGround = false;
        this.stompDiving = false;
        this.charging = false;
        this.chargeTime = 0;
        this.chargeNotified = false;
        this.shielding = false;
        this.waterHealing = false;
        this.waterHealTime = 0;
        this.octopusActive = false;
      } else {
        this.vx += kbX * 0.22;
      }
      this.waterHealing = false;
      this.waterHealTime = 0;
      this.scaleX = 1.24;
      this.scaleY = 0.78;
      EB.audio.hit(damage >= 11);
    }

    applyChiBlock(duration) {
      const alreadySealed = this.chiBlockedTimer > 0.12;
      this.chiBlockedTimer = Math.max(this.chiBlockedTimer, duration);
      this.chi = Math.max(0, this.chi - T.CHI_BLOCK_DRAIN);
      this.chiRegenDelay = Math.max(this.chiRegenDelay, duration * 0.65);
      this.charging = false;
      this.chargeTime = 0;
      this.chargeNotified = false;
      if (alreadySealed) {
        this.limbLockTimer = Math.max(this.limbLockTimer, T.LIMB_LOCK_DURATION);
        this.shielding = false;
        this.shieldBrokenCooldown = Math.max(this.shieldBrokenCooldown, T.LIMB_LOCK_DURATION);
        return "limb_lock";
      }
      return "chi_seal";
    }

    applyPinned(duration) {
      this.pinnedTimer = Math.max(this.pinnedTimer, duration);
    }

    applyRooted(duration) {
      this.rootedTimer = Math.max(this.rootedTimer, duration);
      this.vx *= 0.15;
    }

    applyFrozen(duration) {
      this.frozenTimer = Math.max(this.frozenTimer, duration);
      this.vx *= 0.1;
    }

    blockHit(drain, pushX) {
      this.shieldEnergy = Math.max(0, this.shieldEnergy - drain);
      this.shieldFlash = 0.2;
      // Smart defense rewards a small Chi boost!
      this.chi = Math.min(T.CHI_MAX, this.chi + T.CHI_BLOCK_BONUS);
      // Torin's Iron Brace holds his ground with zero horizontal knockback!
      if (this.config.id !== "boomerang") {
        this.vx += pushX * 0.2;
      }
      this.scaleX = 1.12;
      this.scaleY = 0.9;
      EB.audio.shieldBlock();
      if (this.shieldEnergy <= 0) {
        this.shielding = false;
        this.waterHealing = false;
        this.waterHealTime = 0;
        this.octopusActive = false;
        this.shieldBrokenCooldown = 0.85;
      }
    }

    update(dt, input, opponent, world, options) {
      this.animTime += dt;
      this.displayHp += (this.hp - this.displayHp) * Math.min(1, dt * 8);

      if (this.inBubble) {
        this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
        this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);
        this.vx = 0;
        this.vy = 0;
        this.waterJetActive = false;
        this.shielding = false;
        this.charging = false;
        this.chargeTime = 0;
        this.chargeNotified = false;
        this.stompDiving = false;
        this.meditating = false;
        this._updateScarf(dt);
        return;
      }

      // Gentle HP recovery delay (ticks in Sandbox & Training Dojo; Sandbox also auto-heals)
      if (options.sandbox || options.dojo) {
        this.regenDelay = Math.max(0, this.regenDelay - dt);
      }
      if (options.sandbox) {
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
      if (this.limbLockTimer > 0) this.limbLockTimer = Math.max(0, this.limbLockTimer - dt);
      if (this.pinnedTimer > 0) this.pinnedTimer = Math.max(0, this.pinnedTimer - dt);
      if (this.rootedTimer > 0) this.rootedTimer = Math.max(0, this.rootedTimer - dt);
      if (this.frozenTimer > 0) this.frozenTimer = Math.max(0, this.frozenTimer - dt);
      if (this.caltropSlowTimer > 0) this.caltropSlowTimer = Math.max(0, this.caltropSlowTimer - dt);
      if (this.parryBoostTimer > 0) this.parryBoostTimer = Math.max(0, this.parryBoostTimer - dt);
      if (this.riposteTimer > 0) this.riposteTimer = Math.max(0, this.riposteTimer - dt);
      if (this.cleaveBuffTimer > 0) this.cleaveBuffTimer = Math.max(0, this.cleaveBuffTimer - dt);
      if (this.fanComboResetTimer > 0) {
        this.fanComboResetTimer = Math.max(0, this.fanComboResetTimer - dt);
        if (this.fanComboResetTimer === 0) this.fanComboStep = 0;
      }
      if (this.whirlwindAnim > 0) this.whirlwindAnim = Math.max(0, this.whirlwindAnim - dt);
      if (this.redirectTimer > 0) this.redirectTimer = Math.max(0, this.redirectTimer - dt);
      if (this.redirectIFrames > 0) this.redirectIFrames = Math.max(0, this.redirectIFrames - dt);
      if (this.flameSweepAnim > 0) this.flameSweepAnim = Math.max(0, this.flameSweepAnim - dt);
      if (this.fireJetAnim > 0) this.fireJetAnim = Math.max(0, this.fireJetAnim - dt);
      if (this.stonePoiseTimer > 0) this.stonePoiseTimer = Math.max(0, this.stonePoiseTimer - dt);
      if (this.slamCooldown > 0) this.slamCooldown = Math.max(0, this.slamCooldown - dt);
      if (this.counterFlickCooldown > 0) this.counterFlickCooldown = Math.max(0, this.counterFlickCooldown - dt);
      if (this.headBounceCooldown > 0) this.headBounceCooldown = Math.max(0, this.headBounceCooldown - dt);
      if (this.flipAnim > 0) {
        this.flipAnim = Math.max(0, this.flipAnim - dt);
        if (this.flipAnim <= 0) this.lastFlipWasDirectional = false;
      }
      if (this.tranceTimer > 0) this.tranceTimer = Math.max(0, this.tranceTimer - dt);

      // Spring squash-and-stretch back to 1,1
      this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
      this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);

      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      this.lastMoveDir = moveDir;
      const upPressed = (input.up && !this.prevUp) || !!input.upTap;
      const downPressed = (input.down && !this.prevDown) || !!input.downTap;
      const bendPressed = (input.bend && !this.prevBend) || !!input.bendTap;
      const bendReleased = !input.bend && this.prevBend;
      const isImmobilized = this.frozenTimer > 0 || this.rootedTimer > 0;
      if (isImmobilized) {
        this.charging = false;
        this.chargeTime = 0;
        this.chargeNotified = false;
        this.shielding = false;
        this.waterHealing = false;
        this.waterHealTime = 0;
        this.octopusActive = false;
      }

      this.prevUp = !!input.up;
      this.prevDown = !!input.down;
      this.prevBend = !!input.bend;

      // Update Auto-Aim or Directional Aim (supports Solo Platformer target-locking too!)
      const canTurn = this.hitstun <= 0 && !isImmobilized && !this.meditating;
      this._updateAim(opponent, moveDir, input.up, options.autoAim, world, dt, canTurn);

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
        !isImmobilized &&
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

      // KENJI & SECRET NOVA OFFENSIVE DOWN ABILITIES (No Shield — pure fire offense!)
      const useChi = options.useChi !== false;
      const isNoBlockFire = this.config.id === "fire" || this.config.id === "bluefire";
      if (this.config.id === "fire" && (downPressed || input.down) && this.hitstun <= 0 && !isImmobilized) {
        if (this.lightningCooldown <= 0 && this.bendCooldown <= 0) {
          this._castKenjiSweep(opponent, world, options.autoAim, useChi, downPressed);
        }
      } else if (this.config.id === "bluefire" && (downPressed || input.down) && this.hitstun <= 0 && !isImmobilized) {
        if (this.lightningCooldown <= 0 && this.bendCooldown <= 0) {
          this._castLightning(opponent, world, options.autoAim, useChi, downPressed);
        }
      }

      // TORIN TACTICAL RECALL: Pressing Down while Boomerang is outbound snaps it straight back!
      if (this.config.id === "boomerang" && downPressed && this.hitstun <= 0 && !isImmobilized && world.recallBoomerang) {
        if (world.recallBoomerang(this.index)) {
          this.shieldSuppressUntilRelease = true;
        }
      }

      // PETRA AERIAL SEISMIC SLAM: Pressing Down mid-air slams straight into the floor!
      if (
        this.config.id === "earth" &&
        downPressed &&
        !this.onGround &&
        !this.stompDiving &&
        this.slamCooldown <= 0 &&
        this.hitstun <= 0 &&
        !isImmobilized &&
        this.limbLockTimer <= 0
      ) {
        if (this.chiBlockedTimer > 0 || (useChi && this.chi < T.PETRA_SLAM_CHI_COST)) {
          this.chiFlash = 0.34;
          EB.audio.lowChi();
        } else {
          if (useChi) {
            this.chi = Math.max(0, this.chi - T.PETRA_SLAM_CHI_COST);
            this.chiRegenDelay = T.CHI_REGEN_DELAY;
          }
          this.slamCooldown = T.PETRA_SLAM_COOLDOWN;
          this.stompDiving = true;
          this.vy = Math.max(this.vy, T.PETRA_STOMP_VY);
          this.vx *= 0.3;
          this.stonePoiseTimer = 0.45;
          this.shieldSuppressUntilRelease = true;
          world.addRing(this.x, this.y - 26, 36, EB.COLORS.earthLight, 3, 0.22);
        }
      }

      // PETRA SEISMIC SENSE: Barefoot ground awareness detects grounded opponents!
      if (this.config.id === "earth" && this.onGround && this.hitstun <= 0) {
        this.seismicPulseTimer -= dt;
        if (this.seismicPulseTimer <= 0) {
          this.seismicPulseTimer = 0.95;
          world.addRing(this.x, this.y - 2, 68, "rgba(210, 232, 190, 0.52)", 2, 0.44);
        }
        if (
          opponent &&
          opponent.onGround &&
          Math.abs(opponent.x - this.x) <= T.PETRA_SEISMIC_RANGE &&
          Math.abs(opponent.y - this.y) <= 135
        ) {
          this.seismicTarget = { x: opponent.x, y: opponent.y };
        } else {
          this.seismicTarget = null;
        }
      } else {
        this.seismicTarget = null;
      }

      // Nova's crackling blue-electric sparks + 2-phase shift ("UNHINGED!" below 45% HP!)
      if (this.config.id === "bluefire") {
        const unhinged = this.hp < this.maxHp * T.NOVA_UNHINGED_RATIO;
        if (unhinged && !this.unhingedNotified) {
          this.unhingedNotified = true;
          world.addRing(this.x, this.y - 30, 72, EB.COLORS.blueFire, 4, 0.4);
          world.addRing(this.x, this.y - 30, 46, EB.COLORS.lightningCore, 2.5, 0.3);
          world.addCallout(this.x, this.y - 84, "UNHINGED!", "#0c3a80", "#d4f2ff");
          if (EB.audio.castLightning) EB.audio.castLightning();
        } else if (!unhinged) {
          this.unhingedNotified = false;
        }
        if (Math.random() < dt * (unhinged ? 18 : 4.5)) {
          world.spawnParticle({
            type: "spark",
            x: this.x + (Math.random() - 0.5) * 30,
            y: this.y - 26 - Math.random() * 34,
            vx: (Math.random() - 0.5) * (unhinged ? 185 : 85),
            vy: -40 - Math.random() * 90,
            radius: unhinged ? 3.4 : 2.2,
            color: Math.random() < 0.55 ? EB.COLORS.lightningCore : EB.COLORS.blueFire,
            gravityScale: -0.05,
            maxAge: 0.26,
          });
        }
      }

      // HOLD-DOWN ELEMENTAL SHIELD (Fire/Bluefire have NO shield; Limb Lock also disables shield!)
      const wantsShield =
        !isNoBlockFire &&
        (!!input.down || downPressed) &&
        !this.meditating &&
        !this.stompDiving &&
        !this.isGliding() &&
        !isImmobilized &&
        this.limbLockTimer <= 0 &&
        this.hitstun <= 0 &&
        this.shieldBrokenCooldown <= 0 &&
        !this.shieldSuppressUntilRelease;
      if (wantsShield && (this.shielding || this.shieldEnergy >= T.SHIELD_MIN_TO_START)) {
        if (!this.shielding) {
          this.shielding = true;
          this.charging = false;
          this.chargeTime = 0;
          this.chargeNotified = false;
          this.scaleX = 1.14;
          this.scaleY = 0.86;
          EB.audio.shieldRaise();
          if (this.shieldPulseCooldown <= 0) {
            this._triggerShieldPulse(opponent, world, options.fighters, options.autoAim);
            this.shieldPulseCooldown = T.SHIELD_PULSE_COOLDOWN;
          }
        }
        // Maren's Octopus Form activates when shielding in/near water or ice; Holding Down on water/ice channels Healing Waters!
        if (this.config.id === "water") {
          const onWaterOrIce = this.inWater || this.onIce;
          this.octopusActive =
            onWaterOrIce || !!(world.hasWaterNearby && world.hasWaterNearby(this.x, this.y, 145));
          if (this.onGround && onWaterOrIce && this.hp < this.maxHp) {
            this.waterHealTime += dt;
            if (this.waterHealTime >= T.WATER_HEAL_DELAY) {
              this.waterHealing = true;
              this.hp = Math.min(this.maxHp, this.hp + T.WATER_HEAL_RATE * dt);
              if (EB.audio.waterHealPulse) EB.audio.waterHealPulse();
              if (Math.random() < dt * 10) {
                world.spawnParticle({
                  type: "spark",
                  x: this.x + (Math.random() - 0.5) * 32,
                  y: this.y - 12 - Math.random() * 28,
                  vx: (Math.random() - 0.5) * 32,
                  vy: -48 - Math.random() * 48,
                  radius: 2.8 + Math.random() * 1.6,
                  color: Math.random() < 0.6 ? "#9be7ff" : "#e8fff8",
                  gravityScale: -0.08,
                  maxAge: 0.44,
                });
              }
            }
          } else {
            this.waterHealTime = 0;
            this.waterHealing = false;
          }
        }
        // Shield drains normally unless Maren is peacefully channeling Healing Waters (still breaks if struck!)
        const drainRate = this.waterHealing ? 0.12 : 1.0;
        this.shieldEnergy = Math.max(0, this.shieldEnergy - dt * drainRate);
        if (this.shieldEnergy <= 0) {
          this.shielding = false;
          this.waterHealing = false;
          this.waterHealTime = 0;
          this.octopusActive = false;
          this.shieldBrokenCooldown = 0.85;
        }
      } else {
        this.shielding = false;
        this.waterHealing = false;
        this.waterHealTime = 0;
        this.octopusActive = false;
        const shieldRegen = this.config.id === "chi" ? T.SHIELD_REGEN_RATE * 1.35 : T.SHIELD_REGEN_RATE;
        this.shieldEnergy = Math.min(T.SHIELD_MAX_ENERGY, this.shieldEnergy + shieldRegen * dt);
      }

      // ZEPHYR AIR SCOOTER PASSIVE: Sprinting continuously on the ground summons his spinning Air Scooter!
      if (
        this.config.id === "air" &&
        this.onGround &&
        !this.shielding &&
        !this.meditating &&
        (!this.charging || this.chargeTime <= 0.15) &&
        this.hitstun <= 0 &&
        !isImmobilized &&
        moveDir !== 0 &&
        Math.abs(this.vx) > 80
      ) {
        if (moveDir === this.sprintDir) {
          this.sprintRunTime += dt;
        } else {
          this.sprintDir = moveDir;
          this.sprintRunTime = 0;
        }
        this.airScooterActive = this.sprintRunTime >= T.AIR_SCOOTER_TIME;
        if (this.airScooterActive && Math.random() < dt * 12) {
          world.spawnParticle({
            type: "spark",
            x: this.x - moveDir * 10 + (Math.random() - 0.5) * 10,
            y: this.y - 4,
            vx: -moveDir * 95 + (Math.random() - 0.5) * 35,
            vy: -25 - Math.random() * 40,
            radius: 2.6 + Math.random() * 1.6,
            color: Math.random() < 0.6 ? "#e9faf6" : EB.COLORS.air,
            gravityScale: -0.05,
            maxAge: 0.28,
          });
        }
      } else {
        this.sprintRunTime = 0;
        this.airScooterActive = false;
      }

      const inTrance = this.isSkyTrance();
      const wasGliding = this.isGliding();
      const pinMult = this.pinnedTimer > 0 ? 0.52 : 1.0;
      const caltropMult = this.caltropSlowTimer > 0 ? 0.62 : 1.0;
      const limbMult = this.limbLockTimer > 0 ? 0.55 : 1.0;
      const parryMult = this.parryBoostTimer > 0 ? 1.26 : 1.0;
      const scooterMult = this.airScooterActive ? T.AIR_SCOOTER_SPEED_MULT : 1.0;

      // Maren's pressurized Water Spout: full tank in Obstacle Run/Sandbox, compact spout in Duels!
      const fullWaterJet = !!(options.allowWaterJet || options.sandbox || options.platformer);
      const maxJetFuel = fullWaterJet ? T.WATER_JET_MAX_FUEL : T.WATER_JET_DUEL_MAX_FUEL;
      this.waterJetMaxFuel = maxJetFuel;
      if (this.waterJetFuel > maxJetFuel) this.waterJetFuel = maxJetFuel;
      const willJump =
        this.jumpBuffer > 0 &&
        this.hitstun <= 0 &&
        !isImmobilized &&
        (this.coyoteTimer > 0 || this.jumpsLeft > 0);
      const canWaterJetNow =
        this.config.id === "water" &&
        !this.onGround &&
        !this.shielding &&
        !isImmobilized &&
        this.hitstun <= 0 &&
        !!input.up &&
        !willJump &&
        this.waterJetFuel > 0.03 &&
        (this.waterJetActive || this.vy > -110);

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
          this.waterJetFuel = Math.min(maxJetFuel, this.waterJetFuel + T.WATER_JET_REFILL_WATER * dt);
        } else if (this.onGround) {
          this.waterJetFuel = Math.min(maxJetFuel, this.waterJetFuel + T.WATER_JET_REFILL_GROUND * dt);
        }
      }

      if (this.hitstun <= 0) {
        if (this.meditating || isImmobilized) {
          this.vx += (0 - this.vx) * Math.min(1, 20 * dt);
        } else if (inTrance && !this.onGround) {
          const shieldScale = this.shielding ? 0.78 : 1.0;
          const targetVx = moveDir * T.TRANCE_FLIGHT_SPEED_X * (this.charging ? 0.85 : 1.0) * shieldScale * pinMult * limbMult;
          this.vx += (targetVx - this.vx) * Math.min(1, 10.5 * dt);
        } else if (this.waterJetActive) {
          const targetVx = moveDir * T.WATER_JET_AIR_SPEED * (this.charging ? 0.82 : 1.0) * pinMult * limbMult;
          this.vx += (targetVx - this.vx) * Math.min(1, 10.5 * dt);
        } else {
          const shieldScale = this.shielding ? 0.25 : 1.0;
          // Maren surges faster in water puddles instead of being slowed!
          const waterTerrainMult = this.inWater ? (this.config.id === "water" ? 1.16 : 0.88) : 1.0;
          const speedMult =
            waterTerrainMult *
            (this.charging ? 0.72 : 1.0) *
            shieldScale *
            pinMult *
            caltropMult *
            limbMult *
            parryMult *
            scooterMult;
          const targetVx = moveDir * this.config.speed * speedMult;
          // Maren skates cleanly on Ice and Zephyr's Air Scooter ignores ice slip!
          const slipsOnIce = this.onIce && !this.shielding && this.config.id !== "water" && !this.airScooterActive;
          const accel = this.flipAnim > 0
            ? (moveDir !== 0 ? 10 : 2.5)
            : this.onGround
              ? (slipsOnIce ? 6.5 : 22)
              : 13;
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

      // Execute Jump / Wall-Kick / Flame-Jet Double Jump / Sky Trance Glider Takeoff!
      if (isImmobilized) {
        this.jumpBuffer = 0;
      } else if (inTrance && this.hitstun <= 0) {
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
      } else if (this.jumpBuffer > 0 && this.hitstun <= 0) {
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
        } else if (this.config.id === "chi" && this.wallTouchDir !== 0) {
          // Juno's Circus Wall-Kick off Arena Walls or Petra's Stone Walls!
          const kickDir = -this.wallTouchDir;
          this.shielding = false;
          this.vx = kickDir * 440;
          this.vy = -this.config.jumpVel * 0.96;
          this.facing = kickDir;
          this.jumpsLeft = Math.max(1, this.jumpsLeft);
          this.jumpBuffer = 0;
          this.wallTouchDir = 0;
          this.flipAnim = 0.3;
          this.flipDur = 0.3;
          this.flipDir = kickDir;
          this.scaleX = 0.78;
          this.scaleY = 1.24;
          world.addRing(this.x, this.y - 24, 38, EB.COLORS.chiLight, 3.2, 0.24);
          world.addCallout(this.x, this.y - 72, "WALL KICK!", "#ffffff", "#de5d87");
          if (EB.audio.wallKick) EB.audio.wallKick();
        } else if (this.jumpsLeft > 0) {
          this.shielding = false;
          this.stompDiving = false;
          this.vy = -this.config.jumpVel * 0.88;
          this.jumpsLeft--;
          this.jumpBuffer = 0;
          this.scaleX = 0.82;
          this.scaleY = 1.2;
          if (this.config.id === "chi") {
            this.flipAnim = 0.26;
            this.flipDur = 0.26;
            this.flipDir = this.facing;
          } else if (this.config.id === "fire" || this.config.id === "bluefire") {
            // Kenji & Nova Flame-Jet Double Jump! (Directional fire boost + melts ice / heats stone below!)
            const isBlue = this.config.id === "bluefire";
            this.fireJetAnim = 0.26;
            if (moveDir !== 0) {
              this.vx += moveDir * (isBlue ? 175 : 135);
            }
            if (world.triggerFireJetBurst) {
              world.triggerFireJetBurst(this, isBlue);
            }
            EB.audio.castFire(false, isBlue);
          }
          world.addRing(this.x, this.y - 6, 30, this.config.accent, 3, 0.22);
          EB.audio.jump(true);
        }
      }

      // Chi regeneration (when Chi is enabled; disabled mode keeps Chi full for unlimited bending!)
      if (!useChi) {
        this.chi = T.CHI_MAX;
        this.chiRegenDelay = 0;
        if (this.chiBlockedTimer <= 0) this.chiFlash = 0;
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
        this.hitstun <= 0 &&
        !isImmobilized &&
        this.chiBlockedTimer <= 0 &&
        (!useChi || this.chi >= T.CHI_TAP_COST)
      ) {
        const pushDir = options.autoAim && opponent ? (opponent.x >= this.x ? 1 : -1) : this.facing;
        if (world.findPushablePillar(this, pushDir)) {
          this.shielding = false;
          this.shieldSuppressUntilRelease = true;
        }
      }

      // Bending Charge / Tap-vs-Hold (single button, drop-proof, optionally Chi-gated!)
      if (
        this.bendBuffer > 0 &&
        !this.charging &&
        !this.shielding &&
        !this.meditating &&
        this.bendCooldown <= 0 &&
        this.hitstun <= 0 &&
        !isImmobilized
      ) {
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
        if (this.chiBlockedTimer > 0 || this.hitstun > 0 || isImmobilized) {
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
                  : this._findEarthDrawSpot(chargeDir, world);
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
        } else if (bendReleased || !input.bend) {
          const isCharged = this.chargeTime >= T.CHARGE_READY_TIME && (!useChi || this.chi >= T.CHI_CHARGE_COST);
          this._releaseBend(isCharged, opponent, world, options.autoAim, useChi);
        }
      }

      // Gravity / Glider Flight / Maren Water Jet & Integration
      const prevY = this.y;
      const wasOnGround = this.onGround;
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

      // Petra's Aerial Seismic Slam lands with a thunderous shockwave + pops 2 kickable rocks!
      if (!wasOnGround && this.onGround && this.stompDiving) {
        this.stompDiving = false;
        this.earthStompAnim = 0.22;
        this.scaleX = 1.3;
        this.scaleY = 0.72;
        if (world.triggerSeismicSlam) {
          world.triggerSeismicSlam(this, options.fighters);
        }
      }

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
      this._updateScarf(dt);
    }

    _updateAim(opponent, moveDir, holdingUp, autoAim, world, dt = W.FIXED_DT, canTurn = true) {
      if (autoAim && opponent) {
        const dx = opponent.x - this.x;
        const dy = opponent.y - opponent.height * 0.52 - (this.y - this.height * 0.56);
        const targetAngle = Math.atan2(dy, dx);
        // Frame-rate-independent smooth angular interpolation
        let diff = targetAngle - this.aimAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const lerpAlpha = 1 - Math.pow(1 - 0.35, dt * 60);
        this.aimAngle += diff * lerpAlpha;
        if (canTurn && Math.abs(dx) > 16) {
          this.facing = dx >= 0 ? 1 : -1;
        }
      } else {
        if (canTurn && moveDir !== 0) this.facing = moveDir;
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

    _triggerShieldPulse(opponent, world, fighters, autoAim = true) {
      const elem = this.getActiveElement();

      if (elem === "earth") {
        // Plant bare feet & raise a solid Stone Wall right in front of Petra + Metal Warp cameo!
        if (this.onGround) {
          const wallDir = autoAim && opponent ? (opponent.x >= this.x ? 1 : -1) : this.facing;
          world.addRing(this.x, this.y - 4, 62, "#d8e8c8", 2.5, 0.3);
          world.spawnPillar(this.x + wallDir * 68, this.y, this.index, this.x, wallDir);
          EB.audio.castEarth(false);
        }
        if (world.triggerMetalWarp) {
          world.triggerMetalWarp(this, opponent);
        }
        return;
      }

      if (elem === "water") {
        // Frost Shield pulse: freezes nearby water into Ice, traps wet foes, or quenches Lava!
        world.triggerFrostPulse(this.x, this.y - 26, 118, this.index, fighters);
        // Octopus Form pulse: swirling water tendrils slap close opponents back when near water!
        if (this.inWater || (world.hasWaterNearby && world.hasWaterNearby(this.x, this.y, 145))) {
          this.octopusActive = true;
          for (const f of fighters || []) {
            if (!f || f.index === this.index || f.shielding || f.iFrames > 0) continue;
            const dx = f.x - this.x;
            const dy = f.y - this.y;
            if (Math.hypot(dx, dy) < 110 && !world.noFriendlyFire) {
              const pushDir = dx >= 0 ? 1 : -1;
              f.vx = pushDir * 310;
              f.vy = Math.min(f.vy, -195);
              f.onGround = false;
              f.hitstun = Math.max(f.hitstun, 0.12);
              world.addRing(f.x, f.y - 26, 36, EB.COLORS.waterLight, 3, 0.24);
            }
          }
        }
      } else if (elem === "air") {
        // Air Bubble pulse: deflects incoming rocks, fire, and water right back!
        world.triggerWindPulse(this.x, this.y - 28, 134, this.facing, this.index, fighters);
        EB.audio.castAir(false);
      } else if (elem === "fan") {
        // Jade Parry pulse: crisp war-fan parry burst that reflects nearby shots + charges Jade Riposte!
        world.addRing(this.x, this.y - 28, 90, EB.COLORS.fanGold, 3.4, 0.24);
        if (EB.audio.fanSlash) EB.audio.fanSlash(false);
        let parriedAny = false;
        let firstParryX = this.x;
        let firstParryY = this.y - 48;
        for (const p of world.particles) {
          if (p.dead || p.owner === this.index || p.owner === -1 || p.type === "spark" || p.type === "steam" || p.type === "cyclone") continue;
          if (world.noFriendlyFire && p.owner >= 0) continue;
          if (p.type === "stone" && p.onGround && Math.hypot(p.vx, p.vy) < 80) continue;
          if (Math.hypot(p.x - this.x, p.y - (this.y - 28)) <= 92 + p.radius) {
            const away = p.x >= this.x ? 1 : -1;
            const spd = Math.max(520, Math.hypot(p.vx, p.vy) * 1.2);
            p.vx = away * spd;
            p.vy = -90;
            p.owner = this.index;
            p.deflected = true;
            if (p.type === "boomerang") {
              p.returning = false;
              p.recalled = false;
              p.age = Math.min(p.age, 0.12);
              p.hitMap = {};
            }
            world.stats.deflect++;
            if (!parriedAny) {
              parriedAny = true;
              firstParryX = p.x;
              firstParryY = p.y - 24;
            }
          }
        }
        if (parriedAny) {
          this.parryBoostTimer = T.PARRY_BOOST_DURATION;
          this.riposteTimer = T.RIPOSTE_DURATION;
          this.chi = Math.min(T.CHI_MAX, this.chi + 12);
          world.addCallout(firstParryX, firstParryY, "JADE PARRY!", "#1c5234", "#dff7e7");
        }
      } else if (elem === "boomerang") {
        // Iron Brace pulse: sturdy zero-knockback scout brace ring!
        world.addRing(this.x, this.y - 28, 68, EB.COLORS.boomerang, 3, 0.24);
        if (EB.audio.bladeClink) EB.audio.bladeClink();
      } else if (elem === "dagger") {
        // Blade Counter pulse: slices enemy projectiles & effortlessly flicks a free counter-stiletto back!
        world.addRing(this.x, this.y - 28, 96, EB.COLORS.dagger, 3, 0.22);
        if (EB.audio.bladeClink) EB.audio.bladeClink();
        let countered = false;
        for (const p of world.particles) {
          if (p.dead || p.owner === this.index || p.owner === -1) continue;
          if (world.noFriendlyFire && p.owner >= 0) continue;
          if (p.type !== "fire" && p.type !== "water" && p.type !== "ice" && p.type !== "dagger" && p.type !== "air") continue;
          if (Math.hypot(p.x - this.x, p.y - (this.y - 28)) <= 96 + p.radius) {
            p.dead = true;
            world._spawnSparks(p.x, p.y, EB.COLORS.steel, 5);
            if (!countered) {
              countered = true;
              const ang = autoAim && opponent
                ? Math.atan2(opponent.y - opponent.height * 0.52 - (this.y - 30), opponent.x - this.x)
                : this.aimAngle;
              world.spawnParticle({
                type: "dagger",
                owner: this.index,
                x: this.x + Math.cos(ang) * 26,
                y: this.y - 30 + Math.sin(ang) * 12,
                vx: Math.cos(ang) * 940,
                vy: Math.sin(ang) * 940,
                radius: 12,
                damage: 8,
                knockback: 185,
                pins: false,
                counterFlick: true,
                rotation: ang,
              });
              if (EB.audio.bladeThrow) EB.audio.bladeThrow(false);
              world.addCallout(this.x, this.y - 72, "COUNTER FLICK!", "#ffffff", "#8f2740");
            }
          }
        }
      } else if (elem === "chi") {
        // Acrobat Flip Guard pulse: nimble pink spring-aura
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
      const rightBound = (world.worldRight || W.WALL_RIGHT) - 34;
      const gx = Math.max(W.WALL_LEFT + 34, Math.min(rightBound, this.x + dir * 44));
      if (world.isPlatformer && world.getGroundBelow) {
        const gy = world.getGroundBelow(gx, this.y - 8);
        return { x: gx, y: gy > W.HEIGHT ? this.y : gy };
      }
      let surfaceY = W.FLOOR_Y;
      // Draw from an elevated stone platform if Petra is standing on or right above it!
      for (const plat of world.arena.platforms) {
        if (gx >= plat.x + 10 && gx <= plat.x + plat.w - 10 && plat.y >= this.y - 8 && plat.y < surfaceY) {
          surfaceY = plat.y;
        }
      }
      return { x: gx, y: surfaceY };
    }

    _castKenjiSweep(opponent, world, autoAim, useChi, notifyLowChi) {
      const chiCost = T.KENJI_SWEEP_CHI_COST;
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
      this.lightningCooldown = T.KENJI_SWEEP_COOLDOWN;
      this.bendCooldown = Math.max(this.bendCooldown, 0.22);
      this.castAnim = 0.28;
      this.flameSweepAnim = 0.3;
      this.redirectTimer = T.KENJI_REDIRECT_WINDOW;
      this.scaleX = 1.24;
      this.scaleY = 0.8;
      if (this.onGround) {
        this.vy = -125;
        this.onGround = false;
      }

      if (autoAim && opponent) {
        this.facing = opponent.x >= this.x ? 1 : -1;
      }

      if (EB.audio.flameSweep) EB.audio.flameSweep();
      world.addRing(this.x, this.y - 18, 66, EB.COLORS.fireCore, 3.8, 0.28);
      world.addRing(this.x, this.y - 18, 48, EB.COLORS.fire, 3.2, 0.24);

      // Twin low-ground spinning flame sweep projectiles to BOTH sides (melts ice, heats stones, punishes flanks!)
      for (const dir of [-1, 1]) {
        world.spawnParticle({
          type: "fire",
          owner: this.index,
          x: this.x + dir * 24,
          y: this.y - 14,
          vx: dir * 560,
          vy: -18,
          gravityScale: 0.04,
          radius: 13.5,
          damage: 9.5,
          knockback: 295,
          maxAge: 0.56,
        });
      }
      // Subtle close-range flame spin slash around Kenji's legs
      world.spawnSlash({
        owner: this.index,
        kind: "fire_dagger",
        x: this.x,
        y: this.y - 22,
        angle: this.facing >= 0 ? 0 : Math.PI,
        reach: 112,
        arcHalf: Math.PI * 0.92,
        damage: 9,
        knockback: 310,
        kbY: -255,
        pillarDamage: 10,
        duration: 0.24,
      });
      return true;
    }

    _castLightning(opponent, world, autoAim, useChi, notifyLowChi) {
      const unhinged = this.hp < this.maxHp * T.NOVA_UNHINGED_RATIO;
      const chiCost = T.NOVA_LIGHTNING_CHI_COST;
      const cd = unhinged ? 0.76 : T.NOVA_LIGHTNING_COOLDOWN;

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
      this.bendCooldown = Math.max(this.bendCooldown, 0.2);
      this.castAnim = 0.28;
      this.scaleX = 1.2;
      this.scaleY = 0.86;

      if (autoAim && opponent) {
        this.facing = opponent.x >= this.x ? 1 : -1;
      }

      const ox = this.x + Math.cos(this.aimAngle) * 26;
      const oy = this.y - this.height * 0.56 + Math.sin(this.aimAngle) * 12;

      if (EB.audio.castLightning) EB.audio.castLightning();
      world.addRing(ox, oy, 44, EB.COLORS.lightning, 3.4, 0.24);
      world._spawnSparks(ox, oy, EB.COLORS.lightningCore, 8);

      if (unhinged) {
        // Nova Unhinged (<45% HP): wild twin-forked Storm Lightning + agile recoil hop!
        const jitter = (Math.random() - 0.5) * 0.1;
        const sideSign = Math.random() < 0.5 ? -1 : 1;
        const wildOffset = sideSign * (0.24 + Math.random() * 0.12);
        world.spawnLightning({
          owner: this.index,
          angle: this.aimAngle + jitter,
          length: 520,
          damage: 13,
          knockback: 315,
          telegraph: 0.048,
        });
        world.spawnLightning({
          owner: this.index,
          angle: this.aimAngle + wildOffset,
          length: 420,
          damage: 9.5,
          knockback: 245,
          telegraph: 0.064,
        });
        this.vx -= this.facing * 135;
        this.vy = Math.min(this.vy, -110);
        if (Math.random() < 0.35) {
          const quips = ["ZAP-HA!", "MORE LIGHTNING!", "BLUE FIRE!", "HEHE!"];
          world.addCallout(this.x, this.y - 76, quips[Math.floor(Math.random() * quips.length)], "#0d3b66", "#d4f2ff");
        }
      } else {
        // Nova Precision (>=45% HP): cold, surgical single high-voltage Lightning Bolt!
        world.spawnLightning({
          owner: this.index,
          angle: this.aimAngle,
          length: 540,
          damage: 14.5,
          knockback: 325,
          telegraph: 0.045,
        });
        this.vx -= this.facing * 52;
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
          // Charged Kenji -> Blazing Flame Whip (roaring serpentine fire lash that melts stones to Lava & cracks a fireball!)
          EB.audio.castFire(true);
          world.spawnWaterWhip({
            owner: this.index,
            kind: "fire",
            angle: this.aimAngle,
            length: 295,
            damage: 13.5,
            knockback: 320,
            empowered: true,
          });
          world.addRing(ox, oy, 46, EB.COLORS.fire, 4, 0.26);
        } else {
          // Tap Kenji -> Fierce Twin Fire Daggers up close, or snappy Ember Bolt at range!
          const oppClose =
            opponent &&
            !world.isPlatformer &&
            (autoAim || (opponent.x - this.x) * this.facing > -20) &&
            Math.hypot(opponent.x - this.x, opponent.y - this.y) < 150;
          if (oppClose) {
            EB.audio.castFire(false);
            const dirX = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
            this.vx += dirX * 215;
            world.spawnSlash({
              owner: this.index,
              kind: "fire_dagger",
              x: this.x,
              y: this.y - this.height * 0.52,
              angle: this.aimAngle,
              reach: 130,
              arcHalf: 0.96,
              damage: 12,
              knockback: 285,
              kbY: -230,
              pillarDamage: 12,
              duration: 0.22,
            });
            world.addRing(ox, oy, 36, EB.COLORS.fireCore, 3, 0.2);
          } else {
            EB.audio.castFire(false);
            const spd = 735;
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
        }
      } else if (elem === "bluefire") {
        // Secret Nova: 2-Phase Blue Fire! Precision Azure Lance above 45% HP -> Unhinged Blue Inferno below 45%!
        const unhinged = this.hp < this.maxHp * T.NOVA_UNHINGED_RATIO;
        if (unhinged) {
          this.bendCooldown = charged ? 0.34 : 0.26;
        }
        if (charged) {
          EB.audio.castFire(true, true);
          if (unhinged) {
            const chaos = 0.14;
            for (let i = -2; i <= 2; i++) {
              const ang = this.aimAngle + i * 0.088 + (Math.random() - 0.5) * chaos;
              const spd = 745 + Math.abs(i) * 18;
              world.spawnParticle({
                type: "fire",
                blueFlame: true,
                owner: this.index,
                x: ox,
                y: oy,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                radius: 14.5,
                damage: 11.5,
                volleyChip: 3.5,
                charged: true,
                maxAge: 1.5,
              });
            }
            world.addRing(ox, oy, 50, EB.COLORS.blueFire, 4, 0.26);
            if (Math.random() < 0.34) {
              world.addCallout(this.x, this.y - 76, "BLUE INFERNO!", "#0c3a80", "#d4f0ff");
            }
          } else {
            // Cold Precision Phase (>=45% HP): Blazing straight-line piercing Azure Lance!
            const spd = 1040;
            world.spawnParticle({
              type: "fire",
              blueFlame: true,
              lance: true,
              pierceLight: true,
              owner: this.index,
              x: ox,
              y: oy,
              vx: Math.cos(this.aimAngle) * spd,
              vy: Math.sin(this.aimAngle) * spd,
              gravityScale: 0,
              radius: 15.5,
              damage: 14.5,
              knockback: 315,
              charged: true,
              rotation: this.aimAngle,
              maxAge: 1.15,
            });
            world.addRing(ox, oy, 46, EB.COLORS.blueFireCore, 3.8, 0.24);
          }
        } else {
          EB.audio.castFire(false, true);
          const ang = unhinged ? this.aimAngle + (Math.random() - 0.5) * 0.1 : this.aimAngle;
          const spd = unhinged ? 835 : 815;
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
        if (charged) this.stonePoiseTimer = 0.38;
        const pushPillar = world.findPushablePillar(this, dir);
        if (pushPillar) {
          this.facing = dir;
          this.stonePoiseTimer = Math.max(this.stonePoiseTimer, 0.34);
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

        // SEISMIC SENSE UPHEAVAL: On Tap, if Petra senses a grounded opponent at mid-range, pop a rock straight beneath their feet!
        if (
          !charged &&
          this.seismicTarget &&
          opponent &&
          !world.isPlatformer &&
          (autoAim || (opponent.x - this.x) * this.facing > 0) &&
          Math.abs(opponent.x - this.x) > 105
        ) {
          this.facing = dir;
          this.earthStompAnim = 0.18;
          this.scaleX = 1.18;
          this.scaleY = 0.84;
          EB.audio.earthRaise();
          world.addRing(this.x, this.y - 4, 48, "#d8e8c8", 2.8, 0.26);
          world.spawnRisingRock({
            owner: this.index,
            groundX: this.seismicTarget.x,
            surfaceY: this.seismicTarget.y,
            radius: 17,
            charged: false,
            erupting: true,
            dir,
            autoAim,
          });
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
          // Charged Air -> Swirling Elemental Cyclone (absorbs Fire, Water, Ice, or Stone!)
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
            infused: null,
            maxAge: 2.1,
          });
          world.addRing(ox, oy, 48, EB.COLORS.air, 3, 0.28);
        } else {
          // Tap Air -> Fast deflecting Gale Crescent (fires Twin Wind Blades in Sky Trance!)
          EB.audio.castAir(false);
          const spd = this.isSkyTrance() ? 810 : 760;
          const offsets = this.isSkyTrance() ? [-0.11, 0.11] : [0];
          for (const off of offsets) {
            const ang = this.aimAngle + off;
            world.spawnParticle({
              type: "air",
              owner: this.index,
              x: ox,
              y: oy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              radius: this.isSkyTrance() ? 22 : 21,
              damage: 7,
              volleyChip: this.isSkyTrance() ? 3.5 : 0,
              knockback: 400,
              rotation: ang,
              angVel: 0,
            });
          }
        }
      } else if (elem === "fan") {
        const dirX = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
        const hasRiposte = this.riposteTimer > 0;
        if (hasRiposte) {
          this.riposteTimer = 0;
          this.parryBoostTimer = Math.max(this.parryBoostTimer, 0.65);
        }
        if (charged) {
          // Charged Satsuki -> Jade Whirlwind Lunge (advancing spinning twin-fan dash + short golden gust crescent!)
          if (EB.audio.fanSlash) EB.audio.fanSlash(true);
          this.vx = dirX * (hasRiposte ? 590 : 515);
          this.vy = Math.min(this.vy, -125);
          this.whirlwindAnim = 0.34;
          world.spawnSlash({
            owner: this.index,
            kind: "fan_whirlwind",
            x: this.x,
            y: this.y - this.height * 0.52,
            angle: this.aimAngle,
            reach: hasRiposte ? 164 : 144,
            arcHalf: 1.38,
            damage: hasRiposte ? 18 : 13.5,
            knockback: hasRiposte ? 420 : 355,
            kbY: -265,
            deflects: true,
            riposte: hasRiposte,
            pillarDamage: 14,
            duration: 0.32,
          });
          // Crisp golden crescent gust forward (so Satsuki can punish at mid-range & flip elevated switches!)
          const spd = 720;
          world.spawnParticle({
            type: "fan_blade",
            owner: this.index,
            x: ox,
            y: oy,
            vx: Math.cos(this.aimAngle) * spd,
            vy: Math.sin(this.aimAngle) * spd,
            radius: 19,
            damage: hasRiposte ? 11 : 8,
            knockback: 310,
            charged: true,
            maxAge: 0.58,
          });
          world.addRing(ox, oy, 48, EB.COLORS.fanGold, 3.8, 0.26);
          if (hasRiposte) {
            world.addCallout(this.x, this.y - 76, "RIPOSTE!", "#1c5234", "#fff4c2");
          }
        } else {
          // Tap Satsuki -> 3-Beat Martial Fan Dance (Left Slash -> Right Cross -> Twin-Fan Finisher!) or Golden Riposte Cut!
          const step = this.fanComboStep;
          this.fanComboStep = (this.fanComboStep + 1) % 3;
          this.fanComboResetTimer = 0.85;
          const isFinisher = step === 2 || hasRiposte;
          if (EB.audio.fanSlash) EB.audio.fanSlash(isFinisher);
          this.vx += dirX * (hasRiposte ? 380 : step === 2 ? 255 : step === 1 ? 215 : 175);
          world.spawnSlash({
            owner: this.index,
            kind: "fan_slash",
            comboStep: step,
            riposte: hasRiposte,
            x: this.x,
            y: this.y - this.height * 0.52,
            angle: this.aimAngle,
            reach: hasRiposte ? 158 : step === 2 ? 148 : step === 1 ? 134 : 126,
            arcHalf: isFinisher ? 1.15 : 0.96,
            damage: hasRiposte ? 15.5 : step === 2 ? 13 : step === 1 ? 10.5 : 9.5,
            knockback: hasRiposte ? 395 : step === 2 ? 360 : 285,
            deflects: true,
            pillarDamage: isFinisher ? 14 : 10,
            duration: isFinisher ? 0.27 : 0.22,
          });
          if (hasRiposte) {
            // Riposte also launches a snappy golden crescent wave!
            world.spawnParticle({
              type: "fan_blade",
              owner: this.index,
              x: ox,
              y: oy,
              vx: Math.cos(this.aimAngle) * 790,
              vy: Math.sin(this.aimAngle) * 790,
              radius: 17,
              damage: 9.5,
              knockback: 310,
              maxAge: 0.55,
            });
            world.addCallout(this.x, this.y - 74, "RIPOSTE!", "#1c5234", "#fff4c2");
          }
          world.addRing(ox, oy, isFinisher ? 44 : 34, EB.COLORS.fanGold, isFinisher ? 3.6 : 2.8, 0.22);
        }
      } else if (elem === "boomerang") {
        const hasBoomerangOut = world.hasActiveBoomerang && world.hasActiveBoomerang(this.index);
        if (charged && !hasBoomerangOut) {
          // Charged Torin -> Single Ricochet Boomerang (1 crisp wall/pillar bank-shot + Tactical Recall on Down!)
          // Snappy follow-up cooldown lets Torin immediately weave Starsteel Sword or Heavy Sword Lunge while flying!
          this.bendCooldown = 0.22;
          if (EB.audio.boomerangThrow) EB.audio.boomerangThrow();
          const spd = 805;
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
            ricochetsLeft: 1,
            scoredHit: false,
            recalled: false,
            returnTime: 0.72,
          });
          world.addRing(ox, oy, 38, EB.COLORS.boomerang, 3.2, 0.24);
        } else {
          // Tap Torin (or Charged while Boomerang is mid-flight!) -> Starsteel Sword Slash (+ Starsteel Cleave after catch!)
          const heavySword = charged && hasBoomerangOut;
          const hasCleave = this.cleaveBuffTimer > 0;
          if (hasCleave) this.cleaveBuffTimer = 0;
          const boosted = heavySword || hasCleave;
          if (EB.audio.fanSlash) EB.audio.fanSlash(boosted);
          if (EB.audio.bladeClink) EB.audio.bladeClink();
          const dirX = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
          if (heavySword) {
            this.vx = dirX * 490;
            this.vy = Math.min(this.vy, -135);
          } else if (hasCleave) {
            this.vx += dirX * 335;
          } else {
            this.vx += dirX * 260;
          }
          world.spawnSlash({
            owner: this.index,
            kind: "meteor_sword",
            cleave: hasCleave,
            heavy: heavySword,
            x: this.x,
            y: this.y - this.height * 0.52,
            angle: this.aimAngle,
            reach: hasCleave ? 162 : heavySword ? 148 : 132,
            arcHalf: hasCleave ? 1.12 : heavySword ? 1.02 : 0.96,
            damage: (heavySword ? 16 : 11.5) + (hasCleave ? 4.5 : 0),
            knockback: boosted ? 385 : 300,
            kbY: boosted ? -270 : -235,
            cutsFire: true,
            pillarDamage: hasCleave ? 36 : heavySword ? 22 : 14,
            duration: boosted ? 0.28 : 0.24,
          });
          if (hasCleave) {
            world.addCallout(this.x, this.y - 74, "STARSTEEL CLEAVE!", "#e6f0ff", "#3b4668");
          }
          world.addRing(ox, oy, boosted ? 50 : 36, EB.COLORS.meteorGlow, boosted ? 4 : 2.8, 0.25);
        }
      } else if (elem === "dagger") {
        if (charged) {
          // Charged Vesper -> Concealed Sleeve Dart (flat piercing pin arrow) + twin tight pinning stilettos!
          if (EB.audio.bladeThrow) EB.audio.bladeThrow(true);
          // Central razor-fast zero-gravity Sleeve Dart (pierces light shots & pins cloaks to walls/floors!)
          world.spawnParticle({
            type: "dagger",
            owner: this.index,
            x: ox,
            y: oy,
            vx: Math.cos(this.aimAngle) * 990,
            vy: Math.sin(this.aimAngle) * 990,
            gravityScale: 0,
            radius: 13,
            damage: 11.5,
            volleyChip: 5,
            knockback: 215,
            pins: true,
            sleeveArrow: true,
            pierceLight: true,
            charged: true,
            rotation: this.aimAngle,
          });
          // Flanked by 2 crisp pinning stilettos
          for (const side of [-1, 1]) {
            const ang = this.aimAngle + side * 0.068;
            const spd = 885;
            world.spawnParticle({
              type: "dagger",
              owner: this.index,
              x: ox,
              y: oy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              radius: 11.5,
              damage: 9,
              volleyChip: 4.5,
              knockback: 180,
              pins: true,
              charged: true,
              rotation: ang,
            });
          }
          world.addRing(ox, oy, 44, EB.COLORS.dagger, 3.2, 0.24);
        } else {
          // Tap Vesper -> Stiletto Pair (agile mid-air hover stall + bonus crit vs pinned foes!)
          if (EB.audio.bladeThrow) EB.audio.bladeThrow(false);
          if (!this.onGround) {
            this.vy = Math.min(this.vy, -90);
            this.vx -= this.facing * 65;
          }
          for (let i = 0; i < 2; i++) {
            const ang = this.aimAngle + (i === 0 ? -0.016 : 0.016);
            const spd = i === 0 ? 920 : 860;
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
              airThrown: !this.onGround,
              rotation: ang,
            });
          }
        }
      } else if (elem === "chi") {
        const dirX = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
        if (charged) {
          // Charged Juno -> Circus Vault Cross-Up (high arcing handspring over walls & shots into a spinning flurry!)
          if (EB.audio.fanSlash) EB.audio.fanSlash(true);
          this.vx = dirX * 490;
          this.vy = -445;
          this.onGround = false;
          this.flipAnim = 0.42;
          this.flipDur = 0.42;
          this.flipDir = dirX;
          world.spawnSlash({
            owner: this.index,
            kind: "chi_flurry",
            x: this.x,
            y: this.y - this.height * 0.52,
            angle: this.aimAngle,
            reach: 136,
            arcHalf: 1.35,
            damage: 14,
            knockback: 335,
            kbY: -255,
            chiBlockDur: T.CHI_BLOCK_CHARGE_DURATION,
            pillarDamage: 9,
            duration: 0.38,
          });
          world.addRing(ox, oy, 46, EB.COLORS.chi, 3.4, 0.26);
        } else {
          // Tap Juno -> Chi Strike (fast acrobatic somersault jab + escalating Chi Seal -> Limb Lock!)
          if (EB.audio.fanSlash) EB.audio.fanSlash(false);
          this.vx = dirX * 475;
          this.vy = Math.min(this.vy, -125);
          this.flipAnim = 0.24;
          this.flipDur = 0.24;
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
      this.wallTouchDir = 0;
      if (world && world.isPlatformer && world.resolveFighterCollisions) {
        world.resolveFighterCollisions(this, prevY, dropThroughPlatforms);
        return;
      }
      // Side Walls (safe enclosed arena + Juno wall-kick detection!)
      if (this.x - this.radius <= W.WALL_LEFT + 4) {
        if (this.x - this.radius < W.WALL_LEFT) {
          this.x = W.WALL_LEFT + this.radius;
          if (this.vx < 0) this.vx = -this.vx * 0.25;
        }
        this.wallTouchDir = -1;
      } else if (this.x + this.radius >= W.WALL_RIGHT - 4) {
        if (this.x + this.radius > W.WALL_RIGHT) {
          this.x = W.WALL_RIGHT - this.radius;
          if (this.vx > 0) this.vx = -this.vx * 0.25;
        }
        this.wallTouchDir = 1;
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

      // Raised Earth Pillars (stand on top OR solid block on sides + Juno wall-kick off Stone Walls!)
      for (const pl of world.pillars) {
        if (pl.dead || pl.h < 12) continue;
        const left = pl.x - pl.w * 0.5;
        const right = pl.x + pl.w * 0.5;
        const top = pl.groundY - pl.h;
        if (this.x + this.radius + 5 > left && this.x - this.radius - 5 < right && this.y > top + 10 && this.y - this.height < pl.groundY) {
          if (this.x < pl.x) this.wallTouchDir = 1;
          else this.wallTouchDir = -1;
        }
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
      if (landed) this.wallTouchDir = 0;
    }

    _updateScarf(dt) {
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
