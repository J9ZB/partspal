# PartsPal

Enter a budget in BHD and get a full PC parts list where every part fits, at the lowest price we can find in three Bahrain shops: Computia, Gamers Point and Cazasouq.

**Open it:** https://j9zb.github.io/partspal/

- Picks the parts for a budget with fixed rules and a search (`engine.js`), not an AI model.
- Runs up to nine compatibility checks and draws the fit to scale.
- Shows every shop's price for each part, a shopping list by shop, and a searchable price comparison.
- `update/refresh.mjs` reads the shops' public prices and writes `data.js`. GitHub runs it four times a day. If a shop can't be read, its last prices stay, with their date, and are dropped when they get too old.
- Gamers Point prices are checked again in the visitor's browser for every PC shown.

It also works from a folder: open `index.html`. Add `?saved` for the price list saved on 12 December 2026, or `?test` for the guided user test.

PartsPal is independent and is not connected to any of these shops. Prices and stock belong to the shops and can change, so confirm before you pay.
