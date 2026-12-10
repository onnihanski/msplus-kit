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
  borrowsFrom?: PedalId;
  maxEffects: number;
  maxOtherEffects: number;
  maxPerCategory: Record<string, number>;
  categoryOrder: string[];
  data: { effects: string; rhythms?: string };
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
  dataVersion: string;
}

export type Loader = (path: string) => Promise<any>;

export const PEDALS: Record<'b2four' | 'g2four' | 'ms60bplus', PedalProfile>;
export const DEFAULT_PEDAL: PedalProfile;
export function getPedal(id: string): PedalProfile;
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
