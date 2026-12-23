import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { TransactionHashVariant } from "genlayer-js/types";

const ROOT = process.cwd();
const networkKey =
  (process.argv.find((a) => a.startsWith("--network=")) || "--network=genlayer-studionet").split(
    "=",
  )[1];
const book = JSON.parse(readFileSync(path.join(ROOT, "deployments", `${networkKey}.json`), "utf8"));
const address = book.contracts.seatline;

assert(
  typeof address === "string" && /^0x[0-9a-fA-F]{40}$/.test(address) && !/^0x0{40}$/.test(address),
  "No contract address recorded in the deployment address book",
);

const client = createClient({
  chain: { ...studionet, rpcUrls: { default: { http: [book.rpcUrl] } } },
});

const chainIdHex = await client.request({ method: "eth_chainId" });
assert.equal(Number(chainIdHex), book.chainId, "RPC chain id does not match the address book");
console.log(`Endpoint reports chain ${book.chainId}`);

const read = (functionName, args = []) =>
  client.readContract({
    address,
    functionName,
    args,
    transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
  });

const total = Number(await read("total", []));
console.log(`Contract ${address} reports ${total} record(s)`);

for (let id = 1; id <= total; id += 1) {
  const raw = await read("record", [BigInt(id)]);
  const record = JSON.parse(raw);
  assert(record && record.status, `Record ${id} is not readable`);
  console.log(
    `Record ${id}: ${record.status} ${record.codes.join("-")} ${
      record.allocation ? record.allocation.join(":") : "-"
    }`,
  );
}

const evidencePath = path.join(ROOT, "evidence", "live-run.json");
if (existsSync(evidencePath)) {
  const evidence = JSON.parse(readFileSync(evidencePath, "utf8"));
  assert.equal(evidence.chainId, book.chainId, "Evidence chain id mismatch");
  assert.equal(evidence.address, address, "Evidence address differs from the address book");

  for (const [label, entry] of Object.entries(evidence.transactions)) {
    if (!entry.hash) continue;
    const receipt = await client.getTransaction({ hash: entry.hash });
    assert(receipt, `Receipt for ${label} is missing`);
    assert.equal(receipt.statusName, "FINALIZED", `${label} is not finalised on chain`);
  }

  for (const [id, expected] of Object.entries(evidence.state)) {
    if (id === "total") continue;
    assert.deepEqual(
      JSON.parse(await read("record", [BigInt(id)])),
      expected,
      `Record ${id} drifted from the evidence`,
    );
  }
  console.log("Evidence receipts and records verified against the live chain");
}

console.log("Read-only verification passed");
