import studionet from "../../deployments/genlayer-studionet.json";

export type NetworkBook = {
  network: string;
  label: string;
  chainId: number;
  rpcUrl: string;
  explorer: string;
  currency: string;
  faucet: string;
  confirmations: number;
  contracts: Record<string, string>;
  deployedAt: string | null;
  deploymentTx: string | null;
  bytecodeHash: string | null;
};

export type NetworkSpec = NetworkBook & { source: string };

/**
 * The single list of networks. Adding a network means adding one import here;
 * no address or RPC endpoint is written anywhere else in the application.
 */
export const NETWORKS: NetworkSpec[] = [
  {
    ...(studionet as NetworkBook),
    source: "deployments/genlayer-studionet.json",
  },
];

export const DEFAULT_NETWORK = NETWORKS[0];

const OVERRIDE_PREFIX = "seatline.address.";
const NETWORK_KEY = "seatline.network";

const envAddress = (import.meta.env.VITE_SEATLINE_ADDRESS as string | undefined) ?? "";

export function readStoredAddress(chainId: number): string {
  try {
    return localStorage.getItem(OVERRIDE_PREFIX + chainId) ?? "";
  } catch {
    return "";
  }
}

export function writeStoredAddress(chainId: number, address: string): void {
  try {
    if (address) localStorage.setItem(OVERRIDE_PREFIX + chainId, address);
    else localStorage.removeItem(OVERRIDE_PREFIX + chainId);
  } catch {
    /* storage unavailable: the session override simply does not persist */
  }
}

export function readStoredNetwork(): string {
  try {
    return localStorage.getItem(NETWORK_KEY) ?? "";
  } catch {
    return "";
  }
}

export function writeStoredNetwork(key: string): void {
  try {
    localStorage.setItem(NETWORK_KEY, key);
  } catch {
    /* ignore */
  }
}

export type AddressOrigin =
  | "build"
  | "browser"
  | "address-book"
  | "deployment-record"
  | "unset";

export type ResolvedAddress = {
  address: string;
  origin: AddressOrigin;
  label: string;
};

const isAddressLike = (value: unknown): value is string =>
  typeof value === "string" && /^0x[0-9a-fA-F]{40}$/.test(value) && !/^0x0{40}$/.test(value);

/**
 * Address resolution order, highest precedence first:
 *   1. build variable
 *   2. browser session override
 *   3. the deployment address book
 *   4. the deployment record written by a live run
 */
export function resolveSeatlineAddress(
  network: NetworkSpec,
  deploymentRecord: { address?: string; chainId?: number } | null,
): ResolvedAddress {
  if (isAddressLike(envAddress)) {
    return { address: envAddress, origin: "build", label: "Build variable" };
  }

  const stored = readStoredAddress(network.chainId);
  if (isAddressLike(stored)) {
    return { address: stored, origin: "browser", label: "Browser override" };
  }

  const booked = network.contracts?.seatline;
  if (isAddressLike(booked)) {
    return { address: booked, origin: "address-book", label: "Address book" };
  }

  if (
    deploymentRecord &&
    deploymentRecord.chainId === network.chainId &&
    isAddressLike(deploymentRecord.address)
  ) {
    return {
      address: deploymentRecord.address,
      origin: "deployment-record",
      label: "Deployment record",
    };
  }

  return { address: "", origin: "unset", label: "Not configured" };
}

export function explorerAddressUrl(network: NetworkSpec, address: string): string {
  if (!network.explorer || !address) return "";
  return `${network.explorer.replace(/\/$/, "")}/address/${address}`;
}

export function explorerTxUrl(network: NetworkSpec, hash: string): string {
  if (!network.explorer || !hash) return "";
  return `${network.explorer.replace(/\/$/, "")}/tx/${hash}`;
}
