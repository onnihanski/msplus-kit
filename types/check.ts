// Compiles only if the types describe the API the README shows.
import { getPedal, loadPedalData, validateChain, decodeRecipe, encodeRecipe, createRng, gridOf, type RangeParam } from './index.js';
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
