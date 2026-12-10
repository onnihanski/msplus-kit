// The data files: well-formed, versioned, and consistent with the pedal profiles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PEDALS } from '../src/pedals.js';
import { gridOf } from '../src/grid.js';
import { read, ALL } from './helpers.js';

const index = read('data/index.json');

test('data/index.json lists every pedal with its files and data version', () => {
  assert.equal(index.format, 'msplus-kit.data');
  assert.deepEqual(Object.keys(index.pedals).sort(), Object.keys(PEDALS).sort());
  for (const pedal of Object.values(PEDALS)) {
    const entry = index.pedals[pedal.id];
    assert.equal(entry.effects, pedal.data.effects);
    assert.equal(entry.rhythms, pedal.data.rhythms);
    assert.equal(entry.midi, pedal.data.midi);
    const file = read(`data/${pedal.data.effects}`);
    assert.equal(file.format, 'msplus-kit.effects');
    assert.equal(file.pedal, pedal.id);
    assert.equal(file.dataVersion, entry.dataVersion);
    assert.match(file.dataVersion, new RegExp(`^${pedal.id}-\\d{4}\\.\\d{1,2}\\.\\d+$`));
    assert.match(file.source, /https:\/\/zoomcorp\.com\//, `${pedal.id}: source links Zoom's PDF`);
  }
});

// The PDF counts each effect list was checked against.
const COUNTS = { b2four: 103, g2four: 152, ms60bplus: 96 };

for (const { pedal, effects } of ALL) {
  test(`${pedal.id}: ${COUNTS[pedal.id]} effects, unique ids, categories in the profile's order`, () => {
    assert.equal(effects.length, COUNTS[pedal.id]);
    const ids = effects.map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const e of effects) {
      assert.match(e.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, e.id);
      assert.equal(typeof e.name, 'string');
      assert.ok(pedal.categoryOrder.includes(e.category), `${e.id}: ${e.category}`);
      if (!pedal.pedalEffects) assert.notEqual(e.category, 'PEDAL', e.id);
    }
  });

  test(`${pedal.id}: every knob is well-formed and its grid is not empty`, () => {
    for (const effect of effects) {
      const names = effect.params.map((p) => p.name);
      assert.equal(new Set(names).size, names.length, `${effect.id}: duplicate knob`);
      for (const p of effect.params) {
        const where = `${effect.id} ${p.name}`;
        if (p.type === 'range') {
          assert.ok(Number.isFinite(p.min) && Number.isFinite(p.max) && p.min < p.max, where);
          if ('decimals' in p) assert.ok(Number.isInteger(p.decimals) && p.decimals > 0, where);
          assert.ok(gridOf(p).length > 0, where);
        } else if (p.type === 'list') {
          assert.ok(p.values.length >= 1, where);
          assert.equal(new Set(p.values).size, p.values.length, where);
        } else {
          assert.fail(`${where}: unknown type ${p.type}`);
        }
      }
    }
  });
}

test('rhythm patterns: the manual\'s 68, the same on B2 and G2', () => {
  const b2 = read('data/b2four/rhythms.json');
  const g2 = read('data/g2four/rhythms.json');
  assert.equal(b2.patterns.length, 68);
  assert.equal(new Set(b2.patterns).size, 68);
  assert.deepEqual(g2.patterns, b2.patterns);
  assert.equal(b2.patterns[0], 'GUIDE');
  assert.equal(b2.patterns.at(-1), 'METRO');
  assert.deepEqual([b2.minBpm, b2.maxBpm], [40, 250]);
});

test('MIDI data: one entry per effect and knob, and identity bytes for pedals with a MIDI name', () => {
  const midi = read('data/b2four/midi.json');
  assert.equal(midi.format, 'msplus-kit.midi');
  assert.ok(midi.unverified.length > 0, 'say what is not checked on hardware');
  const { effects } = read('data/b2four/effects.json');
  for (const e of effects) {
    assert.ok(midi.effects[e.id], e.id);
    assert.equal(midi.effects[e.id].params.length, e.params.length, e.id);
  }
  for (const p of Object.values(PEDALS)) {
    if (p.midiName) assert.ok(p.midi && p.midi.family.length === 2 && p.midi.model.length === 2, p.id);
    else assert.equal(p.midi, null, p.id);
  }
});
