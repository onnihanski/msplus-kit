// Compiles only if the types describe the API the README shows.
import {
  getPedal, loadPedalData, validateChain, decodeRecipe, encodeRecipe, createRng, gridOf, type RangeParam,
  recipeToMessages, liveDiff, applySent, readBackup, parseIdentityReply, IDENTITY_REQUEST,
} from './index.js';
import { nodeLoader } from './node.js';

export async function example(): Promise<string | null> {
  const pedal = getPedal('b2four');
  const { effectsById, effects } = await loadPedalData(pedal, { load: nodeLoader() });
  const result = decodeRecipe('v2/b2four/dynamic-compressor:6,1,40,80', effectsById, pedal);
  if (result.error !== undefined) return null;
  const errors: string[] = validateChain(result.recipe.slots, effectsById, pedal, { checkOrder: false });
  const rng = createRng(1);
  const knob = effects[0].params.find((p): p is RangeParam => p.type === 'range');
  if (knob) rng.pick(gridOf(knob));
  return errors.length ? null : encodeRecipe(result.recipe, effectsById, pedal);
}

export async function protocol(reply: number[], backupJson: unknown): Promise<number> {
  const pedal = getPedal('b2four');
  const { effectsById, midiMap } = await loadPedalData(pedal, { load: nodeLoader() });
  const identity = parseIdentityReply(reply);
  if (!identity?.pedal || !midiMap) return IDENTITY_REQUEST.length;
  const result = decodeRecipe('v2/b2four/dynamic-compressor:6,1,40,80', effectsById, pedal);
  if (!result.recipe) return 0;
  const messages = recipeToMessages(result.recipe, effectsById, midiMap, identity.pedal.deviceId, { name: 'Funk', nameLength: 14 });
  const toSend = liveDiff(messages, null);
  const known = applySent(null, toSend, toSend.map(() => true));
  const backup = readBackup(backupJson);
  return known.size + backup.slots.filter((s) => !s.empty).length;
}

import { connectPedal, downloadAll, writeSlotIfEmpty, loadSetlist, buildPatch as build, rawValue as raw, PedalWriteError } from './index.js';
import { createMemoryPedal } from './transports/memory.js';

export async function safeWrite(template: Uint8Array): Promise<number | null> {
  const pedal = getPedal('b2four');
  const fake = createMemoryPedal({ pedal, patches: [template, template] });
  const { connection } = await connectPedal([fake.transport]);
  const { session } = await downloadAll(connection);
  const { effectsById, midiMap } = await loadPedalData(pedal, { load: nodeLoader() });
  if (!midiMap) return null;
  try {
    const written = await writeSlotIfEmpty(connection, session, 1, (t) => build(t, { seed: null, slots: [] }, effectsById, midiMap, 'A', raw));
    const set = await loadSetlist(connection, session, ['B'], (name, t) => build(t, { seed: null, slots: [] }, effectsById, midiMap, name, raw));
    return set.error ? set.error.number : written.number;
  } catch (err) {
    return err instanceof PedalWriteError ? err.number : null;
  } finally {
    connection.close();
  }
}
