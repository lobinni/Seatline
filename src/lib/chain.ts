import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { TransactionHashVariant } from "genlayer-js/types";
import type { NetworkSpec } from "../config/networks";
import { allocate, parseRecord } from "./apportion";

export type Eip1193 = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (value: unknown) => void) => void;
  removeListener?: (event: string, handler: (value: unknown) => void) => void;
};

declare global {
  interface Window {
    ethereum?: Eip1193;
  }
}

export const CHAIN = studionet;
export const EXPLORER = "https://explorer-studio.genlayer.com";

/** One read-only client per network, keyed by the address book entry. */
const clients = new Map<string, ReturnType<typeof createClient>>();

export function getClient(network: NetworkSpec) {
  const key = `${network.chainId}:${network.rpcUrl}`;
  let client = clients.get(key);
  if (!client) {
    client = createClient({
      chain: { ...studionet, rpcUrls: { default: { http: [network.rpcUrl] } } },
    });
    clients.set(key, client);
  }
  return client;
}

export function getInjected(): Eip1193 | undefined {
  return typeof window === "undefined" ? undefined : window.ethereum;
}

export async function connectWallet(): Promise<{ address: string; chainId: number }> {
  const injected = getInjected();
  if (!injected) throw new Error("NO_WALLET");
  const accounts = (await injected.request({ method: "eth_requestAccounts" })) as string[];
  const chainHex = (await injected.request({ method: "eth_chainId" })) as string;
  return { address: accounts[0], chainId: parseInt(chainHex, 16) };
}

export async function switchNetwork(network: NetworkSpec): Promise<void> {
  const injected = getInjected();
  if (!injected) throw new Error("NO_WALLET");
  const chainIdHex = "0x" + network.chainId.toString(16);
  try {
    await injected.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: chainIdHex }],
    });
  } catch (error) {
    const code = (error as { code?: number }).code;
    if (code !== 4902) throw error;
    await injected.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: chainIdHex,
          chainName: network.label,
          nativeCurrency: { name: network.currency, symbol: network.currency, decimals: 18 },
          rpcUrls: [network.rpcUrl],
          blockExplorerUrls: network.explorer ? [network.explorer] : [],
        },
      ],
    });
  }
}

/** Signs with an injected EIP-1193 wallet through the GenLayer client. */
function signerFor(network: NetworkSpec, address: string) {
  const injected = getInjected();
  if (!injected) throw new Error("NO_WALLET");
  return createClient({
    chain: { ...studionet, rpcUrls: { default: { http: [network.rpcUrl] } } },
    account: address as `0x${string}`,
    provider: injected as never,
  });
}

export type ChainHead = { blockNumber: number; gasPrice: string };

export async function readHead(network: NetworkSpec): Promise<ChainHead> {
  const client = getClient(network);
  let blockNumber = 0;
  let gasPrice = "0";
  try {
    const hex = (await client.request({ method: "eth_blockNumber" })) as string;
    blockNumber = parseInt(hex, 16);
  } catch {
    blockNumber = 0;
  }
  try {
    const hex = (await client.request({ method: "eth_gasPrice" })) as string;
    gasPrice = String(BigInt(hex));
  } catch {
    gasPrice = "0";
  }
  if (!blockNumber) throw new Error("RPC_UNREACHABLE");
  return { blockNumber, gasPrice };
}

export type OnChainRecord = {
  id: number;
  raw: string;
  data: ReturnType<typeof parseRecord>;
};

export type ContractSnapshot = {
  address: string;
  hasCode: boolean;
  total: number;
  records: OnChainRecord[];
  failure: string | null;
};

async function call<T>(
  network: NetworkSpec,
  address: string,
  functionName: string,
  args: unknown[] = [],
): Promise<T> {
  const client = getClient(network);
  return (await client.readContract({
    address: address as `0x${string}`,
    functionName,
    args: args as never,
    transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
  })) as T;
}

/** Reads the contract directly from the configured GenLayer endpoint. */
export async function readContract(
  network: NetworkSpec,
  address: string,
  limit = 6,
): Promise<ContractSnapshot> {
  const empty: ContractSnapshot = { address, hasCode: false, total: 0, records: [], failure: null };
  if (!address) return { ...empty, failure: "NO_ADDRESS" };

  try {
    // Code is considered present when the contract answers a read.
    const total = Number(await call<bigint>(network, address, "total", []));
    const ids: number[] = [];
    for (let id = total; id >= 1 && ids.length < limit; id -= 1) ids.push(id);

    const records: OnChainRecord[] = [];
    for (const id of ids) {
      const raw = await call<string>(network, address, "record", [BigInt(id)]);
      records.push({ id, raw, data: parseRecord(raw) });
    }

    return { address, hasCode: true, total, records, failure: null };
  } catch (error) {
    return { ...empty, failure: describeError(error) };
  }
}

export type DraftArgs = {
  left: string;
  right: string;
  year: number;
  seats: number;
  delegate: string;
};

export type TxResult = { hash: string };

export async function sendDraft(
  network: NetworkSpec,
  address: string,
  args: DraftArgs,
): Promise<TxResult> {
  const injected = getInjected();
  if (!injected) throw new Error("NO_WALLET");
  const accounts = (await injected.request({ method: "eth_accounts" })) as string[];
  const client = signerFor(network, accounts[0] ?? "");
  const fees = await client.estimateTransactionFees();
  const hash = await client.writeContract({
    address: address as `0x${string}`,
    functionName: "draft",
    args: [args.left, args.right, args.year, args.seats, args.delegate],
    value: 0n,
    fees,
  });
  return { hash: String(hash) };
}

/**
 * Settles a record. The contract reads the published series itself, so the only
 * argument is the record number; validators must agree on the ordered counts
 * before the allocation is written.
 */
export async function sendRatify(
  network: NetworkSpec,
  address: string,
  number: number,
): Promise<TxResult> {
  const injected = getInjected();
  if (!injected) throw new Error("NO_WALLET");
  const accounts = (await injected.request({ method: "eth_accounts" })) as string[];
  const client = signerFor(network, accounts[0] ?? "");
  const fees = await client.estimateTransactionFees();
  const hash = await client.writeContract({
    address: address as `0x${string}`,
    functionName: "ratify",
    args: [BigInt(number)],
    value: 0n,
    fees,
  });
  return { hash: String(hash) };
}

/** Waits until the leader receipt is finalised on the network. */
export async function wait(network: NetworkSpec, hash: string): Promise<void> {
  await getClient(network).waitForTransactionReceipt({
    hash: hash as never,
    waitUntil: "finalized",
    fullTransaction: true,
    interval: 3000,
    retries: 100,
  });
}

/**
 * Reads the record from the chain and projects the settlement maths locally for
 * the counts the visitor is considering. Nothing is written.
 */
export async function readVerify(
  network: NetworkSpec,
  address: string,
  number: number,
  counts: [number, number],
): Promise<{ allocation: [number, number]; frozen: boolean } | null> {
  if (!address) return null;
  const raw = await call<string>(network, address, "record", [BigInt(number)]);
  const record = parseRecord(raw);
  if (!record) throw new Error("UNKNOWN_PLAN");
  if (record.status !== "DRAFT") throw new Error("PLAN_FINAL");

  const codes = Array.isArray(record.codes) ? (record.codes as string[]) : [];
  const seats = Number(record.seats);
  const result = allocate(counts, seats, [codes[0] ?? "", codes[1] ?? ""]);
  return { allocation: result.allocation, frozen: result.frozen };
}

const REASONS: Record<string, string> = {
  INDEPENDENT_DELEGATE_REQUIRED: "The delegate must be a different address than the planner.",
  INVALID_REGIONS: "Both constituencies must be supported and must differ.",
  INVALID_RULE: "The year or the seat count is outside the supported range.",
  UNKNOWN_PLAN: "That record number does not exist on this deployment.",
  PLAN_FINAL: "That record has already been settled and cannot change.",
  DELEGATE_REQUIRED: "Only the delegate named at draft time may settle this record.",
  SERIES_UNAVAILABLE: "The published series could not be read; the record stays retryable.",
  INVALID_ROW: "The series returned a malformed observation row.",
  INVALID_OBSERVATION: "An observation is missing, repeated or not a positive integer.",
  INCOMPLETE_SERIES: "One of the two codes has no row for the selected year.",
  NO_CONSENSUS: "Validators did not agree on the ordered counts; the record stays retryable.",
  NO_WALLET: "No injected wallet was found in this browser.",
  NO_ADDRESS: "No contract address is configured for this network yet.",
  NO_CODE: "There is no contract code at the configured address.",
  RPC_UNREACHABLE: "The RPC endpoint did not answer. Check the configured endpoint.",
};

const CODE_PATTERN = /\b[A-Z][A-Z0-9_]{4,}\b/g;

export function describeError(error: unknown): string {
  const message = String(
    (error as { shortMessage?: string })?.shortMessage ||
      (error as { message?: string })?.message ||
      error,
  );

  const known = message.match(CODE_PATTERN) ?? [];
  for (const token of known) {
    if (REASONS[token]) return REASONS[token];
  }

  if (/user (rejected|denied)/i.test(message)) return "The wallet rejected the request.";
  if (/failed to fetch|network|RPC_UNREACHABLE/i.test(message)) return REASONS.RPC_UNREACHABLE;
  return message.replace(/\s+/g, " ").slice(0, 160);
}
