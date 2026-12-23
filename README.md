# Seatline

Seatline is a GenLayer Intelligent Contract for bilateral council apportionment. A planner
opens a proposal with two constituencies, a population year, a seat count and an independent
delegate. Only that delegate may settle it, validators read the published population series and
must agree on the ordered counts, and the contract applies the largest-remainder rule. A result
that silences one side is frozen, never ratified.

## How it works

1. A planner calls `draft(left, right, year, seats, delegate)` with two distinct supported
   codes, a year between 2000 and 2022, a seat count between 3 and 51, and a delegate address
   that is not their own. The contract writes an immutable JSON record with status `DRAFT` and
   the next integer id, starting at 1.
2. The delegate calls `ratify(number)`. Every validator independently fetches the published
   population series for exactly the codes and the year stored on the proposal.
3. The ordered pair of counts must agree exactly across validators. A missing, repeated,
   non-numeric or non-positive observation, an unreachable source, or any disagreement aborts
   the transaction and leaves the record retryable in `DRAFT`.
4. The contract rounds every share down, awards leftover seats to the larger remainder and
   breaks an equal remainder by the lexicographically greater code.
5. The record becomes `RATIFIED` when both constituencies keep at least one seat, or `FROZEN`
   when one side loses every seat. Either outcome is final; a second settlement reverts with
   `PLAN_FINAL`.
6. Readers integrate with `total()` and `record(id)`. Ids start at 1, unknown ids return an
   empty string, and settled records carry `populations` and `allocation`.

## What the steward should see after following the instructions

* `python3 -m unittest discover -s tests` reports 15 tests, all `OK`.
* `node --test tests/` reports 9 tests, all `pass`.
* `node scripts/run.mjs --network genlayer-studionet` prints a contract address, then
  `draft`, `planner-ratify` (rejected as expected), `ratify` and `repeat` (rejected as
  expected), and finally the two records read back with their statuses.
* `node scripts/verify.mjs --network=genlayer-studionet` ends with
  `Read-only verification passed` and performs no writes.
* The address book and `public/deployment.json` now hold the same contract address.
* Opening the site shows the network badge for GenLayer Studionet, chain 61999, and the
  console reports the endpoint answer, the current block and the record count. With a fresh
  deployment the console states that the registry is empty rather than showing sample data.
* The address panel labels the address as coming from the address book, and the explorer link
  opens the deployed contract page.
* Drafting from a connected wallet creates record 1 with status `DRAFT`; settling it from the
  delegate wallet turns it into `RATIFIED` or `FROZEN`; attempting either write from the wrong
  identity is rejected with the code listed in `docs/protocol.md`.

## Layout

| Path | Contents |
| --- | --- |
| `contracts/main.py` | The canonical Intelligent Contract |
| `deployments/` | Per-network address books and the address-replacement rules |
| `docs/` | Protocol, deployment, live testing, manual testing, publishing guides |
| `samples/` | Deterministic inputs and expected outputs for the allocation tests |
| `templates/` | Contract skeleton, blank proposal input, record schema |
| `scripts/` | Live publish and transaction flow, plus read-only verification |
| `src/` | Web application: network access, protocol maths, interface |
| `tests/` | Contract unit tests on an isolated host stub, and allocation tests |
| `evidence/` | Output of live runs, with the boundaries it does and does not prove |

## Commands

| Command | Effect |
| --- | --- |
| `npm ci` | Install dependencies |
| `python3 -m unittest discover -s tests` | Run the contract unit tests against the host stub |
| `node --test tests/` | Run the allocation and guard tests |
| `npm run build` | Produce the static site in `dist/` |
| `npm run dev` | Start the local development server |
| `node scripts/run.mjs --network genlayer-studionet` | Publish the contract and execute a live transaction flow |
| `node scripts/verify.mjs --network=genlayer-studionet` | Re-read the network and compare it with recorded evidence |

## Contract

`contracts/main.py` exposes four functions.

| Function | Kind | Behaviour |
| --- | --- | --- |
| `draft(left, right, year, seats, delegate)` | write | Opens a proposal with an incrementing id |
| `ratify(number)` | write | Settles a proposal once, from the named delegate only |
| `record(number)` | read | Returns the JSON record, or an empty string for an unknown id |
| `total()` | read | Returns how many proposals exist |

Rules, bounds and rejection codes are specified in `docs/protocol.md`.

## Live deployment

| Item | Value |
| --- | --- |
| Network | GenLayer Studionet, chain 61999 |
| Endpoint | `https://studio.genlayer.com/api` |
| Contract | `0x086dFd7B7109978b037F534569de4c1be40620aA` |
| Explorer | `https://explorer-studio.genlayer.com/address/0x086dFd7B7109978b037F534569de4c1be40620aA` |

Guides: `docs/testing-guide.md` for a scripted live run, `docs/manual-test-plan.md` for a
manual run in the browser, `docs/deployment-guide.md` to publish your own instance.

## Replacing a contract address

Every address is read from `deployments/`. No source file contains a hard-coded address.

Resolution order used by the application:

1. `VITE_SEATLINE_ADDRESS` at build time.
2. Browser local storage under `seatline.address.<chainId>`.
3. `contracts.seatline` in the matching `deployments/*.json`.
4. `public/deployment.json`, rewritten after a successful live run.

Edit the address book and rebuild for a permanent change, or paste an address into the address
panel for a session-only override. Details in `deployments/README.md`.

## Publishing

GitHub push and Vercel build commands, with no database involved, are in
`docs/publishing.md`.

## Limits

* Records are immutable once settled. There is no cancellation, appeal or revision.
* An unavailable delegate permanently stalls a proposal in `DRAFT`.
* Agreed counts are the validators' reading of the published source; the record stores no
  citation.
* The contract holds no funds, transfers no value and executes no vote.

## License

ISC
