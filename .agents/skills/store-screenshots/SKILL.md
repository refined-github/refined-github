---
name: store-screenshots
description: Regenerate the Chrome Web Store, Firefox Add-ons and App Store screenshots. Use only when asked to create or update the store screenshots.
---

# Store screenshots

1. Once: `bunx playwright@1.63.0 install chromium` (without Bun: `npm install --global bun` first)
2. `npm ci`, then `npm run screenshots` writes `artifacts/store-screenshots/<target>/`
3. Look at every image before handing them over: nothing clipped, overflowing or unreadable
4. Hand over the images. Uploading them is manual

The slides and their order are in `build/store-screenshots.ts`, their content in `build/store-screenshots.html`. The first slide lists every feature in the readme.

- Read a feature's source before drawing or changing its slide, so it shows what the feature actually does
- Skip a slide on targets where its feature doesn't run, like `unread-anywhere` on small screens
- Chrome accepts 5 screenshots: upload the first 5
- Apple changes its required sizes: check the [screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications) first
- The UI is drawn in HTML, not captured, so it works without logging in to GitHub
