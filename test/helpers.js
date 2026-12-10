// Test helpers: every pedal's data read from disk.
import { readFileSync } from 'node:fs';
import { PEDALS } from '../src/pedals.js';

export const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

export function dataFor(pedal) {
  const { effects } = read(`data/${pedal.data.effects}`);
  return { pedal, effects, byId: new Map(effects.map((e) => [e.id, e])) };
}

export const ALL = Object.values(PEDALS).map(dataFor);
export const B2 = dataFor(PEDALS.b2four);

// A valid random recipe for tests: effects that fit the pedal's limits, in
// order, every knob on its grid. Not the BassFXGen generator, just enough to
// make many different links.
import { createRng } from '../src/random.js';
import { categoryFits, sortByOrder } from '../src/rules.js';
import { gridOf, linkValues } from '../src/grid.js';

export function randomRecipe(effects, seed, { pedal, includePedal = false, size } = {}) {
  const rng = createRng(seed);
  const pool = rng.shuffle(effects.filter((e) => includePedal || e.category !== 'PEDAL'));
  const want = size ?? rng.int(1, pedal.maxEffects);
  const chosen = [];
  for (const effect of pool) {
    if (chosen.length >= want) break;
    if (categoryFits(effect.category, chosen.map((e) => e.category), pedal)) chosen.push(effect);
  }
  const slots = sortByOrder(chosen, pedal).map((effect) => {
    const values = {};
    for (const p of effect.params) values[p.name] = p.type === 'list' ? rng.pick(p.values) : rng.pick(gridOf(p));
    return { effectId: effect.id, name: effect.name, category: effect.category, values: linkValues(effect, values), locked: false };
  });
  return { pedal: pedal.id, seed, slots };
}
