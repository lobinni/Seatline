# Deployment address book

Every contract address used by the scripts, the tests and the web application is read from this
folder. Nothing anywhere else hard-codes an address.

## Files

| File | Purpose |
| --- | --- |
| `genlayer-studionet.json` | GenLayer Studionet, chain id 61999 |

## Fields

| Field | Meaning |
| --- | --- |
| `network` | Stable key used by scripts and the application |
| `chainId` | Numeric chain id the address belongs to |
| `rpcUrl` | JSON-RPC endpoint used for reads and writes |
| `explorer` | Block explorer base URL, empty when unavailable |
| `currency` | Native gas symbol |
| `faucet` | How to obtain test gas on this network |
| `confirmations` | Blocks to wait before a write is considered final |
| `contracts.seatline` | Address of the apportionment contract, empty until published |
| `deployedAt` | ISO timestamp of the recorded deployment |
| `deploymentTx` | Transaction hash of the deployment |
| `bytecodeHash` | Recorded digest of the published source, when the toolchain reports one |

## Replacing an address

1. Publish the contract, or obtain the address you intend to use.
2. Set `contracts.seatline` in the file for the network you are targeting.
3. Record `deploymentTx` if you want read-only verification to compare receipts.
4. Re-run the read-only verification step. It re-reads the network and compares the records.

The web application resolves addresses in this order, so a temporary override never requires a
rebuild:

1. `VITE_SEATLINE_ADDRESS` build variable.
2. The address stored in browser local storage under `seatline.address.<chainId>`.
3. `contracts.seatline` from this folder.
4. `public/deployment.json`, which the live run script rewrites after a successful deployment.

## Adding a network

Copy `genlayer-studionet.json`, change `network`, `chainId`, `rpcUrl` and the remaining
metadata, then add the file name to `src/config/networks.ts`.
