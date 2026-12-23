import { useCallback, useEffect, useMemo, useState } from "react";
import deploymentRecord from "../public/deployment.json";
import { NETWORKS, DEFAULT_NETWORK, resolveSeatlineAddress, readStoredNetwork, writeStoredNetwork, writeStoredAddress, type NetworkSpec } from "./config/networks";
import {
  connectWallet,
  describeError,
  readContract,
  readHead,
  readVerify,
  sendDraft,
  sendRatify,
  switchNetwork,
  wait,
  type ChainHead,
  type ContractSnapshot,
} from "./lib/chain";
import { shortAddress } from "./lib/apportion";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Console } from "./components/Console";
import { Desk } from "./components/Desk";
import { Rule } from "./components/Rule";
import { Plate } from "./components/Plate";
import { AddressBook } from "./components/AddressBook";
import { Library } from "./components/Library";
import { Footer } from "./components/Footer";

type Notice = { tone: "ok" | "error"; text: string } | null;

export default function App() {
  const [networkKey, setNetworkKey] = useState<string>(() => {
    const stored = readStoredNetwork();
    return NETWORKS.some((n) => n.network === stored) ? stored : DEFAULT_NETWORK.network;
  });
  const [override, setOverride] = useState<Record<string, string>>({});
  const [head, setHead] = useState<ChainHead | null>(null);
  const [snapshot, setSnapshot] = useState<ContractSnapshot | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [account, setAccount] = useState<string | null>(null);
  const [walletChain, setWalletChain] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [lastTx, setLastTx] = useState<{ hash: string; label: string } | null>(null);

  const network = useMemo(
    () => NETWORKS.find((n) => n.network === networkKey) ?? DEFAULT_NETWORK,
    [networkKey],
  );

  const resolved = useMemo(() => {
    const base = resolveSeatlineAddress(network, deploymentRecord);
    const local = override[network.chainId];
    if (local === undefined) return base;
    if (!local) return { address: "", origin: "unset" as const, label: "Cleared for this session" };
    if (/^0x[0-9a-fA-F]{40}$/.test(local) && !/^0x0{40}$/.test(local)) {
      return { address: local, origin: "browser" as const, label: "Browser override" };
    }
    return { ...base, label: "Invalid browser override" };
  }, [network, override]);

  const refresh = useCallback(async () => {
    try {
      const value = await readHead(network);
      setHead(value);
      setReadError(null);
    } catch (error) {
      setReadError(describeError(error));
      setHead(null);
    }
  }, [network]);

  const loadRecords = useCallback(async () => {
    if (!resolved.address) {
      setSnapshot(null);
      return;
    }
    setSnapshot(await readContract(network, resolved.address));
  }, [network, resolved.address]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    const timer = window.setInterval(() => void refresh(), 20000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const selectNetwork = useCallback((key: string) => {
    setNetworkKey(key);
    writeStoredNetwork(key);
    setNotice(null);
  }, []);

  const applyAddress = useCallback(
    (value: string) => {
      setOverride((prev) => ({ ...prev, [network.chainId]: value }));
      writeStoredAddress(network.chainId, value);
      setNotice({
        tone: "ok",
        text: value
          ? `Address applied for chain ${network.chainId} in this browser.`
          : "Browser override cleared; the address book applies again.",
      });
    },
    [network.chainId],
  );

  const handleConnect = useCallback(async () => {
    setBusy("connect");
    try {
      const injected = await connectWallet();
      setAccount(injected.address);
      setWalletChain(injected.chainId);
      if (injected.chainId !== network.chainId) {
        await switchNetwork(network);
        setWalletChain(network.chainId);
        setNotice({ tone: "ok", text: `Wallet switched to ${network.label}.` });
      } else {
        setNotice({ tone: "ok", text: `Connected ${shortAddress(injected.address)}.` });
      }
    } catch (error) {
      setNotice({ tone: "error", text: describeError(error) });
    } finally {
      setBusy(null);
    }
  }, [network]);

  const requireSetup = useCallback(() => {
    if (!resolved.address) {
      setNotice({ tone: "error", text: "Set a contract address for this chain first." });
      return false;
    }
    if (!account) {
      setNotice({ tone: "error", text: "Connect a wallet before submitting a write." });
      return false;
    }
    if (walletChain !== null && walletChain !== network.chainId) {
      setNotice({ tone: "error", text: `The wallet is on chain ${walletChain}, not ${network.chainId}.` });
      return false;
    }
    return true;
  }, [resolved.address, account, walletChain, network.chainId]);

  const handleDraft = useCallback(
    async (input: { left: string; right: string; year: number; seats: number; delegate: string }) => {
      if (!requireSetup()) return;
      setBusy("draft");
      setNotice(null);
      try {
        const tx = await sendDraft(network, resolved.address, input);
        setLastTx({ hash: tx.hash, label: "draft" });
        setNotice({ tone: "ok", text: `Draft submitted · ${shortAddress(tx.hash)}.` });
        await wait(network, tx.hash);
        await loadRecords();
        await refresh();
      } catch (error) {
        setNotice({ tone: "error", text: describeError(error) });
      } finally {
        setBusy(null);
      }
    },
    [requireSetup, network, resolved.address, loadRecords, refresh],
  );

  const handleSettle = useCallback(
    async (number: number) => {
      if (!requireSetup()) return;
      setBusy("settle");
      setNotice(null);
      try {
        const tx = await sendRatify(network, resolved.address, number);
        setLastTx({ hash: tx.hash, label: `ratify ${number}` });
        setNotice({ tone: "ok", text: `Settlement submitted · ${shortAddress(tx.hash)}.` });
        await wait(network, tx.hash);
        await loadRecords();
        await refresh();
      } catch (error) {
        setNotice({ tone: "error", text: describeError(error) });
      } finally {
        setBusy(null);
      }
    },
    [requireSetup, network, resolved.address, loadRecords, refresh],
  );

  const handleCheck = useCallback(
    async (number: number, counts: [number, number]) => {
      setBusy("check");
      setNotice(null);
      try {
        const result = await readVerify(network, resolved.address, number, counts);
        if (!result) return null;
        setNotice({
          tone: "ok",
          text: `The record splits ${result.allocation[0]} : ${result.allocation[1]}${
            result.frozen ? " and would freeze the plan." : " and would ratify the plan."
          }`,
        });
        return result;
      } catch (error) {
        setNotice({ tone: "error", text: describeError(error) });
        return null;
      } finally {
        setBusy(null);
      }
    },
    [network, resolved.address],
  );

  const resolvedFor = useCallback(
    (candidate: NetworkSpec) => {
      const base = resolveSeatlineAddress(candidate, deploymentRecord);
      const local = override[candidate.chainId];
      if (local === undefined) return base;
      if (!local) {
        return { address: "", origin: "unset" as const, label: "Cleared for this session" };
      }
      if (/^0x[0-9a-fA-F]{40}$/.test(local) && !/^0x0{40}$/.test(local)) {
        return { address: local, origin: "browser" as const, label: "Browser override" };
      }
      return { ...base, label: "Invalid browser override" };
    },
    [override],
  );

  const nextId = (snapshot?.total ?? 0) + 1;

  return (
    <div className="min-h-screen bg-bg">
      <Header
        networkLabel={network.label}
        chainId={network.chainId}
        account={account}
        busy={busy === "connect"}
        onConnect={() => void handleConnect()}
      />

      <main>
        <Hero
          networkLabel={network.label}
          chainId={network.chainId}
          records={snapshot?.total ?? 0}
          hasContract={Boolean(resolved.address && snapshot?.hasCode)}
          regions={8}
        />

        {notice ? (
          <div className="t-shell mt-6">
            <p
              role="status"
              className={`t-label flex flex-wrap items-center gap-3 border px-5 py-4 ${
                notice.tone === "ok"
                  ? "border-accent-dark/40 bg-accent-soft text-accent-dark"
                  : "border-danger/40 bg-[#fdf6f3] text-danger"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-[7px] w-[7px]"
                style={{ background: notice.tone === "ok" ? "#087f71" : "#c45b3e" }}
              />
              {notice.text}
            </p>
          </div>
        ) : null}

        <Console
          network={network}
          resolved={resolved}
          snapshot={snapshot}
          head={head}
          readError={readError}
          networkOptions={NETWORKS}
          onNetworkChange={selectNetwork}
          onAddressChange={applyAddress}
          onRefresh={() => void refresh()}
        />

        <Desk
          network={network}
          resolved={resolved}
          account={account}
          busy={busy}
          lastTx={lastTx}
          onDraft={handleDraft}
          onSettle={handleSettle}
          onCheck={handleCheck}
          nextId={nextId}
        />

        <Rule />

        <Plate />

        <AddressBook active={network} resolvedFor={resolvedFor} onSelect={selectNetwork} />

        <Library />
      </main>

      <Footer network={network} hasContract={Boolean(resolved.address && snapshot?.hasCode)} />
    </div>
  );
}
