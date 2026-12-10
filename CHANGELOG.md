# Changelog

The package follows semver for its JavaScript API. Data has its own
`dataVersion` per pedal (`<pedal>-YYYY.MM.N`); data changes are listed under
"Data" in each release.

Promises kept in every release:

- Every v1, v2 and set1 link that ever opened still opens the same
  (`test/link-corpus.test.js`).
- An effect id and the order of its knobs never change
  (`test/knob-order.test.js`). New effects and new list values at the end are fine.

## 0.2.0 — 2026-12-10

- Share links: `encodeRecipe`, `decodeRecipe`, `encodeSetlist`, `decodeSetlist`,
  `linkKind`, `linkPedalId`, moved from BassFXGen unchanged.
- `checkRecipe` and the text limits and cleaners links use.
- The link format, written down in `docs/link-format.md`.
- Frozen corpus of 396 links from BassFXGen as a test.

## 0.1.0 — 2026-12-10

- Pedal profiles for B2 FOUR, G2 FOUR and MS-60B+.
- Knob step grid, chain rules, seeded RNG, `fitValues`, `loadPedalData`.

### Data

- `b2four-2026.12.1`: 103 effects, 68 rhythm patterns.
- `g2four-2026.12.1`: 152 effects (LOW-PASS FILTER, ICE DELAY and AUTO PAN DELAY
  not yet), 68 rhythm patterns.
- `ms60bplus-2026.12.1`: 96 effects.
