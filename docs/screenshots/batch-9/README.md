# Batch 9 authentic screenshots

Captured by `BATCH9=1 NODE_ENV=test node server/scripts/browser-qa.mjs` using headless Chrome and a disposable synthetic account. No production data or generated mockup images are used.

| Required view | Capture |
| --- | --- |
| Landing desktop | [1280 px](landing-1280.png) |
| Landing mobile | [390 px](landing-390.png) |
| Saved estimate sharing | [Message component](../sharing-preview.png) |
| Agreed fare sharing | [Mobile message component](../sharing-agreed.png) |
| Sharing in trip context | [Desktop](sharing-trip-1280.png), [mobile](sharing-trip-390.png) |

This directory also contains paired 1280/390 captures of registration, dashboard, vehicle, customers/create/detail, trips/create/detail/completed, pricing/quote, expenses/create, payments, reports and missing-record recovery: 38 PNGs total. Two message crops live in the parent directory. The component capture routine also refreshes the eight existing assistant crops there. Landing previews in `client/public/previews` reuse three authentic Batch 8 captures, labelled as synthetic examples.

These are viewport captures, not full-page stitched screenshots. The browser test separately visits the landing image sections and verifies image loading, section-link focus and width constraints. Desktop/mobile landing and the saved sharing crop were also visually reviewed.
