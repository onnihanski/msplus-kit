import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PEDALS, DEFAULT_PEDAL, getPedal, pedalLabel, loadPedalData, checkRecipe, cleanLine, cleanNotes, patchExtras } from '../src/index.js';
import { nodeLoader } from '../src/node.js';
import { B2 } from './helpers.js';

test('pedal profiles', () => {
  assert.equal(DEFAULT_PEDAL, PEDALS.b2four);
  assert.equal(getPedal('g2four').instrument, 'guitar');
  assert.throws(() => getPedal('nope'), RangeError);
  assert.equal(pedalLabel(PEDALS.ms60bplus), 'MS-60B+ (bass)');
  for (const p of Object.values(PEDALS)) {
    assert.ok(p.maxOtherEffects <= p.maxEffects, p.id);
    assert.ok(Object.keys(p.maxPerCategory).every((c) => p.categoryOrder.includes(c)), p.id);
  }
});

test('loadPedalData reads effects and rhythms with any loader', async () => {
  const data = await loadPedalData(PEDALS.b2four, { load: nodeLoader() });
  assert.equal(data.effects.length, 103);
  assert.equal(data.effectsById.get('fliptop').category, 'BASS AMP');
  assert.equal(data.rhythms.patterns.length, 68);
  assert.equal(data.midiMap.fliptop.zoomId.startsWith('0x'), true);
  assert.match(data.dataVersion, /^b2four-/);
  const ms = await loadPedalData(PEDALS.ms60bplus, { load: nodeLoader() });
  assert.equal(ms.rhythms, null);
  assert.equal(ms.midiMap, null);
});

test('checkRecipe cleans a recipe and refuses a bad one', () => {
  const fliptop = B2.byId.get('fliptop');
  const values = Object.fromEntries(fliptop.params.map((p) => [p.name, p.type === 'list' ? p.values[0] : p.min]));
  const { recipe, errors } = checkRecipe({ seed: 5, patchName: '  A very long patch name  ', extra: 1, slots: [{ effectId: 'fliptop', values, junk: true }] }, B2.byId);
  assert.deepEqual(errors, []);
  assert.equal(recipe.pedal, 'b2four');
  assert.equal(recipe.patchName.length, 14);
  assert.equal(recipe.extra, undefined);
  assert.deepEqual(Object.keys(recipe.slots[0]), ['effectId', 'name', 'category', 'values']);
  assert.deepEqual(checkRecipe({ pedal: 'g2four', seed: null, slots: [] }, B2.byId).errors, ['recipe is for another pedal (g2four)']);
  assert.deepEqual(checkRecipe({ seed: null, slots: [] }, B2.byId).errors, ['recipe must have 1–5 slots']);
  assert.deepEqual(checkRecipe(null, B2.byId).errors, ['recipe is missing']);
});

test('text cleaning', () => {
  assert.equal(cleanLine('  a \n b  ', 10), 'a b');
  assert.equal(cleanNotes('a\r\n\n\n\nb\u0007'), 'a\n\nb');
  assert.deepEqual(patchExtras({ level: 101, patchName: ' ', author: 'x'.repeat(40) }), { author: 'x'.repeat(24) });
});
