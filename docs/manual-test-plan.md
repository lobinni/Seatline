# Manual test plan

A browser-only run against the live deployment. No script is required, no private key is
committed, and no sample data is used. Allow roughly twenty minutes.

Live target used by this plan:

| Item | Value |
| --- | --- |
| Network | GenLayer Studionet, chain 61999 |
| Endpoint | `https://studio.genlayer.com/api` |
| Contract | `0x086dFd7B7109978b037F534569de4c1be40620aA` |

## Before you start

1. Install dependencies once with `npm ci`.
2. Start the site with `npm run dev`, or use the published build.
3. Prepare two browser wallet identities with gas on Studionet: a **planner** and a
   **delegate**. They must be different addresses.
4. Confirm the wallet is on chain 61999 with the endpoint above.

## Section 1 — Read the network without a wallet

| # | Action | Expected |
| --- | --- | --- |
| 1 | Open the site | The header shows GenLayer Studionet and chain 61999 |
| 2 | Scroll to the live readout | The panel lists the endpoint, the chain id and a current block number |
| 3 | Inspect the address row | The address matches the contract above, labelled as coming from the address book |
| 4 | Read the status lines | The contract answered and reports how many records exist |
| 5 | Refresh the readout | The block number moves; nothing else changes |

A fresh deployment reports zero records and states that the registry is empty. That is the
correct empty state, not an error.

## Section 2 — Verify the address resolution

| # | Action | Expected |
| --- | --- | --- |
| 1 | Clear the contract address in the address panel | The readout reports that no address is configured; the records table explains how to add one |
| 2 | Paste the contract address and apply | The readout recovers and the records table returns to the chain state |
| 3 | Reload the page | The override persists for this browser only; the address book value is unchanged in the repository |

## Section 3 — Check the guards before spending anything

| # | Action | Expected |
| --- | --- | --- |
| 1 | Open the draft desk with the planner wallet connected | The guard list marks the draft guards as passing |
| 2 | Set the delegate to the planner address | `INDEPENDENT_DELEGATE_REQUIRED` is marked as failing and the submit button is disabled |
| 3 | Set both constituencies to the same code | `INVALID_REGIONS` is marked as failing |
| 4 | Set the year to 1999 or the seats to 2 | `INVALID_RULE` is marked as failing |
| 5 | Restore valid values | All draft guards pass and the submit button enables |

## Section 4 — Draft from the planner

| # | Action | Expected |
| --- | --- | --- |
| 1 | Choose two distinct codes, a supported year, a supported seat count and the delegate address | The form is valid |
| 2 | Submit the draft and confirm in the wallet | A transaction hash appears under last submission |
| 3 | Wait for the receipt to finalise | The readout reports one more record |
| 4 | Inspect the new row in the records table | Status `DRAFT`, your two codes, no populations and no allocation |

## Section 5 — Prove the planner cannot settle

| # | Action | Expected |
| --- | --- | --- |
| 1 | Enter the new record number and settle from the planner wallet | The wallet or the network rejects the write with `DELEGATE_REQUIRED` |
| 2 | Refresh the readout | The record still reads `DRAFT` |

A rejection here is the expected result. A success means the run has failed.

## Section 6 — Settle from the delegate

| # | Action | Expected |
| --- | --- | --- |
| 1 | Switch the wallet to the delegate identity | The header account shows the delegate address |
| 2 | Settle the same record number | The transaction is accepted and finalises |
| 3 | Refresh the readout | The status becomes `RATIFIED` or `FROZEN` |
| 4 | Inspect the row | `populations` holds the agreed pair and `allocation` sums to the requested seat count |
| 5 | Settle the same number again | Rejected with `PLAN_FINAL`, record unchanged |

## Section 7 — Exercise the rule walkthrough

The walkthrough computes locally and never touches the network.

| # | Action | Expected |
| --- | --- | --- |
| 1 | Load the worked example | Floored quota, remainder and total observed fill in |
| 2 | Move the seat slider to 3 and then to 51 | The allocation always sums to the selected seat count |
| 3 | Enter two equal counts | The leftover seat goes to the lexicographically greater code |
| 4 | Enter a count that leaves one side with no seat | The status chip reads `FROZEN` and the copy explains why |

## Section 8 — Confirm the read-only path

| # | Action | Expected |
| --- | --- | --- |
| 1 | Disconnect the wallet or use a private window | Every section still reads correctly |
| 2 | Run `node scripts/verify.mjs --network=genlayer-studionet` | It ends with `Read-only verification passed` |
| 3 | Check the repository | `deployments/` and `public/deployment.json` were not modified by the verification |

## Recording the run

Note the record ids you created, their final status and the transaction hashes, and keep them
next to any evidence file. Evidence lives in `evidence/` and is never read by the application.

## What a manual run does not prove

* It does not prove where the agreed counts came from. The record stores no citation.
* It does not establish identity. Distinct addresses establish distinct signers only.
* It does not move value. The contract holds no funds and executes no vote.
