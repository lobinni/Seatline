# Deployment guide

This guide produces a fresh, real deployment on GenLayer Studionet. It never reuses a recorded
address or a canned record. Every address written here lands in the deployment address book,
which is the only place the application and the scripts read addresses from.

## 1. Prerequisites

* Node.js 22 or newer and Python 3.11 or newer.
* The GenLayer toolchain used to publish `contracts/main.py`. The toolchain records the SDK
  revision it used; the deployment evidence stores that revision next to the address.
* An identity with gas on the target network. Studionet funds accounts through the
  `sim_fundAccount` request exposed by the endpoint.

Never commit a private key. Ephemeral identities used by a run are generated for that run and
appear only in the evidence file.

## 2. Choose a network

Networks live in `deployments/`. Each file carries the chain id, the RPC endpoint, the
explorer, the funding method and the contract address.

| File | Network |
| --- | --- |
| `genlayer-studionet.json` | Studionet, chain 61999, `https://studio.genlayer.com/api` |

To point at a different endpoint, edit that file. Nothing else in the repository contains an
address or an RPC URL.

## 3. Deploy and exercise the contract

Run the live run script with the network key:

    node scripts/run.mjs --network genlayer-studionet

The script will:

1. Confirm the endpoint reports the chain id recorded in the address book.
2. Create two distinct ephemeral identities, the planner and the delegate, and fund both.
3. Publish `contracts/main.py` and record the returned contract address.
4. Draft a proposal, prove that the planner cannot settle it, then settle it from the delegate.
5. Attempt a second settlement and confirm it is rejected.
6. Read both records back from the network and store them as evidence.
7. Write the address, transaction and timestamp back into the address book, and rewrite
   `public/deployment.json` for the application.

Pass `--overwrite` to replace an existing evidence file, or `--out <path>` to write elsewhere.

## 4. Publish the address to the application

The application resolves addresses in this order:

1. `VITE_SEATLINE_ADDRESS` at build time.
2. The value stored in browser local storage under `seatline.address.<chainId>`.
3. `contracts.seatline` in the matching `deployments/*.json` file.
4. `public/deployment.json`, rewritten by the live run.

For a permanent change, edit the address book and rebuild. For a temporary change during a
testing session, paste the address into the address panel in the application; it is kept in the
browser only and never written back to the repository.

## 5. Verify without writing

Read-only verification re-reads the network and compares it against the recorded evidence:

    node scripts/verify.mjs --network=genlayer-studionet

It fails loudly when the chain id differs, when the address book holds no address, when a
recorded receipt is not finalised, or when a stored record no longer matches what the network
returns. It performs no writes and is safe to run against a shared deployment.

## 6. Multiple deployments

Keep one address book file per network. Switching networks is a matter of selecting a different
file; no code changes and no rebuild are required to move an address.
