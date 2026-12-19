/* Elemental Clash — Storybook-Dojo Canvas 2D Renderer */
(function () {
  const EB = (window.ElementalClash = window.ElementalClash || {});
  const W = EB.WORLD;
  const C = EB.COLORS;
  const T = EB.FIGHTER_TUNING;

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.confetti = [];
      this.bgCache = {};
      this.shakeMag = 0;
      this.shakeX = 0;
      this.shakeY = 0;
      this._resize();
    }

    addShake(magnitude) {
      this.shakeMag = Math.min(6.5, Math.max(this.shakeMag, magnitude || 0));
    }

    _resize() {
      const nextDpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(W.WIDTH * nextDpr);
      const targetH = Math.round(W.HEIGHT * nextDpr);
      if (nextDpr !== this.dpr || this.canvas.width !== targetW || this.canvas.height !== targetH) {
        if (nextDpr !== this.dpr) {
          this.bgCache = {};
        }
        this.dpr = nextDpr;
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }
    }

    spawnCelebration(x, y, accentColor) {
      const palette = [accentColor, "#ffd15c", "#5bc0f5", "#6cc77b", "#ff7c5c", "#ffffff"];
      for (let i = 0; i < 42; i++) {
        const ang = -Math.PI * Math.random();
        const spd = 160 + Math.random() * 340;
        this.confetti.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 120,
          size: 5 + Math.random() * 5,
          color: palette[i % palette.length],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10,
          age: 0,
          maxAge: 2.2 + Math.random() * 1.2,
        });
      }
    }

    clearCelebration() {
      this.confetti = [];
    }

    updateEffects(dt) {
      if (this.confetti.length > 0) {
        for (const cf of this.confetti) {
          cf.age += dt;
          cf.vy += 420 * dt;
          cf.vx *= 0.985;
          cf.x += cf.vx * dt;
          cf.y += cf.vy * dt;
          cf.rot += cf.vrot * dt;
        }
        this.confetti = this.confetti.filter((c) => c.age < c.maxAge);
      }
      if (this.shakeMag > 0.05) {
        this.shakeMag = Math.max(0, this.shakeMag - dt * 26);
        this.shakeX = (Math.random() * 2 - 1) * this.shakeMag;
        this.shakeY = (Math.random() * 2 - 1) * this.shakeMag * 0.75;
      } else {
        this.shakeMag = 0;
        this.shakeX = 0;
        this.shakeY = 0;
      }
    }

    _drawAmbientMotes(ctx, arenaId, time) {
      ctx.save();
      const count = 14;
      for (let i = 0; i < count; i++) {
        const seed = i * 137.5;
        if (arenaId === "ridge") {
          // Warm rising sunset embers
          const x = ((seed * 9.7 + Math.sin(time * 0.9 + i) * 28) % (W.WIDTH - 120) + (W.WIDTH - 120)) % (W.WIDTH - 120) + 60;
          const y = W.FLOOR_Y - (((time * (18 + (i % 4) * 5) + seed * 3.1) % (W.FLOOR_Y - 80)));
          const r = 1.8 + (i % 3) * 0.7;
          ctx.globalAlpha = 0.25 + 0.22 * Math.sin(time * 3 + i);
          ctx.fillStyle = i % 2 === 0 ? "#ffd97d" : "#ff894c";
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        } else if (arenaId === "sanctuary") {
          // Gentle moonlit snow flecks
          const x = ((seed * 11.3 + time * 12 + Math.sin(time * 1.1 + i) * 22) % W.WIDTH + W.WIDTH) % W.WIDTH;
          const y = ((time * (16 + (i % 4) * 5) + seed * 4.3) % (W.FLOOR_Y - 40)) + 20;
          const r = 1.8 + (i % 3) * 0.75;
          ctx.globalAlpha = 0.34 + 0.18 * Math.sin(time * 2 + i);
          ctx.fillStyle = "#f2fbff";
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Serene sunlit blossom petals / breeze motes (keep Dojo dust motes below ceiling rafters)
          const driftX = arenaId === "falls" ? 16 : 22;
          const x = ((seed * 12.1 + time * driftX) % (W.WIDTH + 60)) - 30;
          const minY = arenaId === "dojo" ? 150 : 75;
          const spanY = Math.max(40, W.FLOOR_Y - minY - 45);
          const y = minY + (((seed * 5.7 + time * 9 + Math.sin(time * 1.3 + i) * 24) % spanY) + spanY) % spanY;
          ctx.globalAlpha = 0.26 + 0.16 * Math.sin(time * 2.2 + i);
          ctx.fillStyle = arenaId === "courtyard"
            ? (i % 2 === 0 ? "#f8c9cf" : "#d8efc8")
            : arenaId === "falls"
              ? "#e8faff"
              : "#fff6d6";
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(time * 0.8 + i);
          ctx.beginPath();
          ctx.ellipse(0, 0, 3.4, 1.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    render(world, fighters, options) {
      if (world && world.isPlatformer) {
        this.renderPlatformer(world, fighters, options);
        return;
      }
      const ctx = this.ctx;
      const drawOpts = Object.assign({ world }, options || {});
      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      if (this.shakeMag > 0.05) {
        ctx.fillStyle = world.arena.skyTop || "#262b36";
        ctx.fillRect(0, 0, W.WIDTH, W.FLOOR_Y);
        ctx.fillStyle = world.arena.floorBody || "#262b36";
        ctx.fillRect(0, W.FLOOR_Y - 8, W.WIDTH, W.HEIGHT - W.FLOOR_Y + 8);
        ctx.translate(this.shakeX, this.shakeY);
      }

      this._drawBackground(ctx, world.arena, world.time);
      this._drawAmbientMotes(ctx, world.arena.id, world.time);
      this._drawPlatformsAndFloor(ctx, world.arena, world.time);
      this._drawGroundCracks(ctx, world.groundCracks);
      this._drawPuddles(ctx, world.puddles, world.time);
      this._drawPillars(ctx, world.pillars, world.time);
      this._drawStuckBlades(ctx, world.stuckBlades);
      this._drawRisingRocks(ctx, world.risingRocks);

      // Draw steam & back particles behind fighters
      for (const p of world.particles) {
        if (p.type === "steam") this._drawParticle(ctx, p, world.time);
      }

      // Draw fighters
      for (const f of fighters) {
        this._drawFighter(ctx, f, drawOpts);
      }

      // Draw Maren's flowing Water Whips, Warrior weapon slashes & Kenji's Lightning Bolts in foreground
      this._drawWaterWhips(ctx, world.whips, world.time);
      this._drawSlashes(ctx, world.slashes, world.time);
      this._drawLightnings(ctx, world.lightnings, world.time);

      // Draw foreground projectiles & physics bodies
      for (const p of world.particles) {
        if (p.type !== "steam") this._drawParticle(ctx, p, world.time);
      }

      // Draw expanding feedback rings
      for (const r of world.rings) {
        const t = r.age / r.duration;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t) * 0.72;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth * (1 - t * 0.5);
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw crisp reaction callouts ("STEAM!", "LAVA!", "MELT!", "FREEZE!")
      for (const c of world.callouts) {
        this._drawCallout(ctx, c);
      }

      // Celebratory confetti
      for (const cf of this.confetti) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - cf.age / cf.maxAge);
        ctx.translate(cf.x, cf.y);
        ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color;
        ctx.fillRect(-cf.size * 0.5, -cf.size * 0.35, cf.size, cf.size * 0.7);
        ctx.restore();
      }

      ctx.restore();
    }

    renderPlatformer(world, fighters, options) {
      const ctx = this.ctx;
      const c = world.course;
      const camX = world.cameraX || 0;
      const time = world.time || 0;
      const drawOpts = Object.assign({ world }, options || {});

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      if (this.shakeMag > 0.05) {
        ctx.fillStyle = c.skyTop || "#6fa7cf";
        ctx.fillRect(0, 0, W.WIDTH, W.HEIGHT * 0.55);
        ctx.fillStyle = c.skyBottom || "#f7ebd5";
        ctx.fillRect(0, W.HEIGHT * 0.5, W.WIDTH, W.HEIGHT * 0.5);
        ctx.translate(this.shakeX, this.shakeY);
      }

      // 1. Serene Storybook Parallax Sky, Sun, Clouds & Distant Mountain Ranges!
      const sky = ctx.createLinearGradient(0, 0, 0, W.HEIGHT);
      sky.addColorStop(0, c.skyTop);
      sky.addColorStop(0.55, c.skyMid);
      sky.addColorStop(1, c.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W.WIDTH, W.HEIGHT);

      // Warm sun glow (subtle slow parallax)
      const sunX = 940 - camX * 0.04;
      const sunY = 128;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 220);
      sunGlow.addColorStop(0, c.sunColor);
      sunGlow.addColorStop(0.35, "rgba(255, 250, 224, 0.35)");
      sunGlow.addColorStop(1, "rgba(255, 250, 224, 0)");
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, W.WIDTH, 380);
      ctx.fillStyle = c.sunColor;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
      ctx.fill();

      // Soft drifting clouds
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 290 + time * 10 - camX * 0.14) % (W.WIDTH + 220) + (W.WIDTH + 220)) % (W.WIDTH + 220) - 110;
        const cy = 96 + (i % 3) * 44;
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.arc(cx + 22, cy - 8, 28, 0, Math.PI * 2);
        ctx.arc(cx + 48, cy, 22, 0, Math.PI * 2);
        ctx.fill();
      }

      // Far parallax mountains
      const drawParallaxPeaks = (scrollRate, baseY, amp, color, stepW) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, W.HEIGHT);
        const startIdx = Math.floor((camX * scrollRate) / stepW) - 1;
        const count = Math.ceil(W.WIDTH / stepW) + 3;
        for (let k = 0; k <= count; k++) {
          const idx = startIdx + k;
          const sx = idx * stepW - camX * scrollRate;
          const h = Math.abs(Math.sin(idx * 1.7 + 0.5)) * amp + Math.abs(Math.cos(idx * 0.9)) * amp * 0.45;
          ctx.lineTo(sx, baseY - h);
        }
        ctx.lineTo(W.WIDTH, W.HEIGHT);
        ctx.closePath();
        ctx.fill();
      };
      drawParallaxPeaks(0.18, 520, 145, c.mountainFar, 180);
      drawParallaxPeaks(0.36, 590, 115, c.mountainNear, 150);

      // 2. Enter Side-Scrolling World Space!
      ctx.save();
      ctx.translate(-camX, 0);

      const visLeft = camX - 160;
      const visRight = camX + W.WIDTH + 160;

      // 2a. Wind Updraft Columns
      for (const wz of world.windZones) {
        if (wz.x + wz.w < visLeft || wz.x > visRight) continue;
        const grad = ctx.createLinearGradient(wz.x, wz.y + wz.h, wz.x, wz.y);
        grad.addColorStop(0, "rgba(110, 226, 214, 0.28)");
        grad.addColorStop(1, "rgba(230, 252, 248, 0.04)");
        ctx.fillStyle = grad;
        ctx.fillRect(wz.x, wz.y, wz.w, wz.h);
        ctx.save();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = 2.4;
        ctx.lineCap = "round";
        for (let s = 0; s < 3; s++) {
          const sx = wz.x + (s + 0.5) * (wz.w / 3);
          const offset = ((time * 135 + s * 95) % wz.h);
          const sy = wz.y + wz.h - offset;
          ctx.beginPath();
          ctx.moveTo(sx + Math.sin(time * 5 + s) * 6, sy);
          ctx.lineTo(sx - Math.sin(time * 5 + s) * 6, Math.max(wz.y, sy - 42));
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2b. Bubbling Lava Pits
      for (const lp of world.lavaPits) {
        if (lp.x + lp.w < visLeft || lp.x > visRight) continue;
        const lg = ctx.createLinearGradient(lp.x, lp.y, lp.x, lp.y + lp.h);
        lg.addColorStop(0, "#ff9d3b");
        lg.addColorStop(0.28, C.lava);
        lg.addColorStop(1, "#7a1d0d");
        ctx.fillStyle = lg;
        ctx.fillRect(lp.x, lp.y, lp.w, lp.h);
        ctx.fillStyle = C.lavaCore;
        for (let bx = lp.x + 18; bx < lp.x + lp.w - 14; bx += 42) {
          const r = 4.5 + Math.sin(time * 5.2 + bx * 0.1) * 2.5;
          ctx.beginPath();
          ctx.arc(bx, lp.y + 4 - r * 0.4, Math.max(2, r), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2c. Solid Ground Islands (storybook top lip + stone trim!)
      for (const s of world.solids) {
        if (s.x + s.w < visLeft || s.x > visRight) continue;
        ctx.fillStyle = c.groundBody;
        this._roundRect(ctx, s.x, s.y, s.w, s.h, 12);
        ctx.fill();
        ctx.fillStyle = c.groundTop;
        this._roundRect(ctx, s.x, s.y, s.w, 22, 10);
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.6;
        this._roundRect(ctx, s.x, s.y, s.w, s.h, 12);
        ctx.stroke();
      }

      // 2d. Water Refill Basins (sparkling aqua pools — or solid crystal ice when frozen!)
      for (const wb of world.waterBasins) {
        if (wb.x + wb.w < visLeft || wb.x > visRight) continue;
        const wbCx = wb.x + wb.w * 0.5;
        const isFrozen =
          world.puddles &&
          world.puddles.some(
            (pd) =>
              pd.permanent &&
              (pd.type === "ice" || pd.freezeTimer > 0) &&
              Math.abs(pd.x - wbCx) < 12 &&
              Math.abs(pd.y - wb.y) < 12
          );
        if (isFrozen) {
          ctx.fillStyle = "rgba(138, 224, 250, 0.94)";
          this._roundRect(ctx, wb.x, wb.y - 5, wb.w, 20, 8);
          ctx.fill();
          ctx.strokeStyle = C.iceDeep;
          ctx.lineWidth = 2.2;
          this._roundRect(ctx, wb.x, wb.y - 5, wb.w, 20, 8);
          ctx.stroke();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(wb.x + 12, wb.y - 1);
          ctx.lineTo(wb.x + wb.w - 14, wb.y - 1);
          ctx.stroke();
        } else {
          ctx.fillStyle = C.water;
          this._roundRect(ctx, wb.x, wb.y - 4, wb.w, 20, 8);
          ctx.fill();
          ctx.fillStyle = C.waterLight;
          ctx.fillRect(wb.x + 8, wb.y - 2, wb.w - 16, 6);
          ctx.strokeStyle = C.waterDeep;
          ctx.lineWidth = 2;
          this._roundRect(ctx, wb.x, wb.y - 4, wb.w, 20, 8);
          ctx.stroke();
          // Animated shimmering ripples
          ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
          ctx.lineWidth = 2;
          for (let rx = wb.x + 22; rx < wb.x + wb.w - 22; rx += 38) {
            const shift = Math.sin(time * 4 + rx * 0.08) * 5;
            ctx.beginPath();
            ctx.moveTo(rx + shift - 8, wb.y + 1);
            ctx.lineTo(rx + shift + 8, wb.y + 1);
            ctx.stroke();
          }
        }
      }

      // Helper for ledges & bridges
      const drawLedge = (x, y, w, h, topCol, bodyCol) => {
        ctx.fillStyle = bodyCol;
        this._roundRect(ctx, x, y, w, h, 8);
        ctx.fill();
        ctx.fillStyle = topCol;
        this._roundRect(ctx, x, y, w, 9, 6);
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.2;
        this._roundRect(ctx, x, y, w, h, 8);
        ctx.stroke();
      };

      // 2e. One-Way Platforms, Moving Platforms, Crumble Blocks, Active Bridges
      for (const p of world.oneWayPlatforms) {
        if (p.x + p.w < visLeft || p.x > visRight) continue;
        drawLedge(p.x, p.y, p.w, p.h, c.groundTop, c.groundBody);
      }
      for (const mp of world.movingPlatforms) {
        if (mp.x + mp.w < visLeft || mp.x > visRight) continue;
        drawLedge(mp.x, mp.y, mp.w, mp.h, "#d8f0ff", "#7fa8c4");
      }
      for (const cb of world.crumbleBlocks) {
        if (cb.state === "gone" || cb.x + cb.w < visLeft || cb.x > visRight) continue;
        const jx = cb.state === "shaking" ? Math.sin(time * 55) * 3.5 : 0;
        drawLedge(cb.x + jx, cb.y, cb.w, cb.h, "#c7b8a3", "#857666");
        // Subtle crack indicator so players recognize crumbling stones!
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cb.x + jx + cb.w * 0.35, cb.y + 2);
        ctx.lineTo(cb.x + jx + cb.w * 0.44, cb.y + 11);
        ctx.lineTo(cb.x + jx + cb.w * 0.38, cb.y + cb.h - 2);
        ctx.stroke();
      }
      for (const sw of world.switches) {
        if (sw.activated && sw.bridge && sw.bridgeProgress > 0.02) {
          const bw = Math.max(18, sw.bridge.w * sw.bridgeProgress);
          drawLedge(sw.bridge.x, sw.bridge.y, bw, sw.bridge.h, "#ffe680", "#d99d2b");
        }
        // Floating Crystal Switch Orb!
        if (sw.x >= visLeft && sw.x <= visRight) {
          const bob = Math.sin(time * 4.2) * 4;
          ctx.save();
          ctx.translate(sw.x, sw.y + bob);
          ctx.fillStyle = sw.activated ? "#55d68a" : "#ffcb47";
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, -18);
          ctx.lineTo(15, 0);
          ctx.lineTo(0, 18);
          ctx.lineTo(-15, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
          ctx.beginPath();
          ctx.moveTo(0, -11);
          ctx.lineTo(6, -1);
          ctx.lineTo(0, 4);
          ctx.lineTo(-6, -1);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // 2f. Ice Walls (meltable by Fire / Lightning!)
      for (const iw of world.iceWalls) {
        if (iw.melted || iw.x + iw.w < visLeft || iw.x > visRight) continue;
        ctx.fillStyle = "rgba(124, 216, 247, 0.85)";
        this._roundRect(ctx, iw.x, iw.y, iw.w, iw.h, 8);
        ctx.fill();
        ctx.fillStyle = "rgba(238, 252, 255, 0.75)";
        ctx.fillRect(iw.x + 5, iw.y + 8, 8, iw.h - 16);
        if (iw.heat > 0.05) {
          const heatPct = Math.max(0, Math.min(1, iw.heat / 1.5));
          ctx.save();
          ctx.globalAlpha = Math.min(0.95, 0.35 + heatPct * 0.6);
          ctx.strokeStyle = heatPct > 0.6 ? C.lavaCore : C.fire;
          ctx.lineWidth = 2.2 + heatPct * 1.8;
          ctx.beginPath();
          ctx.moveTo(iw.x + iw.w * 0.28, iw.y + iw.h * 0.18);
          ctx.lineTo(iw.x + iw.w * 0.58, iw.y + iw.h * 0.44);
          ctx.lineTo(iw.x + iw.w * 0.32, iw.y + iw.h * 0.72);
          ctx.moveTo(iw.x + iw.w * 0.58, iw.y + iw.h * 0.44);
          ctx.lineTo(iw.x + iw.w * 0.82, iw.y + iw.h * 0.62);
          ctx.stroke();
          ctx.restore();
        }
        ctx.strokeStyle = C.iceDeep;
        ctx.lineWidth = 2.6;
        this._roundRect(ctx, iw.x, iw.y, iw.w, iw.h, 8);
        ctx.stroke();
      }

      // 2g. Bouncy Water Geyser Springs!
      for (const sp of world.springs) {
        if (sp.x + 40 < visLeft || sp.x - 40 > visRight) continue;
        const stretch = sp.bounceAnim > 0 ? Math.sin((sp.bounceAnim / 0.34) * Math.PI) * 14 : 0;
        ctx.fillStyle = "#5c6d7a";
        this._roundRect(ctx, sp.x - 24, sp.y - 10, 48, 12, 5);
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = C.waterLight;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y - 12 - stretch, 20, 8 + stretch * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = C.waterDeep;
        ctx.stroke();
      }

      // 2h. Flame Geysers (stone vent -> telegraph ember -> blazing flame pillar!)
      for (const fg of world.flameGeysers) {
        if (fg.x + 50 < visLeft || fg.x - 50 > visRight) continue;
        ctx.fillStyle = "#4d4340";
        this._roundRect(ctx, fg.x - 20, fg.y - 12, 40, 14, 5);
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        if (fg.active) {
          const fh = 96 + Math.sin(time * 24) * 8;
          ctx.fillStyle = C.fire;
          ctx.beginPath();
          ctx.moveTo(fg.x - 18, fg.y - 10);
          ctx.quadraticCurveTo(fg.x - 22, fg.y - fh * 0.55, fg.x, fg.y - fh);
          ctx.quadraticCurveTo(fg.x + 22, fg.y - fh * 0.55, fg.x + 18, fg.y - 10);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = C.fireCore;
          ctx.beginPath();
          ctx.moveTo(fg.x - 9, fg.y - 10);
          ctx.quadraticCurveTo(fg.x - 10, fg.y - fh * 0.45, fg.x, fg.y - fh * 0.78);
          ctx.quadraticCurveTo(fg.x + 10, fg.y - fh * 0.45, fg.x + 9, fg.y - 10);
          ctx.closePath();
          ctx.fill();
        } else if (fg.telegraph) {
          ctx.fillStyle = C.fireCore;
          ctx.beginPath();
          ctx.arc(fg.x, fg.y - 14, 9 + Math.sin(time * 36) * 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (fg.quenchedTimer > 0) {
          ctx.fillStyle = "rgba(180, 232, 255, 0.7)";
          ctx.beginPath();
          ctx.ellipse(fg.x, fg.y - 13, 14, 5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2i. Carved Flame Turrets
      for (const tr of world.turrets) {
        if (tr.x + 50 < visLeft || tr.x - 50 > visRight) continue;
        const rx = tr.recoil * -tr.dir * 18;
        ctx.save();
        ctx.translate(tr.x + rx, tr.y);
        ctx.fillStyle = "#5c4c48";
        this._roundRect(ctx, -20, -20, 40, 40, 10);
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = C.fireCore;
        ctx.beginPath();
        ctx.arc(tr.dir * 12, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2i-2. Volcanic Boulder Chute Archways (with rumble & ember telegraph!)
      for (const bs of world.boulderSpawners || []) {
        if (bs.x + 60 < visLeft || bs.x - 60 > visRight) continue;
        const telegraph = bs.timer >= bs.period - 0.5;
        const rumbleX = telegraph ? Math.sin(time * 52) * 2.5 : 0;
        const rumbleY = telegraph ? Math.cos(time * 44) * 1.4 : 0;
        ctx.save();
        ctx.translate(bs.x + rumbleX, bs.y + rumbleY);
        // Stone archway body
        ctx.fillStyle = "#584945";
        this._roundRect(ctx, -24, -26, 48, 48, 10);
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        // Dark arched chute mouth facing spawn direction
        ctx.fillStyle = telegraph ? "#4a1e14" : "#221c1c";
        ctx.beginPath();
        ctx.arc(bs.dir * 6, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2;
        ctx.stroke();
        // Warm glowing telegraph core right before boulder launch
        if (telegraph) {
          const pulse = 0.55 + 0.45 * Math.sin(time * 34);
          ctx.fillStyle = `rgba(255, 162, 58, ${0.45 + pulse * 0.4})`;
          ctx.beginPath();
          ctx.arc(bs.dir * 6, 0, 10 + pulse * 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.lavaCore;
          ctx.beginPath();
          ctx.arc(bs.dir * 6, 0, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Carved stone lintel cap
        ctx.fillStyle = "#7a6860";
        this._roundRect(ctx, -28, -30, 56, 10, 4);
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // 2j. Temple Checkpoint Lanterns!
      for (const cp of world.checkpoints) {
        if (cp.x + 60 < visLeft || cp.x - 60 > visRight) continue;
        ctx.fillStyle = "#7a7369";
        ctx.fillRect(cp.x - 5, cp.y - 54, 10, 54);
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(cp.x - 5, cp.y - 54, 10, 54);
        // Lantern head
        if (cp.lit) {
          const glow = ctx.createRadialGradient(cp.x, cp.y - 62, 4, cp.x, cp.y - 62, 34);
          glow.addColorStop(0, "rgba(255, 224, 102, 0.85)");
          glow.addColorStop(1, "rgba(255, 224, 102, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cp.x, cp.y - 62, 34, 0, Math.PI * 2);
          ctx.fill();
          if (cp.litAnim > 0) {
            const p = Math.max(0, Math.min(1, cp.litAnim / 0.6));
            ctx.save();
            ctx.globalAlpha = p * 0.85;
            ctx.strokeStyle = "#ffe885";
            ctx.lineWidth = 2.5 + p * 2.5;
            ctx.beginPath();
            ctx.arc(cp.x, cp.y - 62, 22 + (1 - p) * 32, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.fillStyle = cp.lit ? "#ffe169" : "#c7ccd4";
        this._roundRect(ctx, cp.x - 13, cp.y - 74, 26, 22, 6);
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        // Curved lantern pagoda cap
        ctx.fillStyle = cp.lit ? "#d97b29" : "#6c7682";
        ctx.beginPath();
        ctx.moveTo(cp.x - 20, cp.y - 73);
        ctx.quadraticCurveTo(cp.x, cp.y - 89, cp.x + 20, cp.y - 73);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 2k. Goal Flagpole (Classic Mario-style Temple Banner Flag!)
      if (c.goalX >= visLeft - 80 && c.goalX <= visRight + 80) {
        const gx = c.goalX;
        const gy = c.goalY;
        const poleH = 195;
        // Stone plinth
        ctx.fillStyle = "#8a7c69";
        this._roundRect(ctx, gx - 22, gy - 14, 44, 16, 6);
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        // Pole
        ctx.fillStyle = "#f2d68a";
        ctx.fillRect(gx - 4.5, gy - poleH, 9, poleH - 12);
        ctx.strokeRect(gx - 4.5, gy - poleH, 9, poleH - 12);
        // Golden finial orb
        ctx.fillStyle = "#ffd55c";
        ctx.beginPath();
        ctx.arc(gx, gy - poleH - 6, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Fluttering crimson-gold dojo banner!
        const flagY = gy - 70 - world.goalFlagLift * (poleH - 96);
        const wave = Math.sin(time * 7) * 5;
        ctx.fillStyle = world.completed ? "#49b86c" : "#e34a3b";
        ctx.beginPath();
        ctx.moveTo(gx + 5, flagY);
        ctx.quadraticCurveTo(gx + 34, flagY - 6 + wave, gx + 62, flagY + 14 + wave);
        ctx.lineTo(gx + 5, flagY + 34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // 2l. Gleaming Bobbing Spirit Coins!
      for (const coin of world.coins) {
        if (coin.collected || coin.x < visLeft || coin.x > visRight) continue;
        const cy = coin.y + Math.sin(time * 4.5 + coin.bobPhase) * 4.5;
        const spinW = 6 + Math.abs(Math.cos(time * 3.4 + coin.bobPhase)) * 7;
        ctx.fillStyle = "#ffd54f";
        ctx.strokeStyle = "#8a5a00";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(coin.x, cy, spinW, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fff7cc";
        ctx.beginPath();
        ctx.ellipse(coin.x - spinW * 0.22, cy - 3, Math.max(1.5, spinW * 0.3), 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Standard Interactive Elemental Layers (Cracks, Puddles, Pillars, Steam, Fighters, Attacks, Particles!)
      this._drawGroundCracks(ctx, world.groundCracks, visLeft, visRight);
      this._drawPuddles(ctx, world.puddles, time, visLeft, visRight);
      this._drawPillars(ctx, world.pillars, time, visLeft, visRight);
      this._drawStuckBlades(ctx, world.stuckBlades, visLeft, visRight);
      this._drawRisingRocks(ctx, world.risingRocks, visLeft, visRight);

      for (const p of world.particles) {
        if (p.type === "steam" && p.x + p.radius >= visLeft && p.x - p.radius <= visRight) {
          this._drawParticle(ctx, p, time);
        }
      }

      for (const f of fighters) {
        this._drawFighter(ctx, f, drawOpts);
      }

      this._drawWaterWhips(ctx, world.whips, time);
      this._drawSlashes(ctx, world.slashes, time);
      this._drawLightnings(ctx, world.lightnings, time);

      for (const p of world.particles) {
        if (p.type !== "steam" && p.x + p.radius + 48 >= visLeft && p.x - p.radius - 48 <= visRight) {
          this._drawParticle(ctx, p, time);
        }
      }

      for (const r of world.rings) {
        if (r.x + r.radius < visLeft || r.x - r.radius > visRight) continue;
        const t = r.age / Math.max(0.001, r.duration);
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, 1 - t)) * 0.72;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth * (1 - t * 0.5);
        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(0.5, r.radius), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const cOut of world.callouts) {
        this._drawCallout(ctx, cOut);
      }

      for (const cf of this.confetti) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - cf.age / cf.maxAge);
        ctx.translate(cf.x, cf.y);
        ctx.rotate(cf.rot);
        ctx.fillStyle = cf.color;
        ctx.fillRect(-cf.size * 0.5, -cf.size * 0.35, cf.size, cf.size * 0.7);
        ctx.restore();
      }

      ctx.restore(); // exit world camera transform
      ctx.restore(); // exit dpr scale
    }

    _getArenaBackdrop(arena) {
      const cacheKey = arena.id === "dojo" ? `dojo_${arena.accentColor || "base"}` : arena.id;
      if (this.bgCache[cacheKey]) return this.bgCache[cacheKey];
      if (arena.id === "dojo") {
        for (const k of Object.keys(this.bgCache)) {
          if (k.startsWith("dojo_")) delete this.bgCache[k];
        }
      }
      const off = document.createElement("canvas");
      off.width = Math.round(W.WIDTH * this.dpr);
      off.height = Math.round(W.HEIGHT * this.dpr);
      const g = off.getContext("2d");
      g.scale(this.dpr, this.dpr);

      if (arena.id === "temple") {
        this._paintTempleBackdrop(g, arena);
      } else if (arena.id === "falls") {
        this._paintFallsBackdrop(g, arena);
      } else if (arena.id === "courtyard") {
        this._paintCourtyardBackdrop(g, arena);
      } else if (arena.id === "sanctuary") {
        this._paintSanctuaryBackdrop(g, arena);
      } else if (arena.id === "dojo") {
        this._paintDojoBackdrop(g, arena);
      } else {
        this._paintRidgeBackdrop(g, arena);
      }

      this.bgCache[cacheKey] = off;
      return off;
    }

    _paintDojoBackdrop(g, arena) {
      const accent = arena.accentColor || "#c85038";
      // 1. Warm sunlit timber wall gradient
      const wallGrad = g.createLinearGradient(0, 0, 0, W.FLOOR_Y);
      wallGrad.addColorStop(0, "#ead6b5");
      wallGrad.addColorStop(0.55, "#f6ebd4");
      wallGrad.addColorStop(1, "#e7d2ae");
      g.fillStyle = wallGrad;
      g.fillRect(0, 0, W.WIDTH, W.FLOOR_Y);

      // 2. Central sunlit open courtyard doorway showing soft sky & misty pines!
      const openX = 410;
      const openW = 460;
      const openTop = 128;
      const skyGrad = g.createLinearGradient(0, openTop, 0, W.FLOOR_Y);
      skyGrad.addColorStop(0, "#cfe5f0");
      skyGrad.addColorStop(0.58, "#f0f4ea");
      skyGrad.addColorStop(1, "#f7e8cc");
      g.fillStyle = skyGrad;
      g.fillRect(openX, openTop, openW, W.FLOOR_Y - openTop);

      // Soft distant hills & sunlit morning sun inside open courtyard arch
      g.fillStyle = "rgba(255, 250, 224, 0.85)";
      g.beginPath();
      g.arc(640, 228, 44, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#b5cabf";
      g.beginPath();
      g.moveTo(openX, W.FLOOR_Y);
      g.quadraticCurveTo(525, 360, 640, 412);
      g.quadraticCurveTo(755, 345, openX + openW, 420);
      g.lineTo(openX + openW, W.FLOOR_Y);
      g.closePath();
      g.fill();

      // Gentle diagonal morning sunbeams entering the dojo!
      g.save();
      g.fillStyle = "rgba(255, 250, 228, 0.22)";
      for (const sx of [460, 610, 745]) {
        g.beginPath();
        g.moveTo(sx, openTop);
        g.lineTo(sx + 88, openTop);
        g.lineTo(sx - 40, W.FLOOR_Y);
        g.lineTo(sx - 128, W.FLOOR_Y);
        g.closePath();
        g.fill();
      }
      g.restore();

      // 3. Left & Right translucent shoji paper screens with warm cedar lattice!
      const drawShoji = (sx, sy, sw, sh) => {
        g.fillStyle = "#fbf5e6";
        g.fillRect(sx, sy, sw, sh);
        g.strokeStyle = "#b49164";
        g.lineWidth = 2.4;
        g.strokeRect(sx, sy, sw, sh);
        g.strokeStyle = "rgba(166, 130, 86, 0.45)";
        g.lineWidth = 1.6;
        const cols = 4;
        const rows = 6;
        for (let c = 1; c < cols; c++) {
          const x = sx + (sw * c) / cols;
          g.beginPath();
          g.moveTo(x, sy);
          g.lineTo(x, sy + sh);
          g.stroke();
        }
        for (let r = 1; r < rows; r++) {
          const y = sy + (sh * r) / rows;
          g.beginPath();
          g.moveTo(sx, y);
          g.lineTo(sx + sw, y);
          g.stroke();
        }
      };
      drawShoji(72, 152, 290, 360);
      drawShoji(918, 152, 290, 360);

      // 4. Warm cedar structural pillars, upper roof lintel & wainscoting base!
      g.fillStyle = "#8a6640";
      g.fillRect(0, 0, W.WIDTH, 74);
      g.fillStyle = "#735333";
      g.fillRect(0, 68, W.WIDTH, 16);
      g.fillRect(0, 120, W.WIDTH, 14);
      // Vertical cedar columns framing the courtyard opening
      for (const px of [384, 870]) {
        g.fillStyle = "#8a6640";
        g.fillRect(px, 74, 26, W.FLOOR_Y - 74);
        g.fillStyle = "#a37b4e";
        g.fillRect(px + 4, 74, 6, W.FLOOR_Y - 74);
      }
      // Lower wainscot timber paneling below shoji screens
      g.fillStyle = "#c8a97e";
      g.fillRect(40, 514, 344, W.FLOOR_Y - 514);
      g.fillRect(896, 514, 344, W.FLOOR_Y - 514);
      g.fillStyle = "#8a6640";
      g.fillRect(40, 512, 344, 7);
      g.fillRect(896, 512, 344, 7);

      // 5. Fighter-tinted Dojo Crest Medallion & twin hanging Training Scrolls!
      g.save();
      g.fillStyle = "#fff8e8";
      g.strokeStyle = accent;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(640, 97, 26, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.strokeStyle = "#735333";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(640, 97, 30, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = accent;
      g.beginPath();
      g.arc(640, 97, 11, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#fff8e8";
      g.beginPath();
      g.arc(640, 97, 4.5, 0, Math.PI * 2);
      g.fill();

      // Decorative training scrolls beside the pillars (accented to active fighter!)
      for (const sx of [334, 946]) {
        g.fillStyle = "#fbf4e2";
        g.fillRect(sx - 18, 178, 36, 134);
        g.strokeStyle = accent;
        g.lineWidth = 3;
        g.strokeRect(sx - 18, 178, 36, 134);
        g.fillStyle = "#735333";
        g.fillRect(sx - 22, 173, 44, 7);
        g.fillRect(sx - 22, 310, 44, 7);
        // Calm geometric calligraphy strokes
        g.strokeStyle = "rgba(39, 44, 54, 0.55)";
        g.lineWidth = 3.2;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(sx - 8, 206);
        g.lineTo(sx + 8, 206);
        g.moveTo(sx, 198);
        g.lineTo(sx, 236);
        g.moveTo(sx - 9, 256);
        g.quadraticCurveTo(sx, 246, sx + 9, 256);
        g.moveTo(sx - 6, 276);
        g.lineTo(sx + 7, 288);
        g.stroke();
      }

      // Soft decorative wooden training target posts in the back corners
      for (const tx of [128, 1152]) {
        g.fillStyle = "#946f47";
        g.fillRect(tx - 6, 542, 12, W.FLOOR_Y - 542);
        g.fillStyle = "#ead6b0";
        g.strokeStyle = "#755b38";
        g.lineWidth = 2;
        g.beginPath();
        g.arc(tx, 534, 18, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.strokeStyle = accent;
        g.lineWidth = 2.6;
        g.beginPath();
        g.arc(tx, 534, 10, 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    }

    _drawBackground(ctx, arena, time) {
      // 1. Crisp pre-painted layered sky, mountains, temples & atmosphere
      ctx.drawImage(this._getArenaBackdrop(arena), 0, 0, W.WIDTH, W.HEIGHT);

      // 2. Calm live animated atmospheric touches (drifting clouds, mist, waterfalls, willows, banners)
      this._drawLiveAtmosphere(ctx, arena, time);
    }

    _paintMountainRange(g, peaks, baseColor, shadowColor, mistColor, mistTopY, mistBotY) {
      // Fill base ridge silhouette
      g.beginPath();
      g.moveTo(0, W.FLOOR_Y);
      for (let i = 0; i < peaks.length; i++) {
        g.lineTo(peaks[i][0], peaks[i][1]);
      }
      g.lineTo(W.WIDTH, W.FLOOR_Y);
      g.closePath();
      g.fillStyle = baseColor;
      g.fill();

      // Soft angled sunlit/shadowed mountain facets (fading gently downward so no hard vertical seams appear!)
      for (let i = 1; i < peaks.length - 1; i++) {
        const prev = peaks[i - 1];
        const curr = peaks[i];
        const next = peaks[i + 1];
        if (curr[1] < prev[1] && curr[1] <= next[1]) {
          const ridgeX = curr[0] + (next[0] - curr[0]) * 0.12;
          const ridgeMidY = curr[1] + (next[1] - curr[1]) * 0.85;
          const shadeGrad = g.createLinearGradient(curr[0], curr[1], curr[0], Math.min(W.FLOOR_Y, next[1] + 90));
          shadeGrad.addColorStop(0, shadowColor);
          shadeGrad.addColorStop(1, "rgba(0,0,0,0)");
          g.fillStyle = shadeGrad;
          g.beginPath();
          g.moveTo(curr[0], curr[1]);
          g.lineTo(next[0], next[1]);
          g.lineTo(next[0], Math.min(W.FLOOR_Y, next[1] + 75));
          g.lineTo(ridgeX, Math.min(W.FLOOR_Y, ridgeMidY + 55));
          g.closePath();
          g.fill();
        }
      }

      // Soft atmospheric mist blending the mountain base into the valley
      if (mistColor) {
        const mist = g.createLinearGradient(0, mistTopY, 0, mistBotY);
        mist.addColorStop(0, "rgba(255,255,255,0)");
        mist.addColorStop(1, mistColor);
        g.fillStyle = mist;
        g.fillRect(0, mistTopY, W.WIDTH, mistBotY - mistTopY);
      }
    }

    _paintPagoda(g, cx, baseY, scale, roofColor, wallColor, trimColor) {
      g.save();
      g.translate(cx, baseY);
      g.scale(scale, scale);

      // Stone foundation plinth
      g.fillStyle = trimColor;
      g.fillRect(-34, -10, 68, 12);

      // Lower pavilion body + arched windows
      g.fillStyle = wallColor;
      g.fillRect(-26, -34, 52, 24);
      g.fillStyle = roofColor;
      for (const wx of [-14, 0, 14]) {
        g.beginPath();
        g.arc(wx, -21, 3.6, Math.PI, 0);
        g.lineTo(wx + 3.6, -15);
        g.lineTo(wx - 3.6, -15);
        g.closePath();
        g.fill();
      }

      // Sweeping curved lower roof with upturned eaves
      g.fillStyle = roofColor;
      g.beginPath();
      g.moveTo(-48, -32);
      g.quadraticCurveTo(-22, -37, 0, -50);
      g.quadraticCurveTo(22, -37, 48, -32);
      g.quadraticCurveTo(24, -27, 0, -33);
      g.quadraticCurveTo(-24, -27, -48, -32);
      g.closePath();
      g.fill();

      // Upper shrine tier
      g.fillStyle = wallColor;
      g.fillRect(-17, -64, 34, 20);
      g.fillStyle = roofColor;
      g.beginPath();
      g.arc(0, -54, 3.8, Math.PI, 0);
      g.lineTo(3.8, -48);
      g.lineTo(-3.8, -48);
      g.closePath();
      g.fill();

      // Upper sweeping roof + delicate finial spire
      g.beginPath();
      g.moveTo(-36, -61);
      g.quadraticCurveTo(-16, -66, 0, -82);
      g.quadraticCurveTo(16, -66, 36, -61);
      g.quadraticCurveTo(16, -57, 0, -63);
      g.quadraticCurveTo(-16, -57, -36, -61);
      g.closePath();
      g.fill();

      // Spire tip
      g.strokeStyle = roofColor;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(0, -80);
      g.lineTo(0, -96);
      g.stroke();
      g.beginPath();
      g.arc(0, -96, 3, 0, Math.PI * 2);
      g.fill();

      g.restore();
    }

    _paintPineCluster(g, x, y, scale, color) {
      g.save();
      g.translate(x, y);
      g.scale(scale, scale);
      g.fillStyle = color;
      // 3 layered organic conifer boughs
      for (let tier = 0; tier < 3; tier++) {
        const ty = -tier * 13;
        const w = 16 - tier * 3.5;
        g.beginPath();
        g.moveTo(0, ty - 22);
        g.quadraticCurveTo(w * 0.55, ty - 8, w, ty);
        g.quadraticCurveTo(0, ty - 3, -w, ty);
        g.quadraticCurveTo(-w * 0.55, ty - 8, 0, ty - 22);
        g.closePath();
        g.fill();
      }
      g.restore();
    }

    _paintTempleBackdrop(g) {
      // 1. Rich sunlit alpine morning sky
      const sky = g.createLinearGradient(0, 0, 0, W.FLOOR_Y);
      sky.addColorStop(0, "#8ebbd9");
      sky.addColorStop(0.36, "#bfdced");
      sky.addColorStop(0.72, "#e8f0e8");
      sky.addColorStop(1, "#faecd4");
      g.fillStyle = sky;
      g.fillRect(0, 0, W.WIDTH, W.HEIGHT);

      // Soft warm sun + subtle atmospheric sunbeams
      const sunX = 640;
      const sunY = 148;
      g.save();
      const rays = g.createRadialGradient(sunX, sunY, 20, sunX, sunY, 340);
      rays.addColorStop(0, "rgba(255, 250, 224, 0.92)");
      rays.addColorStop(0.28, "rgba(255, 245, 208, 0.36)");
      rays.addColorStop(1, "rgba(255, 245, 208, 0)");
      g.fillStyle = rays;
      g.fillRect(0, 0, W.WIDTH, W.FLOOR_Y);

      // Delicate translucent sunbeam shafts
      g.fillStyle = "rgba(255, 252, 232, 0.13)";
      for (const ang of [-0.55, -0.22, 0.18, 0.52]) {
        g.beginPath();
        g.moveTo(sunX, sunY);
        g.lineTo(sunX + Math.sin(ang - 0.08) * 620, sunY + Math.cos(ang - 0.08) * 520);
        g.lineTo(sunX + Math.sin(ang + 0.08) * 620, sunY + Math.cos(ang + 0.08) * 520);
        g.closePath();
        g.fill();
      }
      g.fillStyle = "#fffbe6";
      g.beginPath();
      g.arc(sunX, sunY, 40, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // 2. Far jagged Himalayan-style misty peaks
      this._paintMountainRange(
        g,
        [
          [0, 395], [115, 275], [220, 350], [340, 235], [475, 340],
          [640, 250], [790, 335], [935, 225], [1075, 340], [1195, 265], [1280, 360],
        ],
        "#b5cade",
        "rgba(130, 158, 184, 0.34)",
        "rgba(241, 240, 228, 0.68)",
        290,
        520
      );

      // 3. Mid-far sheer Air Temple spires with graceful arched stone bridges & tiered pagodas!
      const spires = [
        [0, 465], [140, 415], [255, 322], [322, 322], [415, 440],
        [565, 370], [608, 305], [672, 305], [715, 370],
        [865, 442], [955, 318], [1022, 318], [1135, 415], [1280, 455],
      ];
      this._paintMountainRange(g, spires, "#9ab6c2", "rgba(96, 126, 140, 0.32)", "rgba(239, 239, 226, 0.6)", 380, 560);

      // Delicate arched stone bridges linking the sanctuaries
      g.save();
      g.strokeStyle = "#8aa5b0";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(318, 346);
      g.quadraticCurveTo(465, 392, 604, 336);
      g.moveTo(676, 336);
      g.quadraticCurveTo(815, 392, 958, 342);
      g.stroke();

      // Sky Temple sanctuaries perched cleanly on the three spires!
      this._paintPagoda(g, 640, 309, 1.0, "#6f8d9b", "#e9e3d5", "#a3b4bc");
      this._paintPagoda(g, 288, 325, 0.72, "#7996a4", "#ebe5d8", "#abbbc2");
      this._paintPagoda(g, 988, 322, 0.74, "#7996a4", "#ebe5d8", "#abbbc2");
      g.restore();

      // 4. Mid-near warm sage forested ridges + stylized alpine pines
      this._paintMountainRange(
        g,
        [
          [0, 500], [160, 445], [340, 508], [520, 468], [640, 488],
          [795, 458], [975, 510], [1135, 442], [1280, 495],
        ],
        "#8ba99c",
        "rgba(88, 118, 108, 0.28)",
        "rgba(237, 234, 217, 0.45)",
        515,
        W.FLOOR_Y
      );

      // Layered pine silhouettes tucked softly on the near slopes
      const pines = [
        [95, 515, 1.15], [148, 492, 1.3], [192, 505, 0.95], [240, 526, 0.85],
        [455, 525, 0.9], [505, 508, 1.05], [785, 502, 1.05], [835, 518, 0.9],
        [1065, 524, 0.95], [1115, 494, 1.32], [1165, 508, 1.1], [1205, 520, 0.9],
      ];
      for (const [px, py, ps] of pines) {
        this._paintPineCluster(g, px, py, ps, "rgba(92, 126, 114, 0.62)");
      }

      // Soft warm valley glow right above the courtyard floor
      const floorHaze = g.createLinearGradient(0, 535, 0, W.FLOOR_Y);
      floorHaze.addColorStop(0, "rgba(250, 240, 218, 0)");
      floorHaze.addColorStop(1, "rgba(250, 240, 218, 0.34)");
      g.fillStyle = floorHaze;
      g.fillRect(0, 535, W.WIDTH, W.FLOOR_Y - 535);
    }

    _paintFallsBackdrop(g) {
      // 1. Crisp Northern Oasis dawn sky
      const sky = g.createLinearGradient(0, 0, 0, W.FLOOR_Y);
      sky.addColorStop(0, "#7db7d9");
      sky.addColorStop(0.4, "#b2dceb");
      sky.addColorStop(0.76, "#e1f3f1");
      sky.addColorStop(1, "#f2f5e8");
      g.fillStyle = sky;
      g.fillRect(0, 0, W.WIDTH, W.HEIGHT);

      // Soft luminous moon-sun glow
      const sx = 640;
      const sy = 142;
      const glow = g.createRadialGradient(sx, sy, 14, sx, sy, 230);
      glow.addColorStop(0, "rgba(255, 255, 252, 0.95)");
      glow.addColorStop(0.4, "rgba(225, 248, 255, 0.4)");
      glow.addColorStop(1, "rgba(225, 248, 255, 0)");
      g.fillStyle = glow;
      g.fillRect(0, 0, W.WIDTH, W.FLOOR_Y);
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.arc(sx, sy, 36, 0, Math.PI * 2);
      g.fill();

      // 2. Snow-capped distant glacial peaks with icy facets
      const glacier = [
        [0, 380], [140, 240], [275, 345], [430, 220], [575, 330],
        [720, 235], [875, 340], [1035, 215], [1180, 325], [1280, 375],
      ];
      this._paintMountainRange(g, glacier, "#a2c5d8", "rgba(98, 138, 165, 0.32)", "rgba(226, 244, 246, 0.65)", 295, 495);

      // Sunlit snow caps on the highest peaks
      g.fillStyle = "rgba(246, 252, 255, 0.72)";
      for (const [px, py] of [[140, 240], [430, 220], [720, 235], [1035, 215]]) {
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px - 36, py + 44);
        g.lineTo(px - 10, py + 34);
        g.lineTo(px + 6, py + 48);
        g.lineTo(px + 34, py + 40);
        g.closePath();
        g.fill();
      }

      // 3. Terraced Spirit Oasis cliffs & distant arched Moon Bridge!
      this._paintMountainRange(
        g,
        [
          [0, 440], [190, 422], [350, 468], [465, 442], [545, 442],
          [595, 488], [685, 488], [735, 442], [815, 442], [935, 468], [1095, 422], [1280, 440],
        ],
        "#78a5a8",
        "rgba(64, 102, 108, 0.32)",
        "rgba(224, 244, 242, 0.42)",
        505,
        W.FLOOR_Y
      );

      // Delicate arched Spirit Oasis bridge in the center valley
      g.save();
      g.strokeStyle = "#d5e4e2";
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(548, 520);
      g.quadraticCurveTo(640, 468, 732, 520);
      g.stroke();
      g.strokeStyle = "#6c9398";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(548, 514);
      g.quadraticCurveTo(640, 462, 732, 514);
      g.stroke();

      // Tiny peaceful oasis pavilion tucked on the right terrace
      this._paintPagoda(g, 1075, 434, 0.62, "#5b868e", "#e5f0ee", "#8bb0b3");

      // Mossy waterfall cliff lips where the twin falls spill out
      g.fillStyle = "#5f8580";
      for (const fx of [505, 775]) {
        g.beginPath();
        g.ellipse(fx, 446, 36, 10, 0, 0, Math.PI * 2);
        g.fill();
      }

      // Soft weeping willow trunks & canopies framing both sides
      for (const [wx, dir] of [[155, 1], [1125, -1]]) {
        g.strokeStyle = "#586e68";
        g.lineWidth = 10;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(wx, W.FLOOR_Y);
        g.quadraticCurveTo(wx + dir * 18, 520, wx + dir * 40, 458);
        g.stroke();

        // Lush soft willow crown
        g.fillStyle = "rgba(104, 150, 128, 0.65)";
        g.beginPath();
        g.arc(wx + dir * 32, 445, 46, 0, Math.PI * 2);
        g.arc(wx + dir * 68, 460, 34, 0, Math.PI * 2);
        g.arc(wx - dir * 2, 462, 34, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }

    _paintRidgeBackdrop(g) {
      // 1. Warm Golden-Hour Sun Warriors sunset sky
      const sky = g.createLinearGradient(0, 0, 0, W.FLOOR_Y);
      sky.addColorStop(0, "#97778f");
      sky.addColorStop(0.32, "#cf8f7a");
      sky.addColorStop(0.66, "#f2bc8e");
      sky.addColorStop(1, "#fde6bf");
      g.fillStyle = sky;
      g.fillRect(0, 0, W.WIDTH, W.HEIGHT);

      // Dramatic glowing low sunset sun
      const sx = 925;
      const sy = 192;
      const glow = g.createRadialGradient(sx, sy, 22, sx, sy, 320);
      glow.addColorStop(0, "rgba(255, 245, 200, 0.95)");
      glow.addColorStop(0.35, "rgba(255, 198, 120, 0.45)");
      glow.addColorStop(1, "rgba(255, 175, 105, 0)");
      g.fillStyle = glow;
      g.fillRect(0, 0, W.WIDTH, W.FLOOR_Y);
      g.fillStyle = "#fff4cf";
      g.beginPath();
      g.arc(sx, sy, 48, 0, Math.PI * 2);
      g.fill();

      // 2. Far volcanic caldera silhouette
      this._paintMountainRange(
        g,
        [
          [0, 395], [140, 290], [295, 375], [415, 248], [465, 260], [515, 248],
          [660, 365], [840, 295], [1035, 365], [1165, 275], [1280, 355],
        ],
        "#bb887c",
        "rgba(128, 76, 74, 0.34)",
        "rgba(248, 212, 172, 0.56)",
        310,
        520
      );

      // 3. Stepped terracotta canyon mesas & ancient Sun-Warrior pyramid ruins!
      this._paintMountainRange(
        g,
        [
          [0, 482], [150, 435], [310, 435], [405, 502], [585, 455],
          [745, 455], [840, 504], [990, 428], [1145, 428], [1280, 478],
        ],
        "#a26e62",
        "rgba(104, 58, 52, 0.34)",
        "rgba(252, 220, 178, 0.38)",
        495,
        W.FLOOR_Y
      );

      // Stepped stone Sun-Warrior temple pyramid on left mesa + twin flame-arch on right mesa
      g.save();
      g.fillStyle = "#8a5a52";
      // Stepped pyramid (left)
      g.fillRect(182, 405, 96, 32);
      g.fillRect(198, 383, 64, 24);
      g.fillRect(214, 365, 32, 20);
      // Warm sunlit gold rim on pyramid steps
      g.fillStyle = "rgba(255, 224, 165, 0.42)";
      g.fillRect(240, 365, 6, 20);
      g.fillRect(256, 383, 6, 24);
      g.fillRect(272, 405, 6, 32);

      // Twin dragon-shrine archway (right)
      g.fillStyle = "#865750";
      g.fillRect(1024, 380, 16, 52);
      g.fillRect(1088, 380, 16, 52);
      g.beginPath();
      g.moveTo(1008, 384);
      g.quadraticCurveTo(1064, 358, 1120, 384);
      g.lineTo(1112, 392);
      g.quadraticCurveTo(1064, 372, 1016, 392);
      g.closePath();
      g.fill();
      g.restore();
    }

    _paintCourtyardBackdrop(g) {
      // 1. Warm sunlit jade-and-parchment Jade Courtyard morning sky
      const sky = g.createLinearGradient(0, 0, 0, W.FLOOR_Y);
      sky.addColorStop(0, "#a8d2cc");
      sky.addColorStop(0.38, "#d4ead6");
      sky.addColorStop(0.75, "#eff2dd");
      sky.addColorStop(1, "#faeed4");
      g.fillStyle = sky;
      g.fillRect(0, 0, W.WIDTH, W.HEIGHT);

      // Soft warm sun glow on upper-left
      const sunX = 335;
      const sunY = 132;
      const sunGlow = g.createRadialGradient(sunX, sunY, 16, sunX, sunY, 270);
      sunGlow.addColorStop(0, "rgba(255, 250, 224, 0.92)");
      sunGlow.addColorStop(0.38, "rgba(255, 242, 198, 0.36)");
      sunGlow.addColorStop(1, "rgba(255, 242, 198, 0)");
      g.fillStyle = sunGlow;
      g.fillRect(0, 0, W.WIDTH, W.FLOOR_Y);
      g.fillStyle = "#fffbe3";
      g.beginPath();
      g.arc(sunX, sunY, 34, 0, Math.PI * 2);
      g.fill();

      // 2. Soft rounded misty karst limestone peaks (classic Jade Courtyard silhouette with soft atmospheric depth!)
      g.save();
      const karstDistant = [
        [190, 290, 130, 175], [420, 278, 140, 185], [645, 268, 150, 195],
        [875, 282, 135, 180], [1085, 294, 135, 170],
      ];
      const distantGrad = g.createLinearGradient(0, 180, 0, 500);
      distantGrad.addColorStop(0, "#b4d2c7");
      distantGrad.addColorStop(1, "#dce8d6");
      g.fillStyle = distantGrad;
      for (const [kx, ky, rx, ry] of karstDistant) {
        g.beginPath();
        g.ellipse(kx, ky + ry * 0.48, rx, ry, 0, Math.PI, Math.PI * 2);
        g.lineTo(kx + rx, W.FLOOR_Y);
        g.lineTo(kx - rx, W.FLOOR_Y);
        g.closePath();
        g.fill();
      }

      const karstFar = [
        [100, 345, 120, 165], [295, 326, 145, 195], [505, 358, 130, 155],
        [720, 318, 155, 200], [945, 338, 135, 175], [1155, 330, 145, 185],
      ];
      const nearKarstGrad = g.createLinearGradient(0, 220, 0, 515);
      nearKarstGrad.addColorStop(0, "#93b9ab");
      nearKarstGrad.addColorStop(0.65, "#abcbb9");
      nearKarstGrad.addColorStop(1, "#dce6cf");
      g.fillStyle = nearKarstGrad;
      for (const [kx, ky, rx, ry] of karstFar) {
        g.beginPath();
        g.ellipse(kx, ky + ry * 0.45, rx, ry, 0, Math.PI, Math.PI * 2);
        g.lineTo(kx + rx, W.FLOOR_Y);
        g.lineTo(kx - rx, W.FLOOR_Y);
        g.closePath();
        g.fill();
      }
      g.restore();

      // 3. Terraced Jade Courtyard walled hillsides & grand Jade-Tiled Pavilions!
      this._paintMountainRange(
        g,
        [
          [0, 448], [180, 425], [370, 468], [520, 442], [760, 442],
          [910, 468], [1100, 422], [1280, 446],
        ],
        "#7ea38b",
        "rgba(64, 102, 78, 0.28)",
        "rgba(236, 234, 206, 0.44)",
        475,
        W.FLOOR_Y
      );

      // Sweeping sandstone terrace wall across midground
      g.save();
      g.fillStyle = "#c9ba9a";
      g.fillRect(0, 498, W.WIDTH, W.FLOOR_Y - 498);
      g.fillStyle = "#b3a281";
      g.fillRect(0, 514, W.WIDTH, W.FLOOR_Y - 514);
      // Carved jade-green coping stones along terrace top
      g.fillStyle = "#4d7c5a";
      g.fillRect(0, 493, W.WIDTH, 7);
      // Crenellations along far wall
      g.fillStyle = "#cfc0a2";
      for (let wx = 48; wx < W.WIDTH - 40; wx += 54) {
        g.fillRect(wx, 483, 24, 12);
      }

      // Grand Jade-Roofed Jade Courtyard Pavilions perched on left & right terraces
      this._paintPagoda(g, 245, 434, 0.82, "#3f7458", "#efe7d2", "#a89878");
      this._paintPagoda(g, 1035, 432, 0.82, "#3f7458", "#efe7d2", "#a89878");

      // Iconic carved Sandstone Moon-Gate & Earth-Coin Medallion centerpiece!
      const cx = 640;
      const baseY = W.FLOOR_Y;
      g.fillStyle = "#c5b595";
      g.fillRect(cx - 108, 456, 26, baseY - 456);
      g.fillRect(cx + 82, 456, 26, baseY - 456);
      // Jade-tiled sweeping archway roof
      g.fillStyle = "#3f7356";
      g.beginPath();
      g.moveTo(cx - 144, 460);
      g.quadraticCurveTo(cx - 72, 446, cx, 422);
      g.quadraticCurveTo(cx + 72, 446, cx + 144, 460);
      g.quadraticCurveTo(cx + 68, 468, cx, 452);
      g.quadraticCurveTo(cx - 68, 468, cx - 144, 460);
      g.closePath();
      g.fill();
      // Gold-rimmed Earth-Coin emblem centered under the arch lintel
      g.fillStyle = "#d9c28a";
      g.strokeStyle = "#4b7a58";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(cx, 474, 16, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = "#4b7a58";
      g.fillRect(cx - 5.5, 468.5, 11, 11);

      // Soft warm valley haze near the courtyard flagstones
      const haze = g.createLinearGradient(0, 540, 0, W.FLOOR_Y);
      haze.addColorStop(0, "rgba(248, 239, 214, 0)");
      haze.addColorStop(1, "rgba(248, 239, 214, 0.36)");
      g.fillStyle = haze;
      g.fillRect(0, 540, W.WIDTH, W.FLOOR_Y - 540);
      g.restore();
    }

    _paintSanctuaryBackdrop(g) {
      // 1. Calm luminous Moonlit Arctic twilight sky (high clarity for combat silhouettes!)
      const sky = g.createLinearGradient(0, 0, 0, W.FLOOR_Y);
      sky.addColorStop(0, "#476792");
      sky.addColorStop(0.34, "#6f97bd");
      sky.addColorStop(0.7, "#aacbe0");
      sky.addColorStop(1, "#dceef7");
      g.fillStyle = sky;
      g.fillRect(0, 0, W.WIDTH, W.HEIGHT);

      // Subtle starlit sky specks high above
      g.fillStyle = "rgba(245, 252, 255, 0.55)";
      const stars = [
        [110, 62, 1.8], [215, 98, 1.3], [330, 52, 1.6], [460, 88, 1.2],
        [815, 76, 1.5], [935, 55, 1.9], [1065, 94, 1.4], [1175, 64, 1.7],
        [155, 148, 1.2], [1110, 142, 1.3], [275, 134, 1.1], [985, 126, 1.2],
      ];
      for (const [sx, sy, sr] of stars) {
        g.beginPath();
        g.arc(sx, sy, sr, 0, Math.PI * 2);
        g.fill();
      }

      // Luminous serene Full Moon framed cleanly below the HUD and above the center ice platform!
      const mx = 640;
      const my = 212;
      const moonHalo = g.createRadialGradient(mx, my, 20, mx, my, 210);
      moonHalo.addColorStop(0, "rgba(245, 252, 255, 0.9)");
      moonHalo.addColorStop(0.32, "rgba(195, 232, 255, 0.38)");
      moonHalo.addColorStop(1, "rgba(195, 232, 255, 0)");
      g.fillStyle = moonHalo;
      g.fillRect(0, 0, W.WIDTH, W.FLOOR_Y);

      g.fillStyle = "#f7fcff";
      g.beginPath();
      g.arc(mx, my, 42, 0, Math.PI * 2);
      g.fill();
      // Very gentle storybook lunar shading
      g.fillStyle = "rgba(176, 206, 230, 0.25)";
      g.beginPath();
      g.arc(mx - 12, my - 9, 10, 0, Math.PI * 2);
      g.arc(mx + 11, my + 7, 13.5, 0, Math.PI * 2);
      g.arc(mx + 4, my - 16, 6.5, 0, Math.PI * 2);
      g.fill();

      // 2. Distant snow-draped polar mountain range
      const arcticPeaks = [
        [0, 390], [130, 260], [275, 355], [425, 238], [565, 345],
        [715, 345], [855, 238], [1005, 355], [1150, 260], [1280, 385],
      ];
      this._paintMountainRange(
        g,
        arcticPeaks,
        "#7d9fc2",
        "rgba(66, 98, 134, 0.34)",
        "rgba(216, 238, 248, 0.62)",
        295,
        525
      );

      // Moonlit snow caps along the peaks
      g.fillStyle = "rgba(238, 250, 255, 0.72)";
      for (const [px, py] of [[130, 260], [425, 238], [855, 238], [1150, 260]]) {
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px - 32, py + 42);
        g.lineTo(px - 8, py + 32);
        g.lineTo(px + 8, py + 45);
        g.lineTo(px + 30, py + 38);
        g.closePath();
        g.fill();
      }

      // 3. Carved Northern Glacier Glacial Ice Spires & Moon-Arch Sanctuary!
      this._paintMountainRange(
        g,
        [
          [0, 472], [175, 425], [325, 472], [490, 448], [640, 468],
          [790, 448], [955, 472], [1105, 425], [1280, 472],
        ],
        "#688eb4",
        "rgba(56, 86, 122, 0.34)",
        "rgba(222, 242, 250, 0.45)",
        495,
        W.FLOOR_Y
      );

      // Translucent carved ice spires & arched ice sanctuary walls
      g.save();
      const spires = [
        [205, 358, 26], [260, 384, 20], [1020, 384, 20], [1075, 358, 26],
      ];
      for (const [sx, sy, sw] of spires) {
        const sg = g.createLinearGradient(sx, sy, sx, 520);
        sg.addColorStop(0, "rgba(222, 248, 255, 0.82)");
        sg.addColorStop(1, "rgba(130, 184, 218, 0.58)");
        g.fillStyle = sg;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + sw, 515);
        g.lineTo(sx - sw, 515);
        g.closePath();
        g.fill();
        // Crisp moonlit ridge facet
        g.fillStyle = "rgba(255, 255, 255, 0.32)";
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + sw * 0.25, 515);
        g.lineTo(sx - sw, 515);
        g.closePath();
        g.fill();
      }

      // Grounded carved-ice arch piers + graceful curved sanctuary bridge framing the center!
      g.fillStyle = "rgba(128, 174, 206, 0.72)";
      g.fillRect(457, 520, 18, W.FLOOR_Y - 520);
      g.fillRect(805, 520, 18, W.FLOOR_Y - 520);
      g.fillStyle = "rgba(226, 248, 255, 0.75)";
      g.fillRect(454, 518, 24, 7);
      g.fillRect(802, 518, 24, 7);

      g.strokeStyle = "rgba(226, 248, 255, 0.85)";
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(466, 522);
      g.quadraticCurveTo(640, 448, 814, 522);
      g.stroke();
      g.strokeStyle = "rgba(116, 168, 204, 0.72)";
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(466, 515);
      g.quadraticCurveTo(640, 442, 814, 515);
      g.stroke();

      // Two stone-and-ice spirit lantern pedestals flanking the sanctuary
      g.fillStyle = "#5c7fa3";
      for (const lx of [355, 925]) {
        g.fillRect(lx - 10, 502, 20, 124);
        g.fillStyle = "#d9f2ff";
        g.fillRect(lx - 14, 496, 28, 8);
        g.fillStyle = "#5c7fa3";
      }

      // Soft icy ground mist so foreground characters stay bright & readable
      const floorGlow = g.createLinearGradient(0, 530, 0, W.FLOOR_Y);
      floorGlow.addColorStop(0, "rgba(228, 246, 255, 0)");
      floorGlow.addColorStop(1, "rgba(228, 246, 255, 0.42)");
      g.fillStyle = floorGlow;
      g.fillRect(0, 530, W.WIDTH, W.FLOOR_Y - 530);
      g.restore();
    }

    _drawLiveAtmosphere(ctx, arena, time) {
      ctx.save();

      // 1. Soft painterly drifting clouds (skipped on clear moonlit sanctuary & indoor Training Dojo!)
      if (arena.id !== "sanctuary" && arena.id !== "dojo") {
        const cloudTop = arena.id === "ridge" ? "rgba(255, 236, 208, 0.65)" : "rgba(255, 255, 255, 0.72)";
        const cloudBot = arena.id === "ridge" ? "rgba(218, 152, 134, 0.35)" : "rgba(182, 208, 224, 0.34)";
        const clouds = [
          { x: 140, y: 112, s: 1.05, spd: 7.5 },
          { x: 520, y: 82, s: 0.85, spd: 5.0 },
          { x: 960, y: 126, s: 1.15, spd: 6.5 },
        ];
        for (const cl of clouds) {
          const cx = ((cl.x + time * cl.spd) % (W.WIDTH + 280)) - 140;
          this._drawPainterlyCloud(ctx, cx, cl.y, cl.s, cloudTop, cloudBot);
        }
      }

      if (arena.id === "temple") {
        // Silky radial-gradient valley mist drifting softly below the Air Temples (no hard oval edge!)
        const mistShift = Math.sin(time * 0.35) * 38;
        for (const [mx, my, rx, ry] of [
          [340 + mistShift, 414, 220, 34],
          [920 - mistShift, 418, 240, 36],
        ]) {
          ctx.save();
          ctx.translate(mx, my);
          ctx.scale(1, ry / rx);
          const mg = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
          mg.addColorStop(0, "rgba(255, 252, 242, 0.36)");
          mg.addColorStop(0.6, "rgba(255, 252, 242, 0.16)");
          mg.addColorStop(1, "rgba(255, 252, 242, 0)");
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 3 calm distant gliding sky birds high above the mountains
        ctx.strokeStyle = "rgba(92, 114, 128, 0.5)";
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        for (let b = 0; b < 3; b++) {
          const bx = ((220 + b * 290 + time * (16 + b * 3)) % (W.WIDTH + 120)) - 60;
          const by = 185 + b * 24 + Math.sin(time * 2.2 + b) * 6;
          const wing = Math.sin(time * 5.5 + b * 2.1) * 3.5;
          ctx.beginPath();
          ctx.moveTo(bx - 7, by + wing);
          ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
          ctx.quadraticCurveTo(bx + 3, by - 3, bx + 7, by + wing);
          ctx.stroke();
        }
      } else if (arena.id === "falls") {
        // Swaying weeping willow curtain fronds!
        ctx.strokeStyle = "rgba(92, 146, 120, 0.45)";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        for (const [baseX, dir] of [[155, 1], [1125, -1]]) {
          for (let f = -2; f <= 3; f++) {
            const sx = baseX + dir * (18 + f * 15);
            const sy = 456 + Math.abs(f) * 5;
            const sway = Math.sin(time * 1.8 + f * 0.7) * 8;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(sx + sway * 0.5, sy + 52, sx + sway, sy + 96 - Math.abs(f) * 8);
            ctx.stroke();
          }
        }

        // Painterly cascading twin waterfalls + sparkling streaks + misty splash clouds!
        if (!this._fallsGrad) {
          const grad = ctx.createLinearGradient(0, 444, 0, W.FLOOR_Y);
          grad.addColorStop(0, "rgba(218, 246, 255, 0.78)");
          grad.addColorStop(0.5, "rgba(130, 212, 246, 0.55)");
          grad.addColorStop(1, "rgba(195, 242, 255, 0.75)");
          this._fallsGrad = grad;
        }
        for (const fx of [505, 775]) {
          ctx.fillStyle = this._fallsGrad;
          ctx.beginPath();
          ctx.moveTo(fx - 15, 446);
          ctx.lineTo(fx + 15, 446);
          ctx.lineTo(fx + 22, W.FLOOR_Y - 6);
          ctx.lineTo(fx - 22, W.FLOOR_Y - 6);
          ctx.closePath();
          ctx.fill();

          // Sparkling animated water ribbons
          ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
          for (let k = 0; k < 5; k++) {
            const sy = 452 + ((time * 125 + k * 34) % (W.FLOOR_Y - 468));
            const wx = fx - 11 + (k % 3) * 9;
            ctx.fillRect(wx, sy, 3.5, 22);
          }

          // Soft billowing spray mist at the base of each waterfall
          const mistPulse = Math.sin(time * 3.2 + fx) * 3;
          ctx.fillStyle = "rgba(240, 252, 255, 0.6)";
          ctx.beginPath();
          ctx.arc(fx - 12, W.FLOOR_Y - 12, 13 + mistPulse * 0.4, 0, Math.PI * 2);
          ctx.arc(fx + 10, W.FLOOR_Y - 10, 15 - mistPulse * 0.4, 0, Math.PI * 2);
          ctx.arc(fx, W.FLOOR_Y - 18, 12, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (arena.id === "ridge") {
        // Gentle lazy smoke plume rising from the distant volcano peak
        ctx.fillStyle = "rgba(222, 178, 165, 0.28)";
        for (let i = 0; i < 4; i++) {
          const t = ((time * 0.14 + i * 0.25) % 1);
          const px = 465 + t * 85 + Math.sin(time + i) * 10;
          const py = 250 - t * 115;
          ctx.globalAlpha = (1 - t) * 0.35;
          ctx.beginPath();
          ctx.arc(px, py, 16 + t * 28, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Subtle warm flickering shrine braziers on the right archway
        const flick = 0.72 + Math.sin(time * 11) * 0.2;
        ctx.fillStyle = `rgba(255, 210, 110, ${flick * 0.65})`;
        ctx.beginPath();
        ctx.arc(1032, 376, 6, 0, Math.PI * 2);
        ctx.arc(1096, 376, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (arena.id === "courtyard") {
        // Swaying emerald bamboo groves framing left & right courtyard edges
        const stalks = [
          [78, 240, 0], [102, 290, 0.8], [126, 265, 1.5],
          [1154, 265, 0.4], [1178, 292, 1.2], [1202, 235, 2.0],
        ];
        for (const [bx, topY, phase] of stalks) {
          const sway = Math.sin(time * 1.45 + phase) * 9;
          ctx.strokeStyle = "rgba(74, 126, 82, 0.52)";
          ctx.lineWidth = 6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(bx, W.FLOOR_Y);
          ctx.quadraticCurveTo(bx + sway * 0.45, (W.FLOOR_Y + topY) * 0.5, bx + sway, topY);
          ctx.stroke();

          // Soft bamboo leaf tufts
          ctx.fillStyle = "rgba(88, 148, 92, 0.48)";
          for (let k = 0; k < 3; k++) {
            const ly = topY + 26 + k * 42;
            const lx = bx + sway * (1 - k * 0.22);
            const side = (k + (bx > 640 ? 1 : 0)) % 2 === 0 ? 1 : -1;
            ctx.beginPath();
            ctx.ellipse(lx + side * 14, ly, 15, 4, side * 0.32, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Calm drifting golden ginkgo leaves gliding across the sunlit courtyard
        ctx.fillStyle = "rgba(232, 186, 74, 0.72)";
        for (let i = 0; i < 6; i++) {
          const lx = ((i * 230 + time * (22 + (i % 3) * 6)) % (W.WIDTH + 60)) - 30;
          const ly = 140 + ((i * 78 + time * (16 + (i % 2) * 5)) % 440) + Math.sin(time * 2.2 + i) * 14;
          const rot = Math.sin(time * 2.4 + i) * 0.65;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.moveTo(0, -4);
          ctx.quadraticCurveTo(7, 2, 0, 6);
          ctx.quadraticCurveTo(-7, 2, 0, -4);
          ctx.fill();
          ctx.restore();
        }
      } else if (arena.id === "sanctuary") {
        // Serene shimmering Aurora Borealis silk ribbons waving across the open moonlit sky!
        if (!this._auroraGrads) {
          const g0 = ctx.createLinearGradient(110, 166 - 35, 1170, 166 + 55);
          g0.addColorStop(0, "rgba(116, 245, 214, 0)");
          g0.addColorStop(0.25, "rgba(116, 245, 214, 0.28)");
          g0.addColorStop(0.55, "rgba(144, 232, 255, 0.24)");
          g0.addColorStop(0.8, "rgba(130, 242, 222, 0.25)");
          g0.addColorStop(1, "rgba(136, 220, 255, 0)");
          const g1 = ctx.createLinearGradient(110, 210 - 35, 1170, 210 + 55);
          g1.addColorStop(0, "rgba(162, 232, 255, 0)");
          g1.addColorStop(0.32, "rgba(142, 248, 228, 0.2)");
          g1.addColorStop(0.72, "rgba(176, 218, 255, 0.2)");
          g1.addColorStop(1, "rgba(170, 212, 255, 0)");
          this._auroraGrads = [g0, g1];
        }
        for (let band = 0; band < 2; band++) {
          const baseY = 166 + band * 44;
          ctx.strokeStyle = this._auroraGrads[band];
          ctx.lineWidth = 32 - band * 8;
          ctx.lineCap = "round";
          ctx.beginPath();
          for (let x = 110; x <= 1170; x += 50) {
            const wave = Math.sin(x * 0.0052 + time * (0.55 + band * 0.15) + band * 2.1) * 22;
            const y = baseY + wave;
            if (x === 110) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }

        // Cozy warm amber spirit lanterns flanking the ice sanctuary
        const glowPulse = 0.82 + Math.sin(time * 4.5) * 0.12;
        for (const lx of [355, 925]) {
          const lg = ctx.createRadialGradient(lx, 488, 3, lx, 488, 42);
          lg.addColorStop(0, `rgba(255, 230, 155, ${0.75 * glowPulse})`);
          lg.addColorStop(0.45, `rgba(255, 198, 102, ${0.26 * glowPulse})`);
          lg.addColorStop(1, "rgba(255, 198, 102, 0)");
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(lx, 488, 42, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#fff1bd";
          ctx.beginPath();
          ctx.arc(lx, 488, 6.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _drawPainterlyCloud(ctx, x, y, s, topColor, botColor) {
      // Soft flat-bottom cloud shadow
      ctx.fillStyle = botColor;
      ctx.beginPath();
      ctx.ellipse(x + 28 * s, y + 10 * s, 46 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit billowing cloud lobes
      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.arc(x, y + 2 * s, 20 * s, 0, Math.PI * 2);
      ctx.arc(x + 24 * s, y - 8 * s, 28 * s, 0, Math.PI * 2);
      ctx.arc(x + 54 * s, y - 1 * s, 22 * s, 0, Math.PI * 2);
      ctx.arc(x + 74 * s, y + 6 * s, 14 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawPlatformsAndFloor(ctx, arena, time) {
      // Crafted Left & Right Temple Framing Pillars (safe arena walls!)
      ctx.fillStyle = arena.floorBody;
      ctx.fillRect(0, 0, W.WALL_LEFT, W.HEIGHT);
      ctx.fillRect(W.WALL_RIGHT, 0, W.WIDTH - W.WALL_RIGHT, W.HEIGHT);

      // Sunlit inner stone bevel + dark recessed trim
      ctx.fillStyle = arena.floorTop;
      ctx.fillRect(W.WALL_LEFT - 10, 0, 5, W.FLOOR_Y);
      ctx.fillRect(W.WALL_RIGHT + 5, 0, 5, W.FLOOR_Y);

      ctx.fillStyle = arena.floorTrim;
      ctx.fillRect(W.WALL_LEFT - 5, 0, 5, W.FLOOR_Y);
      ctx.fillRect(W.WALL_RIGHT, 0, 5, W.FLOOR_Y);

      // Carved masonry courses & decorative stone medallions
      ctx.strokeStyle = "rgba(39, 44, 54, 0.16)";
      ctx.lineWidth = 2;
      for (let y = 76; y < W.FLOOR_Y; y += 76) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W.WALL_LEFT - 5, y);
        ctx.moveTo(W.WALL_RIGHT + 5, y);
        ctx.lineTo(W.WIDTH, y);
        ctx.stroke();
      }

      // Gently swaying silk dojo banners hanging beside the temple pillars!
      const bannerStyles = {
        temple: ["#e3a634", "#f9e3a2"],
        falls: ["#3b8ec4", "#cdeeff"],
        ridge: ["#b83b2c", "#f2c66d"],
        courtyard: ["#448252", "#f2d67c"],
        sanctuary: ["#2b78a8", "#d8f4ff"],
        dojo: [arena.accentColor || "#c85038", "#fff3c4"],
      };
      const [bannerColor, bannerTrim] = bannerStyles[arena.id] || bannerStyles.temple;
      const sway = Math.sin(time * 2.1) * 5;
      for (const [bx, dir] of [[W.WALL_LEFT + 1, 1], [W.WALL_RIGHT - 1, -1]]) {
        ctx.save();
        ctx.fillStyle = bannerColor;
        ctx.beginPath();
        ctx.moveTo(bx, 168);
        ctx.lineTo(bx + dir * 20, 168);
        ctx.quadraticCurveTo(bx + dir * 20 + sway * 0.5, 224, bx + dir * 18 + sway, 272);
        ctx.lineTo(bx + dir * 9 + sway, 258);
        ctx.lineTo(bx + sway * 0.4, 272);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = bannerTrim;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Horizontal wooden rod
        ctx.fillStyle = arena.floorTrim;
        ctx.fillRect(dir > 0 ? bx - 2 : bx - 22, 164, 24, 5);
        ctx.restore();
      }

      // Main Courtyard Floor with sunlit stone curb & warm carved slabs
      ctx.fillStyle = arena.floorBody;
      ctx.fillRect(0, W.FLOOR_Y, W.WIDTH, W.HEIGHT - W.FLOOR_Y);
      ctx.fillStyle = arena.floorTop;
      ctx.fillRect(W.WALL_LEFT, W.FLOOR_Y, W.WALL_RIGHT - W.WALL_LEFT, 18);

      // Subtle shaded bevel below stone curb
      ctx.fillStyle = "rgba(39, 44, 54, 0.14)";
      ctx.fillRect(W.WALL_LEFT, W.FLOOR_Y + 18, W.WALL_RIGHT - W.WALL_LEFT, 5);

      // Clean ink horizon line on floor
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(W.WALL_LEFT, W.FLOOR_Y);
      ctx.lineTo(W.WALL_RIGHT, W.FLOOR_Y);
      ctx.stroke();

      // Floor stone slab joints
      ctx.strokeStyle = "rgba(39, 44, 54, 0.15)";
      ctx.lineWidth = 2;
      for (let x = 132; x < W.WALL_RIGHT; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, W.FLOOR_Y + 2);
        ctx.lineTo(x, W.FLOOR_Y + 18);
        ctx.stroke();
      }

      // Sculpted Elevated Temple Platforms (with carved corbel brackets underneath!)
      for (const plat of arena.platforms) {
        // Soft drop shadow
        ctx.fillStyle = "rgba(39, 44, 54, 0.13)";
        this._roundRect(ctx, plat.x + 3, plat.y + 7, plat.w, plat.h, 8);
        ctx.fill();

        // Carved under-brackets (makes ledges feel architectural!)
        ctx.fillStyle = arena.floorTrim;
        for (const bx of [plat.x + 22, plat.x + plat.w - 34]) {
          ctx.beginPath();
          ctx.moveTo(bx, plat.y + plat.h - 2);
          ctx.lineTo(bx + 12, plat.y + plat.h - 2);
          ctx.lineTo(bx + 6, plat.y + plat.h + 10);
          ctx.closePath();
          ctx.fill();
        }

        // Platform body
        ctx.fillStyle = arena.floorBody;
        this._roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 8);
        ctx.fill();

        // Sunlit top stone slab
        ctx.fillStyle = arena.floorTop;
        this._roundRect(ctx, plat.x + 2, plat.y + 1, plat.w - 4, 9, 5);
        ctx.fill();

        // Subtle arena-themed platform trim accents
        if (arena.id === "falls") {
          ctx.fillStyle = "rgba(96, 152, 108, 0.55)";
          this._roundRect(ctx, plat.x + 12, plat.y + 1, 28, 4, 2);
          ctx.fill();
        } else if (arena.id === "courtyard") {
          ctx.fillStyle = "rgba(69, 126, 86, 0.65)";
          this._roundRect(ctx, plat.x + 8, plat.y + 1, plat.w - 16, 4, 2);
          ctx.fill();
        } else if (arena.id === "sanctuary") {
          ctx.fillStyle = "rgba(242, 251, 255, 0.85)";
          this._roundRect(ctx, plat.x + 6, plat.y + 1, plat.w - 12, 4.5, 2);
          ctx.fill();
        }

        // Crisp dark outline
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.4;
        this._roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 8);
        ctx.stroke();
      }
    }

    _drawPuddles(ctx, puddles, time, visLeft, visRight) {
      if (!puddles || !puddles.length) return;
      for (const pd of puddles) {
        if (!pd.permanent && pd.age >= pd.maxAge) continue;
        const halfW = pd.w * 0.5;
        if (visLeft != null && (pd.x + halfW < visLeft || pd.x - halfW > visRight)) continue;
        const left = pd.x - halfW;
        const lifeAlpha = pd.permanent ? 1 : Math.min(1, Math.max(0.25, 1 - Math.max(0, pd.age - (pd.maxAge - 1.2)) / 1.2));

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, lifeAlpha));

        if (pd.type === "ice" || pd.freezeTimer > 0) {
          ctx.fillStyle = "rgba(138, 224, 250, 0.92)";
          this._roundRect(ctx, left, pd.y - 9, pd.w, 14, 6);
          ctx.fill();
          ctx.strokeStyle = C.iceDeep;
          ctx.lineWidth = 2;
          this._roundRect(ctx, left, pd.y - 9, pd.w, 14, 6);
          ctx.stroke();
          // Crisp crystal shine
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(left + 12, pd.y - 5);
          ctx.lineTo(left + pd.w - 14, pd.y - 5);
          ctx.stroke();
        } else if (pd.type === "water") {
          ctx.fillStyle = "rgba(42, 156, 230, 0.78)";
          this._roundRect(ctx, left, pd.y - 8, pd.w, 14, 7);
          ctx.fill();

          // Shimmer highlight line
          ctx.strokeStyle = "rgba(182, 236, 255, 0.9)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          const waveOffset = Math.sin(time * 4 + pd.x * 0.02) * 5;
          ctx.moveTo(left + 14 + waveOffset, pd.y - 4);
          ctx.lineTo(left + pd.w * 0.45 + waveOffset, pd.y - 4);
          ctx.stroke();
        } else if (pd.type === "lava") {
          // Subtle warm glow around molten pool
          const glow = ctx.createRadialGradient(pd.x, pd.y - 2, 6, pd.x, pd.y - 2, halfW + 18);
          glow.addColorStop(0, "rgba(255, 110, 30, 0.45)");
          glow.addColorStop(1, "rgba(255, 110, 30, 0)");
          ctx.fillStyle = glow;
          ctx.fillRect(left - 18, pd.y - 26, pd.w + 36, 36);

          ctx.fillStyle = C.lava;
          this._roundRect(ctx, left, pd.y - 9, pd.w, 15, 7);
          ctx.fill();

          // Bubbling molten gold core
          const pulse = 0.65 + 0.35 * Math.sin(time * 7 + pd.x);
          ctx.fillStyle = C.lavaCore;
          ctx.globalAlpha = lifeAlpha * pulse;
          this._roundRect(ctx, left + 10, pd.y - 6, Math.max(8, pd.w - 20), 6, 4);
          ctx.fill();
        }

        ctx.restore();
      }
    }

    _drawPillars(ctx, pillars, time, visLeft, visRight) {
      for (const pl of pillars) {
        if (pl.dead || pl.h < 2) continue;
        if (visLeft != null && (pl.x + pl.w * 0.5 + 48 < visLeft || pl.x - pl.w * 0.5 - 48 > visRight)) continue;
        const left = pl.x - pl.w * 0.5;
        const top = pl.groundY - pl.h;

        ctx.save();

        // Crisp kinetic motion streaks trailing behind a pushed/sliding Stone Wall!
        if (pl.sliding) {
          const dir = pl.slideDir || (pl.vx >= 0 ? 1 : -1);
          const backX = dir > 0 ? left - 4 : left + pl.w + 4;
          const streakCol = pl.chargedSlide ? "#f5d97e" : "#e8e3d5";
          ctx.save();
          ctx.strokeStyle = streakCol;
          ctx.lineCap = "round";
          for (let i = 0; i < 3; i++) {
            const sy = top + pl.h * (0.24 + i * 0.27);
            const len = (pl.chargedSlide ? 34 : 22) + Math.sin(time * 26 + i * 2.1) * 6;
            ctx.globalAlpha = 0.72 - i * 0.14;
            ctx.lineWidth = pl.chargedSlide ? 4 : 3;
            ctx.beginPath();
            ctx.moveTo(backX, sy);
            ctx.lineTo(backX - dir * len, sy);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Stone column body
        ctx.fillStyle = C.earth;
        this._roundRect(ctx, left, top, pl.w, pl.h, 7);
        ctx.fill();

        // Lit left facet
        ctx.fillStyle = C.earthLight;
        this._roundRect(ctx, left + 3, top + 3, 12, Math.max(4, pl.h - 6), 4);
        ctx.fill();

        // Subtle moss cap
        if (pl.heat < 0.35) {
          ctx.fillStyle = C.earthMoss;
          this._roundRect(ctx, left + 2, top + 1, pl.w - 4, Math.min(8, pl.h), 4);
          ctx.fill();
        }

        // Warm leading-edge earth-kinetic sheen during a charged Stone Wall shove!
        if (pl.sliding && pl.chargedSlide) {
          const dir = pl.slideDir || 1;
          const leadX = dir > 0 ? left + pl.w - 8 : left + 2;
          ctx.save();
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = "#f2e19c";
          this._roundRect(ctx, leadX, top + 6, 6, Math.max(6, pl.h - 12), 3);
          ctx.fill();
          ctx.restore();
        }

        // Glowing molten heat cracks as Fire heats the pillar toward Lava!
        if (pl.heat > 0.08) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.95, pl.heat * 1.15);
          ctx.strokeStyle = pl.heat > 0.65 ? C.lavaCore : C.lava;
          ctx.lineWidth = 3 + pl.heat * 2.5;
          ctx.beginPath();
          ctx.moveTo(left + 8, top + pl.h * 0.25);
          ctx.lineTo(pl.x + 2, top + pl.h * 0.48);
          ctx.lineTo(left + pl.w - 7, top + pl.h * 0.68);
          ctx.moveTo(pl.x + 2, top + pl.h * 0.48);
          ctx.lineTo(left + 12, top + pl.h * 0.85);
          ctx.stroke();
          ctx.restore();
        }

        // Crisp brief impact highlight when blocking a Water Whip or slamming a wall
        if (pl.hitFlash > 0) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.38, pl.hitFlash * 2.2);
          ctx.fillStyle = "#ffffff";
          this._roundRect(ctx, left + 1, top + 1, pl.w - 2, pl.h - 2, 6);
          ctx.fill();
          ctx.restore();
        }

        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.5;
        this._roundRect(ctx, left, top, pl.w, pl.h, 7);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawGroundCracks(ctx, cracks, visLeft, visRight) {
      for (const gc of cracks) {
        const halfW = gc.width * 0.5;
        if (visLeft != null && (gc.x + halfW < visLeft || gc.x - halfW > visRight)) continue;
        const life = 1 - gc.age / Math.max(0.001, gc.maxAge);
        const alpha = Math.max(0, Math.min(1, life * 1.45));

        ctx.save();
        ctx.globalAlpha = alpha;

        // Subtle dark earth-fissure line & radiating surface cracks (non-destructible decal!)
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(gc.x - halfW, gc.y + 1);
        ctx.lineTo(gc.x + halfW, gc.y + 1);
        ctx.stroke();

        ctx.strokeStyle = "rgba(44, 42, 38, 0.72)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(gc.x - halfW * 0.55, gc.y + 1);
        ctx.lineTo(gc.x - halfW * 0.72, gc.y + 9);
        ctx.moveTo(gc.x - halfW * 0.1, gc.y + 1);
        ctx.lineTo(gc.x + halfW * 0.08, gc.y + 11);
        ctx.lineTo(gc.x - halfW * 0.05, gc.y + 16);
        ctx.moveTo(gc.x + halfW * 0.45, gc.y + 1);
        ctx.lineTo(gc.x + halfW * 0.68, gc.y + 8);
        ctx.stroke();

        // Tiny lifted dirt clods beside the fissure lip
        ctx.fillStyle = C.earthDeep;
        ctx.beginPath();
        ctx.ellipse(gc.x - halfW * 0.65, gc.y - 1.5, 5, 2.6, -0.2, 0, Math.PI * 2);
        ctx.ellipse(gc.x + halfW * 0.65, gc.y - 1.5, 5, 2.6, 0.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    _drawRisingRocks(ctx, risingRocks, visLeft, visRight) {
      for (const rr of risingRocks) {
        if (rr.dead) continue;
        if (visLeft != null && (rr.groundX + rr.radius * 3 < visLeft || rr.groundX - rr.radius * 3 > visRight)) continue;
        ctx.save();

        // Clip cleanly at the surface line in local coordinates so rising rocks work across full Platformer courses!
        ctx.beginPath();
        ctx.rect(rr.groundX - rr.radius * 3, rr.surfaceY - 240, rr.radius * 6, 242);
        ctx.clip();

        // Vertical rising earth-dust trail linking the ground fissure up to the rising rock
        const riseDist = Math.max(0, rr.surfaceY - rr.y);
        if (riseDist > 4) {
          const trailGrad = ctx.createLinearGradient(rr.groundX, rr.surfaceY, rr.x, rr.y);
          trailGrad.addColorStop(0, "rgba(133, 123, 108, 0.48)");
          trailGrad.addColorStop(1, "rgba(184, 175, 160, 0.05)");
          ctx.fillStyle = trailGrad;
          ctx.beginPath();
          ctx.moveTo(rr.groundX - rr.radius * 0.9, rr.surfaceY);
          ctx.lineTo(rr.x - rr.radius * 0.45, rr.y);
          ctx.lineTo(rr.x + rr.radius * 0.45, rr.y);
          ctx.lineTo(rr.groundX + rr.radius * 0.9, rr.surfaceY);
          ctx.closePath();
          ctx.fill();
        }

        // Draw exact same faceted stone polygon so handoff to launched rock is seamless!
        ctx.translate(rr.x, rr.y);
        const sides = 6;
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2;
          const wobble = 0.84 + (((rr.shapeSeed + i * 37) % 100) / 100) * 0.28;
          const rx = Math.cos(a) * rr.radius * wobble;
          const ry = Math.sin(a) * rr.radius * wobble;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fillStyle = C.earth;
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.fillStyle = C.earthLight;
        ctx.beginPath();
        ctx.arc(-rr.radius * 0.25, -rr.radius * 0.25, rr.radius * 0.36, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    _drawWaterWhips(ctx, whips, time) {
      for (const whip of whips) {
        const pts = whip.points;
        if (!pts || pts.length < 3) continue;
        const t = Math.min(1, whip.age / whip.duration);
        const alpha = t > 0.76 ? Math.max(0, (1 - t) / 0.24) : 1;
        const baseScale = whip.empowered ? 1.18 : 1.0;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Helper to paint tapered ribbon segments along the whip spline
        const strokeTapered = (color, maxW, minW, offsetY) => {
          ctx.strokeStyle = color;
          const n = pts.length - 1;
          for (let i = 0; i < n; i++) {
            const u = i / n;
            const w = (maxW * (1 - u * 0.68) + minW * u) * baseScale;
            ctx.lineWidth = Math.max(1.5, w);
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y + offsetY);
            ctx.lineTo(pts[i + 1].x, pts[i + 1].y + offsetY);
            ctx.stroke();
          }
        };

        const isFireWhip = whip.kind === "fire";
        // Soft glowing aura (aqua for empowered water, solar amber for Kenji's Flame Whip!)
        if (whip.empowered || isFireWhip) {
          strokeTapered(isFireWhip ? "rgba(255, 168, 56, 0.36)" : "rgba(155, 232, 255, 0.34)", 24, 10, 0);
        }

        if (isFireWhip) {
          strokeTapered(C.fireDeep, 15.5, 5.4, 0);
          strokeTapered(C.fire, 11.2, 3.6, 0);
          strokeTapered(C.fireCore, 5.2, 1.8, -1.4);
          strokeTapered("rgba(255, 252, 224, 0.88)", 2.4, 1.1, -2.0);
        } else {
          // Layer 1: Deep ocean-blue outer fluid contour
          strokeTapered(C.waterDeep, 15, 5.2, 0);
          // Layer 2: Rich vibrant water body
          strokeTapered(C.water, 10.8, 3.4, 0);
          // Layer 3: Bright sky-cyan glossy top ribbon
          strokeTapered(C.waterLight, 4.8, 1.6, -1.6);
          // Layer 4: Sparkling white foam highlight along leading edge
          strokeTapered("rgba(255, 255, 255, 0.82)", 2.2, 1.1, -2.4);
        }

        // Trailing droplets / ember flecks peeling off the whipping front half
        const tip = pts[pts.length - 1];
        for (const idx of [pts.length - 5, pts.length - 3]) {
          const p = pts[idx];
          if (!p) continue;
          const jitter = Math.sin(time * 28 + idx) * 6;
          ctx.fillStyle = isFireWhip ? C.fireCore : C.waterLight;
          ctx.strokeStyle = isFireWhip ? C.fireDeep : C.waterDeep;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x + jitter * 0.4, p.y - 7 + jitter * 0.5, 3.4 * baseScale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Crisp whip-crack crescent flash right at the apex!
        if (t >= 0.34 && t <= 0.64) {
          const snapAlpha = 1 - Math.abs(t - 0.48) / 0.16;
          ctx.save();
          ctx.globalAlpha = Math.max(0, snapAlpha) * alpha;
          ctx.translate(tip.x, tip.y);
          ctx.rotate(whip.angle);
          ctx.strokeStyle = isFireWhip ? "#fff7cc" : "#ffffff";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(-4, 0, 15 * baseScale, -0.95, 0.95);
          ctx.stroke();
          ctx.strokeStyle = isFireWhip ? C.fire : C.waterLight;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(-9, 0, 11 * baseScale, -0.75, 0.75);
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      }
    }

    _drawLightnings(ctx, lightnings, time) {
      if (!lightnings || lightnings.length === 0) return;
      for (const bolt of lightnings) {
        const pts = bolt.points;
        if (!pts || pts.length < 2) continue;
        const isTelegraph = bolt.age < bolt.telegraph;
        const postDur = Math.max(0.05, bolt.duration - bolt.telegraph);
        const postT = isTelegraph ? 0 : Math.min(1, (bolt.age - bolt.telegraph) / postDur);
        const alpha = isTelegraph
          ? 0.55 + (bolt.age / Math.max(0.01, bolt.telegraph)) * 0.35
          : postT > 0.65
            ? Math.max(0, (1 - postT) / 0.35)
            : 1;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        const tracePolyline = (list) => {
          ctx.beginPath();
          ctx.moveTo(list[0].x, list[0].y);
          for (let i = 1; i < list.length; i++) {
            ctx.lineTo(list[i].x, list[i].y);
          }
          ctx.stroke();
        };

        const origin = pts[0];
        const tip = pts[pts.length - 1];

        if (isTelegraph) {
          // Cracking electric charge orb at Kenji's fingertips + subtle leader spark
          ctx.strokeStyle = "rgba(94, 216, 255, 0.55)";
          ctx.lineWidth = 2.4;
          tracePolyline(pts);

          ctx.fillStyle = C.lightning;
          ctx.beginPath();
          ctx.arc(origin.x, origin.y, 11 + Math.sin(time * 50) * 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.lightningCore;
          ctx.beginPath();
          ctx.arc(origin.x, origin.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Layer 1: Luminous electric-blue atmospheric glow (plus golden outer aura on Kenji's redirected lightning!)
          if (bolt.redirected) {
            ctx.strokeStyle = "rgba(255, 206, 72, 0.48)";
            ctx.lineWidth = 24;
            tracePolyline(pts);
          }
          ctx.strokeStyle = bolt.redirected ? "rgba(255, 194, 58, 0.44)" : "rgba(44, 123, 229, 0.36)";
          ctx.lineWidth = 18;
          tracePolyline(pts);

          // Layer 2: Bright cyan jagged voltage ribbon (golden-rimmed when redirected)
          ctx.strokeStyle = bolt.redirected ? "#ffe27a" : C.lightning;
          ctx.lineWidth = 8.2;
          tracePolyline(pts);

          // Forked side arcs branching off the main bolt!
          for (const br of bolt.branches || []) {
            ctx.strokeStyle = bolt.redirected ? "rgba(255, 224, 110, 0.78)" : "rgba(94, 216, 255, 0.72)";
            ctx.lineWidth = 3.8;
            tracePolyline(br);
            ctx.strokeStyle = C.lightningCore;
            ctx.lineWidth = 1.6;
            tracePolyline(br);
          }

          // Layer 3: Blinding white-cyan inner lightning core
          ctx.strokeStyle = bolt.redirected ? "#fffbe0" : C.lightningCore;
          ctx.lineWidth = 3.2;
          tracePolyline(pts);

          // Crisp origin & impact star flashes
          for (const pt of [origin, tip]) {
            const r = pt === origin ? 12 : 16;
            ctx.fillStyle = bolt.redirected ? "rgba(255, 210, 82, 0.55)" : "rgba(94, 216, 255, 0.45)";
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = bolt.redirected ? "#fffbe0" : C.lightningCore;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }
    }

    _drawParticle(ctx, p, time) {
      ctx.save();

      if (p.type === "steam") {
        const life = 1 - p.age / Math.max(0.001, p.maxAge);
        ctx.globalAlpha = Math.max(0, Math.min(0.56, life * 0.68));
        ctx.fillStyle = C.steam;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.arc(p.x - p.radius * 0.45, p.y + p.radius * 0.15, p.radius * 0.68, 0, Math.PI * 2);
        ctx.arc(p.x + p.radius * 0.45, p.y + p.radius * 0.1, p.radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === "water") {
        const ang = Math.atan2(p.vy, p.vx);
        const speed = Math.min(1, Math.hypot(p.vx, p.vy) / 550);
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.scale(1 + speed * 0.32, 1 - speed * 0.18);
        ctx.fillStyle = C.water;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = C.waterDeep;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // Glossy specular dot
        ctx.fillStyle = C.waterLight;
        ctx.beginPath();
        ctx.arc(-p.radius * 0.25, -p.radius * 0.3, p.radius * 0.34, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === "fire") {
        const flicker = 1 + Math.sin(time * 28 + p.id) * 0.08;
        const r = p.radius * flicker;
        const isBlue = !!p.blueFlame;
        if (p.lance) {
          // Nova's Precision Azure Lance: blazing straight piercing blue-flame spear!
          const ang = Math.atan2(p.vy, p.vx);
          ctx.translate(p.x, p.y);
          ctx.rotate(ang);
          ctx.strokeStyle = "rgba(39, 153, 255, 0.42)";
          ctx.lineWidth = 22;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-42, 0);
          ctx.lineTo(18, 0);
          ctx.stroke();
          ctx.strokeStyle = C.blueFire;
          ctx.lineWidth = 11;
          ctx.beginPath();
          ctx.moveTo(-36, 0);
          ctx.lineTo(22, 0);
          ctx.stroke();
          ctx.strokeStyle = C.blueFireCore;
          ctx.lineWidth = 4.6;
          ctx.beginPath();
          ctx.moveTo(-24, 0);
          ctx.lineTo(24, 0);
          ctx.stroke();
        } else {
          // Soft outer glow (electric azure for Nova's Blue Fire, warm amber for Kenji!)
          const glow = ctx.createRadialGradient(p.x, p.y, r * 0.2, p.x, p.y, r * 1.95);
          glow.addColorStop(0, isBlue ? "rgba(130, 224, 255, 0.68)" : "rgba(255, 200, 75, 0.55)");
          glow.addColorStop(1, isBlue ? "rgba(39, 153, 255, 0)" : "rgba(243, 90, 41, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 1.95, 0, Math.PI * 2);
          ctx.fill();

          // Outer flame orb
          ctx.fillStyle = isBlue ? C.blueFire : C.fire;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
          // Blinding inner core
          ctx.fillStyle = isBlue ? C.blueFireCore : C.fireCore;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 0.56, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p.type === "stone") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        const sides = 6;
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2;
          const wobble = 0.84 + (((p.shapeSeed + i * 37) % 100) / 100) * 0.28;
          const rx = Math.cos(a) * p.radius * wobble;
          const ry = Math.sin(a) * p.radius * wobble;
          if (i === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();

        // Rock body shifts warmer if heating up toward Lava!
        ctx.fillStyle = p.heat > 0.45 ? "#7a4d3a" : C.earth;
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Highlight facet
        ctx.fillStyle = p.heat > 0.45 ? "#c96534" : C.earthLight;
        ctx.beginPath();
        ctx.arc(-p.radius * 0.25, -p.radius * 0.25, p.radius * 0.36, 0, Math.PI * 2);
        ctx.fill();

        // Glowing molten cracks when heated by Fire!
        if (p.heat > 0.12) {
          ctx.strokeStyle = p.heat > 0.65 ? C.lavaCore : C.lava;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-p.radius * 0.45, -p.radius * 0.2);
          ctx.lineTo(0, 0);
          ctx.lineTo(p.radius * 0.45, p.radius * 0.25);
          ctx.moveTo(0, 0);
          ctx.lineTo(p.radius * 0.18, -p.radius * 0.42);
          ctx.stroke();
        }
      } else if (p.type === "ice") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        // Faceted ice crystal diamond
        ctx.beginPath();
        ctx.moveTo(p.radius * 1.3, 0);
        ctx.lineTo(0, p.radius * 0.72);
        ctx.lineTo(-p.radius * 1.1, 0);
        ctx.lineTo(0, -p.radius * 0.72);
        ctx.closePath();
        ctx.fillStyle = C.ice;
        ctx.fill();
        ctx.strokeStyle = C.iceDeep;
        ctx.lineWidth = 2;
        ctx.stroke();
        // Inner white specular facet
        ctx.fillStyle = C.iceCore;
        ctx.beginPath();
        ctx.moveTo(p.radius * 0.7, 0);
        ctx.lineTo(0, -p.radius * 0.32);
        ctx.lineTo(-p.radius * 0.4, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.type === "lava") {
        const pulse = 1 + Math.sin(time * 16 + p.id) * 0.08;
        const r = p.radius * pulse;
        ctx.fillStyle = C.lavaCrust;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.lava;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.lavaCore;
        ctx.beginPath();
        ctx.arc(p.x - r * 0.15, p.y - r * 0.15, r * 0.48, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === "air") {
        const life = 1 - p.age / Math.max(0.001, p.maxAge);
        ctx.globalAlpha = Math.max(0, Math.min(0.9, life * 1.15));
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        // Clean curved wind crescent
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(-6, 0, p.radius * 0.85, -0.95, 0.95);
        ctx.stroke();

        ctx.strokeStyle = C.air;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(-13, 0, p.radius * 0.72, -0.78, 0.78);
        ctx.stroke();
      } else if (p.type === "cyclone") {
        const life = 1 - p.age / Math.max(0.001, p.maxAge);
        ctx.globalAlpha = Math.max(0, Math.min(0.86, life * 1.15));
        ctx.translate(p.x, p.y);
        // Infused Elemental Cyclone palette (Fire Whirl, Water Spout, Ice Twister, Rock Storm!)
        const primary =
          p.infused === "fire"
            ? C.fire
            : p.infused === "water"
              ? C.water
              : p.infused === "ice"
                ? C.ice
                : p.infused === "stone"
                  ? C.earth
                  : C.air;
        const secondary =
          p.infused === "fire"
            ? C.fireCore
            : p.infused === "water"
              ? C.waterLight
              : p.infused === "ice"
                ? C.iceCore
                : p.infused === "stone"
                  ? C.earthLight
                  : "#ffffff";
        for (let k = 0; k < 5; k++) {
          const yOff = 38 - k * 19;
          const w = 16 + k * 9 + (p.infused ? 3 : 0);
          const wobble = Math.sin(time * 15 + k * 1.4) * 6;
          ctx.strokeStyle = k % 2 === 0 ? secondary : primary;
          ctx.lineWidth = (p.infused ? 4.6 : 4) - k * 0.3;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.ellipse(wobble, yOff, w, 7, 0, 0.2, Math.PI * 1.65);
          ctx.stroke();
        }
      } else if (p.type === "boomerang") {
        // Torin's iconic spinning Northern Frost steel Boomerang!
        ctx.translate(p.x, p.y);
        // Subtle spin blur halo
        ctx.strokeStyle = "rgba(143, 210, 255, 0.45)";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 2, time * 18, time * 18 + Math.PI * 1.15);
        ctx.stroke();

        ctx.rotate(p.rotation);
        ctx.beginPath();
        ctx.moveTo(-14, -7);
        ctx.quadraticCurveTo(2, -14, 15, -3);
        ctx.quadraticCurveTo(6, -1, 3, 14);
        ctx.quadraticCurveTo(-5, 11, -3, 0);
        ctx.quadraticCurveTo(-8, -2, -14, -7);
        ctx.closePath();
        ctx.fillStyle = "#5aa4dc";
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Bright beveled outer edge + leather grip band
        ctx.strokeStyle = "#e8f6ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, -7);
        ctx.quadraticCurveTo(3, -11, 12, -3);
        ctx.stroke();
        ctx.fillStyle = "#8c572e";
        ctx.beginPath();
        ctx.arc(0, -1, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === "dagger") {
        // Vesper's razor-fast silver stiletto throwing knife OR Concealed Sleeve Arrow!
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        if (p.sleeveArrow) {
          ctx.strokeStyle = "rgba(201, 56, 82, 0.65)";
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(-28, 0);
          ctx.lineTo(18, 0);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(20, 0);
          ctx.lineTo(2, 4.5);
          ctx.lineTo(-14, 1.5);
          ctx.lineTo(-14, -1.5);
          ctx.lineTo(2, -4.5);
          ctx.closePath();
          ctx.fillStyle = "#f2f7fc";
          ctx.fill();
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = "#c93852";
          ctx.fillRect(-19, -2.5, 7, 5);
        } else {
          if (p.pins || p.counterFlick) {
            ctx.strokeStyle = p.counterFlick ? "rgba(255, 224, 232, 0.72)" : "rgba(242, 138, 160, 0.55)";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(-18, 0);
            ctx.lineTo(14, 0);
            ctx.stroke();
          }
          // Tapered steel blade
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(-2, 3.6);
          ctx.lineTo(-6, 0);
          ctx.lineTo(-2, -3.6);
          ctx.closePath();
          ctx.fillStyle = "#e6eef5";
          ctx.fill();
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          // Dark hilt + crimson ribbon tail
          ctx.fillStyle = "#2b242c";
          ctx.fillRect(-11, -2, 6, 4);
          ctx.strokeStyle = "#c93852";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-11, 0);
          ctx.lineTo(-17, Math.sin(time * 32 + p.id) * 2.5);
          ctx.stroke();
        }
      } else if (p.type === "fan_blade") {
        // Satsuki's spinning golden-emerald Jade Cyclone Fan!
        ctx.translate(p.x, p.y);
        // Swirling wind aura ring
        ctx.strokeStyle = "rgba(240, 200, 75, 0.55)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 3, time * 16, time * 16 + Math.PI * 1.2);
        ctx.stroke();

        ctx.rotate(p.rotation);
        // Open scalloped golden war fan
        ctx.beginPath();
        ctx.moveTo(0, 4);
        ctx.arc(0, 4, p.radius * 0.95, -Math.PI * 0.92, -Math.PI * 0.08);
        ctx.closePath();
        ctx.fillStyle = C.fanGold;
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        // Emerald fan edge trim & metallic ribs
        ctx.strokeStyle = C.fan;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 4, p.radius * 0.78, -Math.PI * 0.88, -Math.PI * 0.12);
        ctx.stroke();
        ctx.strokeStyle = "#9c7520";
        ctx.lineWidth = 1.3;
        for (let k = -2; k <= 2; k++) {
          const a = -Math.PI * 0.5 + k * 0.28;
          ctx.beginPath();
          ctx.moveTo(0, 4);
          ctx.lineTo(Math.cos(a) * p.radius * 0.88, 4 + Math.sin(a) * p.radius * 0.88);
          ctx.stroke();
        }
      } else if (p.type === "spark") {
        const life = Math.max(0, Math.min(1, 1 - p.age / Math.max(0.001, p.maxAge)));
        ctx.globalAlpha = life;
        ctx.fillStyle = p.color || C.fireCore;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.1, p.radius * life), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    _drawStuckBlades(ctx, stuckBlades, visLeft, visRight) {
      if (!stuckBlades || !stuckBlades.length) return;
      for (const sb of stuckBlades) {
        if (visLeft != null && (sb.x + 24 < visLeft || sb.x - 24 > visRight)) continue;
        const life = 1 - sb.age / Math.max(0.001, sb.maxAge);
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, life * 2.2));
        ctx.translate(sb.x, sb.y);
        if (sb.isFloor) {
          // Subtle crimson caltrop warning glint on embedded floor blades!
          ctx.strokeStyle = "rgba(201, 56, 82, 0.55)";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.rotate(sb.rotation);
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(-4, 2.8);
        ctx.lineTo(-8, 0);
        ctx.lineTo(-4, -2.8);
        ctx.closePath();
        ctx.fillStyle = "#dce7f2";
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = sb.isPin ? "#c93852" : "#2b242c";
        ctx.fillRect(-12, -1.8, 5, 3.6);
        ctx.restore();
      }
    }

    _drawSlashes(ctx, slashes, time) {
      if (!slashes || !slashes.length) return;
      for (const s of slashes) {
        const t = Math.min(1, s.age / s.duration);
        const alpha = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.lineCap = "round";

        if (s.kind === "fan_slash" || s.kind === "fan_whirlwind") {
          // Crisp twin emerald-gold Jade War Fan crescent sweep (or golden Riposte / Whirlwind Lunge!)
          const isBig = s.kind === "fan_whirlwind" || s.riposte || s.comboStep === 2;
          const sweep = -s.arcHalf + t * s.arcHalf * 2.1;
          ctx.strokeStyle = s.riposte ? "#ffe26a" : C.fanGold;
          ctx.lineWidth = (isBig ? 14 : 11) * (1 - t * 0.4);
          ctx.beginPath();
          ctx.arc(0, 0, s.reach * 0.82, Math.max(-s.arcHalf, sweep - 1.25), Math.min(s.arcHalf, sweep));
          ctx.stroke();

          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = (isBig ? 5.6 : 4.5) * (1 - t * 0.35);
          ctx.beginPath();
          ctx.arc(0, 0, s.reach * 0.88, Math.max(-s.arcHalf, sweep - 1.0), Math.min(s.arcHalf, sweep));
          ctx.stroke();

          ctx.strokeStyle = C.fan;
          ctx.lineWidth = isBig ? 5.2 : 4;
          ctx.beginPath();
          ctx.arc(0, 0, s.reach * 0.66, Math.max(-s.arcHalf, sweep - 1.0), Math.min(s.arcHalf, sweep));
          ctx.stroke();
          if (s.kind === "fan_whirlwind") {
            ctx.strokeStyle = "rgba(255, 240, 175, 0.78)";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 48, time * 24, time * 24 + Math.PI * 1.4);
            ctx.stroke();
          }
        } else if (s.kind === "fire_dagger") {
          // Kenji's blazing Twin Fire Daggers / Low Flame Sweep!
          const sweep = -s.arcHalf + t * s.arcHalf * 2.2;
          ctx.strokeStyle = C.fire;
          ctx.lineWidth = 14 * (1 - t * 0.35);
          ctx.beginPath();
          ctx.arc(0, 0, s.reach * 0.78, Math.max(-s.arcHalf, sweep - 1.2), Math.min(s.arcHalf, sweep));
          ctx.stroke();

          ctx.strokeStyle = C.fireCore;
          ctx.lineWidth = 6.5 * (1 - t * 0.3);
          ctx.beginPath();
          ctx.arc(0, 0, s.reach * 0.86, Math.max(-s.arcHalf, sweep - 0.95), Math.min(s.arcHalf, sweep));
          ctx.stroke();

          ctx.strokeStyle = "#fffbe0";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, s.reach * 0.9, Math.max(-s.arcHalf, sweep - 0.75), Math.min(s.arcHalf, sweep));
          ctx.stroke();
        } else if (s.kind === "meteor_sword") {
          // Bold dark-iron & glowing starlight Starsteel Sword wave (extra radiant on Starsteel Cleave!)
          const sweep = -s.arcHalf + t * s.arcHalf * 2.2;
          ctx.strokeStyle = s.cleave ? "rgba(92, 134, 212, 0.9)" : "rgba(67, 76, 107, 0.82)";
          ctx.lineWidth = (s.cleave ? 19 : 15) * (1 - t * 0.35);
          ctx.beginPath();
          ctx.arc(0, 0, s.reach * 0.82, Math.max(-s.arcHalf, sweep - 1.3), Math.min(s.arcHalf, sweep));
          ctx.stroke();

          ctx.strokeStyle = s.cleave ? "#d8ecff" : C.meteorGlow;
          ctx.lineWidth = (s.cleave ? 9 : 7) * (1 - t * 0.3);
          ctx.beginPath();
          ctx.arc(0, 0, s.reach * 0.88, Math.max(-s.arcHalf, sweep - 1.1), Math.min(s.arcHalf, sweep));
          ctx.stroke();

          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = s.cleave ? 4.2 : 3;
          ctx.beginPath();
          ctx.arc(0, 0, s.reach * 0.92, Math.max(-s.arcHalf, sweep - 0.85), Math.min(s.arcHalf, sweep));
          ctx.stroke();
        } else {
          // Juno's rose-pink acrobatic Chi Strike / Cartwheel Flurry bursts!
          const isFlurry = s.kind === "chi_flurry";
          const spin = time * 26;
          ctx.strokeStyle = C.chi;
          ctx.lineWidth = isFlurry ? 8 : 6;
          ctx.beginPath();
          ctx.arc(10, 0, s.reach * (isFlurry ? 0.72 : 0.68), -0.85, 0.85);
          ctx.stroke();
          ctx.strokeStyle = C.chiLight;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(16, 0, s.reach * 0.78, -0.65, 0.65);
          ctx.stroke();
          if (isFlurry) {
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(0, 0, 44, spin, spin + Math.PI * 1.25);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    _drawFighter(ctx, f, options) {
      const cfg = f.config;

      // 1. Soft Ground Shadow (lands cleanly on Platformer ledges & hides over open pits!)
      const shadowY = options.world && options.world.getGroundBelow
        ? options.world.getGroundBelow(f.x, f.y)
        : W.FLOOR_Y;
      if (shadowY <= W.HEIGHT) {
        const distFromFloor = Math.max(0, shadowY - f.y);
        const shadowScale = Math.max(0.35, 1 - distFromFloor / 420);
        ctx.save();
        ctx.fillStyle = "rgba(39, 44, 54, 0.18)";
        ctx.beginPath();
        ctx.ellipse(f.x, shadowY + 3, 24 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Subtle Auto-Aim Chevron Indicator (dims gently when out of Chi!)
      if (options.showAim !== false) {
        const aimR = 46;
        const ax = f.x + Math.cos(f.aimAngle) * aimR;
        const ay = f.y - f.height * 0.56 + Math.sin(f.aimAngle) * aimR;
        const lowChi = f.chi < T.CHI_TAP_COST;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(f.aimAngle);
        ctx.globalAlpha = lowChi ? 0.16 : f.charging ? 0.92 : 0.48;
        ctx.fillStyle = lowChi ? "#9c9484" : EB.ELEMENTS[f.getActiveElement()].color;
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-5, -6);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-5, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 2b. Gentle Low-Chi exhale cue when attempting to bend with empty Chi
      if (f.chiFlash > 0) {
        const ft = f.chiFlash / 0.34;
        ctx.save();
        ctx.globalAlpha = ft * 0.85;
        ctx.strokeStyle = "#e6aa2e";
        ctx.lineWidth = 2.6;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(f.x, f.y - 30, 34 + (1 - ft) * 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 2c. Zephyr's luminous Sky Trance aura OR serene Meditation progress ring
      if (f.isSkyTrance && f.isSkyTrance()) {
        this._drawSkyTranceAura(ctx, f);
      } else if (f.meditating) {
        this._drawMeditationAura(ctx, f);
      }

      // 3. Charge Halo Ring when holding Bend button
      if (f.charging && f.chargeTime > 0.08) {
        const pct = Math.min(1, f.chargeTime / T.CHARGE_READY_TIME);
        const ready = pct >= 1;
        ctx.save();
        ctx.strokeStyle = ready ? "#ffd24c" : EB.ELEMENTS[f.getActiveElement()].color;
        ctx.lineWidth = ready ? 5 : 3.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(f.x, f.y - 28, 36, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Flowing Character-Specific Hair / Cape / Sash Trail
      this._drawFlowingTrail(ctx, f);

      // 4b. Zephyr's iconic spinning Air Scooter orb (both during Ground Sprint AND mid-air double-jump!)
      const showScooter =
        cfg.id === "air" &&
        !f.shielding &&
        !(f.gliderOpen > 0.15) &&
        (f.airScooterActive || (!f.onGround && f.jumpsLeft === 0));
      if (showScooter) {
        ctx.save();
        ctx.translate(f.x, f.y - (f.airScooterActive ? 10 : 4));
        ctx.fillStyle = "rgba(235, 252, 255, 0.78)";
        ctx.strokeStyle = C.air;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, f.airScooterActive ? 16 : 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const spin = f.animTime * (f.airScooterActive ? 22 : 16);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 10, spin, spin + Math.PI * 1.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 6.2, -spin * 1.2, -spin * 1.2 + Math.PI * 0.9);
        ctx.stroke();
        ctx.restore();
      }

      // 4b-2. Kenji & Nova's Flame-Jet Double-Jump Boot Thrusters!
      if ((cfg.id === "fire" || cfg.id === "bluefire") && f.fireJetAnim > 0) {
        const isBlue = cfg.id === "bluefire";
        const jt = f.fireJetAnim / 0.26;
        ctx.save();
        ctx.globalAlpha = Math.min(1, jt * 1.2);
        for (const ox of [-9, 9]) {
          ctx.fillStyle = isBlue ? C.blueFire : C.fire;
          ctx.beginPath();
          ctx.moveTo(f.x + ox - 5, f.y - 2);
          ctx.lineTo(f.x + ox + 5, f.y - 2);
          ctx.lineTo(f.x + ox - f.vx * 0.02, f.y + 28 * jt + 10);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = isBlue ? C.blueFireCore : C.fireCore;
          ctx.beginPath();
          ctx.moveTo(f.x + ox - 2.5, f.y - 2);
          ctx.lineTo(f.x + ox + 2.5, f.y - 2);
          ctx.lineTo(f.x + ox - f.vx * 0.015, f.y + 16 * jt + 6);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 4b-3. Petra's Seismic Sense Target Ripple (drawn beneath a grounded opponent she senses!)
      if (cfg.id === "earth" && f.seismicTarget) {
        const st = f.seismicTarget;
        const pulse = (f.animTime * 1.8) % 1;
        ctx.save();
        ctx.globalAlpha = (1 - pulse) * 0.65;
        ctx.strokeStyle = "#b9e0a6";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(st.x, st.y - 2, 16 + pulse * 26, 4.5 + pulse * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4b-4. Petra's Aerial Seismic Slam plunge speed lines!
      if (cfg.id === "earth" && f.stompDiving) {
        ctx.save();
        ctx.strokeStyle = "rgba(210, 232, 190, 0.75)";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        for (const dx of [-18, 0, 18]) {
          ctx.beginPath();
          ctx.moveTo(f.x + dx, f.y - 54);
          ctx.lineTo(f.x + dx, f.y - 84);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4c. Zephyr's raised arms reaching cleanly up behind his head to grip the Wind Glider!
      if (cfg.id === "air" && f.gliderOpen > 0.25) {
        this._drawAirGliderArms(ctx, f);
      }

      // 4d. Maren's pressurized spiraling Water Jet stream & Tank Gauge!
      const jetCap = f.waterJetMaxFuel || T.WATER_JET_MAX_FUEL;
      if (cfg.id === "water" && ((f.waterJetVisual || 0) > 0.04 || f.waterJetFuel < jetCap - 0.02)) {
        this._drawWaterJet(ctx, f, options.world);
      }

      // 5. Bespoke Elemental & Martial Character Sprite
      ctx.save();
      if (f.iFrames > 0 && f.hitFlash <= 0 && Math.floor(f.animTime * 18) % 2 === 0) {
        ctx.globalAlpha = 0.62;
      }
      const medLift = f.meditating ? -8 - Math.sin(f.animTime * 4.2) * 3.5 : f.airScooterActive ? -11 : 0;
      ctx.translate(f.x, f.y + medLift);
      if (f.gliderOpen > 0.05) {
        ctx.rotate(f.gliderTilt * 0.45);
      }
      if (f.flipAnim > 0) {
        // Juno's joyful acrobatic cartwheel / somersault flip (or Judo Throw tumble)!
        const flipDur = f.flipDur || 0.34;
        const flipProg = 1 - Math.min(1, f.flipAnim / flipDur);
        ctx.translate(0, -28);
        ctx.rotate((f.flipDir || f.facing) * flipProg * Math.PI * 2);
        ctx.translate(0, 28);
      } else if (f.whirlwindAnim > 0 || f.flameSweepAnim > 0) {
        // Satsuki's Whirlwind Lunge & Kenji's low Flame Sweep spin!
        const spinT = f.whirlwindAnim > 0 ? f.whirlwindAnim / 0.34 : f.flameSweepAnim / 0.3;
        ctx.scale(Math.cos(spinT * Math.PI * 4) >= 0 ? 1 : -1, 1);
      }
      ctx.scale(f.scaleX * (f.shielding ? 1.04 : 1), f.scaleY * (f.shielding ? 0.94 : 1));

      const walkCycle = f.onGround && !f.meditating && Math.abs(f.vx) > 25 ? Math.sin(f.animTime * 15) : 0;
      const bob = f.onGround && !f.meditating ? Math.abs(walkCycle) * -2.5 : 0;
      const flash = f.hitFlash > 0;
      const medPct = f.meditating
        ? Math.max(0, Math.min(1, (f.meditateTime - T.TRANCE_MEDITATE_DELAY) / Math.max(0.05, T.TRANCE_MEDITATE_TIME - T.TRANCE_MEDITATE_DELAY)))
        : 0;
      const glowCharge =
        (f.charging && f.chargeTime > 0.2) ||
        (f.isSkyTrance && f.isSkyTrance()) ||
        (f.meditating && medPct > 0.72);

      this._drawCharacterSprite(ctx, cfg, {
        facing: f.facing,
        aimAngle: f.aimAngle,
        walkCycle,
        bob,
        flash,
        glowCharge,
        meditating: !!f.meditating,
        kickAnim: f.kickAnim,
        kickDir: f.kickDir,
        earthStompAnim: f.earthStompAnim,
      });

      // Held weapon cues for Martial Fighters OR elemental hand orb for Elementals!
      const hx = Math.cos(f.aimAngle) * 24;
      const hy = -28 + Math.sin(f.aimAngle) * 14;
      if (cfg.id === "fan") {
        // Satsuki holds a crisp golden-emerald Jade War Fan at her ready hand!
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(f.aimAngle + Math.PI * 0.5);
        const fanR = f.charging ? 15 : 12;
        ctx.beginPath();
        ctx.moveTo(0, 3);
        ctx.arc(0, 3, fanR, -Math.PI * 0.9, -Math.PI * 0.1);
        ctx.closePath();
        ctx.fillStyle = C.fanGold;
        ctx.fill();
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.strokeStyle = C.fan;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 3, fanR * 0.78, -Math.PI * 0.86, -Math.PI * 0.14);
        ctx.stroke();
        ctx.restore();
      } else if (cfg.id === "boomerang") {
        // Torin holds his dark Meteor Sword by default (and winds up his single Boomerang while charging, if it's in hand!)
        const boomOut = options.world && options.world.hasActiveBoomerang && options.world.hasActiveBoomerang(f.index);
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(f.aimAngle);
        if (f.charging && !boomOut) {
          ctx.beginPath();
          ctx.moveTo(-6, -5);
          ctx.quadraticCurveTo(3, -9, 9, -2);
          ctx.quadraticCurveTo(3, 0, 2, 8);
          ctx.quadraticCurveTo(-3, 6, -2, -1);
          ctx.closePath();
          ctx.fillStyle = "#5aa4dc";
          ctx.fill();
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else if (f.castAnim <= 0 || boomOut) {
          ctx.beginPath();
          ctx.moveTo(-4, -2.5);
          ctx.lineTo(22, -1);
          ctx.lineTo(26, 0);
          ctx.lineTo(22, 1.5);
          ctx.lineTo(-4, 2.5);
          ctx.closePath();
          ctx.fillStyle = f.cleaveBuffTimer > 0 ? "#7cb4ff" : C.meteor;
          ctx.fill();
          ctx.strokeStyle = f.cleaveBuffTimer > 0 ? "#ffffff" : C.meteorGlow;
          ctx.lineWidth = f.cleaveBuffTimer > 0 ? 2.4 : 1.6;
          ctx.stroke();
        }
        ctx.restore();
      } else if (cfg.id === "dagger") {
        // Vesper holds sleek twin stilettos ready to flick!
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(f.aimAngle);
        for (const off of [-3, 3]) {
          ctx.beginPath();
          ctx.moveTo(11, off);
          ctx.lineTo(-3, off + 2);
          ctx.lineTo(-3, off - 2);
          ctx.closePath();
          ctx.fillStyle = "#e6eef5";
          ctx.fill();
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
        ctx.restore();
      } else if (cfg.id === "chi") {
        if (f.charging || f.castAnim > 0) {
          ctx.fillStyle = C.chiLight;
          ctx.strokeStyle = C.chi;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(hx, hy, f.charging ? 6 + Math.min(4, f.chargeTime * 7) : 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else {
        // Casting elemental hand orb (skip for Earth stomp/kick and quick Water Whip so animations shine!)
        const showHandOrb =
          cfg.id !== "earth" &&
          (f.charging || (f.castAnim > 0 && cfg.id !== "water"));
        if (showHandOrb) {
          const elemCol = EB.ELEMENTS[f.getActiveElement()].color;
          ctx.fillStyle = elemCol;
          ctx.beginPath();
          ctx.arc(hx + Math.cos(f.aimAngle) * 2, hy - 2, f.charging ? 7 + Math.min(5, f.chargeTime * 8) : 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      ctx.restore();

      // 5a. Zephyr's Iconic Wind Glider (unfolds smoothly above him while flying in Sky Trance!)
      if (cfg.id === "air" && f.gliderOpen > 0.04) {
        this._drawAirGlider(ctx, f);
      }

      // 5a-2. Status & Buff visual cues: CHI SEALED, LIMB LOCK, FROZEN, CLOAK PINNED, RIPOSTE, REDIRECT, UNHINGED, HEAL!
      if (f.chiBlockedTimer > 0 || f.limbLockTimer > 0) {
        ctx.save();
        ctx.strokeStyle = f.limbLockTimer > 0 ? "#a82452" : C.chi;
        ctx.lineWidth = f.limbLockTimer > 0 ? 3.2 : 2.6;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(f.x, f.y - 32, 33, f.animTime * 3, f.animTime * 3 + Math.PI * 2);
        ctx.stroke();
        if (f.limbLockTimer > 0) {
          ctx.strokeStyle = C.chiLight;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(f.x, f.y - 32, 26, -f.animTime * 5, -f.animTime * 5 + Math.PI * 1.5);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (f.frozenTimer > 0) {
        // Maren's Flash-Freeze translucent Ice Block encasing target's feet!
        ctx.save();
        ctx.fillStyle = "rgba(130, 224, 255, 0.52)";
        ctx.strokeStyle = C.iceCore;
        ctx.lineWidth = 2.4;
        this._roundRect(ctx, f.x - 24, f.y - 26, 48, 28, 6);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(f.x - 14, f.y - 22);
        ctx.lineTo(f.x - 4, f.y - 6);
        ctx.moveTo(f.x + 8, f.y - 20);
        ctx.lineTo(f.x + 15, f.y - 8);
        ctx.stroke();
        ctx.restore();
      }
      if (f.pinnedTimer > 0 || f.rootedTimer > 0) {
        ctx.save();
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(f.x + side * (f.rootedTimer > 0 ? 19 : 17), f.y - (f.rootedTimer > 0 ? 10 : 8));
          ctx.rotate(side * 0.65);
          ctx.fillStyle = "#e6eef5";
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(0, 7);
          ctx.lineTo(3, -5);
          ctx.lineTo(-3, -5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = C.dagger;
          ctx.fillRect(-2.5, -10, 5, 5);
          ctx.restore();
        }
        if (f.rootedTimer > 0) {
          ctx.strokeStyle = "rgba(201, 56, 82, 0.72)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(f.x, f.y - 2, 26, 6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (f.parryBoostTimer > 0 || f.riposteTimer > 0) {
        ctx.save();
        ctx.globalAlpha = f.riposteTimer > 0 ? 0.85 : 0.55;
        ctx.strokeStyle = f.riposteTimer > 0 ? "#ffe26a" : C.fanGold;
        ctx.lineWidth = f.riposteTimer > 0 ? 3.4 : 2.6;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 32, 36, -f.animTime * 8, -f.animTime * 8 + Math.PI * 1.25);
        ctx.stroke();
        ctx.restore();
      }
      if (f.redirectTimer > 0) {
        // Kenji's golden-electric Energy Redirection Stance spiral!
        ctx.save();
        ctx.strokeStyle = C.fireCore;
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 32, 38, f.animTime * 14, f.animTime * 14 + Math.PI * 1.15);
        ctx.stroke();
        ctx.strokeStyle = C.lightningCore;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 32, 30, -f.animTime * 16, -f.animTime * 16 + Math.PI * 0.9);
        ctx.stroke();
        ctx.restore();
      }
      if (f.waterHealing) {
        // Maren's glowing Healing Waters sanctuary aura!
        ctx.save();
        const hGlow = ctx.createRadialGradient(f.x, f.y - 28, 6, f.x, f.y - 28, 46);
        hGlow.addColorStop(0, "rgba(175, 255, 236, 0.42)");
        hGlow.addColorStop(1, "rgba(95, 224, 240, 0)");
        ctx.fillStyle = hGlow;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 28, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#b8fff0";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(f.x, f.y - 3, 28 + Math.sin(f.animTime * 6) * 4, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (f.stonePoiseTimer > 0) {
        // Petra's Stone-Armor Poise subtle hexagonal sheen!
        ctx.save();
        ctx.strokeStyle = "rgba(216, 232, 200, 0.72)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
          const px = f.x + Math.cos(a) * 36;
          const py = f.y - 32 + Math.sin(a) * 36;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
      if (f.caltropSlowTimer > 0) {
        // Subtle crimson-steel foot glint & spark arc while slowed by Vesper's Caltrops!
        ctx.save();
        ctx.strokeStyle = "rgba(201, 56, 82, 0.78)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 4, 22, -Math.PI * 0.15 + Math.sin(f.animTime * 12) * 0.25, Math.PI * 1.15);
        ctx.stroke();
        ctx.fillStyle = "#e6eef5";
        for (const side of [-1, 1]) {
          const sx = f.x + side * 16;
          const sy = f.y - 5 + Math.sin(f.animTime * 16 + side) * 2;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 4);
          ctx.lineTo(sx + 2.5, sy + 2);
          ctx.lineTo(sx - 2.5, sy + 2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
      if (f.shieldBrokenCooldown > 0) {
        // Faint dashed broken-guard ring while shield is shattered!
        ctx.save();
        ctx.globalAlpha = 0.58;
        ctx.strokeStyle = "#f28a6b";
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(f.x, f.y - 32, 39, f.animTime * 2, f.animTime * 2 + Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (f.cleaveBuffTimer > 0) {
        // Subtle starsteel crescent aura on Torin when Starsteel Cleave is primed!
        ctx.save();
        ctx.globalAlpha = 0.72 + Math.sin(f.animTime * 12) * 0.16;
        ctx.strokeStyle = "#9ad0ff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 32, 35, f.animTime * 7, f.animTime * 7 + Math.PI * 0.85);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 32, 35, f.animTime * 7 + 0.15, f.animTime * 7 + Math.PI * 0.65);
        ctx.stroke();
        ctx.restore();
      }
      if (cfg.id === "bluefire" && f.hp < f.maxHp * T.NOVA_UNHINGED_RATIO) {
        // Nova's wild crackling Unhinged blue-electric crown halo!
        ctx.save();
        ctx.globalAlpha = 0.65 + Math.sin(f.animTime * 18) * 0.2;
        ctx.strokeStyle = C.lightning;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(f.x, f.y - 36, 38, f.animTime * 11, f.animTime * 11 + Math.PI * 0.65);
        ctx.moveTo(f.x + Math.cos(f.animTime * 11 + Math.PI) * 38, f.y - 36 + Math.sin(f.animTime * 11 + Math.PI) * 38);
        ctx.arc(f.x, f.y - 36, 38, f.animTime * 11 + Math.PI, f.animTime * 11 + Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
      }

      // 5b. Hold-Down Elemental Shield Barrier (drawn crisply around the fighter!)
      if (f.shielding) {
        this._drawElementalShield(ctx, f);
      }

      // 6. Crisp Floating P1 / P2 Tag (shown during active play; hidden on serene menu attract backdrop!)
      if (options.showAim !== false) {
        const extraHead =
          cfg.id === "earth"
            ? 14
            : cfg.id === "fan" || cfg.id === "bluefire"
              ? 18
              : cfg.id === "boomerang" || cfg.id === "dagger"
                ? 10
                : 6 + (cfg.id === "air" ? (f.gliderOpen || 0) * 38 : 0);
        const tagY = Math.max(18, f.y - 78 - extraHead);
        const isP1 = f.index === 0;
        const tagColor = isP1 ? "#2786db" : "#e05436";
        const tagLabel = isP1 ? "P1" : options.p2Tag ? options.p2Tag : options.p2IsAI ? "AI" : "P2";
        const tagW = tagLabel.length > 3 ? 44 : 30;

        ctx.save();
        ctx.fillStyle = tagColor;
        ctx.strokeStyle = "rgba(255, 253, 248, 0.92)";
        ctx.lineWidth = 1.6;
        this._roundRect(ctx, f.x - tagW * 0.5, tagY - 14, tagW, 16, 7);
        ctx.fill();
        ctx.stroke();
        // Tiny pointer triangle
        ctx.beginPath();
        ctx.moveTo(f.x - 4, tagY + 2);
        ctx.lineTo(f.x + 4, tagY + 2);
        ctx.lineTo(f.x, tagY + 7);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "900 10px 'Trebuchet MS', 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tagLabel, f.x, tagY - 5.5);
        ctx.restore();
      }

      // 7. Friendly 2P Co-op Recovery Bubble around floating player!
      if (f.inBubble) {
        ctx.save();
        const bx = f.x;
        const by = f.y - 34;
        const br = 42 + Math.sin(f.animTime * 8) * 2.5;
        ctx.fillStyle = "rgba(155, 232, 255, 0.28)";
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.beginPath();
        ctx.ellipse(bx - 14, by - 16, 9, 5, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawWaterJet(ctx, f, world) {
      const open = Math.max(0, Math.min(1, f.waterJetVisual || 0));
      const maxFuel = f.waterJetMaxFuel || T.WATER_JET_MAX_FUEL;
      const pct = Math.max(0, Math.min(1, (f.waterJetFuel != null ? f.waterJetFuel : maxFuel) / maxFuel));

      if (open > 0.04) {
        // Estimate distance straight down to nearest solid surface for crisp foam splash!
        let floorY = f.y + 175 * open;
        if (world && world.getGroundBelow) {
          floorY = Math.min(floorY, world.getGroundBelow(f.x, f.y));
        } else {
          floorY = Math.min(floorY, W.FLOOR_Y);
        }
        const len = Math.max(26, floorY - f.y);
        const t = f.animTime;

        ctx.save();
        ctx.globalAlpha = Math.min(1, open * 1.15);

        // Twin swirling pressurized streams + central frothy core beneath Maren's boots!
        const drawStream = (color, widthTop, widthBot, waveAmp, phase) => {
          ctx.strokeStyle = color;
          ctx.lineCap = "round";
          const segs = 10;
          for (let i = 0; i < segs; i++) {
            const u0 = i / segs;
            const u1 = (i + 1) / segs;
            const x0 = f.x + Math.sin(u0 * 9 - t * 22 + phase) * waveAmp * u0 - f.vx * 0.03 * u0;
            const y0 = f.y + len * u0;
            const x1 = f.x + Math.sin(u1 * 9 - t * 22 + phase) * waveAmp * u1 - f.vx * 0.03 * u1;
            const y1 = f.y + len * u1;
            ctx.lineWidth = (widthTop * (1 - u0) + widthBot * u0) * open;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
          }
        };

        drawStream("rgba(21, 100, 163, 0.55)", 22, 34, 6, 0);
        drawStream(C.water, 16, 24, 5, 0.8);
        drawStream(C.waterLight, 9, 13, 4.5, 2.2);
        drawStream("rgba(255, 255, 255, 0.9)", 4.2, 6, 3.5, 3.6);

        // Bright water-ring collar right under Maren's boots
        ctx.fillStyle = "rgba(220, 249, 255, 0.85)";
        ctx.beginPath();
        ctx.ellipse(f.x, f.y + 3, 17 * open, 6 * open, 0, 0, Math.PI * 2);
        ctx.fill();

        // Foaming splash ring where the water jet hits the ground/platform below!
        if (floorY - f.y < 172 * open) {
          const splashW = (24 + Math.sin(t * 28) * 5) * open;
          ctx.fillStyle = "rgba(180, 238, 255, 0.65)";
          ctx.beginPath();
          ctx.ellipse(f.x - f.vx * 0.02, floorY - 2, splashW, 6.5 * open, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Clean curved Water Tank Gauge beside Maren while draining/refilling!
      if (pct < 0.99 || open > 0.05) {
        const gx = f.x - f.facing * 32;
        const gy = f.y - 34;
        const gh = 34;
        ctx.save();
        ctx.fillStyle = "rgba(20, 38, 56, 0.55)";
        this._roundRect(ctx, gx - 4, gy - gh * 0.5, 8, gh, 4);
        ctx.fill();
        const fillH = Math.max(0, (gh - 4) * pct);
        ctx.fillStyle = pct < 0.25 ? "#ff9f59" : C.waterLight;
        this._roundRect(ctx, gx - 2.2, gy + gh * 0.5 - 2 - fillH, 4.4, fillH, 2.2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.2;
        this._roundRect(ctx, gx - 4, gy - gh * 0.5, 8, gh, 4);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawMeditationAura(ctx, f) {
      const cx = f.x;
      const cy = f.y - 38;
      const pct = Math.max(
        0,
        Math.min(1, (f.meditateTime - T.TRANCE_MEDITATE_DELAY) / Math.max(0.05, T.TRANCE_MEDITATE_TIME - T.TRANCE_MEDITATE_DELAY))
      );

      ctx.save();
      // Calm ground lotus ripple directly beneath Zephyr's floating cross-legged pose
      ctx.strokeStyle = "rgba(116, 226, 248, 0.75)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cx, f.y - 2, 26 + pct * 10, 6.5 + pct * 2, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Soft rising cyan spirit glow growing brighter as Sky Trance awakens
      const glow = ctx.createRadialGradient(cx, cy, 6, cx, cy, 48);
      glow.addColorStop(0, `rgba(176, 246, 255, ${0.18 + pct * 0.3})`);
      glow.addColorStop(1, "rgba(110, 224, 245, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.fill();

      // Clean circular meditation progress arc
      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = pct > 0.75 ? "#c8fbff" : "#56d0ec";
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, 38, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
      ctx.stroke();
      ctx.restore();
    }

    _drawSkyTranceAura(ctx, f) {
      const cx = f.x;
      const cy = f.y - 34;
      const pct = Math.max(0, Math.min(1, f.tranceTimer / T.TRANCE_DURATION));
      const pulse = 1 + Math.sin(f.animTime * 7) * 0.06;
      const spin = f.animTime * 4.5;

      ctx.save();
      // Soft luminous cyan Sky Trance glow behind Zephyr
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 58 * pulse);
      grad.addColorStop(0, "rgba(180, 248, 255, 0.42)");
      grad.addColorStop(0.55, "rgba(102, 224, 245, 0.2)");
      grad.addColorStop(1, "rgba(102, 224, 245, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 58 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Swirling spirit-wind arcs
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, 43, spin, spin + Math.PI * 0.72);
      ctx.stroke();
      ctx.strokeStyle = "rgba(110, 232, 250, 0.78)";
      ctx.beginPath();
      ctx.arc(cx, cy, 43, spin + Math.PI, spin + Math.PI * 1.72);
      ctx.stroke();

      // Clean remaining Sky Trance duration arc
      ctx.strokeStyle = "#7cf2ff";
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 37, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
      ctx.stroke();

      // Delicate 4-element orbiting motes encircling Zephyr in Sky Trance!
      const moteColors = [C.water, C.earthMoss, C.fire, C.air];
      for (let m = 0; m < 4; m++) {
        const a = spin * 0.85 + (m * Math.PI) / 2;
        const mx = cx + Math.cos(a) * 46;
        const my = cy + Math.sin(a) * 26;
        ctx.fillStyle = moteColors[m];
        ctx.beginPath();
        ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawAirGliderArms(ctx, f) {
      const open = Math.max(0.25, Math.min(1, f.gliderOpen));
      const gripX = 16 * open;
      const cx = f.x;
      const cy = f.y - 80;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(f.gliderTilt);

      // Graceful curved saffron sleeves reaching up around the sides of Zephyr's head to grip the glider!
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-13, 44);
      ctx.quadraticCurveTo(-22, 24, -gripX, 5);
      ctx.moveTo(13, 44);
      ctx.quadraticCurveTo(22, 24, gripX, 5);
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 6.4;
      ctx.stroke();
      ctx.strokeStyle = "#f0b73a";
      ctx.lineWidth = 3.8;
      ctx.stroke();
      ctx.restore();
    }

    _drawAirGlider(ctx, f) {
      const open = Math.max(0.05, Math.min(1, f.gliderOpen));
      const halfSpan = 58 * open;
      const cx = f.x;
      const cy = f.y - 80;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(f.gliderTilt);

      // Small rear Sky Temple tail-fan winglet behind the top hub
      ctx.fillStyle = "#e06d24";
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-4, -9);
      ctx.lineTo(-14 * open, -20);
      ctx.quadraticCurveTo(0, -24, 14 * open, -20);
      ctx.lineTo(4, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Main swept saffron-orange Wind Glider wings (left & right symmetrical!)
      for (const side of [-1, 1]) {
        const tipX = side * halfSpan;
        ctx.beginPath();
        ctx.moveTo(side * 4, -8);
        ctx.quadraticCurveTo(side * halfSpan * 0.55, -13, tipX, -1);
        // Classic scalloped Sky Temple trailing edge
        ctx.quadraticCurveTo(side * halfSpan * 0.72, 11, side * halfSpan * 0.45, 7);
        ctx.quadraticCurveTo(side * halfSpan * 0.22, 12, side * 4, 6);
        ctx.closePath();

        // Warm translucent saffron-orange sail cloth
        ctx.fillStyle = "#f29433";
        ctx.fill();

        // Sunlit amber leading-edge highlight band
        ctx.save();
        ctx.clip();
        ctx.fillStyle = "#ffd373";
        ctx.fillRect(Math.min(0, tipX), -15, halfSpan, 9);
        ctx.fillStyle = "rgba(196, 78, 22, 0.35)";
        ctx.fillRect(Math.min(0, tipX), 4, halfSpan, 10);
        ctx.restore();

        // Crisp dark storybook outline
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Wooden wing spar ribs
        ctx.strokeStyle = "#7d4b26";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(side * 4, -6);
        ctx.lineTo(side * halfSpan * 0.92, -1);
        ctx.moveTo(side * 5, -2);
        ctx.lineTo(side * halfSpan * 0.46, 6.5);
        ctx.stroke();
      }

      // Horizontal wooden grip crossbar & central carved Wind Monk staff
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 5.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-20 * open, 5);
      ctx.lineTo(20 * open, 5);
      ctx.moveTo(0, -22);
      ctx.lineTo(0, 12);
      ctx.stroke();

      ctx.strokeStyle = "#8c572e";
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Little hands gripping cleanly onto the glider crossbar!
      if (open > 0.25) {
        const gripX = 16 * open;
        ctx.fillStyle = f.config.skin;
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 1.6;
        for (const gx of [-gripX, gripX]) {
          ctx.beginPath();
          ctx.arc(gx, 5, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Glowing cyan Sky Trance air emblem at the glider hub!
      ctx.fillStyle = "#c8fbff";
      ctx.strokeStyle = "#33b6d4";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -4, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Delicate pale-cyan air ribbons trailing off both wingtips!
      if (open > 0.45) {
        const wave = Math.sin(f.animTime * 14) * 4;
        ctx.strokeStyle = "rgba(190, 248, 255, 0.72)";
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        for (const side of [-1, 1]) {
          const tx = side * halfSpan;
          ctx.beginPath();
          ctx.moveTo(tx, 0);
          ctx.quadraticCurveTo(tx + side * 9, 5 + wave * side, tx + side * 17, 9 - wave * side * 0.5);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    _drawElementalShield(ctx, f) {
      const id = f.config.id;
      const cx = f.x;
      const cy = f.y - 34;
      const pct = Math.max(0.15, f.shieldEnergy / T.SHIELD_MAX_ENERGY);
      const r = 36 + pct * 8;
      const spin = f.animTime * 5;
      const flashed = f.shieldFlash > 0;

      ctx.save();
      ctx.translate(cx, cy);

      if (id === "water") {
        // Maren: Shimmering aqua-frost dome with rotating water arcs
        ctx.fillStyle = flashed ? "rgba(220, 250, 255, 0.55)" : "rgba(120, 215, 255, 0.26)";
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = flashed ? "#ffffff" : "#6fd6ff";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, r - 6, spin, spin + Math.PI * 0.65);
        ctx.moveTo(Math.cos(spin + Math.PI) * (r - 6), Math.sin(spin + Math.PI) * (r - 6));
        ctx.arc(0, 0, r - 6, spin + Math.PI, spin + Math.PI * 1.65);
        ctx.stroke();

        // Octopus Form swirling tendrils when shielding near/in water!
        if (f.octopusActive) {
          ctx.lineCap = "round";
          for (let k = 0; k < 6; k++) {
            const baseA = (k / 6) * Math.PI * 2 + Math.sin(f.animTime * 4 + k) * 0.16;
            const wag = Math.sin(f.animTime * 9 + k * 1.5) * 9;
            const x1 = Math.cos(baseA) * (r - 2);
            const y1 = Math.sin(baseA) * (r - 2);
            const midA = baseA + wag * 0.025;
            const xm = Math.cos(midA) * (r + 14);
            const ym = Math.sin(midA) * (r + 14);
            const xt = Math.cos(baseA - wag * 0.02) * (r + 25);
            const yt = Math.sin(baseA - wag * 0.02) * (r + 25);
            ctx.strokeStyle = C.water;
            ctx.lineWidth = 5.4;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.quadraticCurveTo(xm, ym, xt, yt);
            ctx.stroke();
            ctx.strokeStyle = C.waterLight;
            ctx.lineWidth = 2.2;
            ctx.stroke();
          }
        }
      } else if (id === "earth") {
        // Petra: Faceted hexagonal jade-stone Earth Armor shield!
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = flashed ? "rgba(235, 245, 220, 0.48)" : "rgba(116, 158, 102, 0.25)";
        ctx.fill();
        ctx.strokeStyle = flashed ? "#ffffff" : "#6c9e5e";
        ctx.lineWidth = 3.5;
        ctx.stroke();
      } else if (id === "fan") {
        // Satsuki: Emerald-gold Jade War-Fan Parry Stance!
        ctx.fillStyle = flashed ? "rgba(255, 244, 195, 0.5)" : "rgba(46, 139, 87, 0.2)";
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = flashed ? "#ffffff" : C.fanGold;
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
        ctx.stroke();
        // Twin crossed golden fans framing the guard
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(side * 16, 0);
          ctx.rotate(side * 0.65);
          ctx.beginPath();
          ctx.moveTo(0, 5);
          ctx.arc(0, 5, 16, -Math.PI * 0.9, -Math.PI * 0.1);
          ctx.closePath();
          ctx.fillStyle = "rgba(240, 200, 75, 0.85)";
          ctx.fill();
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }
      } else if (id === "boomerang") {
        // Torin: Sturdy cobalt & steel Northern Frost Guard!
        ctx.fillStyle = flashed ? "rgba(220, 242, 255, 0.5)" : "rgba(43, 110, 181, 0.22)";
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = flashed ? "#ffffff" : C.boomerang;
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
        ctx.stroke();
        ctx.strokeStyle = C.steel;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, r - 6, -0.7, 0.7);
        ctx.moveTo(Math.cos(Math.PI - 0.7) * (r - 6), Math.sin(Math.PI - 0.7) * (r - 6));
        ctx.arc(0, 0, r - 6, Math.PI - 0.7, Math.PI + 0.7);
        ctx.stroke();
      } else if (id === "dagger") {
        // Vesper: Spinning dark-crimson Blade Parry ring!
        ctx.fillStyle = flashed ? "rgba(255, 224, 232, 0.48)" : "rgba(143, 39, 64, 0.18)";
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = flashed ? "#ffffff" : C.dagger;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
        ctx.stroke();
        ctx.strokeStyle = "#e8f2fa";
        ctx.lineWidth = 2.6;
        for (let k = 0; k < 3; k++) {
          const a = spin * 1.9 + (k * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9));
          ctx.lineTo(Math.cos(a + 0.35) * (r - 2), Math.sin(a + 0.35) * (r - 2));
          ctx.stroke();
        }
      } else if (id === "chi") {
        // Juno: Nimble rose-pink Acrobat Guard aura!
        ctx.fillStyle = flashed ? "rgba(255, 232, 242, 0.55)" : "rgba(222, 93, 135, 0.22)";
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = flashed ? "#ffffff" : C.chi;
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
        ctx.stroke();
        ctx.strokeStyle = "#ffd6e6";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, r - 6, spin * 1.4, spin * 1.4 + Math.PI * 0.9);
        ctx.stroke();
      } else {
        // Zephyr: Iconic swirling translucent Air Sphere!
        ctx.fillStyle = flashed ? "rgba(240, 255, 252, 0.55)" : "rgba(220, 252, 246, 0.28)";
        ctx.beginPath();
        ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = flashed ? "#ffffff" : C.air;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r + 2, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
        ctx.stroke();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(0, 0, r - 5, spin * 1.6, spin * 1.6 + Math.PI * 0.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r - 10, -spin * 1.3, -spin * 1.3 + Math.PI * 0.75);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawFlowingTrail(ctx, f) {
      const id = f.config.id;
      const pts = f.scarf;
      if (!pts || pts.length < 2) return;

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (id === "water" || id === "chi") {
        // Maren & Juno: flowing chestnut-brown braid with colored hair ties!
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();

        ctx.strokeStyle = f.config.hair;
        ctx.lineWidth = 7.5;
        ctx.stroke();

        const tieColor = id === "chi" ? "#ff9ec0" : "#7ed8ff";
        for (const idx of [2, 4]) {
          if (pts[idx]) {
            ctx.fillStyle = tieColor;
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(pts[idx].x, pts[idx].y, 3.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      } else if (id === "boomerang") {
        // Torin: iconic Northern Frost warrior wolf-tail ponytail!
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 9.5;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < Math.min(4, pts.length); i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
        ctx.strokeStyle = f.config.hair;
        ctx.lineWidth = 6.2;
        ctx.stroke();
        ctx.fillStyle = "#8fd2ff";
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (id === "air") {
        // Zephyr: wider fluttering orange monk shawl/cape!
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();

        ctx.strokeStyle = f.config.scarf;
        ctx.lineWidth = 8.5;
        ctx.stroke();
      } else if (id === "earth") {
        // Petra: slender sage-green headband ribbons
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();

        ctx.strokeStyle = f.config.scarf;
        ctx.lineWidth = 4;
        ctx.stroke();
      } else {
        // Kenji's crimson sash & martial ribbons
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 9.5;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();

        ctx.strokeStyle = f.config.scarf;
        ctx.lineWidth = 6.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawCharacterSprite(ctx, cfg, st) {
      const id = cfg.id;
      const walk = st.walkCycle || 0;
      const bob = st.bob || 0;
      const facing = st.facing || 1;
      const flash = !!st.flash;
      const aimAngle = st.aimAngle != null ? st.aimAngle : facing === 1 ? 0 : Math.PI;
      const glowCharge = !!st.glowCharge;

      // ---- 1. FEET / BOOTS ----
      if (!st.portraitOnly) {
        if (id === "earth") {
          // Petra: iconic bare feet with stomp & crisp martial-arts Earth Kick pose!
          const kickDir = st.kickDir || facing;
          if (st.kickAnim > 0) {
            const kt = Math.min(1, st.kickAnim / 0.22);
            const ext = Math.sin(kt * Math.PI * 0.85);
            // Planted back bare foot
            ctx.fillStyle = flash ? "#ffffff" : cfg.skin;
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(-kickDir * 10, -4, 6.5, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Snapping forward kicking leg + bare foot!
            const kx = kickDir * (14 + ext * 17);
            const ky = -10 - ext * 15;
            ctx.save();
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 7.5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(kickDir * 3, -11);
            ctx.lineTo(kx, ky);
            ctx.stroke();
            ctx.strokeStyle = flash ? "#ffffff" : cfg.cloakShade;
            ctx.lineWidth = 4.5;
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = flash ? "#ffffff" : cfg.skin;
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(kx + kickDir * 3, ky - 1, 7.2, 4.6, kickDir * -0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Crisp green-earth kick motion swoop arc!
            ctx.save();
            ctx.globalAlpha = kt * 0.85;
            ctx.strokeStyle = "#e3f5d5";
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(kickDir * 8, -16, 24, kickDir > 0 ? -0.7 : Math.PI - 0.5, kickDir > 0 ? 0.5 : Math.PI + 0.7);
            ctx.stroke();
            ctx.restore();
          } else {
            const stompLift = st.earthStompAnim > 0 ? -4 : 0;
            ctx.fillStyle = flash ? "#ffffff" : cfg.skin;
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(-8 + walk * 5, -4, 6.5, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(8 - walk * 5, -4 + stompLift, 6.5, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (id === "air" && st.meditating) {
          // Zephyr sitting cross-legged in serene Lotus Meditation pose!
          ctx.fillStyle = flash ? "#ffffff" : cfg.cloak;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(-13, -7, 10.5, 5.8, -0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(13, -7, 10.5, 5.8, 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#5c3d28";
          ctx.beginPath();
          ctx.ellipse(-6, -5, 5.6, 3.6, 0.25, 0, Math.PI * 2);
          ctx.ellipse(6, -5, 5.6, 3.6, -0.25, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = id === "water" ? "#293c57" : id === "air" ? "#5c3d28" : "#2c2b32";
          ctx.beginPath();
          ctx.ellipse(-8 + walk * 5, -4, 6.8, 4.5, 0, 0, Math.PI * 2);
          ctx.ellipse(8 - walk * 5, -4, 6.8, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ---- 2. OUTFIT / TUNIC BODY ----
      const bodyFill = flash ? "#ffffff" : cfg.cloak;
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.moveTo(-19, -7 + bob);
      ctx.quadraticCurveTo(-17, -36 + bob, 0, -40 + bob);
      ctx.quadraticCurveTo(17, -36 + bob, 19, -7 + bob);
      ctx.closePath();
      ctx.fill();

      if (!flash) {
        // Soft shaded right/back panel
        ctx.fillStyle = cfg.cloakShade;
        ctx.beginPath();
        ctx.moveTo(3, -38 + bob);
        ctx.quadraticCurveTo(17, -34 + bob, 19, -7 + bob);
        ctx.lineTo(5, -7 + bob);
        ctx.closePath();
        ctx.fill();

        if (id === "water") {
          // MAREN: Center white trim, fluffy white fur hem & collar, navy sash, blue necklace!
          ctx.fillStyle = "#f5f8fc";
          ctx.fillRect(-3, -36 + bob, 6, 29);

          // Fluffy scalloped white fur hem
          ctx.fillStyle = "#f5f8fc";
          for (let fx = -15; fx <= 15; fx += 6) {
            ctx.beginPath();
            ctx.arc(fx, -8 + bob, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Fluffy white fur shoulder collar
          ctx.beginPath();
          ctx.arc(-8, -35 + bob, 5.2, 0, Math.PI * 2);
          ctx.arc(0, -36 + bob, 5.5, 0, Math.PI * 2);
          ctx.arc(8, -35 + bob, 5.2, 0, Math.PI * 2);
          ctx.fill();

          // Dark blue waist sash with crisp light stripe
          ctx.fillStyle = "#164473";
          ctx.fillRect(-15, -21 + bob, 30, 5.5);
          ctx.fillStyle = "#8ce0ff";
          ctx.fillRect(-14, -19 + bob, 28, 1.8);
        } else if (id === "air") {
          // ZEPHYR: Iconic saffron tunic + orange monk shoulder shawl & orange sash!
          ctx.fillStyle = "#e05a2b";
          ctx.beginPath();
          ctx.moveTo(-14, -34 + bob);
          ctx.quadraticCurveTo(0, -24 + bob, 14, -34 + bob);
          ctx.lineTo(15, -24 + bob);
          ctx.quadraticCurveTo(0, -17 + bob, -15, -24 + bob);
          ctx.closePath();
          ctx.fill();

          // Orange waist sash
          ctx.fillStyle = "#d94f21";
          ctx.fillRect(-16, -18 + bob, 32, 5.5);

          // Peaceful folded hands resting in front while meditating!
          if (st.meditating) {
            ctx.fillStyle = cfg.skin;
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.arc(-3.5, -21 + bob, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(3.5, -21 + bob, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else if (id === "fire") {
          // KENJI: Dark charcoal shoulder pauldrons, crimson robe & bold gold V-lapel trim!
          ctx.fillStyle = "#322e36";
          ctx.beginPath();
          ctx.ellipse(-11, -33 + bob, 7.5, 5, -0.25, 0, Math.PI * 2);
          ctx.ellipse(11, -33 + bob, 7.5, 5, 0.25, 0, Math.PI * 2);
          ctx.fill();

          // Gold V-collar trim
          ctx.strokeStyle = "#eab543";
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(-9, -36 + bob);
          ctx.lineTo(0, -24 + bob);
          ctx.lineTo(9, -36 + bob);
          ctx.stroke();

          // Charcoal & gold waist belt
          ctx.fillStyle = "#2b2830";
          ctx.fillRect(-16, -20 + bob, 32, 6);
          ctx.fillStyle = "#eab543";
          ctx.fillRect(-4, -20 + bob, 8, 6);
        } else if (id === "bluefire") {
          // NOVA (Secret Blue-Fire Lightning Princess): Sharp royal crimson-black armor & pointed gold pauldrons!
          ctx.fillStyle = "#1c1926";
          ctx.beginPath();
          ctx.moveTo(-19, -30 + bob);
          ctx.lineTo(-10, -39 + bob);
          ctx.lineTo(-4, -31 + bob);
          ctx.closePath();
          ctx.moveTo(19, -30 + bob);
          ctx.lineTo(10, -39 + bob);
          ctx.lineTo(4, -31 + bob);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "#f0c14b";
          ctx.lineWidth = 1.8;
          ctx.stroke();

          // Royal gold double-V collar
          ctx.strokeStyle = "#f0c14b";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-10, -36 + bob);
          ctx.lineTo(0, -23 + bob);
          ctx.lineTo(10, -36 + bob);
          ctx.stroke();

          // Dark royal waist belt with glowing blue-flame clasp!
          ctx.fillStyle = "#1c1926";
          ctx.fillRect(-16, -20 + bob, 32, 6);
          ctx.fillStyle = "#48b9ff";
          ctx.fillRect(-4, -20 + bob, 8, 6);
        } else if (id === "earth") {
          // PETRA: Forest green tunic + cream-yellow shoulder capelet & gold sash!
          ctx.fillStyle = "#f2e19c";
          ctx.beginPath();
          ctx.moveTo(-14, -35 + bob);
          ctx.quadraticCurveTo(0, -39 + bob, 14, -35 + bob);
          ctx.lineTo(16, -23 + bob);
          ctx.quadraticCurveTo(0, -18 + bob, -16, -23 + bob);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "#559449";
          ctx.lineWidth = 2;
          ctx.stroke();

          // Gold waist sash with subtle green emblem center
          ctx.fillStyle = "#dfa938";
          ctx.fillRect(-16, -20 + bob, 32, 5.5);
          ctx.fillStyle = "#48803e";
          ctx.beginPath();
          ctx.arc(0, -17.3 + bob, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (id === "fan") {
          // SATSUKI: Emerald Jade Duelist armor, gold pauldrons & crimson sash!
          ctx.fillStyle = "#f0c84b";
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(-12, -33 + bob, 7.2, 4.6, -0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(12, -33 + bob, 7.2, 4.6, 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Golden chest armor V-plate
          ctx.fillStyle = "#e8bc3f";
          ctx.beginPath();
          ctx.moveTo(-9, -36 + bob);
          ctx.lineTo(9, -36 + bob);
          ctx.lineTo(5, -22 + bob);
          ctx.lineTo(-5, -22 + bob);
          ctx.closePath();
          ctx.fill();

          // Crimson Jade obi belt with gold buckle
          ctx.fillStyle = "#c93535";
          ctx.fillRect(-16, -21 + bob, 32, 6);
          ctx.fillStyle = "#f0c84b";
          ctx.fillRect(-4, -21 + bob, 8, 6);
        } else if (id === "boomerang") {
          // TORIN: Northern Frost warrior tunic + white fur collar & boomerang strap!
          ctx.fillStyle = "#f5f8fc";
          for (let fx = -14; fx <= 14; fx += 7) {
            ctx.beginPath();
            ctx.arc(fx, -8 + bob, 4.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(-9, -35 + bob, 5, 0, Math.PI * 2);
          ctx.arc(0, -36 + bob, 5.2, 0, Math.PI * 2);
          ctx.arc(9, -35 + bob, 5, 0, Math.PI * 2);
          ctx.fill();

          // Diagonal leather boomerang sling strap across chest
          ctx.strokeStyle = "#6e4628";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(-10, -34 + bob);
          ctx.lineTo(11, -18 + bob);
          ctx.stroke();

          // Navy waist belt with light-steel scout clasp
          ctx.fillStyle = "#163b66";
          ctx.fillRect(-16, -20 + bob, 32, 5.5);
          ctx.fillStyle = "#cde8ff";
          ctx.fillRect(-4, -20 + bob, 8, 5.5);
        } else if (id === "dagger") {
          // VESPER: Deep maroon Crimson Royal noble robe, charcoal collar & pointed crimson sleeves!
          ctx.fillStyle = "#262028";
          ctx.beginPath();
          ctx.moveTo(-12, -36 + bob);
          ctx.lineTo(0, -22 + bob);
          ctx.lineTo(12, -36 + bob);
          ctx.lineTo(7, -38 + bob);
          ctx.lineTo(0, -29 + bob);
          ctx.lineTo(-7, -38 + bob);
          ctx.closePath();
          ctx.fill();

          // Bold wide crimson noble sash + silver pin clasp
          ctx.fillStyle = "#b82d49";
          ctx.fillRect(-16, -21 + bob, 32, 6.5);
          ctx.fillStyle = "#dce8f5";
          ctx.fillRect(-3, -20 + bob, 6, 4.5);
        } else if (id === "chi") {
          // JUNO: Cheerful rose-pink acrobat tunic + golden trim & coral sash!
          ctx.strokeStyle = "#f7c774";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-9, -36 + bob);
          ctx.quadraticCurveTo(0, -27 + bob, 9, -36 + bob);
          ctx.stroke();

          // Playful coral waist sash with cute gold heart/circle clasp
          ctx.fillStyle = "#f07a6e";
          ctx.fillRect(-16, -20 + bob, 32, 5.5);
          ctx.fillStyle = "#f7d47c";
          ctx.beginPath();
          ctx.arc(0, -17.3 + bob, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Crisp outline around body tunic
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-19, -7 + bob);
      ctx.quadraticCurveTo(-17, -36 + bob, 0, -40 + bob);
      ctx.quadraticCurveTo(17, -36 + bob, 19, -7 + bob);
      ctx.closePath();
      ctx.stroke();

      // Maren's iconic Northern Frost choker & cyan wave pendant at her throat!
      if (id === "water" && !flash) {
        ctx.fillStyle = "#1b4f82";
        ctx.fillRect(-8, -39 + bob, 16, 4);
        ctx.fillStyle = "#9be7ff";
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(facing * 1.5, -36.5 + bob, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // ---- 3. HEAD, HAIR, EYES & ICONIC FEATURES ----
      const headY = -51 + bob;
      const headR = 15.5;
      const faceShift = st.portraitOnly ? 0 : facing * 2.5;

      // Back hair / headgear layer (behind head)
      if (!flash && (id === "water" || id === "chi" || id === "fan")) {
        // Full chestnut hair silhouette behind head
        ctx.fillStyle = cfg.hair;
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(-facing * 1.5, headY - 1, headR + 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (!flash && id === "dagger") {
        // Vesper's iconic twin sleek black side buns with crimson ribbon ties!
        ctx.fillStyle = cfg.hair;
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.1;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(side * 16.5, headY - 6, 7.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#c93852";
          ctx.fillRect(side > 0 ? 10 : -14, headY - 9, 4, 6);
          ctx.fillStyle = cfg.hair;
        }
      } else if (!flash && id === "boomerang") {
        // Torin's iconic raised warrior wolf-tail topknot!
        ctx.fillStyle = cfg.hair;
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.ellipse(-facing * 5, headY - 17, 6.5, 5.2, -facing * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#8fd2ff";
        ctx.beginPath();
        ctx.arc(-facing * 2, headY - 15, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (!flash && id === "bluefire") {
        // Nova's high royal Crimson Royal topknot + gleaming golden 3-pronged flame crown!
        const bunY = headY - 17;
        ctx.fillStyle = cfg.hair;
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(0, bunY, 8.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Regal 3-pronged golden Crimson Royal flame tiara!
        ctx.fillStyle = "#f4c94e";
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-10, bunY + 4);
        ctx.lineTo(-12, bunY - 6);
        ctx.lineTo(-5, bunY - 1);
        ctx.lineTo(0, bunY - 14);
        ctx.lineTo(5, bunY - 1);
        ctx.lineTo(12, bunY - 6);
        ctx.lineTo(10, bunY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (!flash && id === "earth") {
        // Petra's iconic high top bun + pale-green headband + two golden puff beads!
        const bunY = headY - 17;
        ctx.fillStyle = cfg.hair;
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, bunY, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pale sage-green headband wrap around bun
        ctx.fillStyle = "#b6d9a7";
        ctx.beginPath();
        ctx.ellipse(0, bunY + 4.5, 11.5, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Two adorable golden puff-ball accents on sides of headband!
        ctx.fillStyle = "#f2cf57";
        ctx.beginPath();
        ctx.arc(-11, bunY + 3, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(11, bunY + 3, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Cute subtle ears (especially visible on Zephyr!)
      if (!flash && id === "air") {
        ctx.fillStyle = cfg.skin;
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-headR + 0.5, headY + 1, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(headR - 0.5, headY + 1, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Main Head circle
      ctx.fillStyle = flash ? "#ffffff" : cfg.skin;
      ctx.beginPath();
      ctx.arc(0, headY, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      if (!flash) {
        // ---- EYES & EXPRESSIONS ----
        const lookX = st.portraitOnly ? 0 : Math.cos(aimAngle) * 1.8;
        const lookY = st.portraitOnly ? 0 : Math.sin(aimAngle) * 1.1;
        const eyeY = headY + 1.5;
        const eyeL = faceShift - 5.2;
        const eyeR = faceShift + 5.2;

        // Kenji's stylized scar mark over his left eye
        if (id === "fire") {
          const scarEyeX = facing >= 0 ? eyeR : eyeL;
          ctx.fillStyle = "rgba(184, 68, 50, 0.72)";
          ctx.beginPath();
          ctx.ellipse(scarEyeX + (facing >= 0 ? 1.2 : -1.2), eyeY - 0.5, 5.6, 4.4, facing >= 0 ? -0.18 : 0.18, 0, Math.PI * 2);
          ctx.fill();
        } else if (id === "fan") {
          // Satsuki's classic subtle kabuki crimson eyeshadow wings & rosy cheek blush!
          ctx.fillStyle = "rgba(218, 62, 62, 0.65)";
          ctx.beginPath();
          ctx.ellipse(eyeL - 2.2, eyeY - 1.2, 3.6, 2.0, -0.35, 0, Math.PI * 2);
          ctx.ellipse(eyeR + 2.2, eyeY - 1.2, 3.6, 2.0, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(235, 95, 105, 0.32)";
          ctx.beginPath();
          ctx.arc(eyeL - 2.5, eyeY + 5.2, 3.1, 0, Math.PI * 2);
          ctx.arc(eyeR + 2.5, eyeY + 5.2, 3.1, 0, Math.PI * 2);
          ctx.fill();
        } else if (id === "chi") {
          // Juno's cheerful rosy acrobat blush!
          ctx.fillStyle = "rgba(242, 118, 152, 0.35)";
          ctx.beginPath();
          ctx.arc(eyeL - 2.2, eyeY + 4.8, 3.2, 0, Math.PI * 2);
          ctx.arc(eyeR + 2.2, eyeY + 4.8, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw expressive eyes per character
        const drawEye = (ex) => {
          if (id === "water" || id === "boomerang") {
            // Bright ocean-blue Northern Frost eyes! (Maren & Torin)
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(ex, eyeY, 3.4, 3.8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#2274c4";
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.5, eyeY + lookY * 0.5, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#162133";
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.6, eyeY + lookY * 0.6, 1.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(ex - 0.9 + lookX * 0.4, eyeY - 1.1 + lookY * 0.4, 1.0, 0, Math.PI * 2);
            ctx.fill();
          } else if (id === "fan") {
            // Satsuki's bright focused emerald-teal Jade eyes!
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(ex, eyeY, 3.3, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#2e8a72";
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.5, eyeY + lookY * 0.5, 2.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = C.ink;
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.6, eyeY + lookY * 0.6, 1.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(ex - 0.8 + lookX * 0.4, eyeY - 1.0 + lookY * 0.4, 0.9, 0, Math.PI * 2);
            ctx.fill();
          } else if (id === "dagger") {
            // Vesper's iconic cool half-lidded amber eyes!
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(ex, eyeY + 0.5, 3.4, 2.6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#c9862c";
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.4, eyeY + 0.7 + lookY * 0.3, 2.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = C.ink;
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.5, eyeY + 0.7 + lookY * 0.3, 1.0, 0, Math.PI * 2);
            ctx.fill();
            // Cool unimpressed horizontal upper eyelid
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(ex - 3.8, eyeY - 1.2);
            ctx.lineTo(ex + 3.8, eyeY - 1.2);
            ctx.stroke();
          } else if (id === "chi") {
            // Juno's huge sparkling joyful acrobat eyes!
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(ex, eyeY, 3.6, 4.0, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#6c727f";
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.45, eyeY + lookY * 0.45, 2.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#22252e";
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.55, eyeY + lookY * 0.55, 1.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(ex - 1.0 + lookX * 0.3, eyeY - 1.3 + lookY * 0.3, 1.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (id === "earth") {
            // Petra's iconic serene pale misty-green eyes!
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(ex, eyeY, 3.3, 3.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#9dc7b2";
            ctx.beginPath();
            ctx.arc(ex, eyeY, 2.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#dcf2e6";
            ctx.beginPath();
            ctx.arc(ex - 0.8, eyeY - 0.9, 1.0, 0, Math.PI * 2);
            ctx.fill();
          } else if (id === "fire") {
            // Kenji's sharp golden-amber eyes
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(ex, eyeY, 3.2, 3.1, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#d98b22";
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.5, eyeY + lookY * 0.5, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = C.ink;
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.6, eyeY + lookY * 0.6, 1.1, 0, Math.PI * 2);
            ctx.fill();
          } else if (id === "bluefire") {
            // Nova's fierce slightly unhinged golden-amber eyes (asymmetric wild stare!)
            const isWildEye = ex > faceShift;
            const eyeRx = isWildEye ? 3.8 : 3.1;
            const eyeRy = isWildEye ? 3.9 : 2.8;
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(ex, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#f2a522";
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.5, eyeY + lookY * 0.5, isWildEye ? 2.1 : 2.2, 0, Math.PI * 2);
            ctx.fill();
            // Intense tiny manic pinpoint pupil!
            ctx.fillStyle = "#161820";
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.6, eyeY + lookY * 0.6, isWildEye ? 0.85 : 1.05, 0, Math.PI * 2);
            ctx.fill();
            // Sharp angled eyebrow accent
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 1.9;
            ctx.beginPath();
            ctx.moveTo(ex - 4, eyeY - (isWildEye ? 5.2 : 3.2));
            ctx.lineTo(ex + 4, eyeY - (isWildEye ? 3.0 : 4.8));
            ctx.stroke();
          } else if (id === "air" && st.meditating) {
            // Peaceful closed meditative eyes while Zephyr meditates!
            ctx.save();
            ctx.strokeStyle = C.ink;
            ctx.lineWidth = 2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.arc(ex, eyeY - 0.5, 3.0, 0.14 * Math.PI, 0.86 * Math.PI);
            ctx.stroke();
            ctx.restore();
          } else {
            // Zephyr's bright cheerful Wind Monk eyes (glowing cyan-white in Sky Trance!)
            ctx.fillStyle = glowCharge ? "#9bf3ff" : "#3a3f4a";
            ctx.beginPath();
            ctx.arc(ex + lookX * 0.5, eyeY + lookY * 0.5, 2.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(ex - 0.9 + lookX * 0.4, eyeY - 0.9 + lookY * 0.4, 1.0, 0, Math.PI * 2);
            ctx.fill();
          }
        };

        drawEye(eyeL);
        drawEye(eyeR);

        // Cute gentle mouth expression
        ctx.save();
        ctx.strokeStyle = id === "fan" ? "#c93838" : "#6e4635";
        ctx.lineWidth = id === "fan" ? 2.1 : 1.7;
        ctx.lineCap = "round";
        ctx.beginPath();
        if (id === "fire" || id === "dagger") {
          // Focused confident half-grin / Vesper's cool deadpan smirk
          ctx.moveTo(faceShift - 3, headY + 8.5);
          ctx.lineTo(faceShift + 3.5, headY + (id === "dagger" ? 8.5 : 8));
        } else if (id === "bluefire") {
          // Nova's slightly unhinged, crooked royal cackle-smirk!
          ctx.strokeStyle = "#b8233a";
          ctx.lineWidth = 2.1;
          ctx.moveTo(faceShift - 4.5, headY + 8.6);
          ctx.quadraticCurveTo(faceShift + 0.5, headY + 11.4, faceShift + 5.6, headY + 6.3);
        } else if (id === "earth" || id === "boomerang") {
          // Petra & Torin's cheeky confident smirk!
          ctx.moveTo(faceShift - 3.5, headY + 8.2);
          ctx.quadraticCurveTo(faceShift + 1, headY + 10.6, faceShift + 4.8, headY + 7.2);
        } else if (id === "chi") {
          // Juno's big joyful acrobat smile!
          ctx.arc(faceShift, headY + 6.0, 4.6, 0.16 * Math.PI, 0.84 * Math.PI);
        } else {
          // Warm friendly smile (Maren, Zephyr, Satsuki)
          ctx.arc(faceShift, headY + 6.5, 3.8, 0.22 * Math.PI, 0.78 * Math.PI);
        }
        ctx.stroke();
        ctx.restore();

        // ---- FRONT HAIR / FOREHEAD DETAILS ----
        if (id === "water") {
          // MAREN: Chestnut crown hair + iconic twin front hair loopies framing both cheeks!
          ctx.fillStyle = cfg.hair;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2;

          // Top parted hair bangs
          ctx.beginPath();
          ctx.arc(0, headY - 2, headR + 0.8, Math.PI * 1.04, Math.PI * 1.96);
          ctx.quadraticCurveTo(faceShift + 4, headY - 6, faceShift, headY - 11);
          ctx.quadraticCurveTo(faceShift - 4, headY - 6, -headR - 0.5, headY - 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // ICONIC FRONT HAIR LOOPIES! (Curving gracefully down beside both cheeks!)
          const drawLoopy = (side) => {
            ctx.beginPath();
            ctx.moveTo(side * 12, headY - 8);
            ctx.bezierCurveTo(side * 19, headY - 2, side * 19, headY + 13, side * 11, headY + 13);
            ctx.bezierCurveTo(side * 8.5, headY + 12, side * 10, headY + 5, side * 12, headY - 1);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          };
          drawLoopy(-1);
          drawLoopy(1);

          // Tiny bright blue hair-tie accents at the base of the loopies
          ctx.fillStyle = "#8ce0ff";
          ctx.beginPath();
          ctx.arc(-13.5, headY + 11.5, 2.3, 0, Math.PI * 2);
          ctx.arc(13.5, headY + 11.5, 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (id === "air") {
          // ZEPHYR: Iconic sky-blue Wind Monk forehead arrow!
          ctx.save();
          if (glowCharge) {
            ctx.shadowColor = "#7cf2ff";
            ctx.shadowBlur = 10;
          }
          ctx.fillStyle = glowCharge ? "#c7fbff" : "#48b9e6";
          ctx.strokeStyle = glowCharge ? "#52d1f7" : "#227294";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          // Shaft down the top of the bald head
          ctx.moveTo(faceShift - 2.6, headY - headR + 0.5);
          ctx.lineTo(faceShift + 2.6, headY - headR + 0.5);
          ctx.lineTo(faceShift + 2.6, headY - 6.5);
          // Arrowhead pointing cleanly between eyes
          ctx.lineTo(faceShift + 6.2, headY - 6.5);
          ctx.lineTo(faceShift, headY - 0.5);
          ctx.lineTo(faceShift - 6.2, headY - 6.5);
          ctx.lineTo(faceShift - 2.6, headY - 6.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (id === "fire") {
          // KENJI: Spiky windswept jet-black hair & side bangs!
          ctx.fillStyle = cfg.hair;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-headR + 1, headY - 2);
          ctx.lineTo(-headR - 3, headY - 9);
          ctx.lineTo(-10, headY - 12);
          ctx.lineTo(-12, headY - 20);
          ctx.lineTo(-3, headY - 16);
          ctx.lineTo(2, headY - 22);
          ctx.lineTo(8, headY - 15);
          ctx.lineTo(15, headY - 19);
          ctx.lineTo(15, headY - 9);
          ctx.lineTo(headR - 0.5, headY - 2);
          // Sweeping dark bangs over forehead
          ctx.lineTo(9, headY - 5);
          ctx.lineTo(4, headY - 1);
          ctx.lineTo(1, headY - 6);
          ctx.lineTo(-4, headY - 2);
          ctx.lineTo(-9, headY - 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (id === "bluefire") {
          // NOVA: Sleek obsidian framing cheek-locks + rebellious wild stray hair strands ("ein bisschen verrückt!")
          ctx.fillStyle = cfg.hair;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, headY - 2, headR + 0.8, Math.PI * 0.96, Math.PI * 2.04);
          // Sharp framing cheek locks + messy wild jagged bangs!
          ctx.lineTo(15.5, headY + 11);
          ctx.lineTo(11.5, headY + 3);
          ctx.lineTo(9.5, headY - 5);
          ctx.lineTo(5, headY - 2);
          ctx.lineTo(2, headY + 2);
          ctx.lineTo(-1, headY - 6);
          ctx.lineTo(-6, headY - 1);
          ctx.lineTo(-10, headY - 5);
          ctx.lineTo(-11.5, headY + 3);
          ctx.lineTo(-15.5, headY + 11);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Rebellious wild stray jagged strands poking out from the sides!
          ctx.save();
          ctx.strokeStyle = cfg.hair;
          ctx.lineWidth = 2.6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-12, headY - 9);
          ctx.lineTo(-20, headY - 14);
          ctx.moveTo(12, headY - 10);
          ctx.lineTo(20, headY - 16);
          ctx.moveTo(7, headY - 14);
          ctx.lineTo(12, headY - 22);
          ctx.stroke();
          ctx.restore();
        } else if (id === "earth") {
          // PETRA: Iconic thick dark sweeping bangs framing her eyes!
          ctx.fillStyle = cfg.hair;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, headY - 1, headR + 0.8, Math.PI * 0.96, Math.PI * 2.04);
          // Thick sweeping side-locks + jagged forehead bangs
          ctx.lineTo(14.5, headY + 9);
          ctx.lineTo(11, headY + 4);
          ctx.lineTo(10, headY - 3);
          ctx.lineTo(5, headY - 1);
          ctx.lineTo(1, headY - 5);
          ctx.lineTo(-3, headY - 0.5);
          ctx.lineTo(-7, headY - 4);
          ctx.lineTo(-11, headY + 4);
          ctx.lineTo(-14.5, headY + 9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (id === "fan") {
          // SATSUKI: Chestnut parted bangs + iconic golden Jade fan-crest headdress!
          ctx.fillStyle = cfg.hair;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, headY - 2, headR + 0.8, Math.PI * 1.02, Math.PI * 1.98);
          ctx.lineTo(13, headY - 4);
          ctx.quadraticCurveTo(0, headY - 9, -13, headY - 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Emerald Jade headband base
          ctx.fillStyle = "#28764a";
          ctx.beginPath();
          ctx.ellipse(0, headY - 12.5, 13.5, 4.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Iconic golden Jade scalloped fan-crest rising above the headband!
          ctx.fillStyle = "#f0c84b";
          ctx.beginPath();
          ctx.moveTo(-7, headY - 14);
          ctx.lineTo(-14, headY - 24);
          ctx.quadraticCurveTo(0, headY - 29, 14, headY - 24);
          ctx.lineTo(7, headY - 14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Crimson crest jewel in center
          ctx.fillStyle = "#d63b3b";
          ctx.beginPath();
          ctx.arc(0, headY - 19, 2.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (id === "boomerang") {
          // TORIN: Shaved sides with sleek top strip swept back into his wolf-tail!
          ctx.fillStyle = cfg.hair;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-11, headY - 11);
          ctx.quadraticCurveTo(0, headY - 18, 11, headY - 11);
          ctx.lineTo(8, headY - 5);
          ctx.quadraticCurveTo(0, headY - 9, -8, headY - 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (id === "dagger") {
          // VESPER: Sleek jet-black sharp bangs + dramatic side cheek locks!
          ctx.fillStyle = cfg.hair;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, headY - 2, headR + 0.8, Math.PI * 0.96, Math.PI * 2.04);
          ctx.lineTo(14.5, headY + 10);
          ctx.lineTo(11, headY + 4);
          ctx.lineTo(10, headY - 4);
          ctx.lineTo(3, headY - 3);
          ctx.lineTo(0, headY - 7);
          ctx.lineTo(-3, headY - 3);
          ctx.lineTo(-10, headY - 4);
          ctx.lineTo(-11, headY + 4);
          ctx.lineTo(-14.5, headY + 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (id === "chi") {
          // JUNO: Soft parted warm-chestnut bangs + cute pink hair band!
          ctx.fillStyle = cfg.hair;
          ctx.strokeStyle = C.ink;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, headY - 2, headR + 0.8, Math.PI * 1.0, Math.PI * 2.0);
          ctx.quadraticCurveTo(8, headY - 5, 1, headY - 9);
          ctx.quadraticCurveTo(-8, headY - 5, -headR - 0.5, headY - 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Cute rose-pink acrobat headband ribbon
          ctx.strokeStyle = "#f285aa";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, headY - 2, headR - 1.2, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        }
      }
    }

    _drawCallout(ctx, c) {
      const t = c.age / c.maxAge;
      const alpha = t < 0.15 ? t / 0.15 : t > 0.72 ? (1 - t) / 0.28 : 1;
      const scale = t < 0.14 ? 0.75 + (t / 0.14) * 0.3 : 1;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(c.x, c.y);
      ctx.scale(scale, scale);

      ctx.font = "900 13px 'Trebuchet MS', 'Segoe UI', sans-serif";
      const tw = ctx.measureText(c.text).width;
      const padX = 11;
      const bw = tw + padX * 2;
      const bh = 25;

      ctx.shadowColor = "rgba(24, 29, 40, 0.2)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = c.bg;
      this._roundRect(ctx, -bw * 0.5, -bh * 0.5, bw, bh, 12.5);
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.strokeStyle = "rgba(36, 41, 52, 0.28)";
      ctx.lineWidth = 1.75;
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(c.text, 0, 0.5);
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      if (w <= 0 || h <= 0) return;
      const rr = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  EB.Renderer = Renderer;

  // Shared HiDPI mini-portrait helper for Character Select cards & active HUD avatars!
  EB.renderPortrait = function (canvas, charConfig) {
    if (!canvas || !charConfig) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = 96;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    // Soft pastel backdrop
    ctx.fillStyle = charConfig.bg;
    ctx.fillRect(0, 0, size, size);

    // Tuned per-character framing so hair loopies, high bun, Jade crest & twin buns all frame cleanly!
    const framing = {
      water: { scale: 1.78, yOffset: 134 },
      fire: { scale: 1.66, yOffset: 132 },
      bluefire: { scale: 1.54, yOffset: 130 },
      earth: { scale: 1.54, yOffset: 130 },
      air: { scale: 1.8, yOffset: 136 },
      fan: { scale: 1.5, yOffset: 128 },
      boomerang: { scale: 1.68, yOffset: 132 },
      dagger: { scale: 1.64, yOffset: 132 },
      chi: { scale: 1.76, yOffset: 134 },
    }[charConfig.id] || { scale: 1.72, yOffset: 134 };

    ctx.save();
    ctx.translate(size * 0.5, framing.yOffset);
    ctx.scale(framing.scale, framing.scale);
    Renderer.prototype._drawCharacterSprite(ctx, charConfig, {
      facing: 1,
      aimAngle: 0,
      walkCycle: 0,
      bob: 0,
      flash: false,
      glowCharge: false,
      portraitOnly: true,
    });
    ctx.restore();
    ctx.restore();
  };
})();
