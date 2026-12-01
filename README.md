 <div align="center">
  <img src="assets/icon.png" alt="KickFlow Logo" width="84" height="84" />
  <h1>KickFlow</h1>
  <p><strong>A Standalone, Resilient HLS VOD Player Extension for Kick.com</strong></p>
  <p>Zero-Reload Resizing • Automatic Per-VOD Resume • Seamless Network Recovery</p>
</div>

---

## Why KickFlow?

Kick's default VOD player is tightly coupled with its React DOM lifecycle. Resizing the browser window, opening DevTools, or experiencing a temporary network interruption can cause the player to reload or unexpectedly reset playback to `00:00`.

**KickFlow** addresses these issues by replacing the native player with an isolated, standalone **Hls.js** playback engine mounted inside a **Shadow DOM**. This architecture decouples video playback from Kick's UI lifecycle, allowing playback to remain stable even when the surrounding page changes.

## Features

- **Zero-Reload Resizing:** Resize your browser window or switch layouts without interrupting playback or losing your current playback position.
- **Automatic VOD Resume:** Automatically saves your playback position for each VOD and resumes exactly where you left off when you revisit it.
- **Network Drop Protection:** Preserves your playback position during network interruptions and automatically attempts to recover playback when connectivity is restored.
- **Global Preferences:** Remembers your preferred video quality (`1080p`, `720p`, `480p`, `Auto`), volume level, and mute state across all VODs.
- **Modern Shadow DOM UI:**
  - Interactive timeline with buffer visualization and hover-based timestamp preview.
  - Step-based playback speed selector (`0.5x`, `0.75x`, `1x`, `1.5x`, `2x`).
  - Quality selector with a clean settings menu and click-outside-to-close behavior.
- **Instant ON/OFF Toggle:** Switch between KickFlow and Kick's native player at any time using the extension popup.

## Keyboard Shortcuts

| Shortcut | Action |
|:---|:---|
| `Space` / `K` | Play / Pause |
| `←` | Rewind 5 seconds |
| `→` | Forward 5 seconds |
| `M` | Mute / Unmute |
| `F` | Toggle Fullscreen |
| `Esc` | Close Settings Menu |

## Installation & Setup

KickFlow is built using **Chrome Extension Manifest V3** and requires no build tools or compilation.

It can be loaded directly into Chromium-based browsers, including Google Chrome, Brave, Microsoft Edge, and Opera.

### 1. Clone the Repository

```bash
git clone https://github.com/mohammad-majoony/kickflow-extension.git

cd kickflow-extension
```

### 2. Open Extension Management

Navigate to the following address in your browser:

```text
chrome://extensions
```

### 3. Enable Developer Mode

Enable **Developer mode** using the toggle in the top-right corner of the Extensions page.

### 4. Load KickFlow

Click **Load unpacked** and select the cloned `kickflow-extension` project directory.

### 5. Watch a Kick VOD

Open any Kick VOD using the following URL format:

```text
https://kick.com/<channel>/videos/<vod-id>
```

KickFlow will automatically detect the VOD and initialize its custom player.

## Project Structure

```text
kickflow-extension/
│
├── manifest.json           # Chrome Extension Manifest V3 configuration
│
├── assets/
│   └── icon.png            # Extension and player brand icon
│
├── vendor/
│   └── hls.min.js          # Hls.js streaming engine
│
├── popup/
│   ├── popup.html          # Extension popup interface
│   └── popup.js            # ON/OFF toggle and VOD progress viewer
│
└── src/
    ├── constants.js        # Storage keys, SVG icons, and speed presets
    ├── utils.js            # URL normalization, VOD detection, and time formatting
    ├── storage.js          # Per-VOD progress and global preference persistence
    ├── stream-resolver.js  # HLS stream extraction and native player isolation
    ├── player-ui.js        # Shadow DOM custom player and controls
    └── main.js             # Core lifecycle and Hls.js orchestration
```

## License

KickFlow is released under the **MIT License**.