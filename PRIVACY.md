# Egg, exactly — Privacy policy

This policy covers **Egg, exactly — Egg Timer**, the Chrome extension maintained by [sumoward](https://github.com/sumoward).

## What the extension stores

The extension saves your selected egg preset and timer state (cooking or cooling phase, remaining time, finish deadline, and alarm acknowledgment) in Chrome's **local extension storage** on your device. This lets the timer continue when its popup closes or its background worker restarts. It does not use Chrome's sync storage.

## Collection, sharing and use

The extension does **not collect or transmit personal data** to the developer or any third party. It contains no analytics, advertising, tracking, accounts, payment processing, or network requests. It does not read websites, browsing history, or page content. It does not sell or share user data.

Saved timer information is used only to provide the timer and completion alerts. The alarm sound and all code and images are bundled in the extension; no remote code or media is downloaded by it. The popup's optional "Buy me a coffee" link opens buymeacoffee.com in a new browser tab only when you click it; the extension sends nothing to that site.

## Permissions

- **Storage:** remember the preset and timer state locally.
- **Alarms:** schedule completion and update the countdown badge while the popup is closed.
- **Notifications:** show cooking and ice-bath completion messages, with controls to stop the alarm or open the timer.
- **Offscreen:** play the bundled repeating bell while the popup is closed. The offscreen document closes when the alarm is acknowledged. It does not record audio or access a microphone.

No website-access permissions are requested.

## Retention and deletion

Timer information remains locally until it is replaced by another timer or the extension is removed. Reset replaces the current countdown with a fresh timer; it does not uninstall the extension. Removing **Egg, exactly** through `chrome://extensions` removes its local extension storage. The developer has no server-side copy to delete.

## Questions and changes

Contact the maintainer through the [project's issue tracker](https://github.com/sumoward/egg-timer-chrome/issues). Please do not include private information in a public issue. Material changes to this policy will be reflected here and, where needed, in the extension's Web Store disclosures before a release.
