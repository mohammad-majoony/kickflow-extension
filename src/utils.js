window.KickFlow = window.KickFlow || {};

window.KickFlow.Utils = {
  getNormalizedUrlKey() {
    try {
      const urlObj = new URL(window.location.href);
      return `${urlObj.origin}${urlObj.pathname}`;
    } catch {
      return window.location.href.split("?")[0];
    }
  },

  extractVodInfo() {
    const match = window.location.pathname.match(
      /^\/([^/]+)\/videos\/([a-zA-Z0-9-]+)/,
    );
    if (match) {
      return { channel: match[1], vodUuid: match[2] };
    }
    const fallbackMatch = window.location.pathname.match(
      /\/videos\/([a-zA-Z0-9-]+)/,
    );
    return fallbackMatch ? { channel: null, vodUuid: fallbackMatch[1] } : null;
  },

  isVodPage() {
    return Boolean(this.extractVodInfo());
  },

  formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  },
};
