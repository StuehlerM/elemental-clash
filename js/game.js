/* Elemental Clash — Main Game Controller, Keyboard-First UI & 60Hz Loop */
(function () {
  const EB = (window.ElementalClash = window.ElementalClash || {});
  const W = EB.WORLD;
  const T = EB.FIGHTER_TUNING;
  const ico = (name, cls) => (EB.icon ? EB.icon(name, cls) : "");

  class ElementalClashGame {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.renderer = new EB.Renderer(this.canvas);

      // Game State: "title" | "select" | "playing" | "paused" | "victory"
      this.screen = "title";
      this.guideOpen = false;
      this.mode = "1v1"; // "1v1" | "ai" | "sandbox" | "adventure" | "dojo"
      this.modeList = ["1v1", "ai", "sandbox", "adventure", "dojo"];
      this.titleIdx = 0;
      this.dojoFighterSlot = 0; // 0..7 = ROSTER, 8 = Secret Nova

      // Selections
      this.p1CharIdx = 0; // Maren (Water)
      this.p2CharIdx = 1; // Kenji (Fire)
      this.p1Ready = false;
      this.p2Ready = false;
      this.p1Nova = false; // Secret Easter Egg (type B-L-I-T-Z or N-O-V-A on Title/Select!)
      this.p2Nova = false;
      this.secretBuffer = "";
      this.arenaIdx = -1; // -1 = Random (default); 0..N-1 = specific arena
      this.activeArenaIdx = this._pickRandomArenaIdx();
      this.courseIdx = 0;
      this.aiLevelIdx = 0; // Easy default
      this.sandboxUseAI = false;
      this.coopPlatformer = false; // 1P Solo default, toggleable to 2P Co-op!
      this.autoAim = true;
      this.useChi = true;
      this.hintsHidden = false;

      // Persisted Platform Course star records (safe fallback on file://)
      this.courseRecords = this._loadCourseRecords();

      // Match runtime
      this.arenaWorld = new EB.PhysicsWorld(this._getActiveArena());
      this.world = this.arenaWorld;
      this.fighters = [];
      this.ai = new EB.AIController(EB.AI_LEVELS[this.aiLevelIdx]);
      this.dojo = EB.DojoController ? new EB.DojoController() : null;
      if (this.dojo) {
        this.dojo.onChecklistChange = (st) => this._renderDojoChecklist(st);
      }
      this.roundNum = 1;
      this.wins = [0, 0];
      this.roundPhase = "fight"; // "intro" | "fight" | "ko"
      this.phaseTimer = 0;
      this.timeScale = 1;
      this._autoLaunchTimer = null;
      this._hudCache = {};
      this._prevHudHp = [100, 100];
      this._prevLightningCount = 0;
      this._prevLavaStats = 0;

      // Modal cursor
      this.modalIdx = 0;

      // Live keyboard map + latched tap presses (so ultra-brief taps never drop between ticks)
      this.keysDown = new Set();
      this.latchedPresses = new Set();

      // Hydrate static SVG icon slots, cache DOM, build UI
      this._hydrateStaticIcons();
      this._bindDom();
      this._buildRosterGrids();
      this._buildDojoSwitcher();
      this._attachEvents();
      this._renderTitleSelection();
      this._renderSelectUI();
      this._setupAttractBackground();

      // Start fixed-timestep loop
      this.lastFrame = performance.now();
      this.acc = 0;
      requestAnimationFrame((ts) => this._loop(ts));
    }

    _hydrateStaticIcons() {
      document.querySelectorAll("[data-icon]").forEach((node) => {
        const name = node.getAttribute("data-icon");
        if (name) node.innerHTML = ico(name);
      });
    }

    _loadCourseRecords() {
      try {
        const raw =
          window.localStorage.getItem("elemental_clash_course_records_v1") ||
          window.localStorage.getItem("elementbend_course_records_v1");
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
        const clean = {};
        for (const key of Object.keys(parsed)) {
          const r = parsed[key];
          if (typeof r !== "object" || r === null || Array.isArray(r)) continue;
          const stars = Math.max(0, Math.min(3, Math.floor(Number(r.stars) || 0)));
          const rawTime = Number(r.bestTime);
          const bestTime = Number.isFinite(rawTime) && rawTime > 0 ? rawTime : Infinity;
          clean[key] = { stars, bestTime };
        }
        return clean;
      } catch (_e) {
        return {};
      }
    }

    _saveCourseRecord(courseId, stars, elapsed) {
      const safeStars = Math.max(0, Math.min(3, Math.floor(Number(stars) || 0)));
      const safeElapsed = Number.isFinite(Number(elapsed)) && Number(elapsed) > 0 ? Number(elapsed) : Infinity;
      const prev = this.courseRecords[courseId] || { stars: 0, bestTime: Infinity };
      const prevStars = Math.max(0, Math.min(3, Math.floor(Number(prev.stars) || 0)));
      const prevBest = Number.isFinite(Number(prev.bestTime)) && Number(prev.bestTime) > 0 ? Number(prev.bestTime) : Infinity;
      const isNewBest = safeStars > prevStars || (safeStars === prevStars && safeElapsed < prevBest);
      this.courseRecords[courseId] = {
        stars: Math.max(prevStars, safeStars),
        bestTime: Math.min(prevBest, safeElapsed),
      };
      try {
        window.localStorage.setItem("elemental_clash_course_records_v1", JSON.stringify(this.courseRecords));
      } catch (_e) {
        // Ignore storage restrictions on local file://
      }
      return isNewBest;
    }

    _bindDom() {
      this.el = {
        hud: document.getElementById("hud"),
        hudP1Side: document.getElementById("hud-p1-side"),
        hudP2Side: document.getElementById("hud-p2-side"),
        hudPlatformer: document.getElementById("hud-platformer"),
        platCourseName: document.getElementById("plat-course-name"),
        platHearts: document.getElementById("plat-hearts"),
        platCoins: document.getElementById("plat-coins"),
        platTimer: document.getElementById("plat-timer"),
        platProgressFill: document.getElementById("plat-progress-fill"),
        platProgressPip: document.getElementById("plat-progress-pip"),
        platTip: document.getElementById("plat-tip"),
        btnPlatMute: document.getElementById("btn-plat-mute"),
        btnPlatPause: document.getElementById("btn-plat-pause"),

        controlsBar: document.getElementById("controls-bar"),
        controlsP2Group: document.getElementById("controls-p2-group"),
        ctrlP1Jump: document.getElementById("ctrl-p1-jump"),
        ctrlP1Alt: document.getElementById("ctrl-p1-alt"),
        ctrlP1Bend: document.getElementById("ctrl-p1-bend"),
        ctrlP2Jump: document.getElementById("ctrl-p2-jump"),
        ctrlP2Alt: document.getElementById("ctrl-p2-alt"),
        ctrlP2Bend: document.getElementById("ctrl-p2-bend"),

        banner: document.getElementById("banner"),
        bannerTitle: document.getElementById("banner-title"),
        bannerSub: document.getElementById("banner-sub"),
        secretToast: document.getElementById("secret-toast"),

        screenTitle: document.getElementById("screen-title"),
        screenSelect: document.getElementById("screen-select"),
        screenGuide: document.getElementById("screen-guide"),
        screenPause: document.getElementById("screen-pause"),
        screenVictory: document.getElementById("screen-victory"),

        btnTitleGuide: document.getElementById("btn-title-guide"),
        btnTitleSound: document.getElementById("btn-title-sound"),
        btnSelectGuide: document.getElementById("btn-select-guide"),
        btnGuideClose: document.getElementById("btn-guide-close"),

        titleModes: Array.from(document.querySelectorAll("#title-modes .mode-card")),
        selectModeTitle: document.getElementById("select-mode-title"),
        selectSubHint: document.getElementById("select-sub-hint"),
        selectColumns: document.getElementById("select-columns"),
        selectVsBadge: document.getElementById("select-vs-badge"),
        pickerP1: document.getElementById("picker-p1"),
        pickerP2: document.getElementById("picker-p2"),
        coursePanel: document.getElementById("course-panel"),
        courseList: document.getElementById("course-list"),
        dojoPreviewPanel: document.getElementById("dojo-preview-panel"),
        dojoPreviewBody: document.getElementById("dojo-preview-body"),
        dojoOverlay: document.getElementById("dojo-overlay"),
        dojoChecklistCard: document.getElementById("dojo-checklist-card"),
        dojoCardTitle: document.getElementById("dojo-card-title"),
        dojoCardSub: document.getElementById("dojo-card-sub"),
        dojoProgressPill: document.getElementById("dojo-progress-pill"),
        dojoDrillList: document.getElementById("dojo-drill-list"),
        btnDojoDrills: document.getElementById("btn-dojo-drills"),
        btnDojoHp: document.getElementById("btn-dojo-hp"),
        btnDojoReset: document.getElementById("btn-dojo-reset"),
        dojoSwitcher: document.getElementById("dojo-switcher"),
        p2PanelBadge: document.getElementById("p2-panel-badge"),
        p1PickerKeys: document.getElementById("p1-picker-keys"),
        p2PickerKeys: document.getElementById("p2-picker-keys"),
        p1Status: document.getElementById("p1-ready-status"),
        p2Status: document.getElementById("p2-ready-status"),
        rosterP1: document.getElementById("roster-p1"),
        rosterP2: document.getElementById("roster-p2"),
        detailP1: document.getElementById("detail-p1"),
        detailP2: document.getElementById("detail-p2"),

        optArenaWrap: document.getElementById("opt-arena-wrap"),
        optArenaLabel: document.getElementById("opt-arena-label"),
        optArena: document.getElementById("opt-arena"),
        optArenaText: document.getElementById("opt-arena-text"),
        arenaSwatch: document.getElementById("arena-swatch"),
        btnArenaPrev: document.getElementById("btn-arena-prev"),
        btnArenaNext: document.getElementById("btn-arena-next"),
        optAiWrap: document.getElementById("opt-ai-wrap"),
        optAiLabel: document.getElementById("opt-ai-label"),
        optAi: document.getElementById("opt-ai"),
        optAim: document.getElementById("opt-aim"),
        optChi: document.getElementById("opt-chi"),
        btnStartMatch: document.getElementById("btn-start-match"),
        btnStartLabel: document.getElementById("btn-start-label"),
        btnSelectBack: document.getElementById("btn-select-back"),
        btnSelectSound: document.getElementById("btn-select-sound"),
        btnMute: document.getElementById("btn-mute"),
        btnPause: document.getElementById("btn-pause"),

        pauseSub: document.getElementById("pause-sub"),
        pauseButtons: Array.from(document.querySelectorAll("#pause-buttons .modal-btn")),
        victoryButtons: Array.from(document.querySelectorAll("#victory-buttons .modal-btn")),
        btnVictoryNext: document.getElementById("btn-victory-next"),
        victoryPortraitRing: document.getElementById("victory-portrait-ring"),
        victoryPortraitCanvas: document.getElementById("victory-portrait-canvas"),
        victoryStarsRow: document.getElementById("victory-stars-row"),
        victoryIcon: document.getElementById("victory-icon"),
        victoryTitle: document.getElementById("victory-title"),
        victorySub: document.getElementById("victory-sub"),
        victoryStats: document.getElementById("victory-stats"),

        hudP1Avatar: document.getElementById("hud-p1-avatar"),
        hudP2Avatar: document.getElementById("hud-p2-avatar"),
        hudP1Name: document.getElementById("hud-p1-name"),
        hudP2Name: document.getElementById("hud-p2-name"),
        hudP2Tag: document.getElementById("hud-p2-tag"),
        hudP1Stars: document.getElementById("hud-p1-stars"),
        hudP2Stars: document.getElementById("hud-p2-stars"),
        hudP1HpNum: document.getElementById("hud-p1-hp-num"),
        hudP2HpNum: document.getElementById("hud-p2-hp-num"),
        hudP1HpTrack: document.getElementById("hud-p1-hp-track"),
        hudP2HpTrack: document.getElementById("hud-p2-hp-track"),
        hudP1Hp: document.getElementById("hud-p1-hp"),
        hudP2Hp: document.getElementById("hud-p2-hp"),
        hudP1HpLag: document.getElementById("hud-p1-hp-lag"),
        hudP2HpLag: document.getElementById("hud-p2-hp-lag"),
        hudP1ChiRow: document.getElementById("hud-p1-chi-row"),
        hudP2ChiRow: document.getElementById("hud-p2-chi-row"),
        hudP1Chi: document.getElementById("hud-p1-chi"),
        hudP2Chi: document.getElementById("hud-p2-chi"),
        hudP1ChiTrack: document.getElementById("hud-p1-chi-track"),
        hudP2ChiTrack: document.getElementById("hud-p2-chi-track"),
        hudP1Alt: document.getElementById("hud-p1-alt"),
        hudP2Alt: document.getElementById("hud-p2-alt"),
        hudP1Elem: document.getElementById("hud-p1-elem"),
        hudP2Elem: document.getElementById("hud-p2-elem"),
        hudRoundLabel: document.getElementById("hud-round-label"),
      };
    }

    _getFighterConfig(side, idx) {
      if (idx === 1 && EB.SECRET_FIGHTERS && EB.SECRET_FIGHTERS.nova) {
        const useNova = side === 0 ? this.p1Nova : this.p2Nova;
        if (useNova) return EB.SECRET_FIGHTERS.nova;
      }
      return EB.ROSTER[idx];
    }

    _isSoloSelect() {
      return (this.mode === "adventure" && !this.coopPlatformer) || this.mode === "dojo";
    }

    _cancelAutoLaunch() {
      if (this._autoLaunchTimer) {
        clearTimeout(this._autoLaunchTimer);
        this._autoLaunchTimer = null;
      }
    }

    _scheduleAutoLaunch() {
      this._cancelAutoLaunch();
      this._autoLaunchTimer = setTimeout(() => {
        this._autoLaunchTimer = null;
        if (this.screen === "select" && !this.guideOpen && this.p1Ready && this.p2Ready) {
          this._startMatch();
        }
      }, 260);
    }

    _buildRosterGrids() {
      const build = (container, side) => {
        container.innerHTML = "";
        EB.ROSTER.forEach((baseCh, idx) => {
          const ch = this._getFighterConfig(side, idx);
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "char-card" + (ch.secret ? " secret-nova" : "");
          btn.dataset.idx = String(idx);
          btn.innerHTML = `
            <span class="char-card-portrait-wrap">
              <span class="char-card-portrait" style="background:${ch.bg}">
                <canvas width="96" height="96" aria-hidden="true"></canvas>
              </span>
              <span class="char-card-elem-pip">${ico(ch.icon)}</span>
            </span>
            <span class="char-card-name">${ch.name}</span>
            <span class="char-card-elem">${ch.title}</span>
          `;
          EB.renderPortrait(btn.querySelector("canvas"), ch);
          btn.addEventListener("click", () => {
            if (this.screen !== "select" || this.guideOpen) return;
            const isSolo = this._isSoloSelect();
            if (side === 0) {
              if (isSolo) {
                if (this.p1CharIdx === idx) {
                  this.p1Ready = true;
                  this.p2Ready = true;
                  EB.audio.uiConfirm();
                  this._renderSelectUI();
                  this._scheduleAutoLaunch();
                  return;
                }
                this.p1CharIdx = idx;
                this.p1Ready = false;
                this.p2Ready = false;
                this._cancelAutoLaunch();
                EB.audio.uiMove();
              } else {
                this.p1CharIdx = idx;
                this.p1Ready = true;
                EB.audio.uiMove();
              }
            } else {
              if (isSolo) return;
              this.p2CharIdx = idx;
              this.p2Ready = true;
              EB.audio.uiMove();
            }
            this._renderSelectUI();
          });
          container.appendChild(btn);
        });
      };
      build(this.el.rosterP1, 0);
      build(this.el.rosterP2, 1);
    }

    _renderCourseCards() {
      if (!this.el.courseList || !EB.COURSES) return;
      this.el.courseList.innerHTML = "";
      EB.COURSES.forEach((course, idx) => {
        const rec = this.courseRecords[course.id] || { stars: 0 };
        const stars = Math.max(0, Math.min(3, Math.floor(Number(rec.stars) || 0)));
        const diffCls = `course-diff-${(course.difficulty || "easy").toLowerCase()}`;
        const starsHtml = [0, 1, 2]
          .map((s) => ico(s < stars ? "star-full" : "star-empty"))
          .join("");
        const card = document.createElement("button");
        card.type = "button";
        card.className = "course-card" + (idx === this.courseIdx ? " selected" : "");
        card.innerHTML = `
          <span class="course-swatch-strip" style="background:linear-gradient(90deg, ${course.skyTop} 0%, ${course.skyMid} 55%, ${course.groundTop} 100%)"></span>
          <span class="course-card-body">
            <span class="course-card-top">
              <span class="course-card-title">${idx + 1}. ${course.name}</span>
              <span class="course-diff ${diffCls}">${course.difficulty || "Easy"}</span>
            </span>
            <span class="course-card-highlight">${course.highlight || course.subtitle}</span>
            <span class="course-card-meta">
              <span class="course-meta-coins">${ico("coin")} ${course.coins.length} Spirit Coins</span>
              <span class="course-stars" aria-label="${String(stars)} of 3 stars">${starsHtml}</span>
            </span>
          </span>
        `;
        card.addEventListener("click", () => {
          if (this.screen !== "select" || this.guideOpen) return;
          this.courseIdx = idx;
          EB.audio.uiMove();
          this._renderSelectUI();
        });
        this.el.courseList.appendChild(card);
      });
    }

    _showSecretToast(iconName, text) {
      if (!this.el.secretToast) return;
      this.el.secretToast.innerHTML = `${ico(iconName)}<span>${text}</span>`;
      this.el.secretToast.classList.remove("hidden");
      clearTimeout(this._secretToastTimer);
      this._secretToastTimer = setTimeout(() => {
        this.el.secretToast.classList.add("hidden");
      }, 2600);
    }

    _triggerNovaEasterEgg() {
      let enabledNow = false;
      if (this.screen === "select") {
        if (this.p1Ready && !this.p2Ready && !this._isSoloSelect()) {
          // P1 already locked in (e.g., Kenji!) -> unlock Nova for P2 (Red vs. Blue Flame Duel!)
          this.p2Nova = !this.p2Nova;
          enabledNow = this.p2Nova;
          this.p2CharIdx = 1;
        } else if (this.p2Ready && !this.p1Ready) {
          this.p1Nova = !this.p1Nova;
          enabledNow = this.p1Nova;
          this.p1CharIdx = 1;
        } else {
          const next = !(this.p1Nova && this.p2Nova);
          this.p1Nova = next;
          this.p2Nova = next;
          enabledNow = next;
          if (!this.p1Ready) this.p1CharIdx = 1;
        }
      } else {
        const next = !this.p1Nova;
        this.p1Nova = next;
        this.p2Nova = next;
        enabledNow = next;
      }

      this._buildRosterGrids();
      this._renderSelectUI();
      this._setupAttractBackground();

      if (enabledNow) {
        if (EB.audio.secretUnlock) EB.audio.secretUnlock();
        this._showSecretToast("bluefire", "SECRET UNLOCKED: NOVA — Blue Fire & Storm Lightning!");
      } else {
        EB.audio.uiBack();
        this._showSecretToast("fire", "Restored Kenji — Red Fire");
      }
    }

    _openGuide() {
      this.guideOpen = true;
      this.el.screenGuide.classList.remove("hidden");
      EB.audio.uiConfirm();
    }

    _closeGuide() {
      if (!this.guideOpen) return;
      this.guideOpen = false;
      this.el.screenGuide.classList.add("hidden");
      EB.audio.uiBack();
    }

    _attachEvents() {
      window.addEventListener("resize", () => this.renderer._resize());

      // Ensure no clicked button retains DOM focus into gameplay (prevents P2 Enter / Space collisions)
      document.addEventListener("click", (e) => {
        const b = e.target && e.target.closest && e.target.closest("button");
        if (b) b.blur();
      });

      if (this.el.hudP1Side) {
        this.el.hudP1Side.addEventListener("animationend", () => this.el.hudP1Side.classList.remove("hud-hit"));
      }
      if (this.el.hudP2Side) {
        this.el.hudP2Side.addEventListener("animationend", () => this.el.hudP2Side.classList.remove("hud-hit"));
      }

      window.addEventListener("keydown", (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab", "Enter", "NumpadEnter"].includes(e.code)) {
          e.preventDefault();
        }
        const firstPress = !this.keysDown.has(e.code);
        this.keysDown.add(e.code);
        if (firstPress) {
          this.latchedPresses.add(e.code);
          // Layout-independent secret Easter-Egg listener ("NOVA" or "BLITZ")
          if (!this.guideOpen && (this.screen === "title" || this.screen === "select")) {
            const keyChar = (e.key || "").toUpperCase();
            if (/^[A-Z]$/.test(keyChar)) {
              this.secretBuffer = (this.secretBuffer + keyChar).slice(-8);
              if (this.secretBuffer.endsWith("BLITZ") || this.secretBuffer.endsWith("NOVA")) {
                this.secretBuffer = "";
                this._triggerNovaEasterEgg();
                return;
              }
            }
          }
          this._onKeyDownOnce(e.code);
        }
      });

      window.addEventListener("keyup", (e) => {
        this.keysDown.delete(e.code);
      });

      window.addEventListener("blur", () => {
        this.keysDown.clear();
        this.latchedPresses.clear();
        this.secretBuffer = "";
      });

      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this.keysDown.clear();
          this.latchedPresses.clear();
          this.secretBuffer = "";
          if (this.screen === "playing") this._pauseGame();
        }
      });

      window.addEventListener("contextmenu", () => {
        this.keysDown.clear();
        this.latchedPresses.clear();
      });

      // Title mode clicks + gentle hover selection sync
      this.el.titleModes.forEach((btn, idx) => {
        btn.addEventListener("mouseenter", () => {
          if (this.screen === "title" && !this.guideOpen && this.titleIdx !== idx) {
            this.titleIdx = idx;
            this._renderTitleSelection();
          }
        });
        btn.addEventListener("click", () => {
          if (this.screen !== "title" || this.guideOpen) return;
          this.titleIdx = idx;
          this.mode = this.modeList[idx];
          EB.audio.uiConfirm();
          this._openCharacterSelect();
        });
      });

      // Title & Guide & Sound buttons
      this.el.btnTitleGuide.addEventListener("click", () => {
        if (this.screen === "title" && !this.guideOpen) this._openGuide();
      });
      this.el.btnTitleSound.addEventListener("click", () => this._toggleSound());
      this.el.btnSelectGuide.addEventListener("click", () => {
        if (this.screen === "select" && !this.guideOpen) this._openGuide();
      });
      this.el.btnGuideClose.addEventListener("click", () => this._closeGuide());
      this.el.screenGuide.addEventListener("click", (e) => {
        if (e.target === this.el.screenGuide) this._closeGuide();
      });

      // Character select buttons
      this.el.btnSelectBack.addEventListener("click", () => {
        if (this.screen !== "select" || this.guideOpen) return;
        EB.audio.uiBack();
        this._goToScreen("title");
      });
      this.el.btnSelectSound.addEventListener("click", () => this._toggleSound());
      this.el.btnMute.addEventListener("click", () => this._toggleSound());
      this.el.btnPlatMute.addEventListener("click", () => this._toggleSound());
      this.el.btnPause.addEventListener("click", () => {
        if (this.screen === "playing" && !this.guideOpen) this._pauseGame();
      });
      this.el.btnPlatPause.addEventListener("click", () => {
        if (this.screen === "playing" && !this.guideOpen) this._pauseGame();
      });

      // Ready status pills let mouse players toggle lock/unlock effortlessly
      this.el.p1Status.addEventListener("click", () => {
        if (this.screen !== "select" || this.guideOpen) return;
        const isSolo = this._isSoloSelect();
        this.p1Ready = !this.p1Ready;
        if (isSolo) this.p2Ready = this.p1Ready;
        if (this.p1Ready) EB.audio.uiConfirm();
        else EB.audio.uiBack();
        this._renderSelectUI();
        if (this.p1Ready && this.p2Ready) this._scheduleAutoLaunch();
        else this._cancelAutoLaunch();
      });
      this.el.p2Status.addEventListener("click", () => {
        if (this.screen !== "select" || this.guideOpen || this._isSoloSelect()) return;
        this.p2Ready = !this.p2Ready;
        if (this.p2Ready) EB.audio.uiConfirm();
        else EB.audio.uiBack();
        this._renderSelectUI();
        if (this.p1Ready && this.p2Ready) this._scheduleAutoLaunch();
        else this._cancelAutoLaunch();
      });

      this.el.btnArenaPrev.addEventListener("click", () => {
        if (this.screen === "select" && !this.guideOpen) this._cycleArena(-1);
      });
      this.el.btnArenaNext.addEventListener("click", () => {
        if (this.screen === "select" && !this.guideOpen) this._cycleArena(1);
      });
      this.el.optArena.addEventListener("click", () => {
        if (this.screen === "select" && !this.guideOpen) this._cycleArena(1);
      });
      this.el.optAi.addEventListener("click", () => {
        if (this.screen === "select" && !this.guideOpen) this._cycleAiOption();
      });
      this.el.optAim.addEventListener("click", () => {
        if (this.screen === "select" && !this.guideOpen) this._toggleAim();
      });
      this.el.optChi.addEventListener("click", () => {
        if (this.screen === "select" && !this.guideOpen) this._toggleChi();
      });
      this.el.btnStartMatch.addEventListener("click", () => {
        if (this.screen === "select" && !this.guideOpen) this._startMatch();
      });

      // Adaptive Training Dojo quick toolbar buttons
      if (this.el.btnDojoDrills) {
        this.el.btnDojoDrills.addEventListener("click", () => {
          if (this.mode === "dojo" && this.screen === "playing" && !this.guideOpen) {
            this._toggleDojoDrills();
          }
        });
      }
      if (this.el.btnDojoHp) {
        this.el.btnDojoHp.addEventListener("click", () => {
          if (this.mode === "dojo" && this.screen === "playing" && !this.guideOpen) {
            this._toggleDojoLowHp();
          }
        });
      }
      if (this.el.btnDojoReset) {
        this.el.btnDojoReset.addEventListener("click", () => {
          if (this.mode === "dojo" && this.screen === "playing" && !this.guideOpen) {
            EB.audio.uiConfirm();
            this._startDojoSession(this.dojoFighterSlot);
          }
        });
      }

      // Pause & Victory modal buttons
      this.el.pauseButtons.forEach((btn, idx) => {
        btn.addEventListener("mouseenter", () => {
          if (this.screen !== "paused" || this.guideOpen) return;
          this.modalIdx = idx;
          this._renderModalSelection(this.el.pauseButtons);
        });
        btn.addEventListener("click", () => {
          if (this.screen !== "paused" || this.guideOpen) return;
          EB.audio.uiConfirm();
          this.modalIdx = idx;
          this._execPauseAction(btn.dataset.action);
        });
      });
      this.el.victoryButtons.forEach((btn) => {
        btn.addEventListener("mouseenter", () => {
          if (this.screen !== "victory" || this.guideOpen) return;
          const visible = this._visibleVictoryButtons();
          const vIdx = visible.indexOf(btn);
          if (vIdx >= 0) {
            this.modalIdx = vIdx;
            this._renderModalSelection(visible);
          }
        });
        btn.addEventListener("click", () => {
          if (this.screen !== "victory" || this.guideOpen) return;
          EB.audio.uiConfirm();
          this._execVictoryAction(btn.dataset.action);
        });
      });
    }

    _toggleSound() {
      const muted = EB.audio.toggleMute();
      const iconHtml = ico(muted ? "sound-off" : "sound-on");
      const pillHtml = `<span class="btn-ico">${iconHtml}</span><span>${muted ? "Muted" : "Sound"}</span><kbd>M</kbd>`;
      this.el.btnMute.innerHTML = iconHtml;
      this.el.btnPlatMute.innerHTML = iconHtml;
      this.el.btnSelectSound.innerHTML = pillHtml;
      this.el.btnTitleSound.innerHTML = pillHtml;
    }

    _pickRandomArenaIdx(avoidIdx = null) {
      const len = EB.ARENAS.length;
      if (len <= 1) return 0;
      let idx = Math.floor(Math.random() * len);
      if (avoidIdx !== null && idx === avoidIdx) {
        idx = (idx + 1 + Math.floor(Math.random() * (len - 1))) % len;
      }
      return idx;
    }

    _getActiveArena() {
      return EB.ARENAS[this.activeArenaIdx] || EB.ARENAS[0];
    }

    _cycleArena(dir = 1) {
      if (this.mode === "adventure") {
        const len = EB.COURSES.length;
        this.courseIdx = (this.courseIdx + dir + len) % len;
        EB.audio.uiMove();
        this._renderSelectUI();
        return;
      }
      const total = EB.ARENAS.length + 1; // slot 0 = Random (-1), slots 1..N = specific arenas
      const nextSlot = (this.arenaIdx + 1 + dir + total) % total;
      this.arenaIdx = nextSlot - 1;
      this.activeArenaIdx =
        this.arenaIdx === -1 ? this._pickRandomArenaIdx(this.activeArenaIdx) : this.arenaIdx;
      EB.audio.uiMove();
      this._setupAttractBackground();
      this._renderSelectUI();
    }

    _cycleAiOption() {
      if (this.mode === "adventure") {
        this.coopPlatformer = !this.coopPlatformer;
        this.p1Ready = false;
        this.p2Ready = false;
        this._cancelAutoLaunch();
      } else if (this.mode === "sandbox") {
        this.sandboxUseAI = !this.sandboxUseAI;
      } else {
        this.aiLevelIdx = (this.aiLevelIdx + 1) % EB.AI_LEVELS.length;
        this.ai.setLevel(EB.AI_LEVELS[this.aiLevelIdx]);
      }
      EB.audio.uiMove();
      this._renderSelectUI();
    }

    _toggleAim() {
      this.autoAim = !this.autoAim;
      EB.audio.uiMove();
      this._renderSelectUI();
    }

    _toggleChi() {
      this.useChi = !this.useChi;
      EB.audio.uiMove();
      this._renderSelectUI();
    }

    _isP2Bot() {
      return this.mode === "ai" || (this.mode === "sandbox" && this.sandboxUseAI);
    }

    _onKeyDownOnce(code) {
      if (code === "KeyM") {
        this._toggleSound();
        return;
      }

      if (this.guideOpen) {
        if (code === "Escape" || code === "KeyG" || code === "Space" || code === "Enter" || code === "NumpadEnter") {
          this._closeGuide();
        }
        return;
      }

      if (code === "KeyG" && (this.screen === "title" || this.screen === "select" || this.screen === "paused")) {
        this._openGuide();
        return;
      }

      if (this.screen === "title") {
        if (code === "KeyA" || code === "ArrowLeft" || code === "KeyW" || code === "ArrowUp") {
          this.titleIdx = (this.titleIdx + this.modeList.length - 1) % this.modeList.length;
          EB.audio.uiMove();
          this._renderTitleSelection();
        } else if (code === "KeyD" || code === "ArrowRight" || code === "KeyS" || code === "ArrowDown") {
          this.titleIdx = (this.titleIdx + 1) % this.modeList.length;
          EB.audio.uiMove();
          this._renderTitleSelection();
        } else if (code === "Space" || code === "Enter" || code === "NumpadEnter") {
          this.mode = this.modeList[this.titleIdx];
          EB.audio.uiConfirm();
          this._openCharacterSelect();
        }
        return;
      }

      if (this.screen === "select") {
        if (code === "Escape") {
          EB.audio.uiBack();
          this._goToScreen("title");
          return;
        }
        if (code === "KeyQ" && this.mode !== "dojo") {
          this._cycleArena(1);
          return;
        }
        if (code === "KeyE" && (this.mode === "ai" || this.mode === "sandbox" || this.mode === "adventure")) {
          this._cycleAiOption();
          return;
        }
        if (code === "Tab") {
          this._toggleAim();
          return;
        }
        if (code === "KeyC") {
          this._toggleChi();
          return;
        }

        const isSoloDojo = this.mode === "dojo";
        const isSoloSelect = this._isSoloSelect();
        const p2IsBot = this._isP2Bot();
        const len = EB.ROSTER.length;
        const wasBothReady = this.p1Ready && this.p2Ready;

        if (isSoloDojo && code === "Digit9") {
          this.p1CharIdx = 1;
          this.p1Nova = true;
          this._buildRosterGrids();
          EB.audio.uiConfirm();
          this._renderSelectUI();
          return;
        }

        // Player 1 navigation (A/D/W/S on 4x2 grid + Space to ready; solo modes also accept arrows!)
        if (!this.p1Ready) {
          if (code === "KeyA" || (isSoloSelect && code === "ArrowLeft")) {
            this.p1CharIdx = (this.p1CharIdx + len - 1) % len;
            EB.audio.uiMove();
          } else if (code === "KeyD" || (isSoloSelect && code === "ArrowRight")) {
            this.p1CharIdx = (this.p1CharIdx + 1) % len;
            EB.audio.uiMove();
          } else if (code === "KeyW" || code === "KeyS" || (isSoloSelect && (code === "ArrowUp" || code === "ArrowDown"))) {
            if (len > 4) {
              this.p1CharIdx = (this.p1CharIdx + 4) % len;
              EB.audio.uiMove();
            }
          } else if (code === "Space" || code === "KeyF" || (isSoloSelect && (code === "Enter" || code === "NumpadEnter"))) {
            this.p1Ready = true;
            if (isSoloSelect) this.p2Ready = true;
            EB.audio.uiConfirm();
          }
        } else if (p2IsBot && !this.p2Ready) {
          // Solo-friendly: after P1 locks in against AI, P1 keys seamlessly pick the Bot's fighter!
          if (code === "KeyA") {
            this.p2CharIdx = (this.p2CharIdx + len - 1) % len;
            EB.audio.uiMove();
          } else if (code === "KeyD") {
            this.p2CharIdx = (this.p2CharIdx + 1) % len;
            EB.audio.uiMove();
          } else if (code === "KeyW" || code === "KeyS") {
            if (len > 4) {
              this.p2CharIdx = (this.p2CharIdx + 4) % len;
              EB.audio.uiMove();
            }
          } else if (code === "Space" || code === "KeyF") {
            this.p2Ready = true;
            EB.audio.uiConfirm();
          } else if (code === "Backspace") {
            this.p1Ready = false;
            EB.audio.uiBack();
          }
        } else if (code === "KeyS" || code === "Backspace") {
          this.p1Ready = false;
          if (isSoloSelect) this.p2Ready = false;
          EB.audio.uiBack();
        }

        // Player 2 navigation (Arrow keys on 4x2 grid + Enter / R-Shift; skipped in 1P Solo modes)
        if (!isSoloSelect && !this.p2Ready) {
          if (code === "ArrowLeft") {
            this.p2CharIdx = (this.p2CharIdx + len - 1) % len;
            EB.audio.uiMove();
          } else if (code === "ArrowRight") {
            this.p2CharIdx = (this.p2CharIdx + 1) % len;
            EB.audio.uiMove();
          } else if (code === "ArrowUp" || code === "ArrowDown") {
            if (len > 4) {
              this.p2CharIdx = (this.p2CharIdx + 4) % len;
              EB.audio.uiMove();
            }
          } else if (code === "Enter" || code === "NumpadEnter" || code === "ShiftRight" || code === "Numpad0") {
            this.p2Ready = true;
            EB.audio.uiConfirm();
          }
        } else if (!isSoloSelect && code === "ArrowDown") {
          this.p2Ready = false;
          EB.audio.uiBack();
        }

        this._renderSelectUI();

        // Auto-launch once both fighters newly lock in!
        if (!wasBothReady && this.p1Ready && this.p2Ready) {
          this._scheduleAutoLaunch();
        } else if (!(this.p1Ready && this.p2Ready)) {
          this._cancelAutoLaunch();
        }
        return;
      }

      if (this.screen === "playing") {
        if (code === "Escape" || code === "KeyP") {
          this._pauseGame();
        } else if (code === "KeyH") {
          this.hintsHidden = !this.hintsHidden;
          this.el.controlsBar.classList.toggle("hints-hidden", this.hintsHidden);
          if (this.el.dojoOverlay) this.el.dojoOverlay.classList.toggle("hints-hidden", this.hintsHidden);
          EB.audio.uiMove();
        } else if (this.mode === "dojo" && this.dojo) {
          if (/^Digit[1-9]$/.test(code)) {
            const slot = parseInt(code.slice(5), 10) - 1;
            this._switchDojoFighter(slot);
          } else if (code === "KeyQ") {
            this._switchDojoFighter((this.dojoFighterSlot + 1) % 9);
          } else if (code === "KeyT") {
            this._toggleDojoDrills();
          } else if (code === "KeyV") {
            this._toggleDojoLowHp();
          } else if (code === "KeyR") {
            EB.audio.uiConfirm();
            this._startDojoSession(this.dojoFighterSlot);
          } else if (code === "KeyC") {
            this.useChi = !this.useChi;
            this.el.hudP1ChiRow.classList.toggle("hidden", !this.useChi);
            this.el.hudP2ChiRow.classList.toggle("hidden", !this.useChi);
            EB.audio.uiMove();
            if (this.fighters[0]) {
              this.world.addCallout(
                this.fighters[0].x,
                this.fighters[0].y - 78,
                this.useChi ? "CHI: ON" : "CHI: UNLIMITED",
                "#5c3900",
                "#ffe99e"
              );
            }
          }
        }
        return;
      }

      if (this.screen === "paused") {
        if (code === "Escape" || code === "KeyP") {
          this._execPauseAction("resume");
          return;
        }
        this._handleModalKeys(code, this.el.pauseButtons, (action) => this._execPauseAction(action));
        return;
      }

      if (this.screen === "victory") {
        if (code === "KeyR") {
          this._execVictoryAction("rematch");
          return;
        }
        this._handleModalKeys(code, this._visibleVictoryButtons(), (action) => this._execVictoryAction(action));
      }
    }

    _handleModalKeys(code, buttons, execFn) {
      if (!buttons || !buttons.length) return;
      this.modalIdx = Math.max(0, Math.min(buttons.length - 1, this.modalIdx));
      if (code === "KeyW" || code === "ArrowUp") {
        this.modalIdx = (this.modalIdx + buttons.length - 1) % buttons.length;
        EB.audio.uiMove();
        this._renderModalSelection(buttons);
      } else if (code === "KeyS" || code === "ArrowDown") {
        this.modalIdx = (this.modalIdx + 1) % buttons.length;
        EB.audio.uiMove();
        this._renderModalSelection(buttons);
      } else if (code === "Space" || code === "Enter" || code === "NumpadEnter") {
        EB.audio.uiConfirm();
        execFn(buttons[this.modalIdx].dataset.action);
      }
    }

    _renderModalSelection(buttons) {
      buttons.forEach((b, i) => b.classList.toggle("selected", i === this.modalIdx));
    }

    _goToScreen(name) {
      this._cancelAutoLaunch();
      this.secretBuffer = "";
      this.acc = 0;
      if (name === "playing" && this.guideOpen) {
        this.guideOpen = false;
        this.el.screenGuide.classList.add("hidden");
      }
      this.screen = name;
      this.latchedPresses.clear();
      this.el.screenTitle.classList.toggle("hidden", name !== "title");
      this.el.screenSelect.classList.toggle("hidden", name !== "select");
      this.el.screenPause.classList.toggle("hidden", name !== "paused");
      this.el.screenVictory.classList.toggle("hidden", name !== "victory");

      const inMatch = name === "playing" || name === "paused" || name === "victory";
      const isAdv = this.mode === "adventure";
      const isDojo = this.mode === "dojo";
      this.el.hud.classList.toggle("hidden", !inMatch || isAdv);
      this.el.hudPlatformer.classList.toggle("hidden", !inMatch || !isAdv);
      if (this.el.dojoOverlay) {
        this.el.dojoOverlay.classList.toggle("hidden", name !== "playing" || !isDojo);
        this.el.dojoOverlay.classList.toggle("hints-hidden", this.hintsHidden);
      }
      this.el.controlsBar.classList.toggle("hidden", name !== "playing");
      this.el.controlsBar.classList.toggle("hints-hidden", this.hintsHidden);
      if (name !== "playing") {
        this.el.banner.classList.add("hidden");
      }
    }

    _renderTitleSelection() {
      this.el.titleModes.forEach((card, idx) => {
        const selected = idx === this.titleIdx;
        card.classList.toggle("selected", selected);
        card.setAttribute("aria-selected", String(selected));
      });
    }

    _openCharacterSelect() {
      this.p1Ready = false;
      this.p2Ready = false;
      this._buildRosterGrids();
      this._goToScreen("select");
      this._renderSelectUI();
    }

    _renderSelectUI() {
      const p2IsBot = this._isP2Bot();
      const isAdv = this.mode === "adventure";
      const isDojo = this.mode === "dojo";
      const isSoloAdv = isAdv && !this.coopPlatformer;
      const isSoloLayout = isSoloAdv || isDojo;

      this.el.selectColumns.classList.toggle("solo-select", isSoloLayout);
      this.el.pickerP2.classList.toggle("hidden", isSoloLayout);
      this.el.selectVsBadge.classList.toggle("hidden", isSoloLayout);
      this.el.coursePanel.classList.toggle("hidden", !isSoloAdv);
      if (this.el.dojoPreviewPanel) {
        this.el.dojoPreviewPanel.classList.toggle("hidden", !isDojo);
      }
      this.el.optArenaWrap.classList.toggle("hidden", isSoloLayout);

      this.el.selectVsBadge.textContent = isAdv ? "CO-OP" : "VS";
      this.el.selectVsBadge.classList.toggle("coop-badge", isAdv);
      this.el.optArenaLabel.innerHTML = isAdv ? `Course <kbd>Q</kbd>` : `Arena <kbd>Q</kbd>`;
      if (this.el.btnArenaPrev) this.el.btnArenaPrev.setAttribute("aria-label", isAdv ? "Previous Course" : "Previous Arena");
      if (this.el.btnArenaNext) this.el.btnArenaNext.setAttribute("aria-label", isAdv ? "Next Course" : "Next Arena");

      if (this.mode === "1v1") {
        this.el.selectModeTitle.textContent = "1v1 Duel — Choose Your Fighters";
        this.el.selectSubHint.textContent = "P1: WASD + Space · P2: Arrows + Enter · Best of 3 Rounds";
        this.el.optAiWrap.classList.add("hidden");
        this.el.btnStartLabel.textContent = "Start Battle!";
      } else if (this.mode === "ai") {
        this.el.selectModeTitle.textContent = "1P vs AI — Choose Your Fighters";
        this.el.selectSubHint.textContent = this.p1Ready && !this.p2Ready
          ? "Now choose the AI Rival's fighter with WASD + Space!"
          : "Pick your fighter with WASD + Space, then pick the Bot's fighter";
        this.el.optAiWrap.classList.remove("hidden");
        this.el.optAiLabel.innerHTML = `Bot Skill <kbd>E</kbd>`;
        this.el.optAi.textContent = EB.AI_LEVELS[this.aiLevelIdx].label;
        this.el.btnStartLabel.textContent = "Start Battle!";
      } else if (isAdv) {
        this.el.selectModeTitle.textContent = "Obstacle Run — Elemental Courses";
        this.el.selectSubHint.textContent = isSoloAdv
          ? "Pick your fighter & course · Hold W mid-air with Maren for Water Jet Flight!"
          : "2P Couch Co-op! Run together · Friendly bubble respawn · Reach the Flagpole!";
        this.el.optAiWrap.classList.remove("hidden");
        this.el.optAiLabel.innerHTML = `Players <kbd>E</kbd>`;
        this.el.optAi.textContent = this.coopPlatformer ? "2P Co-op" : "1P Solo";
        this.el.btnStartLabel.textContent = "Start Course!";
      } else if (isDojo) {
        this.el.selectModeTitle.textContent = "Training Dojo — Adaptive Skill Lab";
        this.el.selectSubHint.textContent =
          "The Dojo reshapes its terrain, props & sparring partner for your fighter! Press 9 for Secret Nova.";
        this.el.optAiWrap.classList.add("hidden");
        this.el.btnStartLabel.textContent = "Enter Dojo!";
      } else {
        this.el.selectModeTitle.textContent = "Elemental Sandbox — Mix & Experiment";
        this.el.selectSubHint.textContent = "No KOs! Try Maren's Water Jet (hold W mid-air) & discover elemental reactions";
        this.el.optAiWrap.classList.remove("hidden");
        this.el.optAiLabel.innerHTML = `P2 Mode <kbd>E</kbd>`;
        this.el.optAi.textContent = this.sandboxUseAI ? "P2: Easy Bot" : "P2: 2nd Player";
        this.el.btnStartLabel.textContent = "Start Sandbox!";
      }

      this.el.p2PanelBadge.textContent = p2IsBot ? "AI RIVAL" : "PLAYER 2";

      // Dynamic context-aware picker key hints
      this.el.p1PickerKeys.innerHTML = this.p1Ready
        ? (p2IsBot && !this.p2Ready
            ? `Locked In! · Press <kbd>Backspace</kbd> to change`
            : `Locked In! · Press <kbd>S</kbd> or <kbd>Backspace</kbd> to change`)
        : isSoloLayout
          ? `<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or Arrows Pick · <kbd>Space</kbd> / <kbd>Enter</kbd> Start`
          : `<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Pick · <kbd>Space</kbd> Lock In`;

      this.el.p2PickerKeys.innerHTML = p2IsBot
        ? (this.p1Ready
            ? `<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or Arrows Pick Rival · <kbd>Space</kbd> Launch!`
            : `Lock P1 first, or use Arrows + <kbd>Enter</kbd>`)
        : this.p2Ready
          ? `Locked In! · Press <kbd>↓</kbd> to change`
          : `<kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> Pick · <kbd>Enter</kbd> Lock In`;

      this.el.pickerP1.classList.toggle("ready", this.p1Ready);
      this.el.pickerP2.classList.toggle("ready", this.p2Ready);
      this.el.pickerP2.classList.toggle("ai-picking", p2IsBot && this.p1Ready && !this.p2Ready);
      this.el.btnStartMatch.classList.toggle("start-ready", (this.p1Ready && this.p2Ready) || isSoloLayout);

      this.el.p1Status.innerHTML = this.p1Ready ? `${ico("check")} READY` : "Choose Fighter";
      this.el.p2Status.innerHTML = this.p2Ready
        ? `${ico("check")} READY`
        : p2IsBot && this.p1Ready
          ? "Pick Rival Now"
          : "Choose Fighter";

      // Highlight selected cards
      Array.from(this.el.rosterP1.children).forEach((btn, i) => {
        btn.classList.toggle("selected-p1", i === this.p1CharIdx);
      });
      Array.from(this.el.rosterP2.children).forEach((btn, i) => {
        btn.classList.toggle("selected-p2", i === this.p2CharIdx);
      });

      const p1Cfg = this._getFighterConfig(0, this.p1CharIdx);
      this._renderCharDetail(this.el.detailP1, p1Cfg, "Space", "S");
      this._renderCharDetail(this.el.detailP2, this._getFighterConfig(1, this.p2CharIdx), "Enter", "↓");
      if (isSoloAdv) this._renderCourseCards();
      if (isDojo) this._renderDojoPreview(p1Cfg);

      if (isAdv) {
        const course = EB.COURSES[this.courseIdx];
        this.el.optArenaText.textContent = `${course.name} (${this.courseIdx + 1}/${EB.COURSES.length})`;
        this.el.arenaSwatch.style.background = `linear-gradient(135deg, ${course.skyTop}, ${course.groundTop})`;
      } else if (this.arenaIdx === -1) {
        this.el.optArenaText.textContent = "Random";
        this.el.arenaSwatch.style.background =
          "conic-gradient(#42a5f5, #ff7043, #66bb6a, #ffd54f, #ab47bc, #42a5f5)";
      } else {
        const arena = EB.ARENAS[this.arenaIdx];
        this.el.optArenaText.textContent = arena.name;
        this.el.arenaSwatch.style.background = `linear-gradient(135deg, ${arena.skyTop}, ${arena.floorTop})`;
      }
      this.el.optAim.textContent = this.autoAim ? "Auto-Aim" : "Directional";
      this.el.optChi.textContent = this.useChi ? "On" : "Off (Unlimited)";
    }

    _renderCharDetail(container, ch, bendKey, altKey) {
      const jumpKey = altKey === "S" ? "W" : "↑";
      const showWaterJet = ch.id === "water" && (this.mode === "adventure" || this.mode === "sandbox");
      const thirdKey = showWaterJet
        ? `Hold ${jumpKey} (Air)`
        : ch.altIsAttack
          ? `Press ${altKey} (Attack)`
          : `Hold ${altKey} (Shield)`;
      const thirdTitle = showWaterJet ? "Water Jet Flight" : ch.altName;
      const traitText = showWaterJet ? "Water Jet Flight" : (ch.trait || ch.role);

      // Normalize asymmetric stats cleanly onto 0-100 visual meter bars
      const hpPct = Math.round(((ch.maxHp || 100) / 120) * 100);
      const spdPct = Math.round((((ch.speed || 360) - 270) / 180) * 100);
      const jmpVal = ch.maxJumps === 3 ? "3×" : String(Math.round((ch.jumpVel || 660) / 10));
      const jmpPct = ch.maxJumps === 3 ? 100 : Math.round((((ch.jumpVel || 660) - 560) / 185) * 100);

      container.innerHTML = `
        <div class="char-detail-top">
          <span class="char-detail-name">${ico(ch.icon)} ${ch.name}</span>
          <div class="char-detail-badges">
            <span class="char-detail-trait">${traitText}</span>
            <span class="char-detail-tag" style="background:${ch.color}">${ch.role || ch.title}</span>
          </div>
        </div>
        <div class="char-stats-row">
          <div class="stat-mini">
            <span class="stat-mini-label">HP</span>
            <div class="stat-mini-bar"><div class="stat-mini-fill" style="width:${Math.min(100, Math.max(25, hpPct))}%;background:#3da35d"></div></div>
            <span class="stat-mini-val">${ch.maxHp || 100}</span>
          </div>
          <div class="stat-mini">
            <span class="stat-mini-label">SPD</span>
            <div class="stat-mini-bar"><div class="stat-mini-fill" style="width:${Math.min(100, Math.max(25, spdPct))}%;background:#2b8be0"></div></div>
            <span class="stat-mini-val">${Math.round((ch.speed || 360) / 10)}</span>
          </div>
          <div class="stat-mini">
            <span class="stat-mini-label">JMP</span>
            <div class="stat-mini-bar"><div class="stat-mini-fill" style="width:${Math.min(100, Math.max(25, jmpPct))}%;background:#e09a24"></div></div>
            <span class="stat-mini-val">${jmpVal}</span>
          </div>
        </div>
        <div class="char-moves">
          <div class="move-box">
            <div class="move-key">Tap ${bendKey}</div>
            <div class="move-title">${ch.tapName}</div>
          </div>
          <div class="move-box">
            <div class="move-key">Hold ${bendKey}</div>
            <div class="move-title">${ch.holdName}</div>
          </div>
          <div class="move-box move-special">
            <div class="move-key">${thirdKey}</div>
            <div class="move-title">${thirdTitle}</div>
          </div>
        </div>
      `;
    }

    _updateControlsBar(c1, c2) {
      const isAdv = this.mode === "adventure";
      const p1Jet = c1 && c1.id === "water";
      const p2Jet = c2 && c2.id === "water";
      const jetLabel = isAdv || this.mode === "sandbox" ? "Jump / Hold Jet" : "Jump / Hold Spout";

      this.el.ctrlP1Jump.innerHTML = p1Jet ? `<kbd>W</kbd> ${jetLabel}` : `<kbd>W</kbd> Jump`;
      this.el.ctrlP1Alt.innerHTML = c1 && c1.altIsAttack
        ? `<kbd>S</kbd> ${c1.altName}`
        : c1 && c1.id === "air"
          ? `<kbd>S</kbd> Shield / Meditate`
          : `<kbd>S</kbd> ${c1 ? c1.altName : "Shield"}`;
      this.el.ctrlP1Bend.innerHTML =
        (isAdv && !this.coopPlatformer) || this.mode === "dojo"
          ? `<kbd>Space</kbd> Attack · Arrows also work`
          : `<kbd>Space</kbd> Tap / Hold Attack`;

      if (c2) {
        this.el.ctrlP2Jump.innerHTML = p2Jet ? `<kbd>↑</kbd> ${jetLabel}` : `<kbd>↑</kbd> Jump`;
        this.el.ctrlP2Alt.innerHTML = c2.altIsAttack
          ? `<kbd>↓</kbd> ${c2.altName}`
          : c2.id === "air"
            ? `<kbd>↓</kbd> Shield / Meditate`
            : `<kbd>↓</kbd> ${c2.altName}`;
        this.el.ctrlP2Bend.innerHTML = `<kbd>Enter</kbd> Tap / Hold Attack`;
      }
    }

    _setupAttractBackground() {
      const arena = this._getActiveArena();
      this.arenaWorld.reset(arena);
      this.world = this.arenaWorld;
      this.fighters = [
        new EB.Fighter(0, this._getFighterConfig(0, this.p1CharIdx), arena.spawnP1),
        new EB.Fighter(1, this._getFighterConfig(1, this.p2CharIdx), arena.spawnP2),
      ];
    }

    _buildDojoSwitcher() {
      if (!this.el.dojoSwitcher) return;
      const all = [...EB.ROSTER, EB.SECRET_FIGHTERS.nova];
      this.el.dojoSwitcher.innerHTML = "";
      all.forEach((ch, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dojo-switch-pill";
        btn.dataset.slot = String(idx);
        btn.style.setProperty("--pill-accent", ch.color);
        btn.innerHTML = `<span class="dojo-switch-key">${idx + 1}</span><span>${ch.name}</span>`;
        btn.addEventListener("click", () => {
          this._switchDojoFighter(idx);
          btn.blur();
        });
        this.el.dojoSwitcher.appendChild(btn);
      });
    }

    _getDojoFighterBySlot(slot) {
      if (slot === 8 && EB.SECRET_FIGHTERS && EB.SECRET_FIGHTERS.nova) {
        return EB.SECRET_FIGHTERS.nova;
      }
      return EB.ROSTER[slot] || EB.ROSTER[0];
    }

    _renderDojoPreview(ch) {
      if (!this.el.dojoPreviewBody || !EB.DOJO_CONFIGS) return;
      const cfg = EB.DOJO_CONFIGS[ch.id] || EB.DOJO_CONFIGS.water;
      const drillsHtml = cfg.drills
        .map((d) => `<li><span class="dp-name">${d.label}</span><span class="dp-hint">${d.hint}</span></li>`)
        .join("");
      this.el.dojoPreviewBody.innerHTML = `
        <div class="dojo-preview-setup">
          <strong>${ch.name}'s Dojo · ${cfg.subtitle}</strong>
          ${cfg.setupDesc}
        </div>
        <ul class="dojo-preview-drills">${drillsHtml}</ul>
      `;
    }

    _renderDojoChecklist(st) {
      if (!this.el.dojoDrillList || !st) return;
      const ch = this._getDojoFighterBySlot(this.dojoFighterSlot);
      if (this.el.dojoChecklistCard) {
        this.el.dojoChecklistCard.style.borderLeftColor = ch.color;
      }
      if (this.el.dojoCardTitle) {
        this.el.dojoCardTitle.textContent = `${ch.name.toUpperCase()} · DOJO DRILLS`;
      }
      if (this.el.dojoCardSub) {
        this.el.dojoCardSub.textContent = st.subtitle || "";
      }
      if (this.el.dojoProgressPill) {
        this.el.dojoProgressPill.textContent = `${st.doneCount} / ${st.total}`;
        this.el.dojoProgressPill.classList.toggle("mastered", st.doneCount >= st.total);
      }
      this.el.dojoDrillList.innerHTML = st.items
        .map(
          (item) => `
          <li class="dojo-drill-item ${item.done ? "done" : ""}">
            <span class="dojo-check">${item.done ? "✓" : ""}</span>
            <div class="dojo-drill-text">
              <span class="dojo-drill-name">${item.label}</span>
              <span class="dojo-drill-hint">${item.hint}</span>
            </div>
          </li>`
        )
        .join("");
      if (this.el.btnDojoDrills) {
        this.el.btnDojoDrills.classList.toggle("active", st.drillsActive);
        this.el.btnDojoDrills.innerHTML = `${st.drillsActive ? "Drills" : "Passive"} <kbd>T</kbd>`;
      }
      if (this.el.btnDojoHp) {
        this.el.btnDojoHp.classList.toggle("warn", st.lowHpMode);
        this.el.btnDojoHp.innerHTML = `${st.lowHpMode ? "36% HP" : "Low HP"} <kbd>V</kbd>`;
      }
      if (this.el.dojoSwitcher) {
        Array.from(this.el.dojoSwitcher.children).forEach((btn, i) => {
          btn.classList.toggle("active", i === this.dojoFighterSlot);
        });
      }
    }

    _switchDojoFighter(slot) {
      if (this.mode !== "dojo" || !this.dojo) return;
      const prevNova = this.p1Nova;
      this.dojoFighterSlot = Math.max(0, Math.min(8, slot));
      if (this.dojoFighterSlot < 8) {
        this.p1CharIdx = this.dojoFighterSlot;
        this.p1Nova = false;
      } else {
        this.p1CharIdx = 1;
        this.p1Nova = true;
      }
      if (prevNova !== this.p1Nova) this._buildRosterGrids();
      EB.audio.uiConfirm();
      this._startDojoSession(this.dojoFighterSlot);
    }

    _toggleDojoDrills() {
      if (this.mode !== "dojo" || !this.dojo) return;
      const active = this.dojo.toggleDrills();
      EB.audio.uiMove();
      this._renderDojoChecklist(this.dojo.getChecklistState());
      if (this.fighters[1]) {
        this.world.addCallout(
          this.fighters[1].x,
          this.fighters[1].y - 78,
          active ? "DUMMY: ACTIVE DRILLS" : "DUMMY: PASSIVE",
          "#272c36",
          "#fff6de"
        );
      }
    }

    _toggleDojoLowHp() {
      if (this.mode !== "dojo" || !this.dojo || !this.fighters[0]) return;
      this.dojo.toggleLowHp(this.fighters[0], this.world);
      this._prevHudHp[0] = this.fighters[0].hp;
      EB.audio.uiMove();
      this._renderDojoChecklist(this.dojo.getChecklistState());
    }

    _startDojoSession(slotOverride = null) {
      if (!this.dojo) return;
      if (slotOverride != null) {
        this.dojoFighterSlot = slotOverride;
      } else {
        this.dojoFighterSlot = this.p1Nova && this.p1CharIdx === 1 ? 8 : this.p1CharIdx;
      }
      const c1 = this._getDojoFighterBySlot(this.dojoFighterSlot);
      const dojoArena = this.dojo.getArenaForChar(c1);
      const c2 = this.dojo.getDummyConfig(c1.id);

      this.arenaWorld.reset(dojoArena);
      this.arenaWorld.resetStats();
      this.world = this.arenaWorld;
      this.renderer.clearCelebration();

      const f1 = new EB.Fighter(0, c1, dojoArena.spawnP1);
      const f2 = new EB.Fighter(1, c2, dojoArena.spawnP2);
      f1.bendCooldown = 0.2;
      this.fighters = [f1, f2];
      this.dojo.setup(c1, this.world, f1, f2);

      this.roundNum = 1;
      this.wins = [0, 0];
      this.timeScale = 1;
      this.roundPhase = "fight";
      this.phaseTimer = 0;
      this._hudCache = {};
      this._prevHudHp = [f1.hp, f2.hp];
      this._prevLightningCount = 0;
      this._prevLavaStats = 0;
      if (this.el.hudP1Side) this.el.hudP1Side.classList.remove("hud-hit");
      if (this.el.hudP2Side) this.el.hudP2Side.classList.remove("hud-hit");

      // Setup HUD cleanly for Dojo (P1 + Adaptive Sparring Dummy)
      this.el.hudP1Side.style.setProperty("--char-color", c1.color);
      this.el.hudP2Side.style.setProperty("--char-color", c2.color);
      this.el.hudP1Avatar.innerHTML = `<canvas width="96" height="96" aria-hidden="true"></canvas>`;
      this.el.hudP1Avatar.style.background = c1.bg;
      EB.renderPortrait(this.el.hudP1Avatar.querySelector("canvas"), c1);
      this.el.hudP1Name.textContent = c1.name;
      const p1AltIcon = c1.id === "bluefire" ? "lightning" : c1.id === "fire" ? "fire" : "shield";
      this.el.hudP1Alt.innerHTML = `${ico(p1AltIcon)} S: ${c1.altName}`;

      this.el.hudP2Avatar.innerHTML = `<canvas width="96" height="96" aria-hidden="true"></canvas>`;
      this.el.hudP2Avatar.style.background = c2.bg;
      EB.renderPortrait(this.el.hudP2Avatar.querySelector("canvas"), c2);
      this.el.hudP2Name.textContent = c2.name;
      this.el.hudP2Tag.textContent = "DUMMY";
      this.el.hudP2Alt.innerHTML = `${ico("mode-dojo")} Sparring Partner`;

      this.el.controlsP2Group.classList.add("hidden");
      this._updateControlsBar(c1, null);
      this.el.hudP1ChiRow.classList.toggle("hidden", !this.useChi);
      this.el.hudP2ChiRow.classList.toggle("hidden", !this.useChi);

      this._goToScreen("playing");
      this._updateHud();
      this._showBanner(`${c1.name.toUpperCase()} DOJO`, this.dojo.config.subtitle, 1.45);
      EB.audio.roundStart();
    }

    _startMatch() {
      if (this.mode === "adventure") {
        this._startPlatformerCourse();
        return;
      }
      if (this.mode === "dojo") {
        this._startDojoSession(null);
        return;
      }
      this.activeArenaIdx =
        this.arenaIdx === -1 ? this._pickRandomArenaIdx(this.activeArenaIdx) : this.arenaIdx;
      const arena = this._getActiveArena();
      this.arenaWorld.reset(arena);
      this.arenaWorld.resetStats();
      this.world = this.arenaWorld;
      this.renderer.clearCelebration();
      const effectiveAiLevel = this.mode === "sandbox" ? EB.AI_LEVELS[0] : EB.AI_LEVELS[this.aiLevelIdx];
      this.ai.setLevel(effectiveAiLevel);
      this.ai.reset();

      const c1 = this._getFighterConfig(0, this.p1CharIdx);
      const c2 = this._getFighterConfig(1, this.p2CharIdx);
      this.fighters = [
        new EB.Fighter(0, c1, arena.spawnP1),
        new EB.Fighter(1, c2, arena.spawnP2),
      ];

      this.roundNum = 1;
      this.wins = [0, 0];
      this.timeScale = 1;
      this._hudCache = {};
      this._prevHudHp = [this.fighters[0].hp, this.fighters[1].hp];
      this._prevLightningCount = 0;
      this._prevLavaStats = 0;
      if (this.el.hudP1Side) this.el.hudP1Side.classList.remove("hud-hit");
      if (this.el.hudP2Side) this.el.hudP2Side.classList.remove("hud-hit");

      // Setup static HUD elements with live character portraits & elemental accent edges!
      this.el.hudP1Side.style.setProperty("--char-color", c1.color);
      this.el.hudP2Side.style.setProperty("--char-color", c2.color);

      this.el.hudP1Avatar.innerHTML = `<canvas width="96" height="96" aria-hidden="true"></canvas>`;
      this.el.hudP1Avatar.style.background = c1.bg;
      EB.renderPortrait(this.el.hudP1Avatar.querySelector("canvas"), c1);
      this.el.hudP1Name.textContent = c1.name;
      const p1AltIcon = c1.id === "bluefire" ? "lightning" : c1.id === "fire" ? "fire" : "shield";
      this.el.hudP1Alt.innerHTML = `${ico(p1AltIcon)} S: ${c1.altName}`;

      this.el.hudP2Avatar.innerHTML = `<canvas width="96" height="96" aria-hidden="true"></canvas>`;
      this.el.hudP2Avatar.style.background = c2.bg;
      EB.renderPortrait(this.el.hudP2Avatar.querySelector("canvas"), c2);
      this.el.hudP2Name.textContent = c2.name;
      this.el.hudP2Tag.textContent = this._isP2Bot() ? "AI" : "P2";
      const p2AltIcon = c2.id === "bluefire" ? "lightning" : c2.id === "fire" ? "fire" : "shield";
      this.el.hudP2Alt.innerHTML = this._isP2Bot()
        ? `${ico("mode-ai")} ${effectiveAiLevel.label}`
        : `${ico(p2AltIcon)} ↓: ${c2.altName}`;

      this.el.controlsP2Group.classList.toggle("hidden", this._isP2Bot());
      this._updateControlsBar(c1, c2);
      this.el.hudP1ChiRow.classList.toggle("hidden", !this.useChi);
      this.el.hudP2ChiRow.classList.toggle("hidden", !this.useChi);

      this._goToScreen("playing");
      this._startRound(true);
    }

    _startPlatformerCourse() {
      const course = EB.COURSES[this.courseIdx];
      this.world = new EB.PlatformerWorld(course);
      this.renderer.clearCelebration();
      this._hudCache = {};

      const c1 = this._getFighterConfig(0, this.p1CharIdx);
      const c2 = this._getFighterConfig(1, this.p2CharIdx);
      this.fighters = [new EB.Fighter(0, c1, course.spawnP1)];
      if (this.coopPlatformer) {
        this.fighters.push(new EB.Fighter(1, c2, course.spawnP2));
      }
      this.fighters.forEach((f) => {
        f.bendCooldown = 0.15;
        f.waterJetFuel = T.WATER_JET_MAX_FUEL;
      });

      this.timeScale = 1;
      this.roundPhase = "fight";
      this.phaseTimer = 0;

      this.el.platCourseName.textContent = `${course.name} · ${course.difficulty || "Course"}`;
      this.el.platProgressPip.innerHTML = ico(c1.icon);
      const tipByChar = {
        water: [ "water-jet", "Hold W mid-air: Water Jet Flight! Hold S in water to heal · Whip quenches flames" ],
        air: [ "trance", "Sprint for Air Scooter! Hold S on ground to meditate into Sky Trance Glider Flight!" ],
        earth: [ "earth", "Press S for Stone Walls or mid-air Seismic Slam · Kick boulders at crystal switches!" ],
        fire: [ "fire", "Press S for Flame Sweep & Redirect · Hold Space for Flame Whip · Double-jump Flame Jet!" ],
        bluefire: [ "bluefire", "Press S for Storm Lightning · Hold Space for Azure Lance (<45% HP: Unhinged Inferno)!" ],
        boomerang: [ "boomerang", "Hold Space: Ricochet Boomerang · Tap S mid-flight to snap-recall it!" ],
        chi: [ "chi", "Triple-Jump & Wall-Kick Parkour! Hold Space for Circus Vault leaps!" ],
        fan: [ "fan", "3-Hit Fan Dance & Whirlwind Lunge deflect hazard fireballs right back!" ],
        dagger: [ "dagger", "Rapid Stilettos & Concealed Sleeve Dart snipe crystal switches from afar!" ],
      };
      const tip = tipByChar[c1.id] || ["flag", "Reach the Goal Flagpole & collect Spirit Coins!"];
      this.el.platTip.innerHTML = `${ico(tip[0])}<span>${tip[1]}</span>`;
      this.el.controlsP2Group.classList.toggle("hidden", !this.coopPlatformer);
      this._updateControlsBar(c1, this.coopPlatformer ? c2 : null);

      this._goToScreen("playing");
      this._updateHud();
      this._showBanner(course.name.toUpperCase(), course.subtitle, 1.35);
      EB.audio.roundStart();
    }

    _startRound(initial = false) {
      const arena = this._getActiveArena();
      if (!initial) {
        this.world.reset(arena);
        this.fighters[0].resetForRound(arena.spawnP1);
        this.fighters[1].resetForRound(arena.spawnP2);
        this.ai.reset();
      }
      this._prevHudHp = [this.fighters[0].hp, this.fighters[1].hp];
      this._prevLightningCount = 0;
      this.timeScale = 1;

      this._updateHud();

      if (this.mode === "sandbox") {
        this.roundPhase = "fight";
        this.phaseTimer = 0;
        const sub =
          this.arenaIdx === -1
            ? `${arena.name} · Play freely and discover elemental reactions!`
            : "Play freely and discover elemental reactions!";
        this._showBanner("SANDBOX!", sub, 1.35);
      } else {
        this.roundPhase = "intro";
        this.phaseTimer = 1.15;
        const sub = this.arenaIdx === -1 && this.roundNum === 1 ? `${arena.name} · GET READY!` : "GET READY!";
        this._showBanner(`ROUND ${this.roundNum}`, sub, 1.15);
      }
      EB.audio.roundStart();
    }

    _showBanner(title, sub, duration, isHtmlSub = false) {
      this.el.bannerTitle.textContent = title;
      if (isHtmlSub) this.el.bannerSub.innerHTML = sub;
      else this.el.bannerSub.textContent = sub;
      this.el.banner.classList.remove("hidden");
      clearTimeout(this._bannerTimeout);
      if (duration) {
        this._bannerTimeout = setTimeout(() => {
          if (this.screen === "playing" && this.roundPhase === "fight") {
            this.el.banner.classList.add("hidden");
          }
        }, duration * 1000);
      }
    }

    _pauseGame() {
      this.modalIdx = 0;
      if (this.mode === "adventure" && this.world && this.world.course) {
        this.el.pauseSub.textContent = `${this.world.course.name} — Take a breather!`;
      } else if (this.mode === "dojo" && this.fighters[0]) {
        this.el.pauseSub.textContent = `${this.fighters[0].config.name}'s Training Dojo — Press 1–9 live to switch fighters!`;
      } else {
        this.el.pauseSub.textContent = `${this._getActiveArena().name} — Take a breath, fighters!`;
      }
      this._renderModalSelection(this.el.pauseButtons);
      this._goToScreen("paused");
      EB.audio.uiBack();
    }

    _execPauseAction(action) {
      if (action === "resume") {
        this._goToScreen("playing");
      } else if (action === "restart") {
        this._startMatch();
      } else if (action === "guide") {
        this._openGuide();
      } else if (action === "select") {
        this._setupAttractBackground();
        this._openCharacterSelect();
      } else if (action === "title") {
        this._setupAttractBackground();
        this._goToScreen("title");
      }
    }

    _execVictoryAction(action) {
      if (action === "rematch") {
        this._startMatch();
      } else if (action === "nextcourse") {
        this.courseIdx = (this.courseIdx + 1) % EB.COURSES.length;
        this._startMatch();
      } else if (action === "select") {
        this._setupAttractBackground();
        this._openCharacterSelect();
      } else if (action === "title") {
        this._setupAttractBackground();
        this._goToScreen("title");
      }
    }

    _readPlayerInput(sideKey) {
      const map = EB.KEYS[sideKey];
      const anyDown = (codes) => codes.some((c) => this.keysDown.has(c));
      const anyTap = (codes) => codes.some((c) => this.latchedPresses.has(c));
      return {
        left: anyDown(map.left),
        right: anyDown(map.right),
        up: anyDown(map.up),
        down: anyDown(map.down),
        bend: anyDown(map.bend),
        upTap: anyTap(map.up),
        downTap: anyTap(map.down),
        bendTap: anyTap(map.bend),
      };
    }

    _triggerHudRecoil(sideEl) {
      if (!sideEl) return;
      sideEl.classList.remove("hud-hit");
      void sideEl.offsetWidth;
      sideEl.classList.add("hud-hit");
    }

    _stepSimulation(dt) {
      if (this.screen !== "paused") {
        this.renderer.updateEffects(dt);
      }

      if (this.screen === "title" || this.screen === "select") {
        // Gentle idle arena animation behind menus
        this.world.time += dt;
        for (const f of this.fighters) {
          f.animTime += dt;
          f.y = W.FLOOR_Y;
          f._updateScarf(dt, this.world);
        }
        return;
      }

      if (this.screen !== "playing") return;

      const scaledDt = dt * this.timeScale;

      // Dedicated Side-Scrolling Platformer Mode Loop!
      if (this.mode === "adventure" && this.world && this.world.isPlatformer) {
        if (this.roundPhase === "fight") {
          const f1 = this.fighters[0];
          const f2 = this.fighters[1] || null;
          const prevHearts = this.world.hearts;
          const in1 = this._readPlayerInput("p1");
          // In 1P Solo Platformer, allow Arrow keys as convenient P1 mirror too!
          if (!this.coopPlatformer) {
            const p2Mirror = this._readPlayerInput("p2");
            in1.left = in1.left || p2Mirror.left;
            in1.right = in1.right || p2Mirror.right;
            in1.up = in1.up || p2Mirror.up;
            in1.down = in1.down || p2Mirror.down;
            in1.bend = in1.bend || p2Mirror.bend;
            in1.upTap = in1.upTap || p2Mirror.upTap;
            in1.downTap = in1.downTap || p2Mirror.downTap;
            in1.bendTap = in1.bendTap || p2Mirror.bendTap;
          }
          const in2 = f2 ? this._readPlayerInput("p2") : null;
          this.latchedPresses.clear();

          const opts = {
            autoAim: this.autoAim,
            sandbox: false,
            platformer: true,
            allowWaterJet: true,
            useChi: this.useChi,
            fighters: this.fighters,
          };
          f1.update(scaledDt, in1, null, this.world, opts);
          if (f2) f2.update(scaledDt, in2, null, this.world, opts);
          this.world.step(scaledDt, this.fighters);

          if (this.world.hearts < prevHearts && this.renderer.addShake) {
            this.renderer.addShake(4.2);
          }

          if (this.world.completed) {
            this.roundPhase = "ko";
            this.phaseTimer = 1.65;
            this.timeScale = 0.65;
            const stars = this.world.getStars();
            this._isNewCourseRecord = this._saveCourseRecord(this.world.course.id, stars, this.world.elapsed);
            const fin = this.world.finishFighter || f1;
            this.renderer.spawnCelebration(this.world.course.goalX, this.world.course.goalY - 120, fin.config.color);
            const starsHtml = [0, 1, 2].map((s) => ico(s < stars ? "star-full" : "star-empty")).join("");
            this._showBanner(
              "COURSE CLEAR!",
              `${starsHtml} &nbsp; ${this.world.coinsCollected}/${this.world.totalCoins} Spirit Coins`,
              1.65,
              true
            );
          }
          this._updateHud();
          return;
        }
        if (this.roundPhase === "ko") {
          this.latchedPresses.clear();
          this.phaseTimer -= dt;
          this.world.step(scaledDt, this.fighters);
          if (this.phaseTimer <= 0) {
            this.timeScale = 1;
            this._openPlatformerVictoryScreen();
          }
          this._updateHud();
          return;
        }
      }

      if (this.roundPhase === "intro") {
        this.latchedPresses.clear();
        this.phaseTimer -= dt;
        this.world.step(scaledDt, this.fighters);
        for (const f of this.fighters) {
          f.update(scaledDt, { left: false, right: false, up: false, down: false, bend: false }, this.fighters[1 - f.index], this.world, {
            autoAim: this.autoAim,
            sandbox: this.mode === "sandbox",
            useChi: this.useChi,
            fighters: this.fighters,
          });
        }
        if (this.phaseTimer <= 0) {
          this.roundPhase = "fight";
          this._showBanner("CLASH!", "GO!", 0.65);
        }
        this._updateHud();
        return;
      }

      if (this.roundPhase === "fight") {
        const f1 = this.fighters[0];
        const f2 = this.fighters[1];
        const isDojo = this.mode === "dojo" && !!this.dojo;
        const in1 = this._readPlayerInput("p1");
        // In Solo Training Dojo, mirror Arrow keys + Enter onto P1 for relaxed one-player testing!
        if (isDojo) {
          const p2Mirror = this._readPlayerInput("p2");
          in1.left = in1.left || p2Mirror.left;
          in1.right = in1.right || p2Mirror.right;
          in1.up = in1.up || p2Mirror.up;
          in1.down = in1.down || p2Mirror.down;
          in1.bend = in1.bend || p2Mirror.bend;
          in1.upTap = in1.upTap || p2Mirror.upTap;
          in1.downTap = in1.downTap || p2Mirror.downTap;
          in1.bendTap = in1.bendTap || p2Mirror.bendTap;
        }
        const in2 = isDojo
          ? this.dojo.computeDummyInput(scaledDt, f2, f1, this.world)
          : this._isP2Bot()
            ? this.ai.computeInput(scaledDt, f2, f1, this.world, this.mode === "sandbox")
            : this._readPlayerInput("p2");
        this.latchedPresses.clear();

        const opts = {
          autoAim: this.autoAim,
          sandbox: this.mode === "sandbox",
          dojo: isDojo,
          allowWaterJet: this.mode === "sandbox",
          useChi: this.useChi,
          fighters: this.fighters,
        };

        f1.update(scaledDt, in1, f2, this.world, opts);
        f2.update(scaledDt, in2, f1, this.world, opts);

        // Gentle fighter-to-fighter body push apart so they don't overlap awkwardly (clamped inside arena walls)
        const dx = f2.x - f1.x;
        const dy = Math.abs(f2.y - f1.y);
        if (Math.abs(dx) < 44 && dy < 44) {
          const push = (44 - Math.abs(dx)) * 0.5;
          const dir = dx >= 0 ? 1 : -1;
          f1.x = Math.max(W.WALL_LEFT + f1.radius, Math.min(W.WALL_RIGHT - f1.radius, f1.x - dir * push));
          f2.x = Math.max(W.WALL_LEFT + f2.radius, Math.min(W.WALL_RIGHT - f2.radius, f2.x + dir * push));
        }

        if (isDojo && this.dojo.observeBeforeStep) {
          this.dojo.observeBeforeStep(this.world, f1, f2);
        }
        this.world.step(scaledDt, this.fighters);
        if (isDojo) {
          this.dojo.step(scaledDt, this.world, f1, f2);
        }

        // Subtle tactile camera shake on Lightning strikes, Lava creation, & heavy hits!
        if (this.renderer.addShake) {
          const lCount = this.world.lightnings ? this.world.lightnings.length : 0;
          if (lCount > this._prevLightningCount) this.renderer.addShake(3.2);
          this._prevLightningCount = lCount;
          if (this.world.stats.lava > this._prevLavaStats) {
            this.renderer.addShake(3.6);
            this._prevLavaStats = this.world.stats.lava;
          }
        }

        // Check Round KO (disabled in Sandbox & Training Dojo modes)
        if (this.mode !== "sandbox" && this.mode !== "dojo" && (f1.hp <= 0 || f2.hp <= 0)) {
          this.roundPhase = "ko";
          this.phaseTimer = 1.65;
          this.timeScale = 0.42;
          if (this.renderer.addShake) this.renderer.addShake(5.5);
          if (f1.hp <= 0 && f2.hp <= 0) {
            this.renderer.spawnCelebration((f1.x + f2.x) * 0.5, Math.min(f1.y, f2.y) - 45, "#ffd55c");
            EB.audio.roundWin();
            this._showBanner("DOUBLE KO!", `Round ${this.roundNum} ends in a draw — rematch!`, 1.65);
          } else {
            const winner = f1.hp > f2.hp ? 0 : 1;
            this.wins[winner]++;
            const winFighter = this.fighters[winner];
            this.renderer.spawnCelebration(winFighter.x, winFighter.y - 45, winFighter.config.color);
            EB.audio.roundWin();
            const winLabel = winner === 0 ? "PLAYER 1" : this._isP2Bot() ? "AI RIVAL" : "PLAYER 2";
            this._showBanner("ROUND CLEAR!", `${winLabel} (${winFighter.config.name}) takes Round ${this.roundNum}!`, 1.65);
          }
        }

        this._updateHud();
        return;
      }

      if (this.roundPhase === "ko") {
        this.latchedPresses.clear();
        this.phaseTimer -= dt;
        // Keep fighters protected from post-KO hits while visuals drift in slow-mo
        for (const f of this.fighters) {
          f.iFrames = Math.max(f.iFrames, 0.2);
        }
        this.world.step(scaledDt, this.fighters);
        if (this.phaseTimer <= 0) {
          this.timeScale = 1;
          if (this.wins[0] >= T.ROUND_WINS_NEEDED || this.wins[1] >= T.ROUND_WINS_NEEDED) {
            this._openVictoryScreen();
          } else {
            this.roundNum++;
            this._startRound();
          }
        }
        this._updateHud();
      }
    }

    _formatTime(elapsed) {
      const tenths = Math.round(Math.max(0, elapsed) * 10);
      const mins = Math.floor(tenths / 600);
      const secs = ((tenths % 600) / 10).toFixed(1).padStart(4, "0");
      return `${String(mins).padStart(2, "0")}:${secs}`;
    }

    _setHtmlIfChanged(key, el, html) {
      if (!el || this._hudCache[key] === html) return;
      this._hudCache[key] = html;
      el.innerHTML = html;
    }

    _setTextIfChanged(key, el, text) {
      if (!el || this._hudCache[key] === text) return;
      this._hudCache[key] = text;
      el.textContent = text;
    }

    _updateHud() {
      if (this.mode === "adventure" && this.world && this.world.isPlatformer) {
        const w = this.world;
        let heartsHtml = "";
        for (let i = 0; i < w.maxHearts; i++) {
          heartsHtml += ico(i < w.hearts ? "heart-full" : "heart-empty");
        }
        this._setHtmlIfChanged("platHearts", this.el.platHearts, heartsHtml);
        this._setHtmlIfChanged("platCoins", this.el.platCoins, `${ico("coin")}<span>${w.coinsCollected} / ${w.totalCoins}</span>`);
        this._setHtmlIfChanged("platTimer", this.el.platTimer, `${ico("clock")}<span>${this._formatTime(w.elapsed)}</span>`);
        const pct = (w.getProgressPct(this.fighters) * 100).toFixed(1);
        this.el.platProgressFill.style.width = `${pct}%`;
        this.el.platProgressPip.style.left = `${pct}%`;
        return;
      }

      const f1 = this.fighters[0];
      const f2 = this.fighters[1];
      if (!f1 || !f2) return;

      // Trigger HUD hit recoil + subtle impact camera shake on HP drops
      const d1 = this._prevHudHp[0] - f1.hp;
      const d2 = this._prevHudHp[1] - f2.hp;
      if (d1 > 0.5) {
        this._triggerHudRecoil(this.el.hudP1Side);
        if (this.renderer.addShake) this.renderer.addShake(d1 >= 11 ? 4.2 : 2.1);
      }
      if (d2 > 0.5) {
        this._triggerHudRecoil(this.el.hudP2Side);
        if (this.renderer.addShake) this.renderer.addShake(d2 >= 11 ? 4.2 : 2.1);
      }
      this._prevHudHp[0] = f1.hp;
      this._prevHudHp[1] = f2.hp;

      const maxHp1 = f1.maxHp || T.MAX_HP;
      const maxHp2 = f2.maxHp || T.MAX_HP;
      const hp1Pct = Math.max(0, (f1.hp / maxHp1) * 100);
      const hp2Pct = Math.max(0, (f2.hp / maxHp2) * 100);
      this.el.hudP1Hp.style.width = `${hp1Pct}%`;
      this.el.hudP2Hp.style.width = `${hp2Pct}%`;
      this.el.hudP1HpLag.style.width = `${Math.max(hp1Pct, (f1.displayHp / maxHp1) * 100)}%`;
      this.el.hudP2HpLag.style.width = `${Math.max(hp2Pct, (f2.displayHp / maxHp2) * 100)}%`;
      this._setTextIfChanged("hudP1HpNum", this.el.hudP1HpNum, `${Math.ceil(f1.hp)} / ${maxHp1}`);
      this._setTextIfChanged("hudP2HpNum", this.el.hudP2HpNum, `${Math.ceil(f2.hp)} / ${maxHp2}`);
      this.el.hudP1HpTrack.classList.toggle("hp-low", hp1Pct > 0 && hp1Pct <= 25);
      this.el.hudP2HpTrack.classList.toggle("hp-low", hp2Pct > 0 && hp2Pct <= 25);

      const chi1Pct = Math.max(0, Math.min(100, (f1.chi / T.CHI_MAX) * 100));
      const chi2Pct = Math.max(0, Math.min(100, (f2.chi / T.CHI_MAX) * 100));
      this.el.hudP1Chi.style.width = `${chi1Pct}%`;
      this.el.hudP2Chi.style.width = `${chi2Pct}%`;
      this.el.hudP1ChiTrack.classList.toggle("chi-empty", f1.chi < T.CHI_TAP_COST);
      this.el.hudP2ChiTrack.classList.toggle("chi-empty", f2.chi < T.CHI_TAP_COST);
      this.el.hudP1ChiTrack.classList.toggle("chi-flash", f1.chiFlash > 0);
      this.el.hudP2ChiTrack.classList.toggle("chi-flash", f2.chiFlash > 0);

      const starsHtml = (n) => {
        let out = "";
        for (let i = 0; i < T.ROUND_WINS_NEEDED; i++) {
          out += ico(i < n ? "star-full" : "star-empty");
        }
        return out;
      };
      const noStars = this.mode === "sandbox" || this.mode === "dojo";
      this._setHtmlIfChanged("hudP1Stars", this.el.hudP1Stars, noStars ? "" : starsHtml(this.wins[0]));
      this._setHtmlIfChanged("hudP2Stars", this.el.hudP2Stars, noStars ? "" : starsHtml(this.wins[1]));
      this._setTextIfChanged(
        "hudRoundLabel",
        this.el.hudRoundLabel,
        this.mode === "sandbox" ? "SANDBOX" : this.mode === "dojo" ? "DOJO" : `ROUND ${this.roundNum}`
      );

      const fmtBadge = (f) => {
        if (f.limbLockTimer > 0) return { html: `${ico("chi-blocked")} LIMB LOCK`, color: "#a82452" };
        if (f.chiBlockedTimer > 0) return { html: `${ico("chi-blocked")} CHI SEALED`, color: "#c93b6b" };
        if (f.frozenTimer > 0) return { html: `${ico("freeze")} FROZEN`, color: "#1977a8" };
        if (f.rootedTimer > 0) return { html: `${ico("pinned")} CLOAK PINNED`, color: "#8f2740" };
        if (f.pinnedTimer > 0) return { html: `${ico("pinned")} PINNED`, color: "#8f2740" };
        if (f.riposteTimer > 0) return { html: `${ico("fan")} RIPOSTE READY`, color: "#9c7108" };
        if (f.cleaveBuffTimer > 0) return { html: `${ico("boomerang")} CLEAVE READY`, color: "#2b6eb5" };
        if (f.waterHealing) return { html: `${ico("water")} HEALING`, color: "#158ca3" };
        if (f.config.id === "bluefire" && f.hp > 0 && f.hp < f.maxHp * T.NOVA_UNHINGED_RATIO) {
          return { html: `${ico("bluefire")} UNHINGED`, color: "#1463c9" };
        }
        if (f.isSkyTrance && f.isSkyTrance()) return { html: `${ico("trance")} SKY TRANCE`, color: "#158ca3" };
        if (f.meditating) return { html: `${ico("meditate")} MEDITATING`, color: "#3d7e91" };
        if (f.airScooterActive) return { html: `${ico("air")} AIR SCOOTER`, color: "#268274" };
        return { html: "", color: "" };
      };
      const b1 = fmtBadge(f1);
      const b2 = fmtBadge(f2);
      this._setHtmlIfChanged("hudP1Elem", this.el.hudP1Elem, b1.html);
      this._setHtmlIfChanged("hudP2Elem", this.el.hudP2Elem, b2.html);
      if (this._hudCache.hudP1ElemColor !== b1.color) {
        this._hudCache.hudP1ElemColor = b1.color;
        this.el.hudP1Elem.style.color = b1.color;
      }
      if (this._hudCache.hudP2ElemColor !== b2.color) {
        this._hudCache.hudP2ElemColor = b2.color;
        this.el.hudP2Elem.style.color = b2.color;
      }
    }

    _openVictoryScreen() {
      const winner = this.wins[0] >= this.wins[1] ? 0 : 1;
      const wf = this.fighters[winner];
      const who = winner === 0 ? "Player 1 Wins!" : this._isP2Bot() ? "AI Rival Wins!" : "Player 2 Wins!";

      EB.renderPortrait(this.el.victoryPortraitCanvas, wf.config);
      this.el.victoryPortraitRing.style.background = wf.config.bg;
      this.el.victoryIcon.innerHTML = ico(wf.config.icon);
      this.el.victoryStarsRow.classList.add("hidden");
      this.el.victoryTitle.textContent = who;
      this.el.victorySub.textContent = `${wf.config.name} mastered ${this._getActiveArena().name} (${this.wins[0]} – ${this.wins[1]})`;

      const s = this.world.stats;
      const chips = [];
      if (s.steam) chips.push(`${ico("steam")} ${s.steam} Steam`);
      if (s.lava) chips.push(`${ico("lava")} ${s.lava} Lava`);
      if (s.stone) chips.push(`${ico("stone")} ${s.stone} Cooled Stone`);
      if (s.freeze) chips.push(`${ico("freeze")} ${s.freeze} Freeze${s.freeze === 1 ? "" : "s"}`);
      if (s.melt) chips.push(`${ico("melt")} ${s.melt} Melt${s.melt === 1 ? "" : "s"}`);
      if (s.deflect) chips.push(`${ico("deflect")} ${s.deflect} Deflect${s.deflect === 1 ? "" : "s"}`);
      if (!chips.length) chips.push(`${ico("trophy")} Clean Elemental Duel!`);

      this.el.victoryStats.innerHTML = chips.map((c) => `<span class="stat-chip">${c}</span>`).join("");

      this.el.btnVictoryNext.classList.add("hidden");
      this.modalIdx = 0;
      this._renderModalSelection(this._visibleVictoryButtons());
      this._goToScreen("victory");
    }

    _visibleVictoryButtons() {
      return this.el.victoryButtons.filter((b) => !b.classList.contains("hidden"));
    }

    _openPlatformerVictoryScreen() {
      const w = this.world;
      const c = w.course;
      const stars = w.getStars();
      const f1 = this.fighters[0];
      const fin = w.finishFighter || f1;
      const timeStr = this._formatTime(w.elapsed);

      EB.renderPortrait(this.el.victoryPortraitCanvas, fin.config);
      this.el.victoryPortraitRing.style.background = fin.config.bg;
      this.el.victoryIcon.innerHTML = ico("flag");
      this.el.victoryStarsRow.innerHTML = [0, 1, 2]
        .map((s) => ico(s < stars ? "star-full" : "star-empty"))
        .join("");
      this.el.victoryStarsRow.classList.remove("hidden");
      this.el.victoryTitle.textContent = "Course Clear!";
      this.el.victorySub.textContent = `${f1.config.name}${this.fighters[1] ? " & " + this.fighters[1].config.name : ""} conquered ${c.name}!`;

      const chips = [
        `${ico("coin")} ${w.coinsCollected} / ${w.totalCoins} Coins`,
        `${ico("clock")} ${timeStr}`,
        w.falls === 0
          ? `${ico("sparkle")} Flawless Run!`
          : `${ico("heart-full")} ${w.falls} Fall${w.falls === 1 ? "" : "s"}`,
      ];
      if (this._isNewCourseRecord) {
        chips.push(`${ico("trophy")} New Best!`);
      }
      this.el.victoryStats.innerHTML = chips.map((ch) => `<span class="stat-chip">${ch}</span>`).join("");

      this.el.btnVictoryNext.classList.remove("hidden");
      this.modalIdx = 0;
      this._renderModalSelection(this._visibleVictoryButtons());
      this._goToScreen("victory");
    }

    _loop(ts) {
      requestAnimationFrame((next) => this._loop(next));
      const rawDt = Math.min(0.05, Math.max(0, (ts - this.lastFrame) / 1000));
      this.lastFrame = ts;
      this.acc += rawDt;

      while (this.acc >= W.FIXED_DT) {
        this._stepSimulation(W.FIXED_DT);
        this.acc -= W.FIXED_DT;
      }

      try {
        this.renderer.render(this.world, this.fighters, {
          p2IsAI: this._isP2Bot(),
          p2Tag: this.mode === "dojo" ? "DUMMY" : this._isP2Bot() ? "AI" : "P2",
          showAim: this.screen === "playing",
        });
      } catch (_err) {
        // Guard against a transient canvas error killing the animation loop
      }
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    EB.game = new ElementalClashGame();
  });
})();
