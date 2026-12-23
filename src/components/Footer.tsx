import { Mark } from "./bits";
import type { NetworkSpec } from "../config/networks";

const NOTES = [
  "Records are immutable once settled.",
  "Counts are the delegate's signed assertion.",
  "No funds are held and no vote is executed.",
];

export function Footer({ network, hasContract }: { network: NetworkSpec; hasContract: boolean }) {
  return (
    <footer className="mt-24 bg-night text-[#f8fcf9] lg:mt-32">
      <div className="t-shell py-14">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <div className="flex items-center gap-3">
              <Mark className="h-[26px] w-[26px] text-[#f8fcf9]" />
              <span className="font-display text-[22px] font-bold tracking-[-0.045em]">
                Seatline
              </span>
            </div>
            <p className="mt-5 max-w-[42ch] text-[15px] leading-[1.65] text-[#f8fcf9]/62">
              Bilateral council apportionment with independently verified population snapshots.
              Consumers should read records whose status is RATIFIED.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="t-label border border-lightline px-3 py-[7px] text-[#f8fcf9]/70">
                {network.label} · {network.chainId}
              </span>
              <span
                className={`t-label border px-3 py-[7px] ${
                  hasContract ? "border-accent/60 text-accent" : "border-warn/60 text-warn"
                }`}
              >
                {hasContract ? "Contract configured" : "Awaiting deployment"}
              </span>
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            <FooterColumn
              title="Sections"
              items={[
                ["Live readout", "#readout"],
                ["Draft desk", "#desk"],
                ["Decision rule", "#rule"],
                ["Address book", "#addresses"],
              ]}
            />
            <FooterColumn
              title="Repository"
              items={[
                ["Contract sources", "contracts/"],
                ["Deployment books", "deployments/"],
                ["Protocol definition", "docs/protocol.md"],
                ["Testing guide", "docs/testing-guide.md"],
              ]}
            />
            <div>
              <span className="t-label text-[#f8fcf9]/60">Boundaries</span>
              <ul className="mt-4 space-y-3">
                {NOTES.map((note) => (
                  <li key={note} className="text-[13px] leading-[1.6] text-[#f8fcf9]/55">
                    {note}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-lightline pt-6 sm:flex-row sm:items-center sm:justify-between">
          <span className="t-label text-[#f8fcf9]/60">
            Seatline · ISC licence · Test network, no monetary value
          </span>
          <span className="t-label text-[#f8fcf9]/60">Read-only until a wallet signs</span>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, items }: { title: string; items: string[][] }) {
  const isAnchor = items.every(([, href]) => href.startsWith("#"));
  return (
    <div>
      <span className="t-label text-[#f8fcf9]/60">{title}</span>
      <ul className="mt-4 space-y-3">
        {items.map(([label, href]) => (
          <li key={label}>
            {isAnchor ? (
              <a
                href={href}
                className="text-[13px] leading-[1.6] text-[#f8fcf9]/55 transition-colors duration-200 hover:text-accent"
              >
                {label}
              </a>
            ) : (
              <span className="font-mono text-[12px] leading-[1.6] text-[#f8fcf9]/60">{label}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
