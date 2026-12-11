# Image provenance and regeneration

The screenshots show genuine Chrome extension UI, not a recreated mockup. White frames and captions are separate from the captures; no countdown values, buttons or status text were edited inside the app images.

- `captures/01-ready.png` and `captures/02-cooking.png`: captured from the installed Chrome extension through Chrome's DevTools screenshot API on 2026-12-11, using the real Reset, Soft and Start controls. The timer was reset after capture.
- `captures/03-ice-bath.png`: cropped from the actual 1.0.1 Chrome cooking/ice-bath recording evidence (`ss_2eabd3ce.png`, 2026-12-10), showing the explicitly started ice bath at 01:58. It is not an accelerated or injected timer. The popup UI is unchanged for 1.0.2; only the version and padded 128px icon change.
- `assets/icon-128.png`: the bundled original icon, with 96px artwork and 16px transparent padding on all sides.
- `assets/promo-small.png`: original promotional artwork using that icon and plain product text.

Regenerate the icons with `python3 scripts/generate_icons.py`. Regenerate the listing assets from the checked-in genuine captures with `python3 scripts/generate_store_assets.py` (ImageMagick `convert` and DejaVu Sans required; not required to build or use the extension). All listing screenshots and the promotional tile are RGB PNGs without transparency; the icon is RGBA PNG. Source captures are not separate images to upload to the store.
