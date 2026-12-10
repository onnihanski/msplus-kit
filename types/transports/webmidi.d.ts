import type { Transport, LogFn } from '../index.js';
export function webMidiSupported(): boolean;
export function webMidiTransports(options?: { access?: MIDIAccess; log?: LogFn }): Promise<Transport[]>;
export function midiAccessPairs(
  access: { inputs: { values(): Iterable<any> }; outputs: { values(): Iterable<any> } }, log?: LogFn,
): Transport[];
