# Privacy practices — dashboard answers

These answers describe the bundled extension, not a future paid or analytics-enabled version. Recheck them if the extension changes. Machine-readable copies are in `listing.json`.

## Single purpose

Help users time boiled eggs, from a selected cooking preset through an explicitly started two-minute ice bath, with local countdowns and completion alerts.

## Permission justifications

**alarms:** Schedule cooking and ice-bath completion and refresh the remaining-time badge while the popup is closed or the extension service worker is suspended. The absolute deadline is restored after a worker or browser restart.

**storage:** Save the selected preset and current timer state in `chrome.storage.local` on the user's device so closing the popup or restarting Chrome does not reset the timer. This information is not transmitted or synced.

**notifications:** Display local cooking and ice-bath completion notifications, with a Stop alarm button and click-to-open behavior. No promotional notifications are sent.

**offscreen:** Create a Chrome offscreen document with the `AUDIO_PLAYBACK` reason to play the bundled repeating completion bell while the popup is closed. The document closes when the user acknowledges the alarm. No microphone, recording, network audio or remote code is used.

**Host permissions:** None requested; no websites need to be listed.

## Remote code

Select **No, I am not using remote code**. All executable JavaScript, HTML, CSS and the alarm audio are bundled. There are no CDNs, remotely hosted scripts, network requests or dynamic code downloads.

## Data usage

Do not select any user-data collection categories. The extension does not collect or transmit personally identifiable information, health information, financial/payment information, authentication information, personal communications, location, browsing history, user activity or website content. A cooking preset is not health information; only local timer state is saved.

Review and accept the dashboard's required limited-use certifications if they match the wording currently shown: the extension does not sell or transfer user data, use it for unrelated purposes, or use it for creditworthiness/lending. Do not tick an attestation without reading it.

## Privacy policy URL

https://github.com/sumoward/egg-timer-chrome/blob/master/PRIVACY.md

This public page is supplied by this PR. Merge first, then open the URL signed out to confirm that it is reachable.
