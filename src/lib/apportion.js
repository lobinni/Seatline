export const REGIONS = ["KEN", "UGA", "BRA", "IND", "CAN", "JPN", "FRA", "DEU"];

export const YEAR_MIN = 2000;
export const YEAR_MAX = 2022;
export const SEATS_MIN = 3;
export const SEATS_MAX = 51;

/**
 * Largest-remainder apportionment over an ordered pair of constituencies.
 * Integer quotas are floored, every leftover seat goes to the larger remainder
 * and an equal remainder is broken by the lexicographically greater code.
 */
export function allocate(counts, seats, codes) {
  const total = counts[0] + counts[1];
  if (!Number.isFinite(total) || total <= 0) {
    throw new Error("TOTAL_ZERO");
  }
  if (!Number.isInteger(seats) || seats <= 0) {
    throw new Error("SEATS_UNUSABLE");
  }

  const allocation = [
    Math.floor((counts[0] * seats) / total),
    Math.floor((counts[1] * seats) / total),
  ];

  if (allocation[0] + allocation[1] < seats) {
    const remainder0 = (counts[0] * seats) % total;
    const remainder1 = (counts[1] * seats) % total;
    let pick;
    if (remainder0 > remainder1) pick = 0;
    else if (remainder1 > remainder0) pick = 1;
    else pick = codes[0] > codes[1] ? 0 : 1;
    allocation[pick] += 1;
  }

  return { allocation, frozen: allocation[0] === 0 || allocation[1] === 0 };
}

/** Mirrors the contract's draft() guards exactly, without touching the chain. */
export function validateDraft(input) {
  const planner = String(input.planner || "").trim().toLowerCase();
  const delegate = String(input.delegate || "").trim().toLowerCase();
  const left = String(input.left || "").trim().toUpperCase();
  const right = String(input.right || "").trim().toUpperCase();
  const year = Number(input.year);
  const seats = Number(input.seats);

  if (!planner || !delegate || delegate === planner || /^0x0{40}$/.test(delegate)) {
    return { ok: false, error: "INDEPENDENT_DELEGATE_REQUIRED" };
  }
  if (!REGIONS.includes(left) || !REGIONS.includes(right) || left === right) {
    return { ok: false, error: "INVALID_REGIONS" };
  }
  if (
    !Number.isInteger(year) ||
    year < YEAR_MIN ||
    year > YEAR_MAX ||
    !Number.isInteger(seats) ||
    seats < SEATS_MIN ||
    seats > SEATS_MAX
  ) {
    return { ok: false, error: "INVALID_RULE" };
  }
  return { ok: true, error: null, value: { left, right, year, seats, delegate } };
}

/** Largest value the contract accepts as a single observation of this series. */
export const OBSERVATION_MAX = 1e13;

/**
 * Mirrors the contract's census guards for the ordered observation pair.
 * Both values absent means the series could not be read, one value absent means
 * a code has no row for the selected year, and anything outside the observable
 * range means the row itself is malformed.
 */
export function validateCounts(counts) {
  const pair = [Number(counts[0]), Number(counts[1])];
  if (!Number.isInteger(pair[0]) || !Number.isInteger(pair[1])) {
    return { ok: false, error: "INVALID_ROW" };
  }
  if (pair[0] === 0 && pair[1] === 0) {
    return { ok: false, error: "SERIES_UNAVAILABLE" };
  }
  if (pair[0] === 0 || pair[1] === 0) {
    return { ok: false, error: "INCOMPLETE_SERIES" };
  }
  if (pair[0] < 0 || pair[1] < 0 || pair[0] > OBSERVATION_MAX || pair[1] > OBSERVATION_MAX) {
    return { ok: false, error: "INVALID_ROW" };
  }
  return { ok: true, error: null, value: pair };
}

/** Parses the JSON record returned by the contract. Returns null when malformed. */
export function parseRecord(raw) {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return n.toLocaleString("en-US");
}

export function shortAddress(address) {
  const a = String(address || "");
  if (a.length < 14) return a;
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}
