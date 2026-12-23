# Evidence

Evidence is produced by running the live scripts against a real deployment. Nothing in this
folder is committed as a result, and no file here is read by the application.

| File | Produced by | Contains |
| --- | --- | --- |
| `live-run.json` | `scripts/run.mjs` | Chain id, source digest, the planner and delegate addresses, transaction hashes with their finalised status and leader execution, and the records read back after settlement |

## Boundaries

* Evidence proves that a transaction reached `FINALIZED` with a successful leader execution at
  a point in time on a named network. It does not prove where the agreed counts came from.
* A receipt recorded here can be re-read by anyone with the chain id and the transaction hash.
* Re-running the live script writes a new file. It never overwrites an existing one unless
  `--overwrite` is passed explicitly.
* The read-only verification step performs no writes and can be run against a shared
  deployment at any time.
