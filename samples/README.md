# Samples

Deterministic inputs and expected outputs for the allocation rule, plus the checklist a
steward walks through during a manual run. Samples are never sent to a network: the live
contract reads the published series itself, so a live run asserts invariants rather than
memorised numbers.

## Files

| File | Covers |
| --- | --- |
| `settled-allocation.json` | Largest-remainder split where both sides keep a seat |
| `frozen-allocation.json` | A split that removes all representation from one side |
| `remainder-tie.json` | Equal remainders resolved by the lexicographically greater code |
| `manual-run.json` | Rule cases to type into the walkthrough, and the invariants to assert on chain |

## Running the automated checks

| Command | Effect |
| --- | --- |
| `node --test tests/` | Asserts every sample against the allocation implementation and an independent quota-rule oracle |
| `python3 -m unittest discover -s tests` | Executes the real contract on an isolated host stub |

Both suites must be green before a manual or scripted live run.

## Using the samples during a manual run

1. Open `manual-run.json` and pick a rule case.
2. Enter its counts and seat count in the rule walkthrough on the site. The walkthrough
   computes locally and never touches the network. The allocation must equal the case's
   expected allocation and the status chip must match the expected status.
3. For the live contract, do not expect those numbers. The contract reads the published
   population series for the codes and year on the record, and validators must agree on it.
   Assert the invariants listed under `liveInvariants` instead.

## Invariants that hold on every live record

* `allocation` sums to `seats`.
* `populations` is a pair of strictly positive integers in the order of `codes`.
* Status `RATIFIED` means both entries of `allocation` are at least 1.
* Status `FROZEN` means at least one entry of `allocation` is 0.
* A settled record never changes when it is read again.
* `total()` equals the highest record id that exists.

The full manual sequence, section by section, is in `docs/manual-test-plan.md`.
