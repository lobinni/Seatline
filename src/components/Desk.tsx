import { useMemo, useState, type ReactNode } from "react";
import {
  REGIONS,
  SEATS_MAX,
  SEATS_MIN,
  YEAR_MAX,
  YEAR_MIN,
  allocate,
  validateCounts,
  validateDraft,
} from "../lib/apportion";
import type { NetworkSpec, ResolvedAddress } from "../config/networks";
import { useReveal } from "../lib/hooks";
import { Label, SectionHead, StatusChip, toneFor } from "./bits";

type Props = {
  network: NetworkSpec;
  resolved: ResolvedAddress;
  account: string | null;
  busy: string | null;
  lastTx: { hash: string; label: string } | null;
  onDraft: (input: {
    left: string;
    right: string;
    year: number;
    seats: number;
    delegate: string;
  }) => Promise<void>;
  onSettle: (number: number, counts: [number, number]) => Promise<void>;
  onCheck: (
    number: number,
    counts: [number, number],
  ) => Promise<{ allocation: [number, number]; frozen: boolean } | null>;
  nextId: number;
};

const emptyForm = { left: "KEN", right: "UGA", year: 2022, seats: 11, delegate: "" };

export function Desk({
  network,
  resolved,
  account,
  busy,
  lastTx,
  onDraft,
  onSettle,
  onCheck,
  nextId,
}: Props) {
  const ref = useReveal<HTMLDivElement>();
  const [form, setForm] = useState(emptyForm);
  const [settle, setSettle] = useState({ id: "", left: "", right: "" });
  const [checked, setChecked] = useState<{ allocation: [number, number]; frozen: boolean } | null>(null);
  const [checkNote, setCheckNote] = useState<string | null>(null);

  const guard = useMemo(
    () => validateDraft({ ...form, planner: account ?? "" }),
    [form, account],
  );

  const counts = useMemo(
    () => validateCounts([Number(settle.left), Number(settle.right)]),
    [settle.left, settle.right],
  );

  const localPreview = useMemo(() => {
    if (!guard.ok || !counts.ok) return null;
    return allocate(counts.value, guard.value.seats, [guard.value.left, guard.value.right]);
  }, [guard, counts]);

  const ready = Boolean(resolved.address) && Boolean(account);
  const guards: { name: string; ok: boolean; detail: string; onChain?: boolean }[] = [
    {
      name: "INDEPENDENT_DELEGATE_REQUIRED",
      ok: guard.ok || guard.error !== "INDEPENDENT_DELEGATE_REQUIRED",
      detail: "The delegate must be a different address from the planner.",
    },
    {
      name: "INVALID_REGIONS",
      ok: guard.ok || guard.error !== "INVALID_REGIONS",
      detail: "Two distinct constituencies from the supported catalog.",
    },
    {
      name: "INVALID_RULE",
      ok: guard.ok || guard.error !== "INVALID_RULE",
      detail: `Year ${YEAR_MIN}–${YEAR_MAX}, seats ${SEATS_MIN}–${SEATS_MAX}.`,
    },
    {
      name: "SERIES_UNAVAILABLE",
      ok: counts.ok || counts.error !== "SERIES_UNAVAILABLE",
      detail: "Both values absent — the published series could not be read.",
    },
    {
      name: "INCOMPLETE_SERIES",
      ok: counts.ok || counts.error !== "INCOMPLETE_SERIES",
      detail: "One value absent — a code has no row for the selected year.",
    },
    {
      name: "INVALID_ROW",
      ok: counts.ok || counts.error !== "INVALID_ROW",
      detail: "A value outside the observable range of the series.",
    },
    {
      name: "INVALID_OBSERVATION",
      ok: true,
      onChain: true,
      detail: "Checked on chain: the series must match this record's ordered codes.",
    },
  ];

  const canSubmit = guard.ok && ready && !busy;
  const canSettle = settle.id !== "" && ready && !busy;

  return (
    <section id="desk" className="t-shell mt-24 lg:mt-32" ref={ref}>
      <SectionHead
        index="02"
        kicker="Draft desk"
        title={
          <>
            Two writes, two wallets, <span className="text-accent-dark">one direction.</span>
          </>
        }
        lead="A planner opens a proposal; only the delegate named in that proposal can settle it. Both forms below run the same guards the contract runs, so a rejected attempt tells you which rule stopped it before any gas is spent."
      />

      <div className="t-reveal mt-10 grid border border-line bg-paper lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {/* -------------------------------------------------------- forms */}
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <Label className="text-muted">Open a proposal</Label>
            <Label className="t-nums text-faint">Next record {nextId}</Label>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="First constituency">
              <select
                className="t-field"
                value={form.left}
                onChange={(e) => setForm({ ...form, left: e.target.value })}
              >
                {REGIONS.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Second constituency">
              <select
                className="t-field"
                value={form.right}
                onChange={(e) => setForm({ ...form, right: e.target.value })}
              >
                {REGIONS.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Population year">
              <input
                type="number"
                className="t-field t-nums"
                min={YEAR_MIN}
                max={YEAR_MAX}
                value={form.year}
                onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
              />
            </Field>

            <Field label="Seats to divide">
              <input
                type="number"
                className="t-field t-nums"
                min={SEATS_MIN}
                max={SEATS_MAX}
                value={form.seats}
                onChange={(e) => setForm({ ...form, seats: Number(e.target.value) })}
              />
            </Field>

            <div className="sm:col-span-2">
              <Field label="Independent delegate address">
                <input
                  className="t-field"
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="0x…"
                  value={form.delegate}
                  aria-invalid={form.delegate !== "" && !/^0x[0-9a-fA-F]{40}$/.test(form.delegate)}
                  onChange={(e) => setForm({ ...form, delegate: e.target.value.trim() })}
                />
              </Field>
              <p className="mt-2 text-[13px] leading-[1.55] text-muted">
                {account
                  ? `Signing as ${account.slice(0, 6)}…${account.slice(-4)}. The delegate must differ from this address.`
                  : "Connect a wallet to sign. The planner cannot also be the delegate."}
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              className="t-btn t-btn-primary"
              disabled={!canSubmit}
              onClick={() =>
                onDraft({
                  left: form.left,
                  right: form.right,
                  year: form.year,
                  seats: form.seats,
                  delegate: form.delegate,
                })
              }
            >
              {busy === "draft"
                ? "Submitting"
                : ready
                  ? "Submit draft"
                  : resolved.address
                    ? "Connect a wallet"
                    : "Set an address first"}
            </button>
            <a href="#readout" className="t-btn t-btn-ghost">
              Check the readout
            </a>
          </div>

          <div className="mt-8 border-t border-line pt-6">
            <Label className="text-muted">Preview and settle</Label>
            <p className="mt-3 max-w-[62ch] text-[13px] leading-[1.6] text-muted">
              Settlement only needs the record number. The contract reads the published series
              itself once every validator agrees on the ordered counts. The two counts below are
              used for a local preview of the rule and are never sent to the network.
            </p>
            <div className="mt-4 grid gap-5 sm:grid-cols-3">
              <Field label="Record number">
                <input
                  type="number"
                  className="t-field t-nums"
                  min={1}
                  placeholder={String(nextId)}
                  value={settle.id}
                  onChange={(e) => setSettle({ ...settle, id: e.target.value })}
                />
              </Field>
              <Field label={`Count · ${form.left}`}>
                <input
                  type="number"
                  className="t-field t-nums"
                  min={1}
                  placeholder="0"
                  value={settle.left}
                  onChange={(e) => setSettle({ ...settle, left: e.target.value })}
                />
              </Field>
              <Field label={`Count · ${form.right}`}>
                <input
                  type="number"
                  className="t-field t-nums"
                  min={1}
                  placeholder="0"
                  value={settle.right}
                  onChange={(e) => setSettle({ ...settle, right: e.target.value })}
                />
              </Field>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                className="t-btn t-btn-ghost"
                disabled={!counts.ok || settle.id === "" || !resolved.address || !!busy}
                onClick={async () => {
                  setCheckNote(null);
                  setChecked(null);
                  const result = await onCheck(
                    Number(settle.id),
                    counts.ok ? counts.value : [0, 0],
                  );
                  if (result) setChecked(result);
                }}
              >
                {busy === "check" ? "Reading" : "Check allocation"}
              </button>
              <button
                type="button"
                className="t-btn t-btn-primary"
                disabled={!canSettle}
                onClick={() => onSettle(Number(settle.id), counts.ok ? counts.value : [0, 0])}
              >
                {busy === "settle" ? "Settling" : "Settle record"}
              </button>
            </div>

            {localPreview ? (
              <p className="mt-4 text-[13px] leading-[1.6] text-muted">
                Local preview of the rule: {localPreview.allocation[0]} and{" "}
                {localPreview.allocation[1]} seats
                {localPreview.frozen ? ", which would freeze the plan." : "."} The contract
                recomputes this on chain at settlement.
              </p>
            ) : null}

            {checked ? (
              <div className="mt-5 border border-line bg-bg p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Label className="text-muted">Returned by the contract</Label>
                  <StatusChip
                    status={checked.frozen ? "FROZEN" : "RATIFIED"}
                    tone={toneFor(checked.frozen ? "FROZEN" : "RATIFIED")}
                  />
                </div>
                <p className="t-nums mt-4 font-mono text-[22px] tracking-[0.04em]">
                  {checked.allocation[0]} <span className="text-faint">:</span>{" "}
                  {checked.allocation[1]}
                </p>
                <Bar left={checked.allocation[0]} right={checked.allocation[1]} />
              </div>
            ) : null}
            {checkNote ? <p className="mt-4 text-[13px] text-danger">{checkNote}</p> : null}
          </div>
        </div>

        {/* -------------------------------------------------------- guards */}
        <aside className="border-t border-line bg-bg p-6 sm:p-8 lg:border-l lg:border-t-0">
          <Label className="text-muted">Guards the contract applies</Label>
          <ul className="mt-5 space-y-4">
            {guards.map((item) => (
              <li key={item.name} className="flex gap-4 border-b border-line-soft pb-4">
                <span
                  aria-hidden="true"
                  className="mt-[6px] h-[10px] w-[10px] shrink-0"
                  style={{ background: item.ok ? "#35d5b4" : "#c45b3e" }}
                />
                <div className="min-w-0">
                  <p className="font-mono text-[12px] font-medium tracking-[0.08em] text-ink">
                    {item.name}
                  </p>
                  <p className="mt-1 text-[13px] leading-[1.55] text-muted">{item.detail}</p>
                  {!item.ok ? (
                    <p className="mt-2 t-label text-danger">Currently failing</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <Label className="text-muted">What happens next</Label>
            <ol className="mt-4 space-y-3 text-[14px] leading-[1.6] text-muted">
              <li>
                <span className="t-label mr-2 text-accent-dark">1</span>
                The draft is written with status DRAFT and the next integer id.
              </li>
              <li>
                <span className="t-label mr-2 text-accent-dark">2</span>
                A settlement attempt from any other wallet is rejected with DELEGATE_REQUIRED.
              </li>
              <li>
                <span className="t-label mr-2 text-accent-dark">3</span>
                The delegate submits the ordered counts and the record becomes final.
              </li>
            </ol>
          </div>

          <div className="mt-6 border-t border-line pt-5">
            <Label className="text-muted">Last submission</Label>
            {lastTx ? (
              <p className="mt-3 break-all font-mono text-[12px] leading-[1.6] text-ink">
                {lastTx.label} · {lastTx.hash}
              </p>
            ) : (
              <p className="mt-3 text-[13px] leading-[1.6] text-muted">
                Nothing has been submitted in this session. Every write needs an explicit wallet
                signature.
              </p>
            )}
          </div>

          <p className="mt-6 border-t border-line pt-5 text-[13px] leading-[1.6] text-faint">
            Target: {network.label}, chain {network.chainId}. Contract{" "}
            {resolved.address ? `${resolved.address.slice(0, 10)}…` : "not configured"}.
          </p>
        </aside>
      </div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="t-label text-muted">{label}</span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

export function Bar({ left, right }: { left: number; right: number }) {
  const total = left + right || 1;
  const leftPct = Math.round((left / total) * 1000) / 10;
  return (
    <div className="mt-4 flex h-[26px] w-full overflow-hidden border border-line" aria-hidden="true">
      <span
        className="h-full bg-ink transition-[width] duration-500 ease-out"
        style={{ width: `${leftPct}%` }}
      />
      <span
        className="h-full bg-accent transition-[width] duration-500 ease-out"
        style={{ width: `${100 - leftPct}%` }}
      />
    </div>
  );
}


