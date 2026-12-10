import type { Transport, LogFn } from '../index.js';
/** The node-midi API (`@julusian/midi` or `midi`), passed in by the app. */
export interface NodeMidiModule {
  Input: new () => {
    getPortCount(): number; getPortName(i: number): string; openPort(i: number): void; closePort(): void;
    ignoreTypes(sysex: boolean, timing: boolean, activeSensing: boolean): void;
    on(event: 'message', fn: (deltaTime: number, message: number[]) => void): void;
  };
  Output: new () => {
    getPortCount(): number; getPortName(i: number): string; openPort(i: number): void; closePort(): void;
    sendMessage(message: number[]): void;
  };
}
export function nodeMidiTransports(midi: NodeMidiModule, options?: { log?: LogFn }): Transport[];
