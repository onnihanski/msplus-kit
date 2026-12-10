# msplus-kit

Pedal facts and formats for Zoom MultiStomp-family effect pedals:
**B2 FOUR**, **G2 FOUR / G2X FOUR** and **MS-60B+**.

- Effect data for each pedal: every effect, its category and its knobs, with the
  steps the knobs really move in.
- Chain rules: how many effects fit, one amp per patch, the default signal order.
- Share links: read and write recipe links (`v2/b2four/...`) and setlist links
  (`set1/...`), the format [BassFXGen](https://onnihanski.github.io/BassFXGen/)
  uses. Old links keep working forever ([format](docs/link-format.md)).
- A seeded random number generator, so a seed always gives the same recipe.
- The pedal's MIDI SysEx protocol as pure byte builders and parsers: identify the
  pedal, send a recipe, read and build patch dumps, back up every slot, and send
  only what changed (live sync).
- A connection that talks to the pedal over any MIDI transport (Web MIDI,
  Node/Electron, or a pretend pedal for tests), with the one safe way to write:
  back up first, write only to empty slots, check before and after.

Plain JavaScript modules and JSON. No dependencies, no build step. Runs in
browsers, Node 20+, workers and apps.

> **Unofficial.** Not made or supported by Zoom Corporation. See [NOTICE.md](NOTICE.md).
> Values marked GUESS in the code, and anything not listed as checked below,
> has not been confirmed on a real pedal.

## Install

```sh
npm install msplus-kit
```

Or copy `src/` and `data/` from a tagged release into your site (this is how
BassFXGen loads it, so it works offline without a build step).

## Quick start

```js
import { getPedal, loadPedalData, validateChain, decodeRecipe, encodeRecipe } from 'msplus-kit';

const pedal = getPedal('b2four');
const { effectsById } = await loadPedalData(pedal); // fetch in a browser

const { recipe, error } = decodeRecipe('v2/b2four/n=Funk/l=80/dynamic-compressor:6,1,40,80', effectsById, pedal);
if (error) console.log(`That link can't be opened: ${error}`);
else console.log(recipe.patchName, recipe.slots.map((s) => s.name));

validateChain(recipe.slots, effectsById, pedal, { checkOrder: false }); // [] = fits on the pedal
encodeRecipe(recipe, effectsById, pedal); // back to the same link
```

In Node, read the data from disk:

```js
import { nodeLoader } from 'msplus-kit/node';
const data = await loadPedalData(pedal, { load: nodeLoader() });
```

## What's in it

| Module | What it does |
| --- | --- |
| `pedals` | Profiles: `maxEffects`, `maxPerCategory`, `categoryOrder`, instrument, data files |
| `data` | `loadPedalData(pedal, { load })` → `{ effects, effectsById, rhythms, dataVersion }` |
| `grid` | `gridOf`, `snapToGrid`, `isOnGrid`, `linkValues` (delay TIME and MODE) |
| `rules` | `validateChain`, `categoryFits`, `sortByOrder`, `isValidValue` |
| `recipe` | `checkRecipe`, text limits and cleaning |
| `links` | `encodeRecipe`, `decodeRecipe`, `encodeSetlist`, `decodeSetlist`, `linkKind` |
| `random` | `createRng(seed)` (mulberry32), `randomSeed()` |
| `borrow` | `fitValues`: fit B2 knob values to the MS-60B+'s version of an effect |
| `sysex` | `IDENTITY_REQUEST`, `parseIdentityReply`, `recipeToMessages`, `paramEdit`, patch name and level |
| `patch` | Patch dumps: `parsePTCF`, `patchToRecipe`, `buildPatch`, slot read/write messages, checksum |
| `backup` | `makeBackup`, `readBackup` (`msplus.patch-backup`; also reads BassFXGen's `bassfxgen.zoom-backup`) |
| `live-sync` | `liveDiff`, `applySent`, `applyIncoming`: send only the knobs that changed |
| `connection` | `connectPedal`, `sendMessages`, `readCurrentPatch`, `readSlot`, `downloadAll`, `writeSlotIfEmpty`, `loadSetlist`, `findEmptyRun`, `formatLogLine` |

Transports (how bytes reach the pedal) are separate imports:
`msplus-kit/transports/webmidi` (browsers), `msplus-kit/transports/node-midi`
(Node or Electron with the `@julusian/midi` package, which you install), and
`msplus-kit/transports/memory` (a pretend B2 FOUR for tests and demos).

Data files are in `data/<pedal>/` (`effects.json`, `rhythms.json`, and for the
B2 FOUR `midi.json` with Zoom effect IDs and raw knob values), listed in
`data/index.json`. Each has a `dataVersion`; see [CHANGELOG.md](CHANGELOG.md).

## What has been checked on hardware

| Fact | B2 FOUR | G2 FOUR | MS-60B+ |
| --- | --- | --- | --- |
| Effect list and ranges | From Zoom's PDF | From Zoom's PDF | From Zoom's PDF |
| Knob steps | Checked on a pedal | Copied from B2 (GUESS) | Copied from B2 (GUESS) |
| Default chain order | Convention, not a pedal rule | GUESS | GUESS |
| Identify, read current patch, read slots, back up all | Checked (fw 1.00) | Not tested | No MIDI data |
| Send a recipe to the current patch | Effect IDs answer as expected; not every knob value checked | No effect IDs | No MIDI data |
| Write a patch to a memory slot (`slotWriteMessage`) | **Not tested on hardware** | No | No |

## Talking to the pedal

```js
import { connectPedal, downloadAll, makeBackup, writeSlotIfEmpty, buildPatch, rawValue } from 'msplus-kit';
import { webMidiTransports } from 'msplus-kit/transports/webmidi';

const { connection } = await connectPedal(await webMidiTransports());
const { info, patches, session } = await downloadAll(connection); // reads every slot, writes nothing
save(makeBackup({ pedalName: connection.pedal.name, firmware: connection.identity.version,
  patchesPerBank: info.patchesPerBank, patches }));                 // keep this file

const [number] = [...session.empty];                                 // a slot the backup found empty
await writeSlotIfEmpty(connection, session, number, (template) =>
  buildPatch(template, recipe, effectsById, midiMap, 'Funk', rawValue, connection.pedal.nameLength));
```

`writeSlotIfEmpty` is the only write the package exports. It refuses a slot
unless a backup on the same connection (`downloadAll`) found it empty, reads the
slot again right before writing (it must still be empty), and reads it back
after (it must be the same bytes). Problems throw a `PedalWriteError` with a
`code`. `loadSetlist` does the same for several patches in consecutive empty
slots. The slot write itself has **not been tested on a real pedal yet**.

## Licence

MIT, code and data. Zoom's PDFs are not included. Credits in [NOTICE.md](NOTICE.md).
