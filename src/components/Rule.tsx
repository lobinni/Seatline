import { useMemo, useState } from "react";
import { SEATS_MAX, SEATS_MIN, allocate, formatNumber } from "../lib/apportion";
import { useReveal } from "../lib/hooks";
import { Label, SectionHead, StatusChip, toneFor } from "./bits";
import { Bar } from "./Desk";

const WORKED = { left: "KEN", right: "UGA", leftCount: 54252461, rightCount: 47312719, seats: 11 };

export function Rule() {
  const ref = useReveal<HTMLDivElement>();
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const [seats, setSeats] = useState(11);

  const parsed = useMemo(() => {
    const a = Number(left);
    const b = Number(right);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a <= 0 || b <= 0) return null;
    try {
      return allocate([a, b], seats, [WORKED.left, WORKED.right]);
    } catch {
      return null;
    }
  }, [left, right, seats]);

  const total = Number(left) + Number(right);
  const quotaLeft = total > 0 ? Math.floor((Number(left) * seats) / total) : 0;
  const quotaRight = total > 0 ? Math.floor((Number(right) * seats) / total) : 0;
  const remainderLeft = total > 0 ? (Number(left) * seats) % total : 0;
  const remainderRight = total > 0 ? (Number(right) * seats) % total : 0;

  return (
    <section id="rule" className="relative mt-24 overflow-hidden bg-night lg:mt-32" ref={ref}>
      <div className="t-night-grid absolute inset-0 opacity-60" aria-hidden="true" />

      <div className="t-shell relative py-16 lg:py-24">
        <SectionHead
          index="03"
          kicker="Decision rule"
          tone="dark"
          title={
            <>
              Floored quotas, largest remainder, and a tie broken{" "}
              <span className="text-accent">by name.</span>
            </>
          }
          lead="The rule is deterministic, so it can be read straight off the page. Divide the seats by the total count, round every share down, then hand the leftover seats to whichever side is closest to the next whole seat. Equal distance is settled by the lexicographically greater constituency code."
        />

        <div className="t-reveal mt-12 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <div className="space-y-6 text-[16px] leading-[1.7] text-[#f8fcf9]/72">
            <p className="border-l-2 border-accent pl-5 text-[#f8fcf9]/88">
              A split that leaves either constituency with no seats is recorded as
              <span className="text-warn"> FROZEN</span>, never as a ratified result. Both
              outcomes are final: changing any rule means drafting a new proposal.
            </p>
            <p>
              Observations arrive as an ordered pair of positive whole numbers, in the order the
              codes were submitted. A zero, a missing or a repeated observation aborts settlement
              and leaves the proposal in DRAFT, where it stays retryable.
            </p>
            <p>
              Counts are supplied by the delegate. The contract validates their shape and their
              arithmetic, but it cannot authenticate the published source behind them, and the
              stored record keeps exactly the numbers that were submitted.
            </p>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-lightline pt-6 sm:grid-cols-3">
              {[
                ["Codes", "8"],
                ["Years", "2000–2022"],
                ["Seats", "3–51"],
                ["Ids", "from 1"],
                ["Writes", "2"],
                ["Finality", "one shot"],
              ].map(([term, value]) => (
                <div key={term}>
                  <dt className="t-label text-[#f8fcf9]/60">{term}</dt>
                  <dd className="t-nums mt-2 font-mono text-[15px] text-[#f8fcf9]/85">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* ------------------------------------------------- calculator */}
          <div className="border border-line bg-paper p-6 text-ink sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <Label className="text-muted">Rule walkthrough</Label>
              <button
                type="button"
                onClick={() => {
                  setLeft(String(WORKED.leftCount));
                  setRight(String(WORKED.rightCount));
                  setSeats(WORKED.seats);
                }}
                className="t-label border border-line px-3 py-[7px] text-muted transition-colors duration-200 hover:border-accent-dark hover:text-accent-dark"
              >
                Load worked example
              </button>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-3">
              <label className="block">
                <span className="t-label text-muted">Count · {WORKED.left}</span>
                <input
                  type="number"
                  min={1}
                  className="t-field t-nums mt-2"
                  placeholder="0"
                  value={left}
                  onChange={(e) => setLeft(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="t-label text-muted">Count · {WORKED.right}</span>
                <input
                  type="number"
                  min={1}
                  className="t-field t-nums mt-2"
                  placeholder="0"
                  value={right}
                  onChange={(e) => setRight(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="t-label t-nums text-muted">Seats · {seats}</span>
                <input
                  type="range"
                  min={SEATS_MIN}
                  max={SEATS_MAX}
                  value={seats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="mt-4 w-full"
                  style={{ accentColor: "#087f71" }}
                />
              </label>
            </div>

            {!parsed ? (
              <div className="mt-7 border border-dashed border-line bg-bg px-6 py-9 text-center">
                <p className="text-[15px] leading-[1.6] text-muted">
                  Enter two positive counts to watch the rule resolve. The walkthrough computes
                  locally and never touches the chain.
                </p>
              </div>
            ) : (
              <div className="mt-7">
                <div className="grid gap-px border border-line bg-line sm:grid-cols-3">
                  <Cell term="Floored quota" value={`${quotaLeft} · ${quotaRight}`} />
                  <Cell term="Remainder" value={`${formatNumber(remainderLeft)} · ${formatNumber(remainderRight)}`} />
                  <Cell term="Total observed" value={formatNumber(total)} />
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <Label className="text-muted">Allocation</Label>
                  <StatusChip
                    status={parsed.frozen ? "FROZEN" : "RATIFIED"}
                    tone={toneFor(parsed.frozen ? "FROZEN" : "RATIFIED")}
                  />
                </div>

                <p className="t-nums mt-4 font-display text-[clamp(2.4rem,6vw,3.6rem)] font-extrabold leading-none tracking-[-0.05em]">
                  {parsed.allocation[0]}
                  <span className="mx-3 text-faint">:</span>
                  {parsed.allocation[1]}
                </p>

                <Bar left={parsed.allocation[0]} right={parsed.allocation[1]} />

                <p className="mt-4 text-[14px] leading-[1.6] text-muted">
                  {parsed.frozen
                    ? `${WORKED.left} takes no seat, so the plan freezes and the outcome is final.`
                    : `The leftover seat went to the larger remainder; both constituencies keep representation.`}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Cell({ term, value }: { term: string; value: string }) {
  return (
    <div className="bg-paper px-5 py-4">
      <dt className="t-label text-faint">{term}</dt>
      <dd className="t-nums mt-2 font-mono text-[15px] text-ink">{value}</dd>
    </div>
  );
}
