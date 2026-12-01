window.KickFlow = window.KickFlow || {};

window.KickFlow.PlayerUI = class PlayerUI {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.host = null;
    this.shadow = null;
    this.video = null;
    this.refs = {};
    this.isSettingsOpen = false;
    this.selectedQualityLevel = -1;
    this.hideControlsTimeout = null;
    this.centerFlashTimeout = null;
    this.outsideClickHandler = null;
  }

  mount(container) {
    if (this.host && document.contains(this.host)) {
      if (!container.contains(this.host)) {
        container.appendChild(this.host);
      }
      return this.video;
    }

    const { LOGO_URL, ICONS } = window.KickFlow.Constants;
    const computedStyle = window.getComputedStyle(container);
    if (computedStyle.position === "static") {
      container.style.position = "relative";
    }

    this.host = document.createElement("div");
    this.host.id = "kickflow-standalone-host";
    this.host.style.cssText = `
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 2147483647;
      background: #000000;
      display: block !important;
      visibility: visible !important;
    `;

    this.shadow = this.host.attachShadow({ mode: "open" });
    this.shadow.innerHTML = `
      <style>
        :host {
          all: initial;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        * {
          box-sizing: border-box;
        }
        .kf-wrapper {
          position: relative;
          width: 100%;
          height: 100%;
          background: #000000;
          overflow: hidden;
          user-select: none;
        }
        video.kf-video {
          width: 100%;
          height: 100%;
          object-fit: contain;
          background: #000000;
          display: block;
        }
        .kf-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          z-index: 2;
        }
        .kf-top-brand {
          position: absolute;
          top: 14px;
          left: 16px;
          display: flex;
          align-items: center;
          gap: 7px;
          background: rgba(11, 14, 15, 0.65);
          backdrop-filter: blur(6px);
          border: 1px solid rgba(255, 255, 255, 0.12);
          padding: 4px 10px 4px 6px;
          border-radius: 999px;
          z-index: 15;
          pointer-events: none;
          transition: opacity 0.22s ease;
        }
        .kf-top-brand.hidden {
          opacity: 0;
        }
        .kf-top-brand img {
          width: 18px;
          height: 18px;
          border-radius: 4px;
          object-fit: cover;
          display: block;
        }
        .kf-top-brand span {
          font-size: 11px;
          font-weight: 700;
          color: #e5e7eb;
          letter-spacing: 0.03em;
        }
        .kf-click-zone {
          flex: 1;
          width: 100%;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }
        .kf-spinner {
          width: 48px;
          height: 48px;
          border: 3.5px solid rgba(255, 255, 255, 0.16);
          border-top-color: #53fc18;
          border-radius: 50%;
          animation: kf-spin 0.75s linear infinite;
          display: none;
        }
        @keyframes kf-spin {
          to { transform: rotate(360deg); }
        }
        .kf-center-flash {
          position: absolute;
          width: 68px;
          height: 68px;
          border-radius: 50%;
          background: rgba(11, 14, 15, 0.76);
          backdrop-filter: blur(6px);
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0;
          transform: scale(0.8);
          pointer-events: none;
        }
        .kf-center-flash svg {
          width: 32px;
          height: 32px;
        }
        .kf-center-flash.animate {
          animation: kf-pop 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes kf-pop {
          0% { opacity: 0; transform: scale(0.75); }
          30% { opacity: 1; transform: scale(1); }
          100% { opacity: 0; transform: scale(1.18); }
        }
        .kf-controls {
          position: relative;
          background: linear-gradient(to top, rgba(0, 0, 0, 0.94) 0%, rgba(0, 0, 0, 0.65) 65%, transparent 100%);
          padding: 28px 18px 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          transition: opacity 0.22s ease;
        }
        .kf-controls.hidden {
          opacity: 0;
          pointer-events: none;
        }
        .kf-progress-container {
          position: relative;
          width: 100%;
          height: 14px;
          display: flex;
          align-items: center;
          cursor: pointer;
        }
        .kf-progress-track {
          position: relative;
          width: 100%;
          height: 4px;
          background: rgba(255, 255, 255, 0.22);
          border-radius: 999px;
          transition: height 0.12s ease;
        }
        .kf-progress-container:hover .kf-progress-track {
          height: 6px;
        }
        .kf-progress-buffer {
          position: absolute;
          top: 0;
          left: 0;
          height: 100%;
          width: 0%;
          background: rgba(255, 255, 255, 0.35);
          border-radius: 999px;
          pointer-events: none;
        }
        .kf-progress-fill {
          position: absolute;
          top: 0;
          left: 0;
          height: 100%;
          width: 0%;
          background: #53fc18;
          border-radius: 999px;
          pointer-events: none;
        }
        .kf-progress-thumb {
          position: absolute;
          top: 50%;
          left: 0%;
          width: 13px;
          height: 13px;
          background: #53fc18;
          border-radius: 50%;
          transform: translate(-50%, -50%) scale(0);
          transition: transform 0.12s ease;
          box-shadow: 0 0 8px rgba(83, 252, 24, 0.85);
          pointer-events: none;
        }
        .kf-progress-container:hover .kf-progress-thumb {
          transform: translate(-50%, -50%) scale(1);
        }
        .kf-hover-tooltip {
          position: absolute;
          bottom: 18px;
          left: 0;
          transform: translateX(-50%);
          background: rgba(11, 14, 15, 0.94);
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          padding: 3px 7px;
          border-radius: 4px;
          border: 1px solid rgba(255, 255, 255, 0.15);
          pointer-events: none;
          display: none;
        }
        .kf-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: #ffffff;
        }
        .kf-left, .kf-right {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .kf-icon-btn {
          background: transparent;
          border: none;
          color: #f3f4f6;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
          transition: background 0.15s ease, color 0.15s ease, transform 0.15s ease;
        }
        .kf-icon-btn svg {
          width: 22px;
          height: 22px;
          transition: transform 0.2s ease;
        }
        .kf-icon-btn:hover {
          background: rgba(255, 255, 255, 0.14);
          color: #53fc18;
        }
        .kf-icon-btn:active {
          transform: scale(0.92);
        }
        .kf-icon-btn.active {
          color: #53fc18;
          background: rgba(83, 252, 24, 0.14);
        }
        .kf-icon-btn.active svg {
          transform: rotate(35deg);
        }
        .kf-play-btn {
          width: 40px;
          height: 40px;
        }
        .kf-play-btn svg {
          width: 26px;
          height: 26px;
        }
        .kf-volume-group {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .kf-volume-slider {
          width: 0;
          opacity: 0;
          overflow: hidden;
          accent-color: #53fc18;
          cursor: pointer;
          transition: width 0.2s ease, opacity 0.2s ease;
          height: 4px;
        }
        .kf-volume-group:hover .kf-volume-slider {
          width: 68px;
          opacity: 1;
          margin-right: 6px;
        }
        .kf-time {
          font-variant-numeric: tabular-nums;
          font-size: 12.5px;
          font-weight: 500;
          color: #e5e7eb;
          margin-left: 6px;
          letter-spacing: 0.02em;
        }
        .kf-time span.sep {
          color: #9ca3af;
          margin: 0 4px;
        }
        .kf-settings-menu {
          position: absolute;
          right: 18px;
          bottom: 64px;
          width: 256px;
          max-height: 340px;
          overflow-y: auto;
          background: rgba(14, 17, 20, 0.96);
          backdrop-filter: blur(14px);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 12px;
          padding: 12px;
          display: none;
          flex-direction: column;
          gap: 12px;
          z-index: 30;
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.8);
        }
        .kf-settings-menu.open {
          display: flex;
        }
        .kf-settings-menu::-webkit-scrollbar {
          width: 5px;
        }
        .kf-settings-menu::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.2);
          border-radius: 999px;
        }
        .kf-menu-section {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .kf-menu-header {
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #9ca3af;
          padding: 0 4px;
        }
        .kf-menu-divider {
          height: 1px;
          background: rgba(255, 255, 255, 0.1);
        }
        .kf-speed-stepper {
          position: relative;
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          padding: 6px 8px 2px;
        }
        .kf-speed-line {
          position: absolute;
          top: 14px;
          left: 18px;
          right: 18px;
          height: 2px;
          background: rgba(255, 255, 255, 0.25);
          z-index: 1;
        }
        .kf-speed-node {
          position: relative;
          z-index: 2;
          background: transparent;
          border: none;
          padding: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          color: #9ca3af;
          transition: color 0.15s ease;
        }
        .kf-speed-dot {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #14171a;
          border: 2px solid rgba(255, 255, 255, 0.45);
          transition: all 0.16s ease;
        }
        .kf-speed-node:hover .kf-speed-dot {
          border-color: #53fc18;
          transform: scale(1.12);
        }
        .kf-speed-node:hover .kf-speed-label {
          color: #ffffff;
        }
        .kf-speed-node.active .kf-speed-dot {
          background: #53fc18;
          border-color: #53fc18;
          box-shadow: 0 0 10px rgba(83, 252, 24, 0.75);
          transform: scale(1.15);
        }
        .kf-speed-label {
          font-size: 11px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .kf-speed-node.active .kf-speed-label {
          color: #53fc18;
          font-weight: 700;
        }
        .kf-quality-list {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .kf-menu-item {
          background: transparent;
          border: none;
          color: #e5e7eb;
          width: 100%;
          padding: 7px 8px;
          border-radius: 6px;
          font-size: 12.5px;
          font-weight: 500;
          display: flex;
          align-items: center;
          justify-content: space-between;
          cursor: pointer;
          text-align: left;
          transition: background 0.12s ease, color 0.12s ease;
        }
        .kf-menu-item:hover {
          background: rgba(255, 255, 255, 0.1);
          color: #ffffff;
        }
        .kf-menu-item.active {
          color: #53fc18;
          font-weight: 700;
          background: rgba(83, 252, 24, 0.1);
        }
        .kf-check {
          width: 16px;
          height: 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          opacity: 0;
        }
        .kf-menu-item.active .kf-check {
          opacity: 1;
        }
      </style>
      <div class="kf-wrapper" id="wrapper">
        <video class="kf-video" id="video" playsinline></video>
        <div class="kf-overlay" id="overlay">
          <div class="kf-top-brand" id="topBrand">
            <img src="${LOGO_URL}" alt="KickFlow" />
            <span>KickFlow</span>
          </div>
          <div class="kf-click-zone" id="clickZone">
            <div class="kf-spinner" id="spinner"></div>
            <div class="kf-center-flash" id="centerFlash"></div>
          </div>
          <div class="kf-settings-menu" id="settingsMenu">
            <div class="kf-menu-section">
              <div class="kf-menu-header">Playback Speed</div>
              <div class="kf-speed-stepper" id="speedStepper">
                <div class="kf-speed-line"></div>
              </div>
            </div>
            <div class="kf-menu-divider"></div>
            <div class="kf-menu-section">
              <div class="kf-menu-header">Quality</div>
              <div class="kf-quality-list" id="qualityList"></div>
            </div>
          </div>
          <div class="kf-controls" id="controls">
            <div class="kf-progress-container" id="progressContainer">
              <div class="kf-hover-tooltip" id="hoverTooltip">00:00</div>
              <div class="kf-progress-track">
                <div class="kf-progress-buffer" id="progressBuffer"></div>
                <div class="kf-progress-fill" id="progressFill"></div>
                <div class="kf-progress-thumb" id="progressThumb"></div>
              </div>
            </div>
            <div class="kf-bar">
              <div class="kf-left">
                <button class="kf-icon-btn kf-play-btn" id="playPauseBtn" title="Play / Pause (Space)">${ICONS.play}</button>
                <button class="kf-icon-btn" id="backBtn" title="Rewind 5s (Left Arrow)">${ICONS.replay5}</button>
                <button class="kf-icon-btn" id="fwdBtn" title="Forward 5s (Right Arrow)">${ICONS.forward5}</button>
                <div class="kf-volume-group">
                  <button class="kf-icon-btn" id="muteBtn" title="Mute / Unmute (M)">${ICONS.volHigh}</button>
                  <input type="range" class="kf-volume-slider" id="volumeSlider" min="0" max="1" step="0.02" value="1" />
                </div>
                <div class="kf-time" id="timeDisplay">00:00 <span class="sep">/</span> 00:00</div>
              </div>
              <div class="kf-right">
                <button class="kf-icon-btn" id="settingsBtn" title="Settings">${ICONS.settings}</button>
                <button class="kf-icon-btn" id="fsBtn" title="Fullscreen (F)">${ICONS.fullscreen}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    container.appendChild(this.host);

    this.video = this.shadow.getElementById("video");
    this.refs = {
      wrapper: this.shadow.getElementById("wrapper"),
      overlay: this.shadow.getElementById("overlay"),
      topBrand: this.shadow.getElementById("topBrand"),
      clickZone: this.shadow.getElementById("clickZone"),
      spinner: this.shadow.getElementById("spinner"),
      centerFlash: this.shadow.getElementById("centerFlash"),
      settingsMenu: this.shadow.getElementById("settingsMenu"),
      speedStepper: this.shadow.getElementById("speedStepper"),
      qualityList: this.shadow.getElementById("qualityList"),
      controls: this.shadow.getElementById("controls"),
      progressContainer: this.shadow.getElementById("progressContainer"),
      hoverTooltip: this.shadow.getElementById("hoverTooltip"),
      progressBuffer: this.shadow.getElementById("progressBuffer"),
      progressFill: this.shadow.getElementById("progressFill"),
      progressThumb: this.shadow.getElementById("progressThumb"),
      playPauseBtn: this.shadow.getElementById("playPauseBtn"),
      backBtn: this.shadow.getElementById("backBtn"),
      fwdBtn: this.shadow.getElementById("fwdBtn"),
      muteBtn: this.shadow.getElementById("muteBtn"),
      volumeSlider: this.shadow.getElementById("volumeSlider"),
      timeDisplay: this.shadow.getElementById("timeDisplay"),
      settingsBtn: this.shadow.getElementById("settingsBtn"),
      fsBtn: this.shadow.getElementById("fsBtn")
    };

    this.renderSpeedStepper();
    this.renderQualityList([]);
    this.bindEvents();

    return this.video;
  }

  renderSpeedStepper() {
    if (!this.refs.speedStepper) return;
    const { SPEED_STEPS } = window.KickFlow.Constants;
    const currentRate = this.video ? this.video.playbackRate : 1;

    this.refs.speedStepper.innerHTML = `<div class="kf-speed-line"></div>`;
    SPEED_STEPS.forEach((step) => {
      const isActive = Math.abs(currentRate - step.value) < 0.01;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `kf-speed-node ${isActive ? "active" : ""}`;
      btn.innerHTML = `
        <span class="kf-speed-dot"></span>
        <span class="kf-speed-label">${step.label}</span>
      `;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.video) {
          this.video.playbackRate = step.value;
          this.callbacks.onSaveSnapshot(true);
        }
        this.renderSpeedStepper();
      });
      this.refs.speedStepper.appendChild(btn);
    });
  }

  renderQualityList(levels = []) {
    if (!this.refs.qualityList) return;
    const { ICONS } = window.KickFlow.Constants;

    const qualityItems = [{ label: "Auto", value: -1, height: "auto" }];
    levels.forEach((lvl, idx) => {
      qualityItems.push({
        label: lvl.height ? `${lvl.height}p` : `Level ${idx}`,
        value: idx,
        height: lvl.height || idx
      });
    });

    this.refs.qualityList.innerHTML = "";
    qualityItems.forEach((item) => {
      const isActive = this.selectedQualityLevel === item.value;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `kf-menu-item ${isActive ? "active" : ""}`;
      btn.innerHTML = `
        <span>${item.label}</span>
        <span class="kf-check">${ICONS.check}</span>
      `;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.selectedQualityLevel === item.value) return;
        this.selectedQualityLevel = item.value;
        this.renderQualityList(levels);
        this.callbacks.onQualityChange(item.value, item.height);
      });
      this.refs.qualityList.appendChild(btn);
    });
  }

  toggleSettingsMenu(forceState) {
    this.isSettingsOpen = typeof forceState === "boolean" ? forceState : !this.isSettingsOpen;
    if (!this.refs.settingsMenu || !this.refs.settingsBtn) return;

    if (this.isSettingsOpen) {
      this.renderSpeedStepper();
      this.renderQualityList(this.callbacks.getLevels());
      this.refs.settingsMenu.classList.add("open");
      this.refs.settingsBtn.classList.add("active");
    } else {
      this.refs.settingsMenu.classList.remove("open");
      this.refs.settingsBtn.classList.remove("active");
    }
  }

  revealControls() {
    if (this.refs.controls) this.refs.controls.classList.remove("hidden");
    if (this.refs.topBrand) this.refs.topBrand.classList.remove("hidden");

    clearTimeout(this.hideControlsTimeout);
    this.hideControlsTimeout = setTimeout(() => {
      if (this.video && !this.video.paused && !this.isSettingsOpen) {
        if (this.refs.controls) this.refs.controls.classList.add("hidden");
        if (this.refs.topBrand) this.refs.topBrand.classList.add("hidden");
      }
    }, 2800);
  }

  flashCenterIcon(svgMarkup) {
    if (!this.refs.centerFlash) return;
    this.refs.centerFlash.innerHTML = svgMarkup;
    this.refs.centerFlash.classList.remove("animate");
    void this.refs.centerFlash.offsetWidth;
    this.refs.centerFlash.classList.add("animate");

    clearTimeout(this.centerFlashTimeout);
    this.centerFlashTimeout = setTimeout(() => {
      if (this.refs.centerFlash) {
        this.refs.centerFlash.classList.remove("animate");
      }
    }, 550);
  }

  bindEvents() {
    const { ICONS } = window.KickFlow.Constants;
    const { formatTime } = window.KickFlow.Utils;

    this.refs.overlay.addEventListener("mousemove", () => this.revealControls());
    this.refs.overlay.addEventListener("mouseenter", () => this.revealControls());
    this.refs.overlay.addEventListener("mouseleave", () => {
      if (this.video && !this.video.paused && !this.isSettingsOpen) {
        if (this.refs.controls) this.refs.controls.classList.add("hidden");
        if (this.refs.topBrand) this.refs.topBrand.classList.add("hidden");
      }
    });

    this.outsideClickHandler = (e) => {
      if (!this.isSettingsOpen) return;
      const path = e.composedPath ? e.composedPath() : [];
      const clickedInsideMenu = path.includes(this.refs.settingsMenu);
      const clickedSettingsBtn = path.includes(this.refs.settingsBtn);
      if (!clickedInsideMenu && !clickedSettingsBtn) {
        this.toggleSettingsMenu(false);
      }
    };
    document.addEventListener("pointerdown", this.outsideClickHandler, true);

    const togglePlay = (e) => {
      if (e) e.stopPropagation();
      if (this.isSettingsOpen) {
        this.toggleSettingsMenu(false);
        return;
      }
      if (!this.video) return;

      if (this.video.paused) {
        this.callbacks.onUserPlay();
        this.video.play().catch(() => {});
        this.flashCenterIcon(ICONS.play);
      } else {
        this.callbacks.onUserPause();
        this.video.pause();
        this.callbacks.onSaveSnapshot(true);
        this.flashCenterIcon(ICONS.pause);
      }
      this.syncWithVideo();
      this.revealControls();
    };

    const seekBy = (delta) => {
      if (!this.video) return;
      const target = Math.min(Math.max(0, this.video.currentTime + delta), this.video.duration || Infinity);
      this.video.currentTime = target;
      this.callbacks.onSeek(target);
      this.flashCenterIcon(delta < 0 ? ICONS.replay5 : ICONS.forward5);
      this.syncWithVideo();
      this.revealControls();
    };

    const toggleFullscreen = () => {
      if (!this.refs.wrapper) return;
      if (!document.fullscreenElement) {
        this.refs.wrapper.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    };

    this.refs.clickZone.addEventListener("click", togglePlay);
    this.refs.playPauseBtn.addEventListener("click", togglePlay);

    this.refs.clickZone.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      toggleFullscreen();
    });

    this.refs.backBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      seekBy(-5);
    });

    this.refs.fwdBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      seekBy(5);
    });

    this.refs.settingsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggleSettingsMenu();
      this.revealControls();
    });

    this.refs.settingsMenu.addEventListener("click", (e) => {
      e.stopPropagation();
    });

    let isScrubbing = false;
    const getSeekRatio = (clientX) => {
      const rect = this.refs.progressContainer.getBoundingClientRect();
      return Math.min(Math.max(0, (clientX - rect.left) / rect.width), 1);
    };

    this.refs.progressContainer.addEventListener("mousemove", (e) => {
      if (!this.video) return;
      const ratio = getSeekRatio(e.clientX);
      const dur = Number.isFinite(this.video.duration) ? this.video.duration : 0;
      this.refs.hoverTooltip.style.display = "block";
      this.refs.hoverTooltip.style.left = `${ratio * 100}%`;
      this.refs.hoverTooltip.textContent = formatTime(ratio * dur);

      if (isScrubbing && dur > 0) {
        const target = ratio * dur;
        this.video.currentTime = target;
        this.callbacks.onSeek(target);
        this.syncWithVideo();
      }
    });

    this.refs.progressContainer.addEventListener("mouseleave", () => {
      this.refs.hoverTooltip.style.display = "none";
    });

    this.refs.progressContainer.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      if (!this.video) return;
      if (this.isSettingsOpen) {
        this.toggleSettingsMenu(false);
      }
      isScrubbing = true;
      const ratio = getSeekRatio(e.clientX);
      if (Number.isFinite(this.video.duration) && this.video.duration > 0) {
        const target = ratio * this.video.duration;
        this.video.currentTime = target;
        this.callbacks.onSeek(target);
        this.syncWithVideo();
      }
    });

    window.addEventListener("mouseup", () => {
      if (isScrubbing) {
        isScrubbing = false;
        this.callbacks.onSaveSnapshot(true);
      }
    });

    this.refs.muteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!this.video) return;
      this.video.muted = !this.video.muted;
      this.callbacks.onAudioChange(this.video.volume, this.video.muted);
      this.syncWithVideo();
    });

    this.refs.volumeSlider.addEventListener("input", (e) => {
      e.stopPropagation();
      if (!this.video) return;
      this.video.volume = Number(e.target.value);
      this.video.muted = this.video.volume === 0;
      this.callbacks.onAudioChange(this.video.volume, this.video.muted);
      this.syncWithVideo();
    });

    this.refs.fsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFullscreen();
    });

    document.addEventListener("keydown", (e) => {
      if (!this.host || !this.video) return;
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || document.activeElement?.isContentEditable) {
        return;
      }

      if (e.key === "Escape" && this.isSettingsOpen) {
        this.toggleSettingsMenu(false);
        return;
      }

      if (e.code === "Space" || e.key.toLowerCase() === "k") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        seekBy(-5);
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        seekBy(5);
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        this.video.muted = !this.video.muted;
        this.callbacks.onAudioChange(this.video.volume, this.video.muted);
        this.syncWithVideo();
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggleFullscreen();
      }
    });
  }

  syncWithVideo() {
    if (!this.video || !this.refs.playPauseBtn) return;
    const { ICONS } = window.KickFlow.Constants;
    const { formatTime } = window.KickFlow.Utils;

    this.refs.playPauseBtn.innerHTML = this.video.paused ? ICONS.play : ICONS.pause;

    if (this.video.muted || this.video.volume === 0) {
      this.refs.muteBtn.innerHTML = ICONS.volMute;
    } else if (this.video.volume < 0.5) {
      this.refs.muteBtn.innerHTML = ICONS.volLow;
    } else {
      this.refs.muteBtn.innerHTML = ICONS.volHigh;
    }

    this.refs.fsBtn.innerHTML = document.fullscreenElement ? ICONS.fullscreenExit : ICONS.fullscreen;
    this.refs.volumeSlider.value = this.video.muted ? 0 : this.video.volume;

    const cur = this.video.currentTime || 0;
    const dur = Number.isFinite(this.video.duration) ? this.video.duration : 0;
    this.refs.timeDisplay.innerHTML = `${formatTime(cur)} <span class="sep">/</span> ${formatTime(dur)}`;

    if (dur > 0) {
      const pct = Math.min(100, Math.max(0, (cur / dur) * 100));
      this.refs.progressFill.style.width = `${pct}%`;
      this.refs.progressThumb.style.left = `${pct}%`;

      if (this.video.buffered && this.video.buffered.length > 0) {
        const bufferedEnd = this.video.buffered.end(this.video.buffered.length - 1);
        const bufPct = Math.min(100, Math.max(0, (bufferedEnd / dur) * 100));
        this.refs.progressBuffer.style.width = `${bufPct}%`;
      }
    }

    if (this.refs.spinner) {
      this.refs.spinner.style.display = this.video.readyState < 3 && !this.video.paused ? "block" : "none";
    }
  }

  destroy() {
    if (this.outsideClickHandler) {
      document.removeEventListener("pointerdown", this.outsideClickHandler, true);
      this.outsideClickHandler = null;
    }
    if (this.host) {
      this.host.remove();
      this.host = null;
      this.shadow = null;
      this.video = null;
    }
    this.isSettingsOpen = false;
  }
};