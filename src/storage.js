window.KickFlow = window.KickFlow || {};

window.KickFlow.Storage = {
  async getEnabledState() {
    const { SETTINGS_KEY } = window.KickFlow.Constants;
    try {
      const data = await chrome.storage.local.get(SETTINGS_KEY);
      const settings = data[SETTINGS_KEY] || { enabled: true };
      return settings.enabled !== false;
    } catch {
      return true;
    }
  },

  async loadGlobalPreferences() {
    const { GLOBAL_PREFS_KEY } = window.KickFlow.Constants;
    const defaults = {
      preferredQualityHeight: "auto",
      volume: 1,
      muted: false,
    };
    try {
      const data = await chrome.storage.local.get(GLOBAL_PREFS_KEY);
      return { ...defaults, ...(data[GLOBAL_PREFS_KEY] || {}) };
    } catch {
      return defaults;
    }
  },

  async saveGlobalPreferences(partialPrefs) {
    const { GLOBAL_PREFS_KEY } = window.KickFlow.Constants;
    try {
      const current = await this.loadGlobalPreferences();
      const updated = { ...current, ...partialPrefs };
      await chrome.storage.local.set({ [GLOBAL_PREFS_KEY]: updated });
    } catch {
      // Ignore storage errors
    }
  },

  async saveSnapshot(urlKey, video, lastKnownGoodTime, force = false) {
    if (!video) return lastKnownGoodTime;

    const currentTime = video.currentTime;
    const duration = video.duration;

    if (!force && currentTime < 2 && lastKnownGoodTime > 5) {
      return lastKnownGoodTime;
    }

    const updatedGoodTime = currentTime > 1.5 ? currentTime : lastKnownGoodTime;
    const { PLAYBACK_PREFIX } = window.KickFlow.Constants;
    const storageKey = `${PLAYBACK_PREFIX}${urlKey}`;

    const payload = {
      url: urlKey,
      currentTime,
      duration: Number.isFinite(duration) ? duration : 0,
      playbackRate: video.playbackRate,
      updatedAt: Date.now(),
    };

    try {
      await chrome.storage.local.set({ [storageKey]: payload });
    } catch {
      // Ignore storage errors
    }

    return updatedGoodTime;
  },

  async loadSnapshot(urlKey) {
    const { PLAYBACK_PREFIX } = window.KickFlow.Constants;
    const storageKey = `${PLAYBACK_PREFIX}${urlKey}`;
    try {
      const result = await chrome.storage.local.get(storageKey);
      return result[storageKey] || null;
    } catch {
      return null;
    }
  },
};
