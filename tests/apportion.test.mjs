import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { allocate, validateDraft, validateCounts, parseRecord, REGIONS } from "../src/lib/apportion.js";

const sample = (name) => JSON.parse(readFileSync(path.join(process.cwd(), "samples", name), "utf8"));

/**
 * Independent oracle: the quota rule. An allocation is admissible when every
 * side lands between its floor and its ceiling quota. For two sides exactly one
 * allocation is normally admissible; the ambiguous case is resolved by picking
 * the allocation closest to the exact quota, then by the greater code.
 */
function oracle(counts, seats, codes) {
  const total = counts[0] + counts[1];
  const exact = counts.map((c) => (c * seats) / total);
  const lo = exact.map((q) => Math.floor(q));
  const hi = exact.map((q) => Math.ceil(q));

  const candidates = [];
  for (let a = 0; a <= seats; a += 1) {
    const b = seats - a;
    if (a >= lo[0] && a <= hi[0] && b >= lo[1] && b <= hi[1]) candidates.push([a, b]);
  }
  assert(candidates.length > 0, "quota rule produced no admissible allocation");

  candidates.sort((x, y) => {
    const dx = Math.abs(x[0] - exact[0]);
    const dy = Math.abs(y[0] - exact[0]);
    if (dx !== dy) return dx - dy;
    if (codes[0] === codes[1]) return 0;
    return codes[0] > codes[1] ? -1 : 1;
  });
  return candidates[0];
}

test("settled sample matches the contract allocation", () => {
  const { input, expected } = sample("settled-allocation.json");
  const result = allocate(input.counts, input.seats, input.codes);
  assert.deepEqual(result.allocation, expected.allocation);
  assert.equal(result.frozen, expected.frozen);
});

test("a zero seat for either side freezes the plan", () => {
  const { input, expected } = sample("frozen-allocation.json");
  const result = allocate(input.counts, input.seats, input.codes);
  assert.deepEqual(result.allocation, expected.allocation);
  assert.equal(result.frozen, true);
  assert.equal(expected.status, "FROZEN");
});

test("equal remainders are broken by the lexicographically greater code", () => {
  const { input, expected } = sample("remainder-tie.json");
  const result = allocate(input.counts, input.seats, input.codes);
  assert.deepEqual(result.allocation, expected.allocation);
});

test("every sample agrees with an independent ranking oracle", () => {
  for (const name of [
    "settled-allocation.json",
    "frozen-allocation.json",
    "remainder-tie.json",
  ]) {
    const { input } = sample(name);
    const result = allocate(input.counts, input.seats, input.codes);
    assert.deepEqual(result.allocation, oracle(input.counts, input.seats, input.codes), name);
  }
});

test("allocation always spends exactly the requested seats", () => {
  for (const seats of [3, 5, 7, 11, 29, 51]) {
    for (const [a, b] of [[1, 1], [999, 1], [54252461, 47312719], [7, 13]]) {
      const { allocation } = allocate([a, b], seats, ["KEN", "UGA"]);
      assert.equal(allocation[0] + allocation[1], seats, `${a}/${b}/${seats}`);
    }
  }
});

test("draft guards reject a planner who supplies their own delegate", () => {
  const base = {
    planner: "0x1111111111111111111111111111111111111111",
    delegate: "0x2222222222222222222222222222222222222222",
    left: "KEN",
    right: "UGA",
    year: 2022,
    seats: 11,
  };
  assert.equal(validateDraft(base).ok, true);
  assert.equal(validateDraft({ ...base, delegate: base.planner }).error, "INDEPENDENT_DELEGATE_REQUIRED");
  assert.equal(validateDraft({ ...base, delegate: "0x0000000000000000000000000000000000000000" }).error, "INDEPENDENT_DELEGATE_REQUIRED");
  assert.equal(validateDraft({ ...base, left: "UGA" }).error, "INVALID_REGIONS");
  assert.equal(validateDraft({ ...base, right: "XXX" }).error, "INVALID_REGIONS");
  assert.equal(validateDraft({ ...base, year: 1999 }).error, "INVALID_RULE");
  assert.equal(validateDraft({ ...base, year: 2023 }).error, "INVALID_RULE");
  assert.equal(validateDraft({ ...base, seats: 2 }).error, "INVALID_RULE");
  assert.equal(validateDraft({ ...base, seats: 52 }).error, "INVALID_RULE");
});

test("census guards separate an absent series, a missing row and a malformed row", () => {
  assert.equal(validateCounts([10, 20]).ok, true);
  assert.equal(validateCounts([54252461, 47312719]).ok, true);
  assert.equal(validateCounts([0, 0]).error, "SERIES_UNAVAILABLE");
  assert.equal(validateCounts([0, 47312719]).error, "INCOMPLETE_SERIES");
  assert.equal(validateCounts([54252461, 0]).error, "INCOMPLETE_SERIES");
  assert.equal(validateCounts([20, -1]).error, "INVALID_ROW");
  assert.equal(validateCounts([1.5, 20]).error, "INVALID_ROW");
  assert.equal(validateCounts([1e14, 47312719]).error, "INVALID_ROW");
  assert.equal(validateCounts([1e13, 47312719]).ok, true);
});

test("record parsing tolerates the empty read of an unknown number", () => {
  assert.equal(parseRecord(""), null);
  assert.equal(parseRecord("not json"), null);
  const record = parseRecord(readFileSync(path.join(process.cwd(), "samples", "settled-allocation.json"), "utf8"));
  assert.equal(record.expected.status, "RATIFIED");
});

test("the supported region catalog is stable", () => {
  assert.deepEqual(REGIONS, ["KEN", "UGA", "BRA", "IND", "CAN", "JPN", "FRA", "DEU"]);
});
