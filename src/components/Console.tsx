import { useEffect, useMemo, useState } from "react";
import { formatNumber, shortAddress } from "../lib/apportion";
import { useCopy, useReadout, useReveal } from "../lib/hooks";
import {
  explorerAddressUrl,
  type NetworkSpec,
  type ResolvedAddress,
} from "../config/networks";
import type { ChainHead, ContractSnapshot } from "../lib/chain";
import { Dot, Label, SectionHead, StatusChip, toneFor } from "./bits";

type Props = {
  network: NetworkSpec;
  resolved: ResolvedAddress;
  snapshot: ContractSnapshot | null;
  head: ChainHead | null;
  readError: string | null;
  networkOptions: NetworkSpec[];
  onNetworkChange: (key: string) => void;
  onAddressChange: (value: string) => void;
  onRefresh: () => void;
};

export function Console({
  network,
  resolved,
  snapshot,
  head,
  readError,
  networkOptions,
  onNetworkChange,
  onAddressChange,
  onRefresh,
}: Props) {
  const sectionRef = useReveal<HTMLDivElement>();
  const [draftAddress, setDraftAddress] = useState(resolved.address);
  const { copied, copy } = useCopy();

  useEffect(() => {
    setDraftAddress(resolved.address);
  }, [resolved.address]);

  const lines = useMemo(() => {
    const out: string[] = [];
    out.push(`Endpoint ${network.rpcUrl} answered on chain ${network.chainId}`);
    if (head) out.push(`Latest block ${formatNumber(head.blockNumber)}`);
    else out.push("Waiting for the endpoint to answer");

    if (!resolved.address) {
      out.push("No contract address is configured for this chain");
      out.push("Set one in the address panel to start reading records");
      return out;
    }

    out.push(`Address resolved from the ${resolved.label.toLowerCase()}`);
    out.push(`Reading ${shortAddress(resolved.address)}`);

    if (readError) {
      out.push(`Read stopped · ${readError}`);
      return out;
    }
    if (!snapshot) return out;
    if (snapshot.failure === "NO_CODE") {
      out.push("No contract code at this address on this chain");
      return out;
    }
    if (snapshot.failure) {
      out.push(`Read stopped · ${snapshot.failure}`);
      return out;
    }

    out.push(`Contract answered · ${snapshot.total} record${snapshot.total === 1 ? "" : "s"} on chain`);
    if (snapshot.total === 0) {
      out.push("The registry is empty; draft the first proposal to create a record");
    }
    for (const record of snapshot.records) {
      const data = record.data as
        | { status?: string; codes?: string[]; allocation?: number[]; populations?: number[] }
        | null;
      if (!data) {
        out.push(`Record ${record.id} returned an unreadable payload`);
        continue;
      }
      const codes = (data.codes ?? []).join("/");
      const allocation = (data.allocation ?? []).join(" : ");
      out.push(
        data.status === "DRAFT"
          ? `Record ${record.id} · DRAFT · ${codes} · awaiting the delegate`
          : `Record ${record.id} · ${data.status} · ${codes} · ${allocation} seats`,
      );
    }
    return out;
  }, [network.rpcUrl, network.chainId, head, resolved, snapshot, readError]);

  const { shown, typing } = useReadout(lines, true);

  return (
    <section id="readout" className="t-shell mt-24 lg:mt-32" ref={sectionRef}>
      <SectionHead
        index="01"
        kicker="Live readout"
        title={
          <>
            Everything here is <span className="text-accent-dark">read from the chain</span>, not
            from a stored fixture.
          </>
        }
        lead="The panel below talks straight to the configured JSON-RPC endpoint. It reports the block height, whether contract code exists at the recorded address, and every record the contract returns. Nothing is cached and nothing falls back to sample data."
      />

      <div className="t-reveal mt-10 border border-line bg-paper">
        <div className="grid lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
          {/* ---------------------------------------------------- readout */}
          <div className="relative isolate overflow-hidden bg-night p-6 sm:p-8">
            <div className="t-night-grid absolute inset-0 -z-10 opacity-70" aria-hidden="true" />

            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-lightline pb-4">
              <div className="flex items-center gap-3">
                <Dot tone={readError ? "warn" : "accent"} />
                <Label className="text-[#f8fcf9]/70">
                  {network.label} · chain {network.chainId}
                </Label>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <Label className="t-nums text-[#f8fcf9]/55">
                  Block {head ? formatNumber(head.blockNumber) : "—"}
                </Label>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="t-label border border-lightline px-3 py-[7px] text-[#f8fcf9]/70 transition-colors duration-200 hover:border-accent hover:text-accent"
                >
                  Refresh
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-lightline pb-5">
              <Label className="text-[#f8fcf9]/60">Contract</Label>
              <span className="font-mono text-[13px] tracking-[0.04em] text-accent">
                {resolved.address ? shortAddress(resolved.address) : "not configured"}
              </span>
              {resolved.address ? (
                <>
                  <span className="t-label border border-lightline px-2 py-[5px] text-[#f8fcf9]/60">
                    {resolved.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => copy(resolved.address)}
                    className="t-label text-[#f8fcf9]/60 underline decoration-lightline underline-offset-4 transition-colors hover:text-accent"
                  >
                    {copied ? "Copied" : "Copy full address"}
                  </button>
                  {explorerAddressUrl(network, resolved.address) ? (
                    <a
                      href={explorerAddressUrl(network, resolved.address)}
                      target="_blank"
                      rel="noreferrer"
                      className="t-label text-[#f8fcf9]/60 underline decoration-lightline underline-offset-4 transition-colors hover:text-accent"
                    >
                      Open explorer
                    </a>
                  ) : null}
                </>
              ) : null}
            </div>

            <div
              className="relative mt-5 min-h-[228px] overflow-hidden"
              aria-live="polite"
              aria-label="Contract readout"
            >
              <span
                aria-hidden="true"
                className="t-sweep pointer-events-none absolute inset-x-0 top-0 h-px bg-accent/70"
                key={String(head?.blockNumber ?? 0) + String(snapshot?.total ?? 0)}
              />
              <ul className="space-y-[10px] pt-4">
                {shown.map((line, index) => (
                  <li
                    key={`${index}-${line}`}
                    className="flex gap-3 font-mono text-[13px] leading-[1.55] text-[#f8fcf9]/82"
                  >
                    <span aria-hidden="true" className="text-accent-dark select-none">
                      ›
                    </span>
                    <span className="min-w-0 break-words">{line}</span>
                  </li>
                ))}
              </ul>
              {typing ? (
                <span
                  aria-hidden="true"
                  className="t-blink ml-3 inline-block h-[14px] w-[8px] translate-y-[3px] bg-accent"
                />
              ) : null}
            </div>
          </div>

          {/* ------------------------------------------------ address rail */}
          <aside className="border-t border-line p-6 sm:p-8 lg:border-l lg:border-t-0">
            <Label className="text-muted">Address panel</Label>
            <p className="mt-3 text-[15px] leading-[1.6] text-muted">
              Addresses are resolved in one order, everywhere in this project. Set a build
              variable or update the address book for a permanent change; the field below only
              overrides the current browser session.
            </p>

            <label className="mt-6 block">
              <span className="t-label text-muted">Network</span>
              <select
                className="t-field mt-2"
                value={network.network}
                onChange={(event) => onNetworkChange(event.target.value)}
              >
                {networkOptions.map((option) => (
                  <option key={option.network} value={option.network}>
                    {option.label} · {option.chainId}
                  </option>
                ))}
              </select>
            </label>

            <label className="mt-4 block">
              <span className="t-label text-muted">Contract address</span>
              <input
                className="t-field mt-2"
                value={draftAddress}
                spellCheck={false}
                autoComplete="off"
                placeholder="0x…"
                aria-invalid={draftAddress !== "" && !/^0x[0-9a-fA-F]{40}$/.test(draftAddress)}
                onChange={(event) => setDraftAddress(event.target.value.trim())}
              />
            </label>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                className="t-btn t-btn-ghost min-h-[46px] px-5"
                onClick={() => onAddressChange(draftAddress)}
              >
                Apply
              </button>
              <button
                type="button"
                className="t-btn t-btn-ghost min-h-[46px] px-5"
                onClick={() => {
                  setDraftAddress("");
                  onAddressChange("");
                }}
              >
                Clear
              </button>
            </div>

            <dl className="mt-7 space-y-3 border-t border-line pt-5">
              <Row term="Origin" value={resolved.origin === "unset" ? "—" : resolved.label} />
              <Row term="RPC" value={network.rpcUrl} />
              <Row
                term="Explorer"
                value={network.explorer ? network.explorer.replace(/^https?:\/\//, "") : "—"}
              />
              <Row term="Contract" value={snapshot?.hasCode ? "answering" : "not confirmed"} />
            </dl>
          </aside>
        </div>

        {/* ------------------------------------------------------ records */}
        <div className="border-t border-line">
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 sm:px-8">
            <Label className="text-muted">Records returned by the contract</Label>
            <Label className="t-nums text-faint">
              {snapshot?.total ? `${snapshot.records.length} of ${snapshot.total} shown` : "none"}
            </Label>
          </div>

          {snapshot && snapshot.records.length > 0 ? (
            <div className="overflow-x-auto border-t border-line">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="bg-bg">
                    {["Id", "Status", "Constituencies", "Counts", "Seats"].map((headCell) => (
                      <th key={headCell} className="t-label px-6 py-3 font-medium text-muted sm:px-8">
                        {headCell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {snapshot.records.map((record) => {
                    const data = record.data as
                      | {
                          status?: string;
                          codes?: string[];
                          populations?: number[];
                          allocation?: number[];
                        }
                      | null;
                    return (
                      <tr key={record.id} className="border-t border-line-soft align-top">
                        <td className="t-nums px-6 py-4 font-mono text-[13px] sm:px-8">
                          {record.id}
                        </td>
                        <td className="px-6 py-4 sm:px-8">
                          <StatusChip
                            status={data?.status ?? "UNREADABLE"}
                            tone={toneFor(data?.status)}
                          />
                        </td>
                        <td className="px-6 py-4 font-mono text-[13px] sm:px-8">
                          {(data?.codes ?? ["—", "—"]).join(" / ")}
                        </td>
                        <td className="t-nums px-6 py-4 font-mono text-[13px] text-muted sm:px-8">
                          {(data?.populations ?? []).length
                            ? data!.populations!.map(formatNumber).join(" : ")
                            : "—"}
                        </td>
                        <td className="t-nums px-6 py-4 font-mono text-[13px] sm:px-8">
                          {(data?.allocation ?? []).length
                            ? data!.allocation!.join(" : ")
                            : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="border-t border-line px-6 py-10 sm:px-8">
              <p className="max-w-[54ch] text-[15px] leading-[1.65] text-muted">
                {resolved.origin === "unset"
                  ? "No address is configured for this chain yet, so there is nothing to read. Add the address from your own deployment and the records appear here exactly as the contract returns them."
                  : snapshot?.failure === "NO_CODE"
                    ? "The configured address has no code on this chain. Confirm the chain id and the address before drafting anything."
                    : "This deployment has no records yet. Drafting the first proposal creates record 1 and this table fills in from the chain."}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Row({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="t-label shrink-0 text-faint">{term}</dt>
      <dd className="truncate font-mono text-[12px] text-ink" title={value}>
        {value}
      </dd>
    </div>
  );
}
