import type { PedalProfile, Transport, Bytes } from '../index.js';
export function createMemoryPedal(options: {
  pedal: PedalProfile; patches: Bytes[]; patchesPerBank?: number; firmware?: string; current?: number; name?: string;
  faults?: { writeOk?: boolean; corruptWrites?: boolean; silent?: boolean };
}): { transport: Transport; readonly patches: Uint8Array[]; readonly received: number[][]; emit(bytes: Bytes): void };
