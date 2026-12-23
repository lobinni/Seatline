import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { createAccount, createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { TransactionHashVariant } from "genlayer-js/types";

const ROOT = process.cwd();
const networkKey = argOf("--network") || "genlayer-studionet";
const bookPath = path.join(ROOT, "deployments", `${networkKey}.json`);

if (!existsSync(bookPath)) {
  throw new Error(`Unknown network "${networkKey}". Expected ${path.relative(ROOT, bookPath)}`);
}

const book = JSON.parse(readFileSync(bookPath, "utf8"));
const source = readFileSync(path.join(ROOT, "contracts/main.py"), "utf8");

assert.equal(book.chainId, studionet.id, `Address book targets chain ${book.chainId}`);

const chain = { ...studionet, rpcUrls: { default: { http: [book.rpcUrl] } } };
const client = createClient({ chain });

const report = {
  network: book.network,
  chainId: book.chainId,
  rpcUrl: book.rpcUrl,
  sourceSha256: createHash("sha256").update(source).digest("hex"),
  transactions: {},
  state: {},
};

const outFile = argOf("--out") || path.join(ROOT, "evidence", "live-run.json");
if (existsSync(outFile) && !process.argv.includes("--overwrite")) {
  console.error("Evidence already exists; pass --overwrite or choose another --out path.");
  process.exit(1);
}
const save = () => writeFileSync(outFile, JSON.stringify(report, null, 2) + "\n");

async function step(label, submit, expected = "SUCCESS") {
  let hash;
  try {
    hash = await submit();
  } catch (error) {
    if (expected === "ERROR") {
      report.transactions[label] = { status: "REJECTED", reason: shortReason(error) };
      save();
      console.log(`${label}: rejected as expected (${shortReason(error)})`);
      return null;
    }
    throw error;
  }

  report.transactions[label] = { hash, submittedAt: new Date().toISOString() };
  save();
  console.log(`${label}: ${hash}`);

  const receipt = await client.waitForTransactionReceipt({
    hash,
    waitUntil: "finalized",
    fullTransaction: true,
    interval: 3000,
    retries: 100,
  });

  const execution = executionOf(receipt);
  report.transactions[label].status = receipt.statusName;
  report.transactions[label].execution = execution;
  report.transactions[label].consensus = receipt.result_name ?? null;
  save();

  if (receipt.statusName !== "FINALIZED") throw new Error(`${label} did not finalize`);
  assert.equal(execution, expected, `${label} expected ${expected}, got ${execution}`);
  console.log(`${label}: ${receipt.statusName} / ${execution}`);
  return receipt;
}

try {
  const chainIdHex = await client.request({ method: "eth_chainId" });
  assert.equal(Number(chainIdHex), book.chainId, "RPC reports a different chain id");

  // Ephemeral identities for the run. The planner and the delegate must differ,
  // because the contract refuses to let one address play both roles.
  const planner = createAccount();
  const delegate = createAccount();
  report.planner = planner.address;
  report.delegate = delegate.address;
  save();

  await client.request({
    method: "sim_fundAccount",
    params: [planner.address, 10000000000000000000],
  });
  await client.request({
    method: "sim_fundAccount",
    params: [delegate.address, 10000000000000000000],
  });

  const fees = await client.estimateTransactionFees();
  const deploy = await step("deploy", () =>
    createClient({ chain, account: planner }).deployContract({ code: source, args: [], fees }),
  );
  const address = deploy.data.contract_address;
  report.address = address;
  save();
  console.log(`contract: ${address}`);

  const writeAs = (account) => (functionName, args) =>
    createClient({ chain, account }).writeContract({
      address,
      functionName,
      args,
      value: 0n,
      fees: undefined,
    });

  const plannerWrite = writeAs(planner);
  const delegateWrite = writeAs(delegate);

  await step("draft", () => plannerWrite("draft", ["KEN", "UGA", 2022, 11, delegate.address]));
  await step("planner-ratify", () => plannerWrite("ratify", [1n]), "ERROR");
  await step("ratify", () => delegateWrite("ratify", [1n]));
  await step("repeat", () => delegateWrite("ratify", [1n]), "ERROR");

  const read = (functionName, args) =>
    client.readContract({
      address,
      functionName,
      args,
      transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
    });

  const total = Number(await read("total", []));
  assert.equal(total, 2, "total() did not advance with the drafts");
  report.state.total = total;

  for (const id of [1, 2]) {
    report.state[id] = JSON.parse(await read("record", [BigInt(id)]));
  }
  assert.equal(report.state[1].status, "RATIFIED");
  assert.equal(report.state[2].status, "RATIFIED");
  assert.deepEqual(report.state[1].allocation, [6, 5]);
  save();

  writeFileSync(
    path.join(ROOT, "public", "deployment.json"),
    JSON.stringify(
      {
        address,
        chainId: book.chainId,
        network: book.network,
        deploymentTx: report.transactions.deploy.hash,
        receipts: Object.fromEntries(
          Object.entries(report.transactions)
            .filter(([, value]) => value.hash)
            .map(([key, value]) => [key, value.hash]),
        ),
        examples: [1, 2],
        updatedAt: new Date().toISOString(),
      },
      null,
      2,
    ) + "\n",
  );

  book.contracts.seatline = address;
  book.deployedAt = new Date().toISOString();
  book.deploymentTx = report.transactions.deploy.hash;
  writeFileSync(bookPath, JSON.stringify(book, null, 2) + "\n");

  console.log(`Live run recorded at ${path.relative(ROOT, outFile)}`);
} catch (error) {
  console.error(error?.shortMessage || error?.message || error);
  process.exitCode = 1;
}

function executionOf(receipt) {
  const records = receipt.consensus_data?.leader_receipt;
  const leader = Array.isArray(records)
    ? records.find((x) => x.mode === "leader")
    : records;
  return receipt.txExecutionResultName === "FINISHED_WITH_RETURN"
    ? "SUCCESS"
    : (leader?.execution_result ?? receipt.txExecutionResultName);
}

function shortReason(error) {
  return String(error?.shortMessage || error?.message || error)
    .replace(/\s+/g, " ")
    .slice(0, 240);
}

function argOf(flag) {
  const at = process.argv.indexOf(flag);
  return at === -1 ? undefined : process.argv[at + 1];
}
