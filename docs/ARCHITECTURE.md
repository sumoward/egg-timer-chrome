# Architecture — Egg, exactly (Chrome)

`egg-timer-chrome` is a zero-dependency Manifest V3 Chrome extension built with plain JavaScript, HTML, and CSS. Pure state logic lives in `extension/timer.js`, while `extension/background.js` coordinates Chrome alarms, local persistence, notifications, and offscreen audio.

## Runtime & Alarm Flow

```mermaid
flowchart TD
    POPUP["popup.html / popup.js (Controls & Live Countdown)"] -->|Serialized messages| BG["background.js (MV3 Service Worker)"]
    BG --> TIMER["timer.js (Pure Presets & State Transitions)"]
    BG <--> STORE["chrome.storage.local (Absolute Deadline & Ack Flag)"]
    BG --> ALARM["chrome.alarms"]
    ALARM -->|Deadline reached| BG
    BG --> NOTIF["chrome.notifications"]
    BG --> OFF["offscreen.html / offscreen.js (Repeating 3-Note Bell)"]
    BG -.->|Fallback if audio/notif fails| WIN["Focused Timer Window"]
```

## File Layout

| Path | Responsibility |
| --- | --- |
| `extension/manifest.json` | MV3 manifest (`v1.0.2`, Chrome 120+, `alarms`, `storage`, `notifications`, `offscreen`) |
| `extension/timer.js` | Pure cooking presets (6 / 8 / 11 min + 2-min ice bath) and deterministic state transitions |
| `extension/background.js` | Absolute-deadline persistence, serialized actions, badge updates, worker-restart alarm restoration, and notifications |
| `extension/offscreen.html`, `offscreen.js`, `audio/` | MV3 offscreen document looping the bundled bell until acknowledged |
| `extension/popup.html`, `popup.js`, `popup.css` | Accessible UI and live countdown |
| `test/timer.test.js`, `test/background.test.js` | Node `node --test` suites with mocked Chrome APIs |
| `scripts/`, `store/` | Packaging, verification, asset generators, and Chrome Web Store submission kit |
