export type DraftInput = {
  planner?: string;
  delegate?: string;
  left?: string;
  right?: string;
  year?: number | string;
  seats?: number | string;
};

export type ValidationResult<T> = { ok: true; error: null; value: T } | { ok: false; error: string; value?: undefined };

export declare const REGIONS: string[];
export declare const YEAR_MIN: number;
export declare const YEAR_MAX: number;
export declare const SEATS_MIN: number;
export declare const SEATS_MAX: number;

export declare function allocate(
  counts: number[],
  seats: number,
  codes: string[],
): { allocation: [number, number]; frozen: boolean };

export declare function validateDraft(
  input: DraftInput,
): ValidationResult<{ left: string; right: string; year: number; seats: number; delegate: string }>;

export declare function validateCounts(counts: number[]): ValidationResult<[number, number]>;

export declare function parseRecord(raw: string): Record<string, unknown> | null;

export declare function formatNumber(value: number | string | bigint): string;

export declare function shortAddress(address: string): string;
