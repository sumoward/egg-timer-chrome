# Egg, exactly

[![Check extension](https://github.com/sumoward/egg-timer-chrome/actions/workflows/check.yml/badge.svg)](https://github.com/sumoward/egg-timer-chrome/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-1f7a4c.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285f4.svg)](extension/manifest.json)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-1f7a4c.svg)](package.json)
[![Wiki](https://img.shields.io/badge/Docs-Wiki-2b6777.svg)](https://github.com/sumoward/egg-timer-chrome/wiki)
[![Learning Lab](https://img.shields.io/badge/Lab-sumoward.github.io-1f7a4c.svg)](https://sumoward.github.io)

A little Chrome extension for a better breakfast. Pick **soft**, **medium** or **hard**, lower your eggs into boiling water, and start the timer.

**Day 1 of the egg timer collection.** Built with plain JavaScript, HTML and CSS: no framework, build step, remote assets, account or tracking.

| Choose your egg | Live countdown | 2-min ice bath |
| --- | --- | --- |
| <img src="store/captures/01-ready.png" alt="Choose soft, medium, or hard preset" width="240" /> | <img src="store/captures/02-cooking.png" alt="Cooking countdown in progress" width="240" /> | <img src="store/captures/03-ice-bath.png" alt="2-minute ice bath countdown" width="240" /> |

## Try it in Chrome

1. Download the latest `egg-timer-chrome-v*.zip` from [GitHub Releases](https://github.com/sumoward/egg-timer-chrome/releases) (or **Code → Download ZIP**) and extract it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted `egg-timer-chrome` folder (or the **extension** folder if you downloaded the repository source ZIP).
4. Pin **Egg, exactly** from Chrome's extensions menu. Click the egg icon to cook.

See [INSTALL.md](INSTALL.md) for details. No installation commands or Chrome Web Store account are needed. Chrome 120 or newer is required. This is an unpacked developer extension, not a Web Store release.

## Chrome Web Store publishing

The [publisher kit](store/README.md) contains copy-ready listing text, screenshots, permission/privacy answers and submission steps. Run `npm run package:store` to build a store-upload ZIP with the manifest at its root and a separate kit for the publisher. **Do not upload the unpacked-install ZIP above to the store.** The public [privacy policy](https://sumoward.github.io/egg-timer-privacy.html) (also [PRIVACY.md](PRIVACY.md)) describes local storage and the absence of data collection. Use that URL in the Chrome Web Store dashboard and tick "I do not collect any user data". Publication still requires the owner's developer account, registration and Google review; no store listing is live yet.

## Consistent cooking times

| Style | Time | Seconds | Texture |
| --- | --- | --- | --- |
| Soft | 6 minutes | 360 | Runny & golden |
| Medium | 8 minutes | 480 | A jammy centre |
| Hard | 11 minutes | 660 | Firm all the way |

These starting points assume **large, fridge-cold eggs lowered into already-boiling water**. Keep a gentle boil, start the timer when the eggs go in, then transfer to ice water for 2 minutes to stop cooking. Egg size, temperature, altitude and personal preference affect results. Start the separate 120-second ice-bath timer after transferring the eggs. Future apps in the collection should use these same presets and assumptions.

## What it does

- Select a preset, start, pause/resume, or reset. Reset before changing a running preset.
- Close and reopen the popup without losing your countdown. The toolbar badge shows remaining minutes (`<1` in the last minute), a pause mark, or a red `!` while the alarm rings.
- Hear a repeating three-note bell and get a persistent desktop notification at the end of each phase. Click **Stop alarm** in the popup or notification, dismiss the notification, or click it to open the timer and stop the bell. The finished state stays visible; after cooking you can start the ice bath, and after cooling you can choose **Cook another**.
- If audio playback or notification delivery fails, a focused timer window provides a visible fallback.
- After cooking, move the eggs into ice water and choose **Start 2-min ice bath**. This starts a separate persisted 120-second countdown (not an automatic step); its own bell and notification tell you when cooling is done. Starting it also stops the cooking alarm.
- Recover the stored deadline after a browser restart or a sleeping computer wakes.

**Keep Chrome running while cooking, your device awake, and your speakers audible.** Chrome alarms cannot wake a sleeping computer or alert while Chrome is fully closed; alerts arrive when Chrome next runs. Chrome may delay background alarms, and OS notification settings / Do Not Disturb can suppress desktop alerts or override notification persistence. A bundled bell repeats until acknowledged, independently of OS notification sounds; muted system output will still silence it. Reopening the popup always checks the deadline. Opening the popup alone does not silence the bell: choose **Stop alarm**.

If Chrome was closed or asleep through the deadline, the late notification says **Ready since** the original finish time, not the time Chrome reopened. It cannot undo extra cooking time: keep Chrome running for an on-time alert.

## Code & development

The `extension/` directory **is the complete app**. Load it directly; no bundling needed.

```sh
# Development checks: Node.js 20+; no npm install needed
npm test
npm run check

# Optional: make dist/egg-timer-chrome.zip (Python 3)
npm run package
```

| File | Responsibility |
| --- | --- |
| `extension/timer.js` | Shared presets and pure timer state transitions |
| `extension/background.js` | Persisted deadline, serialized actions, Chrome alarms and notifications |
| `extension/popup.js` | Accessible popup controls and live countdown |
| `extension/popup.css` | Cream, terracotta and golden-yolk visual design |
| `test/` | Timer edge cases and background lifecycle tests with a fake Chrome API |

The background worker owns state in `chrome.storage.local`. An absolute deadline avoids drift when the popup closes or the worker is suspended. Every worker start restores missing alarms; completion is saved before sending a notification to avoid repeats. A persisted acknowledgment flag keeps the bell active across worker restarts until dismissed, with playback in a Manifest V3 offscreen document. Screen readers receive time updates at minute boundaries and in the final ten seconds, not a continuous per-second announcement. Pausing pauses the timer, **not the cooking**. The popup says so.

`npm test` runs deterministic logic / mocked API tests, not a real Chrome UI test. For a manual check, load the extension, exercise all presets, start a timer, close/reopen the popup, pause/resume, and let a full preset finish with desktop notifications enabled. Confirm `00:00`, the completion badge, and one notification. A sleeping computer should recover its deadline on waking, not restart from the preset.

CI runs the same checks and uploads the ready-to-load ZIP as a workflow artifact. Icons and the bell are original: regenerate them with `python3 scripts/generate_icons.py` and `python3 scripts/generate_alarm.py` (standard library only).

## Privacy & permissions

All data stays on your device. No host permissions, browsing history, analytics or network calls. The optional Buy Me a Coffee link opens a normal browser tab only when clicked.

- `storage`: remember your selection and timer across popup / worker / browser restarts.
- `alarms`: finish the timer while the popup is closed.
- `notifications`: tell you when your eggs are ready.
- `offscreen`: play the alarm bell while the popup is closed; closed again when acknowledged.

## Documentation

- **[GitHub Wiki](https://github.com/sumoward/egg-timer-chrome/wiki)** — Setup, architecture, cooking presets, and FAQ
- **[Architecture](docs/ARCHITECTURE.md)** — MV3 service worker & offscreen audio diagram
- **[Install Guide](INSTALL.md)** — Detailed unpacked Chrome installation steps
- **[Privacy Policy](PRIVACY.md)** — Local storage and permissions summary
- **[Changelog](CHANGELOG.md)** — Version history and documentation updates

## Support

If this timer made your breakfast better, you can [buy me a coffee](https://buymeacoffee.com/sumoward). The popup has the same link; it opens in a new tab only when you click it.

MIT licensed. This project is independent and is not affiliated with Google.
