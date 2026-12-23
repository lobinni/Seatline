# Protocol

## Purpose

Two constituencies share one council. The planner who opens a proposal must not be able to
supply the population figures or to approve their own plan, and a split that removes every seat
from one side must not be recorded as a fair result.

## Roles

| Role | Who | Can do |
| --- | --- | --- |
| Planner | Any address | `draft(...)` once per proposal |
| Delegate | A second address named at draft time | `ratify(...)` exactly once |
| Validators | GenLayer validators | Read the published series independently and agree on the ordered counts |
| Reader | Any address or unconnected page | `total()`, `record(id)` |

The planner address and the delegate address must differ, and the zero address is rejected.
Distinct addresses only establish distinct signers; nothing about identity is verified.

## Lifecycle

1. **DRAFT.** The planner submits two distinct supported codes, a year, a seat count and the
   delegate address. The record is written with status `DRAFT` and an integer id starting at 1.
2. **Consensus.** The delegate calls `ratify(id)`. Every validator fetches the published series
   for exactly the codes and the year stored on the proposal, and the ordered pair of counts
   must agree exactly before the allocation can be computed.
3. **RATIFIED** or **FROZEN.** The contract writes the final record. A second settlement
   attempt reverts with `PLAN_FINAL`. Changing any rule means drafting a new proposal.

## Decision rule

* The series is read for the ordered codes stored on the proposal, in that order.
* A missing, repeated, non-numeric or non-positive observation aborts settlement.
* Integer quotas are computed by rounding down.
* Any seat left over goes to the larger remainder.
* Equal remainders are broken by the lexicographically greater constituency code.
* If either side ends with zero seats the status is `FROZEN`; otherwise it is `RATIFIED`.
* Both outcomes are final.
* Validator disagreement aborts settlement and leaves the plan retryable in `DRAFT`.

## Bounds

| Parameter | Bounds |
| --- | --- |
| Codes | KEN, UGA, BRA, IND, CAN, JPN, FRA, DEU |
| Year | 2000 to 2022 inclusive |
| Seats | 3 to 51 inclusive |
| Records | Ids start at 1 and increase by one per draft |

## Rejection codes

| Code | Raised when |
| --- | --- |
| `INDEPENDENT_DELEGATE_REQUIRED` | Delegate equals the planner, or is the zero address |
| `INVALID_REGIONS` | A code is unsupported, or both codes are equal |
| `INVALID_RULE` | Year or seat count is outside the bounds |
| `UNKNOWN_PLAN` | The record number was never drafted |
| `PLAN_FINAL` | The record is already settled |
| `DELEGATE_REQUIRED` | The caller is not the named delegate |
| `SERIES_UNAVAILABLE` | The published endpoint did not answer |
| `INVALID_ROW` | A row of the published series is malformed |
| `INVALID_OBSERVATION` | An observation is repeated, non-numeric or not positive |
| `INCOMPLETE_SERIES` | Fewer than two codes matched the selected year |
| `NO_CONSENSUS` | Validators did not agree on the ordered counts |

Every rejection aborts the transaction. Nothing is written, and a rejected settlement leaves
the record in `DRAFT` where the delegate may retry.

## Data source

The contract reads the published population series through the nondeterministic web getter and
the ordered counts are only accepted after strict equivalence across validators. The endpoint
is the module constant `SOURCE` in `contracts/main.py`. Final records retain exactly the counts
that were agreed, and the record does not store a citation.

## Limits

* Records are immutable once settled; there is no cancellation, appeal or revision.
* An unavailable delegate permanently stalls a proposal in `DRAFT`.
* The contract holds no funds, transfers no value and executes no vote.
* A frozen record is a final outcome, not a warning to be cleared later.
