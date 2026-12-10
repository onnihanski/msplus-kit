// Every module except src/node.js must run anywhere: no DOM, no Web MIDI, no
// Node built-ins, no imports from outside the package.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const SRC = new URL('../src/', import.meta.url);
const NODE_ONLY = new Set(['node.js']);

test('src/ is pure', () => {
  for (const file of readdirSync(SRC).filter((f) => f.endsWith('.js') && !NODE_ONLY.has(f))) {
    const text = readFileSync(new URL(file, SRC), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(text, /\b(window|document|navigator|localStorage|process)\b/, file);
    for (const [, spec] of text.matchAll(/from\s+'([^']+)'/g)) {
      assert.match(spec, /^\.\/[a-z-]+\.js$/, `${file} imports ${spec}`);
    }
  }
});

test('the package has no dependencies', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.dependencies, undefined);
});

// Transports may touch Web MIDI (webmidi.js) but import nothing from outside
// the package; the pretend pedal is pure like src/.
test('src/transports/ imports only from the package, memory.js is pure', () => {
  const dir = new URL('../src/transports/', import.meta.url);
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const text = readFileSync(new URL(file, dir), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const [, spec] of text.matchAll(/from\s+'([^']+)'/g)) {
      assert.match(spec, /^\.\.\/[a-z-]+\.js$/, `${file} imports ${spec}`);
    }
    if (file === 'memory.js') assert.doesNotMatch(text, /\b(window|document|navigator|localStorage|process)\b/, file);
  }
});
