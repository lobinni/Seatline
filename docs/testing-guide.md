# Live contract testing guide

Everything below runs against a contract published by you on GenLayer Studionet. There is no
fixture address, no recorded receipt and no pre-filled record anywhere in this guide. If the
network has not been written to by you in this session, the steps fail rather than fall back to
sample data.

## Before you start

| Item | Where it comes from |
| --- | --- |
| Chain id and endpoint | `deployments/genlayer-studionet.json` (61999, `https://studio.genlayer.com/api`) |
| Live reference deployment | `0x086dFd7B7109978b037F534569de4c1be40620aA` |
| Contract address for your run | Written by your own deployment run |
| Gas | The `sim_fundAccount` request exposed by the endpoint |
| Planner identity | Generated for the run, or your browser wallet |
| Delegate identity | A second address you also control |

Two distinct identities are mandatory. The contract rejects a proposal whose delegate is the
planner, so a single-account run stops at the first write by design.

## Step 1 — Confirm the endpoint

Ask the endpoint for its chain id and compare it with the address book. If they disagree, fix
the address book before anything else.

Then confirm the recorded contract address answers a read of `total()`. An address that does
not answer means the publish step never ran.

## Step 2 — Draft a proposal

Send a draft with two different supported codes, a year inside the supported range, a seat
count inside the supported range, and the delegate address.

Read `total()` afterwards. It must have advanced by exactly one, and `record(total())` must
return a record whose status is `DRAFT`. This is the first assertion of the run: the id is
real, it was created by your transaction, and it appears in no sample file.

## Step 3 — Prove the planner cannot settle

Call `ratify` with the new record number from the planner identity. It must be rejected with
`DELEGATE_REQUIRED`, and the record must still read `DRAFT` afterwards.

A rejection here is the expected result. Treat a success as a failure of the run.

## Step 4 — Settle from the delegate

Switch to the delegate identity and call `ratify` with the record number. The contract reads
the published series itself; every validator fetches it independently and the ordered pair of
counts must agree exactly. Wait for the receipt to reach `FINALIZED` with `MAJORITY_AGREE` and a
successful leader execution.

Read the record again. The status must now be `RATIFIED` or `FROZEN`, `populations` must be the
agreed pair for that year, and `allocation` must sum to the requested seat count.

Call `ratify` again. It must be rejected with `PLAN_FINAL`, and the stored record must be
identical to the previous read.

## Step 5 — Exercise the rejection paths

Each of these must be rejected and leave the stored record untouched:

| Attempt | Expected rejection |
| --- | --- |
| Draft with the planner as delegate | `INDEPENDENT_DELEGATE_REQUIRED` |
| Draft with a repeated or unknown code | `INVALID_REGIONS` |
| Draft with a year or seat count out of bounds | `INVALID_RULE` |
| Settle an unknown record number | `UNKNOWN_PLAN` |
| Settle from an identity that is not the delegate | `DELEGATE_REQUIRED` |
| Settle while the published endpoint is unreachable | `SERIES_UNAVAILABLE` |
| Settle while a code has no row for that year | `INCOMPLETE_SERIES` |
| Settle a record that is already settled | `PLAN_FINAL` |

## Step 6 — Verify read-only

Run the read-only verification step. It re-reads the network and checks the chain id, that the
address book holds an address, that every recorded receipt is finalised, and that every stored
record still equals what the network returns. It performs no writes.

## Step 7 — Read from the application

Open the application, confirm the network indicator shows chain 61999, and check the address
panel shows the address from your address book. The console reads `total()` and the individual
records directly from the endpoint, so what you see is what the network holds.

If the address panel is empty, the publish step has not written an address yet. Paste the
address to load it for the current browser session, or rebuild after updating the address book.

## What this does not prove

* Agreed counts are the validators' reading of the published source. The record does not store
  a citation, and the endpoint may lag or revise a historical figure before settlement.
* Distinct addresses establish distinct signers only.
* A frozen record is a final outcome for that proposal, not a correction request.
* Nothing here transfers value, holds funds or executes a vote.
