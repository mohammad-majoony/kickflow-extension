window.KickFlow = window.KickFlow || {};

window.KickFlow.StreamResolver = {
  async resolveVodStreamUrl(vodInfo) {
    const resources = performance.getEntriesByType("resource");
    const masterPerf = resources.find((r) => r.name.includes("master.m3u8"));
    if (masterPerf) return masterPerf.name;

    const anyPerfM3u8 = resources.find((r) => r.name.includes(".m3u8"));
    if (anyPerfM3u8) return anyPerfM3u8.name;

    const scripts = Array.from(document.querySelectorAll("script"));
    for (const s of scripts) {
      const text = s.textContent || "";
      if (text.includes(".m3u8")) {
        const match = text.match(/https?:\\?\/\\?\/[^"'\s\\]+\.m3u8[^"'\s\\]*/);
        if (match) {
          return match[0].replace(/\\\//g, "/");
        }
      }
    }

    if (vodInfo?.channel) {
      try {
        const res = await fetch(`https://kick.com/api/v2/channels/${vodInfo.channel}/videos`, {
          headers: { Accept: "application/json" }
        });
        if (res.ok) {
          const videos = await res.json();
          if (Array.isArray(videos)) {
            const found = videos.find(
              (v) =>
                v.uuid === vodInfo.vodUuid ||
                String(v.id) === vodInfo.vodUuid ||
                (v.slug && v.slug.includes(vodInfo.vodUuid))
            );
            if (found?.source && found.source.includes(".m3u8")) {
              return found.source;
            }
          }
        }
      } catch {
        // Silent fallback
      }
    }

    if (vodInfo?.channel) {
      try {
        const res = await fetch(`https://kick.com/api/v2/channels/${vodInfo.channel}`, {
          headers: { Accept: "application/json" }
        });
        if (res.ok) {
          const data = await res.json();
          const list = data?.previous_livestreams || [];
          const found = list.find(
            (v) =>
              v.video?.uuid === vodInfo.vodUuid ||
              v.uuid === vodInfo.vodUuid ||
              String(v.id) === vodInfo.vodUuid
          );
          const source = found?.source || found?.video?.source;
          if (source && source.includes(".m3u8")) {
            return source;
          }
        }
      } catch {
        // Silent fallback
      }
    }

    return null;
  },

  findPlayerContainer(playerHost) {
    const aspectContainers = Array.from(document.querySelectorAll('div[class*="aspect-video"]'));
    for (const el of aspectContainers) {
      const rect = el.getBoundingClientRect();
      if (rect.width >= 300 && rect.height >= 160) {
        return el;
      }
    }

    const nativeVideo = Array.from(document.querySelectorAll("video")).find(
      (v) => !playerHost || !playerHost.contains(v)
    );
    if (nativeVideo && nativeVideo.parentElement) {
      return nativeVideo.parentElement;
    }

    return null;
  },

  silenceNativeKickPlayers(playerHost, playerContainer) {
    const allVideos = Array.from(document.querySelectorAll("video"));
    for (const vid of allVideos) {
      if (playerHost && playerHost.contains(vid)) continue;
      try {
        if (!vid.paused) vid.pause();
        vid.muted = true;
        vid.volume = 0;
        vid.style.display = "none";
      } catch {
        // Ignore locked elements
      }
    }

    if (playerContainer) {
      Array.from(playerContainer.children).forEach((child) => {
        if (child.id !== "kickflow-standalone-host") {
          child.style.display = "none";
        }
      });
    }
  }
};