# Changelog

All notable changes to **Egg, exactly (Chrome)** are documented in this file.

## [Unreleased]

### Added
- Project documentation: `docs/ARCHITECTURE.md` (with Mermaid runtime diagram), `CHANGELOG.md`, and a 5-page [GitHub Wiki](https://github.com/sumoward/egg-timer-chrome/wiki).
- Repository discovery topics (`chrome-extension`, `javascript`, `manifest-v3`, `productivity`, `timer`).

## [1.0.2]

### Added
- Zero-dependency Manifest V3 Chrome extension with Soft (6m), Medium (8m), Hard (11m), and 2-minute ice-bath presets.
- Absolute-deadline persistence in `chrome.storage.local` with sleep/restart recovery.
- Repeating three-note bell played via MV3 Offscreen Document plus persistent desktop notifications and focused-window fallback.
- Automated Node test suite, store packaging scripts, and GitHub Actions CI (`Check extension`).
