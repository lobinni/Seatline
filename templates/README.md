# Templates

Templates are starting points, not deployments. Nothing in this folder is an address, a
receipt or a record, and none of it is sent to a network. The live deployment used by the
guides is `0x086dFd7B7109978b037F534569de4c1be40620aA` on GenLayer Studionet, chain 61999.

## Files

| File | Purpose |
| --- | --- |
| `skeleton.py` | Minimal Intelligent Contract with the same lifecycle and rejection style |
| `proposal-input.json` | Blank draft input with every field explained |
| `record-schema.json` | Field-by-field schema of the JSON returned by `record(id)` |

## Using a template

1. Copy `skeleton.py` when you want a second, independent deployment. Keep the guard order
   and the status vocabulary `DRAFT`, `RATIFIED` and `FROZEN` so that existing readers
   continue to work against both deployments.
2. Fill `proposal-input.json` with your own codes, year, seat count and delegate. The
   contract unit tests read the same shape, so a filled template can be asserted without
   touching the network.
3. Use `record-schema.json` when integrating against `record(id)`. Ids start at 1, unknown
   ids return an empty string, and settled records carry `populations` and `allocation`.

## Filled example for a manual run

| Field | Value |
| --- | --- |
| `left` | `KEN` |
| `right` | `UGA` |
| `year` | `2022` |
| `seats` | `11` |
| `delegate` | A second wallet address, different from the planner |

Submit it from the planner wallet, confirm the record reads `DRAFT`, confirm a settlement
attempt from the planner is rejected with `DELEGATE_REQUIRED`, then settle from the delegate
and confirm the status becomes `RATIFIED` or `FROZEN`.

The complete section-by-section sequence is `docs/manual-test-plan.md`.

## Replacing an address

Templates never carry an address. After you publish, write the address into
`deployments/genlayer-studionet.json`. See `deployments/README.md` for the resolution order
used by the application.
