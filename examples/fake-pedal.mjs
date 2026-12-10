// Back up a pretend B2 FOUR and save a recipe into an empty slot, the safe way.
// Run: node examples/fake-pedal.mjs
import { readFileSync } from 'node:fs';
import {
  getPedal, loadPedalData, decodeRecipe, connectPedal, downloadAll, makeBackup, writeSlotIfEmpty, buildPatch,
  rawValue, hexToBytes, formatLogLine, sessionEmpty,
} from '../src/index.js';
import { nodeLoader } from '../src/node.js';
import { createMemoryPedal } from '../src/transports/memory.js';

const pedal = getPedal('b2four');
const { effectsById, midiMap } = await loadPedalData(pedal, { load: nodeLoader() });
const saved = JSON.parse(readFileSync(new URL('../test/fixtures/b2four-backup-patches.json', import.meta.url)));
const empty = hexToBytes(saved.empty.data);
const fake = createMemoryPedal({ pedal, patches: [hexToBytes(saved.tididi.data), empty, empty] });

const log = (...args) => console.log(formatLogLine(...args));
const { connection } = await connectPedal([fake.transport], { log });
const { info, patches, session } = await downloadAll(connection);
const backup = makeBackup({ pedalName: connection.pedal.name, firmware: connection.identity.version, patchesPerBank: info.patchesPerBank, patches });
console.log(`Backed up ${backup.patches.length} patches; empty: ${sessionEmpty(session).join(', ')}`);

const { recipe } = decodeRecipe('v2/b2four/dynamic-compressor:6,1,40,80/~bass-auto-wah:13,5,20,80', effectsById, pedal);
const [number] = sessionEmpty(session);
const written = await writeSlotIfEmpty(connection, session, number, (template) =>
  buildPatch(template, recipe, effectsById, midiMap, 'Funk', rawValue, connection.pedal.nameLength));
console.log(`Saved "Funk" to patch ${written.number} and read it back unchanged.`);
connection.close();
