// Prints what a share link holds, knob by knob.
//   node examples/decode-link.mjs 'v2/b2four/n=Funk/l=80/dynamic-compressor:6,1,40,80'
import { getPedal, linkPedalId, loadPedalData, decodeRecipe } from '../src/index.js';
import { nodeLoader } from '../src/node.js';

const link = (process.argv[2] ?? '').replace(/^.*#/, '');
const pedalId = linkPedalId(link);
if (!pedalId) {
  console.error('Give a share link, e.g. v2/b2four/n=Funk/dynamic-compressor:6,1,40,80');
  process.exit(1);
}
const pedal = getPedal(pedalId);
const { effectsById } = await loadPedalData(pedal, { load: nodeLoader() });
const { recipe, error } = decodeRecipe(link, effectsById, pedal);
if (error) {
  console.error(`Can't open it: ${error}`);
  process.exit(1);
}
console.log(`${pedal.name}: ${recipe.patchName ?? '(no name)'}${recipe.level !== undefined ? `, level ${recipe.level}` : ''}`);
recipe.slots.forEach((slot, i) => {
  const knobs = Object.entries(slot.values).map(([k, v]) => `${k} ${v}`).join(', ');
  console.log(`${i + 1}. ${slot.name}${slot.off ? ' (off)' : ''}: ${knobs}`);
});
