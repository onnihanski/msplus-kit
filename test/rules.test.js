import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateChain, isValidValue, categoryRank, categoryFits, sortByOrder, CATEGORY_ORDER } from '../src/rules.js';
import { PEDALS } from '../src/pedals.js';
import { ALL, B2 } from './helpers.js';

const { effects, byId } = B2;

// A slot with the lowest valid value for every param.
function slot(effectId) {
  const values = {};
  for (const p of byId.get(effectId).params) values[p.name] = p.type === 'list' ? p.values[0] : p.min;
  return { effectId, values };
}

test('every effect of every pedal has a place in its order', () => {
  for (const { pedal, effects: list } of ALL) {
    for (const e of list) assert.notEqual(categoryRank(e.category, pedal), -1, `${pedal.id} ${e.id}`);
  }
});

test('a valid chain has no errors', () => {
  const chain = ['dynamic-compressor', 'bass-over-drive', 'fliptop', 'analog-delay', 'room-reverb'].map(slot);
  assert.deepEqual(validateChain(chain, byId), []);
});

test('more than 5 effects is rejected on the B2, 6 fit on the MS-60B+', () => {
  const ids = ['dynamic-compressor', 'envelope-filter', 'bass-over-drive', 'dark-overdrive', 'fliptop', 'room-reverb'];
  assert.ok(validateChain(ids.map(slot), byId).some((e) => e.includes('too many effects')));
  assert.equal(categoryFits('REVERB', ['A', 'B', 'C', 'D', 'E'], PEDALS.ms60bplus), true);
  assert.equal(categoryFits('REVERB', ['A', 'B', 'C', 'D', 'E'], PEDALS.b2four), false);
});

test('two amps are rejected', () => {
  assert.ok(validateChain(['fliptop', 'ag-750'].map(slot), byId).some((e) => e.includes('too many BASS AMP')));
  assert.equal(categoryFits('BASS AMP', ['BASS AMP'], PEDALS.b2four), false);
});

test('wrong order is rejected unless order is not checked', () => {
  const chain = ['room-reverb', 'dynamic-compressor'].map(slot);
  assert.ok(validateChain(chain, byId).some((e) => e.includes('out of order')));
  assert.ok(!validateChain(chain, byId, undefined, { checkOrder: false }).some((e) => e.includes('out of order')));
  assert.deepEqual(sortByOrder(chain.map((s) => byId.get(s.effectId))).map((e) => e.id), ['dynamic-compressor', 'room-reverb']);
});

test('unknown effects are reported', () => {
  assert.deepEqual(validateChain([{ effectId: 'nope', values: {} }], byId), ['slot 1: unknown effect nope']);
});

test('out-of-range and wrong-step values are rejected', () => {
  const tone = { name: 'TONE', type: 'range', min: 0, max: 100 };
  const eq = { name: 'BASS', type: 'range', min: -20, max: 20, decimals: 1 };
  const knee = { name: 'KNEE', type: 'list', values: ['SOFT', 'HARD'] };
  assert.equal(isValidValue(tone, 50), true);
  assert.equal(isValidValue(tone, 101), false);
  assert.equal(isValidValue(tone, 2.5), false);
  assert.equal(isValidValue(eq, -12.3), true);
  assert.equal(isValidValue(eq, 1.25), false);
  assert.equal(isValidValue(knee, 'HARD'), true);
  assert.equal(isValidValue(knee, 'MEDIUM'), false);
  const bad = slot('chorus-one');
  bad.values.MIX = 150;
  assert.ok(validateChain([bad], byId).some((e) => e.includes('MIX')));
});

test('B2 category order', () => {
  assert.deepEqual(CATEGORY_ORDER, [
    'DYNAMICS', 'PITCH SHIFT', 'SYNTH', 'FILTER', 'PEDAL', 'SFX',
    'DRIVE', 'PREAMP', 'BASS AMP', 'MODULATION', 'DELAY', 'REVERB',
  ]);
  assert.ok(effects.length > 0);
});
