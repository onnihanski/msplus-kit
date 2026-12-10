# Changelog

The package follows semver for its JavaScript API. Data has its own
`dataVersion` per pedal (`<pedal>-YYYY.MM.N`); data changes are listed under
"Data" in each release.

Promises kept in every release:

- Every v1, v2 and set1 link that ever opened still opens the same
  (`test/link-corpus.test.js`).
- An effect id and the order of its knobs never change
  (`test/knob-order.test.js`). New effects and new list values at the end are fine.

## 0.4.0 — 2026-12-10

- `connection`: `PedalConnection` over any transport (`{ name, send, listen, close }`),
  `connectPedal` (Identity Request on each candidate), `sendMessages`,
  `readCurrentPatch`, `readSlot`, `downloadAll` (also returns a write `session`),
  `writeSlotIfEmpty` and `loadSetlist` (backup first, empty slots only, read
  before and after; errors are `PedalWriteError` with a `code`), `findEmptyRun`,
  `slotNumber`/`slotPosition`, `emptySlotNumbers`, `formatLogLine`. Moved from
  BassFXGen's `midi.js` and `pedal-ui.js`. The raw slot write is not exported.
- Transports: `transports/webmidi` (same-name port pairs first),
  `transports/node-midi` (node-midi API, not tried on a pedal), and
  `transports/memory`, a pretend B2 FOUR for tests and demos.

## 0.3.0 — 2026-12-10

- The MIDI SysEx protocol, moved from BassFXGen: `sysex` (identity, parameter
  edits, recipe to messages, patch name and level), `patch` (PTCF dumps, slot
  read/write messages, recipe from a patch), `live-sync`.
- `backup`: pedal backup files are now written as `msplus.patch-backup` v1;
  BassFXGen's `bassfxgen.zoom-backup` files read the same. `readBackup` and
  `isPatchBackup` moved here from BassFXGen's librarian.
- Pedal profiles carry their MIDI identity (`midi`), and `KNOWN_PEDALS` is made
  from them. `pedalForMidiName()`.
- `loadPedalData` also returns `midiMap`.

### Data

- `b2four-2026.12.1`: adds `b2four/midi.json` (effect IDs and raw knob values from
  thammer/zoom-explorer), with lists of what is and isn't checked on hardware.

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
