const SETTINGS_KEY = "kickflow:settings:v1";
const PLAYBACK_PREFIX = "kickflow:playback:v1:";

const powerBtn = document.getElementById("powerBtn");
const vodStatusEl = document.getElementById("vodStatus");
const savedCountEl = document.getElementById("savedCount");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

let isEnabled = true;

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function updatePowerButtonUI() {
  if (isEnabled) {
    powerBtn.textContent = "ON";
    powerBtn.classList.remove("off");
    powerBtn.classList.add("on");
  } else {
    powerBtn.textContent = "OFF";
    powerBtn.classList.remove("on");
    powerBtn.classList.add("off");
  }
}

async function loadState() {
  const allData = await chrome.storage.local.get(null);
  const settings = allData[SETTINGS_KEY] || { enabled: true };
  isEnabled = settings.enabled !== false;
  updatePowerButtonUI();

  const playbackKeys = Object.keys(allData).filter((k) => k.startsWith(PLAYBACK_PREFIX));
  savedCountEl.textContent = `Saved VODs: ${playbackKeys.length}`;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url || !tab.url.includes("kick.com")) {
    vodStatusEl.textContent = "Open a Kick VOD page to track and resume playback.";
    return;
  }

  try {
    const urlObj = new URL(tab.url);
    const normalizedUrl = `${urlObj.origin}${urlObj.pathname}`;
    const record = allData[`${PLAYBACK_PREFIX}${normalizedUrl}`];

    if (record && record.currentTime > 0) {
      vodStatusEl.innerHTML = `
        Saved Position: <span class="highlight">${formatTime(record.currentTime)}</span> / ${formatTime(record.duration)}
      `;
    } else {
      vodStatusEl.textContent = "No saved timestamp for this URL yet.";
    }
  } catch {
    vodStatusEl.textContent = "Ready on Kick.";
  }
}

powerBtn.addEventListener("click", async () => {
  isEnabled = !isEnabled;
  updatePowerButtonUI();

  await chrome.storage.local.set({
    [SETTINGS_KEY]: { enabled: isEnabled }
  });

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id && tab.url?.includes("kick.com")) {
    chrome.tabs.sendMessage(tab.id, {
      type: "SET_KICKFLOW_ENABLED",
      enabled: isEnabled
    }).catch(() => {});
  }
});

clearHistoryBtn.addEventListener("click", async () => {
  const allData = await chrome.storage.local.get(null);
  const keysToRemove = Object.keys(allData).filter((k) => k.startsWith(PLAYBACK_PREFIX));
  if (keysToRemove.length > 0) {
    await chrome.storage.local.remove(keysToRemove);
  }
  loadState();
});

document.addEventListener("DOMContentLoaded", loadState);