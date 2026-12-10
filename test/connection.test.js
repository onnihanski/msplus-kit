// The connection layer against the pretend pedal in src/transports/memory.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  PedalConnection, connectPedal, sendMessages, readCurrentPatch, readSlot, downloadAll, writeSlotIfEmpty, loadSetlist,
  PedalWriteError, slotNumber, slotPosition, emptySlotNumbers, findEmptyRun, sessionEmpty, formatLogLine, isEmptyData,
} from '../src/connection.js';
import { createMemoryPedal } from '../src/transports/memory.js';
import { midiAccessPairs } from '../src/transports/webmidi.js';
import { nodeMidiTransports } from '../src/transports/node-midi.js';
import { PEDALS } from '../src/pedals.js';
import { hexToBytes, makeBackup, readBackup } from '../src/backup.js';
import { parseCurrentPatchDump, parsePTCF, buildPatch, patchToRecipe } from '../src/patch.js';
import { rawValue, recipeToMessages, IDENTITY_REQUEST } from '../src/sysex.js';
import * as index from '../src/index.js';
import { read, B2, randomRecipe } from './helpers.js';

const saved = read('test/fixtures/b2four-backup-patches.json');
const EMPTY = hexToBytes(saved.empty.data);
const TIDIDI = hexToBytes(saved.tididi.data);
const midi = read('data/b2four/midi.json').effects;

// Six slots, three per bank: 1 Tididi, 2 empty, 3 empty, 4 Tididi, 5 empty, 6 empty.
const layout = () => [TIDIDI, EMPTY, EMPTY, TIDIDI, EMPTY, EMPTY];
const quiet = { log: () => {}, timeoutMs: 50 };

async function connected(options = {}) {
  const fake = createMemoryPedal({ pedal: PEDALS.b2four, patches: layout(), ...options });
  const { connection, identity } = await connectPedal([fake.transport], quiet);
  return { fake, connection, identity };
}

const builderFor = (recipe, name) => (template) =>
  buildPatch(template, recipe, B2.byId, midi, name, rawValue, PEDALS.b2four.midi.nameLength);

test('connectPedal finds the pedal and knows which it is', async () => {
  const { connection, identity } = await connected();
  assert.equal(identity.pedal.profile, PEDALS.b2four);
  assert.equal(identity.version, '1.00');
  assert.equal(connection.pedal.deviceId, PEDALS.b2four.midi.deviceId);
  connection.close();
});

test('connectPedal skips a port that does not answer', async () => {
  const silent = createMemoryPedal({ pedal: PEDALS.b2four, patches: layout(), faults: { silent: true }, name: 'Other' });
  const fake = createMemoryPedal({ pedal: PEDALS.b2four, patches: layout() });
  const { connection } = await connectPedal([silent.transport, fake.transport], quiet);
  assert.equal(connection.transport, fake.transport);
  assert.deepEqual(silent.received, [IDENTITY_REQUEST]);
  connection.close();
});

test('connectPedal says so when nothing answers', async () => {
  const silent = createMemoryPedal({ pedal: PEDALS.b2four, patches: layout(), faults: { silent: true } });
  await assert.rejects(connectPedal([silent.transport], quiet), /No pedal answered/);
  await assert.rejects(connectPedal([], quiet), /No MIDI ports/);
});

test('the log sees every message, and unsolicited ones reach onUnsolicited', async () => {
  const lines = [];
  const fake = createMemoryPedal({ pedal: PEDALS.b2four, patches: layout() });
  const { connection } = await connectPedal([fake.transport], { log: (...a) => lines.push(a), timeoutMs: 50 });
  assert.deepEqual(lines.map((l) => l[0]), ['out', 'in']);
  const extra = [];
  connection.onUnsolicited = (data) => extra.push(Array.from(data));
  fake.emit([0xf0, 0x52, 0x00, 0x6e, 0x64, 0x20, 0x01, 0, 2, 5, 0, 0, 0, 0, 0xf7]);
  assert.equal(extra.length, 1);
  connection.close();
  assert.throws(() => connection.send([0xf0, 0xf7]), /closed/);
});

test('reads the current patch and a slot', async () => {
  const { connection } = await connected({ current: 3 });
  const dump = await readCurrentPatch(connection);
  assert.equal(parsePTCF(parseCurrentPatchDump(dump).data).name, 'Tididi');
  const slot = await readSlot(connection, 0, 1);
  assert.deepEqual([slot.bank, slot.program, slot.checksumOk], [0, 1, true]);
  assert.equal(isEmptyData(slot.data), true);
  connection.close();
});

test('sendMessages: effect changes need a patch dump, knob echoes are optional', async () => {
  const { connection } = await connected();
  const recipe = randomRecipe(B2.effects.filter((e) => midi[e.id]), 3, { pedal: PEDALS.b2four, size: 2 });
  const messages = recipeToMessages(recipe, B2.byId, midi, connection.pedal.deviceId);
  const result = await sendMessages(connection, messages);
  assert.equal(result.sent, messages.length);
  assert.deepEqual(result.failed, []);
  assert.ok(result.ok.every(Boolean));
  connection.close();
});

test('downloadAll reads every slot and remembers the empty ones', async () => {
  const { connection } = await connected();
  const steps = [];
  const { info, patches, failed, session } = await downloadAll(connection, (done, total) => steps.push(`${done}/${total}`));
  assert.deepEqual(info, { patchCount: 6, patchLength: TIDIDI.length, patchesPerBank: 3 });
  assert.equal(patches.length, 6);
  assert.deepEqual(failed, []);
  assert.deepEqual(sessionEmpty(session), [2, 3, 5, 6]);
  assert.equal(steps.at(-1), '6/6');
  // It makes a backup file that reads back the same.
  const backup = readBackup(makeBackup({ pedalName: 'B2 FOUR', firmware: '1.00', patchesPerBank: 3, patches }));
  assert.deepEqual(backup.slots.filter((s) => s.empty).map((s) => s.number), [2, 3, 5, 6]);
  connection.close();
});

test('writeSlotIfEmpty writes, reads back and marks the slot used', async () => {
  const { fake, connection } = await connected();
  const { session } = await downloadAll(connection);
  const recipe = patchToRecipe(parsePTCF(TIDIDI), B2.effects, midi, 'b2four').recipe;
  const result = await writeSlotIfEmpty(connection, session, 5, builderFor(recipe, 'Copy'));
  assert.deepEqual([result.number, result.bank, result.program], [5, 1, 1]);
  assert.equal(parsePTCF(fake.patches[4]).name, 'Copy');
  assert.deepEqual(sessionEmpty(session), [2, 3, 6]);
  // The same slot again is refused without touching the pedal.
  const sent = fake.received.length;
  await assert.rejects(writeSlotIfEmpty(connection, session, 5, builderFor(recipe, 'Again')), { code: 'not-empty-in-backup' });
  assert.equal(fake.received.length, sent);
  connection.close();
});

test('writeSlotIfEmpty refuses without a backup, or a backup from another connection', async () => {
  const { fake, connection } = await connected();
  const build = builderFor({ slots: [] }, 'X');
  await assert.rejects(writeSlotIfEmpty(connection, null, 2, build), { code: 'no-backup' });
  const other = await connected();
  const { session } = await downloadAll(other.connection);
  await assert.rejects(writeSlotIfEmpty(connection, session, 2, build), { code: 'no-backup' });
  await assert.rejects(writeSlotIfEmpty(other.connection, session, 1, build), { code: 'not-empty-in-backup' });
  assert.equal(fake.received.filter((m) => m[4] === 0x45).length, 0);
  connection.close();
  other.connection.close();
});

test('writeSlotIfEmpty stops if the slot was used after the backup', async () => {
  const { fake, connection } = await connected();
  const { session } = await downloadAll(connection);
  fake.patches[1] = Uint8Array.from(TIDIDI); // someone saved a patch on the pedal meanwhile
  await assert.rejects(writeSlotIfEmpty(connection, session, 2, builderFor({ slots: [] }, 'X')), { code: 'not-empty' });
  assert.equal(parsePTCF(fake.patches[1]).name, 'Tididi');
  assert.equal(fake.received.filter((m) => m[4] === 0x45).length, 0);
  assert.equal(session.empty.has(2), false);
  connection.close();
});

test('writeSlotIfEmpty reports a write that is not confirmed or reads back different', async () => {
  for (const [faults, code, written] of [[{ writeOk: false }, 'no-confirm', false], [{ corruptWrites: true }, 'readback-mismatch', true]]) {
    const { connection } = await connected({ faults });
    const { session } = await downloadAll(connection);
    const error = await writeSlotIfEmpty(connection, session, 2, builderFor({ slots: [] }, 'X')).catch((e) => e);
    assert.ok(error instanceof PedalWriteError);
    assert.equal(error.code, code);
    assert.equal(error.written, written);
    assert.equal(error.number, 2);
    connection.close();
  }
});

test('loadSetlist writes songs into consecutive empty slots, in order', async () => {
  const { fake, connection } = await connected();
  const { session } = await downloadAll(connection);
  const items = ['One', 'Two'].map((name, i) => ({ name, recipe: randomRecipe(B2.effects.filter((e) => midi[e.id]), i + 1, { pedal: PEDALS.b2four }) }));
  const progress = [];
  const { numbers, error } = await loadSetlist(
    connection, session, items, (item, template) => builderFor(item.recipe, item.name)(template),
    { from: 3, onProgress: (done, total, number) => progress.push([done, total, number]) },
  );
  assert.equal(error, null);
  assert.deepEqual(numbers, [5, 6]);
  assert.deepEqual(progress, [[1, 2, 5], [2, 2, 6]]);
  assert.deepEqual([4, 5].map((i) => parsePTCF(fake.patches[i]).name), ['One', 'Two']);
  // No room for three in a row now.
  const more = await loadSetlist(connection, session, [...items, items[0]], () => EMPTY);
  assert.equal(more.error.code, 'no-room');
  assert.deepEqual(more.numbers, [null, null, null]);
  connection.close();
});

test('loadSetlist leaves later songs unwritten when a slot was used meanwhile', async () => {
  const { fake, connection } = await connected();
  const { session } = await downloadAll(connection);
  fake.patches[2] = Uint8Array.from(TIDIDI);
  const { numbers, error } = await loadSetlist(connection, session, [{ name: 'A' }, { name: 'B' }], (item, template) =>
    builderFor({ slots: [] }, item.name)(template));
  assert.equal(error.code, 'not-empty');
  assert.equal(error.number, 3);
  assert.deepEqual(numbers, [2, null]);
  assert.equal(parsePTCF(fake.patches[2]).name, 'Tididi');
  connection.close();
});

test('patch numbers, empty runs and the log line', () => {
  assert.equal(slotNumber(1, 2, 3), 6);
  assert.deepEqual(slotPosition(6, 3), { bank: 1, program: 2 });
  for (let n = 1; n <= 300; n++) {
    const { bank, program } = slotPosition(n, 3);
    assert.equal(slotNumber(bank, program, 3), n);
  }
  assert.deepEqual(emptySlotNumbers(layout().map((data, i) => ({ ...slotPosition(i + 1, 3), data })), 3), [2, 3, 5, 6]);
  assert.deepEqual(findEmptyRun([2, 3, 5, 6, 7], 3), [5, 6, 7]);
  assert.deepEqual(findEmptyRun(new Set([2, 3]), 2), [2, 3]);
  assert.equal(findEmptyRun([2, 3], 2, 3), null);
  assert.equal(findEmptyRun([1], 0), null);
  const at = new Date('2026-12-10T12:34:56.789Z');
  assert.equal(formatLogLine('out', [0xf0, 0x7e, 0xf7], 'Hi', at), '12:34:56.789 → F0 7E F7 (Hi)');
  assert.match(formatLogLine('in', new Array(100).fill(0), null, at), /… 00 00 00 \[100 bytes\]$/);
  assert.equal(formatLogLine('info', null, 'Note', at), '12:34:56.789 · (Note)');
});

test('the package exports the connection, but not the raw slot write', () => {
  for (const name of ['connectPedal', 'downloadAll', 'writeSlotIfEmpty', 'loadSetlist', 'findEmptyRun', 'PedalConnection']) {
    assert.equal(typeof index[name], 'function', name);
  }
  assert.equal(index.writeSlot, undefined);
});

test('Web MIDI ports: same-name pairs first, messages in and out', () => {
  const port = (name) => ({ name, sent: [], send(b) { this.sent.push(b); }, onmidimessage: null });
  const ins = [port('Keyboard'), port('ZOOM B2 FOUR')];
  const outs = [port('ZOOM B2 FOUR')];
  const access = { inputs: new Map(ins.map((p, i) => [i, p])), outputs: new Map(outs.map((p, i) => [i, p])) };
  const transports = midiAccessPairs(access);
  assert.equal(transports.length, 2);
  const got = [];
  transports[0].listen((d) => got.push(d));
  assert.equal(ins[0].onmidimessage, null);
  ins[1].onmidimessage({ data: [1] });
  assert.deepEqual(got, [[1]]);
  transports[0].send([2]);
  assert.deepEqual(outs[0].sent, [[2]]);
  transports[0].close();
  assert.equal(ins[1].onmidimessage, null);
});

test('node-midi ports: same-name pairs first, SysEx kept', () => {
  const opened = [];
  class Port {
    constructor() { this.handlers = {}; this.sent = []; }
    getPortCount() { return 2; }
    getPortName(i) { return ['Other', 'ZOOM B2 FOUR'][i]; }
    openPort(i) { opened.push([this.constructor.name, i]); }
    closePort() {}
    on(event, fn) { this.handlers[event] = fn; }
    ignoreTypes(...a) { this.ignored = a; }
    sendMessage(m) { this.sent.push(m); Port.last = this; }
  }
  class Input extends Port {}
  class Output extends Port {}
  const transports = nodeMidiTransports({ Input, Output });
  assert.equal(transports.length, 4);
  assert.deepEqual(transports.slice(0, 2).map((t) => t.name), ['Other', 'ZOOM B2 FOUR']);
  const t = transports[1];
  const got = [];
  t.listen((d) => got.push(Array.from(d)));
  t.send(Uint8Array.from([0xf0, 0xf7]));
  assert.deepEqual(Port.last.sent, [[0xf0, 0xf7]]);
  assert.deepEqual(opened, [['Input', 1], ['Output', 1]]);
  t.close();
});
