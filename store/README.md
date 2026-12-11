# Publish Egg, exactly in the Chrome Web Store

This kit prepares the files and copy; it does not create an account, pay Google's fee, submit the item, or guarantee Google's review outcome. Start with a **free** release: no payment system is included.

## 1. Register your developer account

Open **https://chrome.google.com/webstore/devconsole** while signed in to the Google account you want to own the extension. If you are not registered, accept the developer agreement and pay the **one-time registration fee shown by Google**. Choose the account carefully: Google says the developer account's email identity cannot simply be changed later.

Finish any email verification, account security, publisher identity, address or trader/non-trader declarations the dashboard requests. Those are personal/account-specific and must be answered by you; no private identity information belongs in this repo or the upload ZIP. Do not create a second developer account if you already have one.

## 2. Choose the correct ZIP

Extract `egg-timer-chrome-publishing-kit-<version>.zip`. Inside it:

- **Upload `egg-timer-chrome-web-store-<version>.zip`** through **New item → Choose file**. Its `manifest.json` is directly at the archive root.
- **Do not upload the publishing kit**, GitHub's source ZIP, or the older `egg-timer-chrome.zip` unpacked-install bundle: those are different archive layouts.
- The store upload contains only the complete extension and its MIT license. Listing text, screenshots, this guide and policy notes remain outside that upload.

## 3. Fill the Store listing tab

Copy the name, short description and detailed description from `LISTING.md`. Choose English and the closest utility/timer category in the current dashboard.

| Image field | File | Dimensions |
|---|---|---|
| Store icon | `assets/icon-128.png` | 128 × 128, PNG with transparency |
| Screenshot 1 | `assets/01-choose-your-egg.png` | 1280 × 800, RGB PNG |
| Screenshot 2 | `assets/02-cooking-countdown.png` | 1280 × 800, RGB PNG |
| Screenshot 3 | `assets/03-ice-bath.png` | 1280 × 800, RGB PNG |
| Small promotional tile, if requested | `assets/promo-small.png` | 440 × 280, RGB PNG |

Only an icon and at least one screenshot are mandatory according to Google's image guide. Three genuine app captures are supplied, with no ratings, prices, testimonials or invented UI. Promotional artwork has no Google endorsement. A marquee image is optional and is not included.

Use the homepage and support links in `LISTING.md`. Leave any demo-video field empty; no public video URL has been prepared.

## 4. Fill Privacy practices

Copy the single-purpose statement, each of the four permission explanations, remote-code answer, data-use answers and privacy URL from `PRIVACY-ANSWERS.md`. The extension makes no network requests and uses only local timer storage.

**The privacy-policy PR must be merged before submission.** Open https://github.com/sumoward/egg-timer-chrome/blob/master/PRIVACY.md while signed out to verify the policy is public. Do not paste a private PR link as the privacy policy.

## 5. Distribution and review

Choose **Public** if you want anyone to find/install it, and choose the countries/regions you want to serve. Complete any account-specific distribution or legal fields honestly. No login or reviewer credentials are required.

Optional reviewer notes (copy if a notes/test-instructions field is offered):

> No account or website access is required. Pin the extension and open it. Soft/Medium/Hard are 6/8/11 minutes for large fridge-cold eggs lowered into boiling water. Start a cooking timer and close the popup; it retains its deadline. At completion the bundled bell repeats and a notification offers Stop alarm. Move eggs to ice water, then select Start 2-min ice bath for a separate 120-second phase and second alert. Keep Chrome running, the device awake and sound enabled. Muted output/OS notification settings affect alerts. The offscreen permission is used only for the bundled AUDIO_PLAYBACK alarm document.

Resolve any dashboard validation errors, then choose **Submit for review**. If you prefer to inspect the approved listing before it goes live, select deferred/manual publishing if offered. Google decides approval and timing; this kit has not been submitted or store-reviewed.

After approval, install the store-distributed extension and check the alarm with the popup closed. Its store ID will differ from an unpacked development ID; do not expect an existing unpacked timer's saved state to migrate.

## Rebuild from source

Requires Node.js 20+ and Python 3; no dependency installation:

```sh
npm test
npm run check
npm run package:store
npm run check:store
```

The publishing kit includes `SHA256SUMS.txt` for the inner upload. The root-level packaging is deterministic: identical source produces an identical upload ZIP. Future uploads under the same store item must increase the manifest version.

## Official references

- [Prepare the extension and ZIP layout](https://developer.chrome.com/docs/webstore/prepare)
- [Images and dimensions](https://developer.chrome.com/docs/webstore/images)
- [Developer registration](https://developer.chrome.com/docs/webstore/register)
- [Privacy practice fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)
- [Publishing and review](https://developer.chrome.com/docs/webstore/publish)
