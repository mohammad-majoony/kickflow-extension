(() => {
  const { Utils, Storage, StreamResolver, PlayerUI } = window.KickFlow;

  let isEnabled = true;
  let hlsInstance = null;
  let playerUI = null;
  let customVideo = null;
  let playerContainer = null;

  let saveIntervalId = null;
  let uiUpdateIntervalId = null;
  let nativeCleanupIntervalId = null;

  let lastKnownGoodTime = 0;
  let userIntendedPaused = false;
  let currentUrlKey = Utils.getNormalizedUrlKey();
  let activeStreamUrl = null;
  let isBootstrapping = false;

  async function saveSnapshot(force = false) {
    if (!isEnabled || !customVideo || !Utils.isVodPage()) return;
    lastKnownGoodTime = await Storage.saveSnapshot(
      currentUrlKey,
      customVideo,
      lastKnownGoodTime,
      force
    );
  }

  function handleQualityChange(levelIndex, qualityHeight) {
    Storage.saveGlobalPreferences({
      preferredQualityHeight: levelIndex === -1 ? "auto" : qualityHeight
    });

    if (!hlsInstance || !customVideo) return;

    const resumeTime = customVideo.currentTime || lastKnownGoodTime;
    const wasPaused = customVideo.paused;

    hlsInstance.currentLevel = levelIndex;
    hlsInstance.nextLevel = levelIndex;

    if (levelIndex !== -1 && resumeTime > 0) {
      hlsInstance.startLoad(resumeTime);
      if (!wasPaused) {
        customVideo.play().catch(() => {});
      }
    }
  }

  function handleAudioChange(volume, muted) {
    Storage.saveGlobalPreferences({ volume, muted });
  }

  function resolveInitialLevelIndex(levels, preferredQualityHeight) {
    if (!levels || levels.length === 0 || preferredQualityHeight === "auto") {
      return -1;
    }

    const exactIdx = levels.findIndex((lvl) => lvl.height === preferredQualityHeight);
    if (exactIdx !== -1) return exactIdx;

    // Fallback to the closest available resolution if exact height does not exist on this VOD
    let closestIdx = -1;
    let smallestDiff = Infinity;
    levels.forEach((lvl, idx) => {
      if (typeof lvl.height === "number" && typeof preferredQualityHeight === "number") {
        const diff = Math.abs(lvl.height - preferredQualityHeight);
        if (diff < smallestDiff) {
          smallestDiff = diff;
          closestIdx = idx;
        }
      }
    });

    return closestIdx;
  }

  function bindVideoLifecycle(video) {
    video.addEventListener("timeupdate", () => {
      if (video.currentTime > 1.5) {
        lastKnownGoodTime = video.currentTime;
      }
      if (playerUI) playerUI.syncWithVideo();
    });

    video.addEventListener("pause", () => {
      saveSnapshot(true);
      if (playerUI) {
        playerUI.revealControls();
        playerUI.syncWithVideo();
      }
    });

    video.addEventListener("play", () => {
      userIntendedPaused = false;
      if (playerUI) playerUI.syncWithVideo();
    });
  }

  async function loadStream(streamUrl) {
    if (!customVideo || !streamUrl) return;
    if (activeStreamUrl === streamUrl && hlsInstance) return;

    activeStreamUrl = streamUrl;
    StreamResolver.silenceNativeKickPlayers(playerUI?.host, playerContainer);

    const [snapshot, globalPrefs] = await Promise.all([
      Storage.loadSnapshot(currentUrlKey),
      Storage.loadGlobalPreferences()
    ]);

    const startPosition =
      snapshot &&
      snapshot.currentTime > 2 &&
      (!snapshot.duration || snapshot.duration - snapshot.currentTime > 15)
        ? snapshot.currentTime
        : 0;

    if (startPosition > 0) {
      lastKnownGoodTime = startPosition;
    }

    // Apply global audio settings immediately
    if (typeof globalPrefs.volume === "number") {
      customVideo.volume = globalPrefs.volume;
    }
    customVideo.muted = Boolean(globalPrefs.muted);

    if (hlsInstance) {
      hlsInstance.destroy();
      hlsInstance = null;
    }

    if (typeof Hls !== "undefined" && Hls.isSupported()) {
      hlsInstance = new Hls({
        startPosition: startPosition > 0 ? startPosition : -1,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        fragLoadingMaxRetry: 10,
        fragLoadingRetryDelay: 1500,
        manifestLoadingMaxRetry: 10,
        levelLoadingMaxRetry: 10
      });

      hlsInstance.loadSource(streamUrl);
      hlsInstance.attachMedia(customVideo);

      hlsInstance.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        if (snapshot?.playbackRate) {
          customVideo.playbackRate = snapshot.playbackRate;
        }

        const levels = data.levels || [];
        const initialLevel = resolveInitialLevelIndex(levels, globalPrefs.preferredQualityHeight);

        if (initialLevel !== -1) {
          hlsInstance.currentLevel = initialLevel;
          hlsInstance.nextLevel = initialLevel;
        }

        if (playerUI) {
          playerUI.selectedQualityLevel = initialLevel;
          playerUI.renderSpeedStepper();
          playerUI.renderQualityList(levels);
          playerUI.syncWithVideo();
        }

        customVideo.play().catch(() => {});
      });

      hlsInstance.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;

        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          hlsInstance.startLoad(lastKnownGoodTime);
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hlsInstance.recoverMediaError();
        } else {
          setTimeout(() => {
            if (hlsInstance) {
              hlsInstance.loadSource(streamUrl);
              hlsInstance.startLoad(lastKnownGoodTime);
            }
          }, 2000);
        }
      });
    } else if (customVideo.canPlayType("application/vnd.apple.mpegurl")) {
      customVideo.src = streamUrl;
      if (startPosition > 0) {
        customVideo.currentTime = startPosition;
      }
      customVideo.play().catch(() => {});
    }
  }

  async function startEngine() {
    if (!isEnabled || !Utils.isVodPage() || isBootstrapping) return;
    isBootstrapping = true;

    try {
      const vodInfo = Utils.extractVodInfo();
      if (!vodInfo) return;

      const streamUrl = await StreamResolver.resolveVodStreamUrl(vodInfo);
      if (!streamUrl) return;

      const container = StreamResolver.findPlayerContainer(playerUI?.host);
      if (!container) return;

      playerContainer = container;

      if (!playerUI) {
        playerUI = new PlayerUI({
          onUserPlay: () => {
            userIntendedPaused = false;
          },
          onUserPause: () => {
            userIntendedPaused = true;
          },
          onSeek: (targetTime) => {
            lastKnownGoodTime = targetTime;
          },
          onSaveSnapshot: (force) => saveSnapshot(force),
          onQualityChange: (levelIdx, qualityHeight) => handleQualityChange(levelIdx, qualityHeight),
          onAudioChange: (volume, muted) => handleAudioChange(volume, muted),
          getLevels: () => (hlsInstance ? hlsInstance.levels || [] : [])
        });
      }

      const isNewVideo = !customVideo;
      customVideo = playerUI.mount(container);
      if (isNewVideo && customVideo) {
        bindVideoLifecycle(customVideo);
      }

      await loadStream(streamUrl);

      clearInterval(nativeCleanupIntervalId);
      nativeCleanupIntervalId = setInterval(() => {
        StreamResolver.silenceNativeKickPlayers(playerUI?.host, playerContainer);
      }, 750);

      clearInterval(saveIntervalId);
      saveIntervalId = setInterval(() => saveSnapshot(false), 3000);

      clearInterval(uiUpdateIntervalId);
      uiUpdateIntervalId = setInterval(() => {
        if (playerUI) playerUI.syncWithVideo();
      }, 350);
    } finally {
      isBootstrapping = false;
    }
  }

  function stopEngine() {
    clearInterval(nativeCleanupIntervalId);
    clearInterval(saveIntervalId);
    clearInterval(uiUpdateIntervalId);

    if (hlsInstance) {
      hlsInstance.destroy();
      hlsInstance = null;
    }

    if (playerUI) {
      playerUI.destroy();
      playerUI = null;
    }

    customVideo = null;
    activeStreamUrl = null;

    if (playerContainer) {
      Array.from(playerContainer.children).forEach((child) => {
        child.style.display = "";
      });
    }

    document.querySelectorAll("video").forEach((vid) => {
      vid.style.display = "";
      vid.muted = false;
    });
  }

  window.addEventListener("online", () => {
    if (!isEnabled || !customVideo) return;
    if (hlsInstance) {
      hlsInstance.startLoad(lastKnownGoodTime);
    }
    if (!userIntendedPaused) {
      customVideo.play().catch(() => {});
    }
  });

  window.addEventListener("beforeunload", () => {
    saveSnapshot(true);
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "SET_KICKFLOW_ENABLED") {
      isEnabled = Boolean(message.enabled);
      if (isEnabled) {
        startEngine();
      } else {
        saveSnapshot(true);
        stopEngine();
      }
      sendResponse({ ok: true, enabled: isEnabled });
    }
    return true;
  });

  const domObserver = new MutationObserver(() => {
    const newUrlKey = Utils.getNormalizedUrlKey();
    if (newUrlKey !== currentUrlKey) {
      saveSnapshot(true);
      currentUrlKey = newUrlKey;
      lastKnownGoodTime = 0;
      stopEngine();
      if (isEnabled && Utils.isVodPage()) {
        setTimeout(startEngine, 1200);
      }
      return;
    }

    if (isEnabled && Utils.isVodPage()) {
      if (playerUI?.host && !document.contains(playerUI.host)) {
        const newContainer = StreamResolver.findPlayerContainer(playerUI.host);
        if (newContainer) {
          playerContainer = newContainer;
          StreamResolver.silenceNativeKickPlayers(playerUI.host, playerContainer);
          newContainer.appendChild(playerUI.host);
        }
      } else if (!playerUI?.host && !isBootstrapping) {
        startEngine();
      }
    }
  });

  domObserver.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  (async () => {
    isEnabled = await Storage.getEnabledState();
    if (isEnabled && Utils.isVodPage()) {
      setTimeout(startEngine, 1200);
    }
  })();
})();