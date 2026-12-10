// Hand-written types for msplus-kit. The code is plain JavaScript; these are
// checked against types/check.ts in CI (npm run typecheck).

export type PedalId = 'b2four' | 'g2four' | 'ms60bplus' | (string & {});

export interface PedalProfile {
  id: PedalId;
  name: string;
  instrument: 'bass' | 'guitar';
  family: string;
  pedalEffects: boolean;
  midiName: string | null;
  midi: PedalMidi | null;
  borrowsFrom?: PedalId;
  maxEffects: number;
  maxOtherEffects: number;
  maxPerCategory: Record<string, number>;
  categoryOrder: string[];
  data: { effects: string; rhythms?: string; midi?: string };
}

export interface PedalMidi {
  family: [number, number];
  model: [number, number];
  deviceId: number;
  slots: number;
  nameLength: number;
  maxLevel: number;
}

export interface StepPart { from: number; to?: number; step?: number }

export interface RangeParam {
  name: string;
  type: 'range';
  min: number;
  max: number;
  decimals?: number;
  step?: number;
  steps?: StepPart[];
  stepsByMode?: { param: string } & Record<string, StepPart[] | string>;
}
export interface ListParam { name: string; type: 'list'; values: string[] }
export type Param = RangeParam | ListParam;

export interface Effect {
  id: string;
  name: string;
  category: string;
  params: Param[];
  addon?: boolean;
  [key: string]: unknown;
}

export type KnobValues = Record<string, number | string>;

export interface Slot {
  effectId: string;
  values: KnobValues;
  off?: boolean;
  name?: string;
  category?: string;
  locked?: boolean;
}

export interface Recipe {
  pedal?: PedalId;
  seed: number | null;
  edited?: boolean;
  patchName?: string;
  level?: number;
  notes?: string;
  author?: string;
  basedOn?: string;
  slots: Slot[];
}

export interface Rhythms { patterns: string[]; minBpm: number; maxBpm: number; dataVersion: string }

export interface PedalData {
  effects: Effect[];
  effectsById: Map<string, Effect>;
  rhythms: Rhythms | null;
  midiMap: MidiMap | null;
  dataVersion: string;
}

/** data/<pedal>/midi.json "effects": Zoom effect IDs and how each knob maps to raw values. */
export interface MidiParamSpec { raw: 'index' | 'linear' | 'table'; start?: number; step?: number; max?: number; values?: string[]; [key: string]: unknown }
export interface MidiEffect { zoomId: string; screenName?: string; params: MidiParamSpec[]; [key: string]: unknown }
export type MidiMap = Record<string, MidiEffect>;

export type Loader = (path: string) => Promise<any>;

export const PEDALS: Record<'b2four' | 'g2four' | 'ms60bplus', PedalProfile>;
export const DEFAULT_PEDAL: PedalProfile;
export function getPedal(id: string): PedalProfile;
export function pedalForMidiName(midiName: unknown): PedalProfile | null;
export function pedalLabel(pedal: PedalProfile): string;

export const DATA_URL: URL;
export function fetchJson(path: string): Promise<any>;
export function loadPedalData(pedal: PedalProfile, options?: { load?: Loader }): Promise<PedalData>;

export function partsOf(param: RangeParam, values?: KnobValues | null): StepPart[];
export function gridOf(param: RangeParam, values?: KnobValues | null): readonly number[];
export function snapToGrid(param: RangeParam, value: number, values?: KnobValues | null): number;
export function isOnGrid(param: RangeParam, value: unknown, values?: KnobValues | null): boolean;
export function linkValues(effect: Effect, values: KnobValues, changed?: string | null): KnobValues;

export const MAX_EFFECTS: number;
export const MAX_PER_CATEGORY: Record<string, number>;
export const CATEGORY_ORDER: string[];
export function categoryRank(category: string, pedal?: PedalProfile): number;
export function categoryFits(category: string, usedCategories: string[], pedal?: PedalProfile): boolean;
export function sortByOrder<T extends { category: string }>(items: T[], pedal?: PedalProfile): T[];
export function isValidValue(param: Param, value: unknown, values?: KnobValues | null): boolean;
export function validateChain(
  slots: Slot[], effectsById: Map<string, Effect>, pedal?: PedalProfile, options?: { checkOrder?: boolean },
): string[];

export interface Rng {
  next(): number;
  int(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[];
}
export function createRng(seed: number): Rng;
export function randomSeed(): number;

export const MAX_NAME_LENGTH: number;
export const PATCH_NAME_LENGTH: number;
export const NOTES_LENGTH: number;
export const AUTHOR_LENGTH: number;
export const BASED_ON_LENGTH: number;
export const MAX_SEED: number;
export function patchExtras(recipe: Partial<Recipe>): Pick<Recipe, 'patchName' | 'level' | 'notes' | 'author' | 'basedOn'>;
export function cleanNotes(notes: unknown): string;
export function cleanName(name: unknown): string;
export function cleanLine(text: unknown, max: number): string;
export function cleanNickname(nickname: unknown): string;
export function checkRecipe(recipe: unknown, effectsById: Map<string, Effect>, pedal?: PedalProfile):
  { recipe: Recipe & { pedal: PedalId }; errors: [] } | { recipe: null; errors: string[] };

export const LINK_VERSION: 'v2';
export const SETLIST_VERSION: 'set1';
export const MAX_SETLIST: number;
export function encodeRecipe(recipe: Recipe, effectsById: Map<string, Effect>, pedal: PedalProfile): string;
export function decodeRecipe(hash: string, effectsById: Map<string, Effect>, pedal: PedalProfile):
  { recipe: Recipe & { pedal: PedalId }; error?: undefined } | { error: string; recipe?: undefined };
export function linkKind(hash: string): 'recipe' | 'setlist' | null;
export function linkPedalId(hash: string): string | null;

export interface SetlistItem { name: string; recipe: Recipe }
export interface Setlist { name?: string; author?: string; patches: SetlistItem[] }
export function encodeSetlist(
  items: SetlistItem[], effectsById: Map<string, Effect>, pedal: PedalProfile, options?: { name?: string; author?: string },
): Promise<string>;
export function decodeSetlist(hash: string, effectsById: Map<string, Effect>, pedal: PedalProfile):
  Promise<{ setlist: Setlist; skipped: number; error?: undefined } | { error: string; setlist?: undefined }>;

export function fitValues(effect: Effect, values: KnobValues | null | undefined): KnobValues;

// --- Pedal protocol (SysEx). Zoom does not document it; see NOTICE.md. ---

export type Bytes = number[] | Uint8Array;
export interface KnownPedal {
  name: string; family: [number, number]; model: [number, number]; deviceId: number;
  maxEffects: number; nameLength: number; maxLevel: number; profile: PedalProfile;
}
export const ZOOM_MANUFACTURER_ID: number;
export const IDENTITY_REQUEST: number[];
export const KNOWN_PEDALS: KnownPedal[];
export function toHex(bytes: Bytes): string;
export function parseIdentityReply(data: Bytes):
  { manufacturer: number; family: [number, number]; model: [number, number]; version: string; pedal: KnownPedal | null } | null;
export function editEnable(deviceId: number): number[];
export function editDisable(deviceId: number): number[];
export function encode7(value: number): number[];
export function decode7(bytes: Bytes): number;
export const PARAM_ON_OFF: number;
export const PARAM_EFFECT_ID: number;
export const FIRST_KNOB: number;
export function paramEdit(deviceId: number, slot: number, param: number, value: number): number[];
export function parseParamAck(data: Bytes): { slot: number; param: number; value: number } | null;
export function isZoomOk(data: Bytes): boolean;
export function isCurrentPatchDump(data: Bytes): boolean;
export function expectedReply(bytes: Bytes): { match: (data: Bytes) => boolean; required: boolean };
export function checkPatchName(name: string, maxLength: number): string | null;
export const NAME_SLOT: number;
export function patchNameMessages(deviceId: number, name: string, length: number): number[][];
export const PATCH_SLOT: number;
export const PATCH_PARAM_LEVEL: number;
export function patchLevelMessage(deviceId: number, level: number): number[];
export function rawValue(param: Param, spec: MidiParamSpec, value: number | string): number;
export function pedalSlotFor(recipeIndex: number, recipeLength: number, firstSlotIsInput?: boolean): number;
export interface PedalMessage { bytes: number[]; label: string; optional?: boolean }
export function recipeToMessages(
  recipe: Recipe, effectsById: Map<string, Effect>, midiMap: MidiMap, deviceId: number,
  options?: { clearSlotsUpTo?: number; name?: string; nameLength?: number; level?: number; firstSlotIsInput?: boolean },
): PedalMessage[];

// --- Patch data (PTCF) ---

export interface PatchEffect { slot: number; on: boolean; zoomId: number; [key: string]: unknown }
export interface Patch { name: string; effects: PatchEffect[]; [key: string]: unknown }
export function sevenToEight(seven: Bytes): number[];
export function eightToSeven(eight: Bytes): number[];
export function zoomChecksum(data: Bytes): number;
export function parseCurrentPatchDump(message: Bytes): { data: Uint8Array; checksumOk: boolean } | null;
export function requestBankInfo(deviceId: number): number[];
export function isBankInfo(message: Bytes): boolean;
export function parseBankInfo(message: Bytes): { patchCount: number; patchLength: number; patchesPerBank: number } | null;
export function requestSlotPatch(deviceId: number, bank: number, program: number): number[];
export function isSlotPatchDump(message: Bytes): boolean;
export function parseSlotPatchDump(message: Bytes): { bank: number; program: number; data: Uint8Array; checksumOk: boolean } | null;
export function parsePTCF(data: Bytes): Patch;
export function isEmptyPatch(patch: Patch): boolean;
export function buildPatch(
  template: Bytes, recipe: Recipe, effectsById: Map<string, Effect>, midiMap: MidiMap, name: string,
  rawValueFor: typeof rawValue, nameLength?: number,
): Uint8Array | number[];
export function slotWriteMessage(deviceId: number, bank: number, program: number, data: Bytes): number[];
export function valueFromRaw(param: Param, spec: MidiParamSpec, raw: number): { value: number | string | undefined; exact: boolean };
export function isSkippedId(zoomId: number): boolean;
export function patchToRecipe(patch: Patch, effects: Effect[], midiMap: MidiMap, pedalId: PedalId):
  { recipe: Recipe & { source: 'pedal' }; notes: string[] };
export function requestCurrentPatch(deviceId: number): number[];

// --- Backup files ---

export const BACKUP_FORMAT: 'msplus.patch-backup';
export const BACKUP_VERSION: number;
export const LEGACY_BACKUP_FORMATS: string[];
export interface BackupJson {
  format: string; version: number; pedal: string; firmware: string | null; createdAt: string; patchesPerBank: number;
  patches: { number: number; bank: number; program: number; name: string; effectIds: string[]; data: string }[];
}
export function hexToBytes(text: unknown): Uint8Array | null;
export function makeBackup(
  input: { pedalName: string; firmware: string | null; patchesPerBank: number; patches: { bank: number; program: number; data: Bytes }[]; now?: Date },
  options?: { format?: string },
): BackupJson;
export function isPatchBackup(json: unknown): json is BackupJson;
export interface BackupSlot {
  number: number; bank: number; program: number; name: string; empty: boolean;
  effects: { position: number; on: boolean; zoomId: number }[]; data: Uint8Array | null; error: string | null;
}
export function readBackup(json: unknown): {
  format: string; pedalName: string; profile: PedalProfile | null; firmware: string | null;
  createdAt: string | null; patchesPerBank: number; slots: BackupSlot[];
};

// --- Live sync ---

export type KnownState = Map<string, string>;
export function paramKey(bytes: Bytes): string | null;
export function liveDiff(messages: PedalMessage[], known: KnownState | null): PedalMessage[];
export function applySent(known: KnownState | null, messages: PedalMessage[], ok: boolean[]): KnownState;
export function applyIncoming(known: KnownState | null, data: Bytes): KnownState | null;

// --- Connection (any MIDI transport) ---

export interface Transport {
  name: string;
  send(bytes: Bytes): void;
  listen(callback: (data: Uint8Array) => void): void;
  close(): void;
}
export type LogFn = (direction: 'in' | 'out' | 'info', bytes: Bytes | null, note?: string) => void;
export const REPLY_TIMEOUT_MS: number;
export const SLOW_REPLY_TIMEOUT_MS: number;
export type Identity = NonNullable<ReturnType<typeof parseIdentityReply>>;
export class PedalConnection {
  constructor(transport: Transport, options?: { log?: LogFn });
  transport: Transport;
  pedal: Identity['pedal'];
  identity: Identity | null;
  onUnsolicited: ((data: Uint8Array) => void) | null;
  closed: boolean;
  send(bytes: Bytes, note?: string): void;
  request(bytes: Bytes, match: (data: Uint8Array) => boolean, note?: string, timeoutMs?: number): Promise<Uint8Array | null>;
  close(): void;
}
export function connectPedal(transports: Transport[], options?: { log?: LogFn; timeoutMs?: number }):
  Promise<{ connection: PedalConnection; identity: Identity }>;
export function sendMessages(
  connection: PedalConnection, messages: PedalMessage[], onProgress?: (done: number, total: number) => void,
  options?: { echoTimeout?: number },
): Promise<{ sent: number; accepted: number; unchanged: string[]; failed: string[]; ok: boolean[] }>;
export function readCurrentPatch(connection: PedalConnection): Promise<Uint8Array | null>;
export function readSlot(connection: PedalConnection, bank: number, program: number, note?: string):
  Promise<{ bank: number; program: number; data: Uint8Array; checksumOk: boolean } | null>;
export interface SlotPatch { bank: number; program: number; data: Bytes }
export interface WriteSession { connection: PedalConnection; patchesPerBank: number; empty: Set<number> }
export function downloadAll(connection: PedalConnection, onProgress?: (done: number, total: number) => void): Promise<{
  info: { patchCount: number; patchLength: number; patchesPerBank: number };
  patches: { bank: number; program: number; data: Uint8Array }[]; failed: number[]; session: WriteSession;
}>;
export function sessionEmpty(session: WriteSession): number[];
export type PedalWriteErrorCode =
  'no-backup' | 'not-empty-in-backup' | 'read-failed' | 'not-empty' | 'no-confirm' | 'readback-mismatch' | 'no-room';
export class PedalWriteError extends Error {
  constructor(code: PedalWriteErrorCode, message: string, number?: number | null);
  code: PedalWriteErrorCode;
  number: number | null;
  written: boolean;
}
export function writeSlotIfEmpty(
  connection: PedalConnection, session: WriteSession, number: number, build: (template: Uint8Array) => Bytes,
): Promise<{ number: number; bank: number; program: number; data: Uint8Array }>;
export function loadSetlist<T>(
  connection: PedalConnection, session: WriteSession, items: T[], build: (item: T, template: Uint8Array, index: number) => Bytes,
  options?: { from?: number; onProgress?: (done: number, total: number, number: number) => void },
): Promise<{ numbers: (number | null)[]; error: PedalWriteError | null }>;
export function slotNumber(bank: number, program: number, patchesPerBank: number): number;
export function slotPosition(number: number, patchesPerBank: number): { bank: number; program: number };
export function isEmptyData(data: Bytes): boolean;
export function emptySlotNumbers(patches: SlotPatch[], patchesPerBank: number): number[];
export function findEmptyRun(emptyNumbers: Iterable<number>, count: number, from?: number): number[] | null;
export function formatLogLine(direction: 'in' | 'out' | 'info', bytes: Bytes | null, note?: string | null, now?: Date): string;
