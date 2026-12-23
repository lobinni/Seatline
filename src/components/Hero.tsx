import consolePanel from "../../public/images/console.jpg";
import { Dot, Label, Mark } from "./bits";

type NodeDef = {
  key: string;
  title: string;
  body: string;
  tone: "draft" | "ratified" | "frozen";
  position: string;
  delay: string;
};

const NODES: NodeDef[] = [
  {
    key: "draft",
    title: "DRAFT",
    body: "Opened by the planner. Retryable, never final.",
    tone: "draft",
    position: "sm:absolute sm:left-[2%] sm:top-[4%] sm:w-[200px] lg:w-[212px]",
    delay: "0s",
  },
  {
    key: "delegate",
    title: "DELEGATE",
    body: "A second wallet. The only signer that can settle.",
    tone: "draft",
    position: "sm:absolute sm:right-[4%] sm:top-[26%] sm:w-[206px] lg:w-[218px]",
    delay: "1.4s",
  },
  {
    key: "ratified",
    title: "RATIFIED",
    body: "Both constituencies keep at least one seat.",
    tone: "ratified",
    position: "sm:absolute sm:bottom-[20%] sm:left-[8%] sm:w-[200px] lg:w-[212px]",
    delay: "0.7s",
  },
  {
    key: "frozen",
    title: "FROZEN",
    body: "One side loses every seat. Final, no appeal.",
    tone: "frozen",
    position: "sm:absolute sm:bottom-[6%] sm:right-[8%] sm:w-[200px] lg:w-[212px]",
    delay: "2.1s",
  },
];

const TONE: Record<NodeDef["tone"], { bar: string; chip: string; text: string }> = {
  draft: { bar: "#65706b", chip: "border-lightline text-[#f8fcf9]/70", text: "#f8fcf9/70" },
  ratified: { bar: "#35d5b4", chip: "border-accent/60 text-accent", text: "#35d5b4" },
  frozen: { bar: "#f0a74b", chip: "border-warn/60 text-warn", text: "#f0a74b" },
};

export function Hero({
  networkLabel,
  chainId,
  records,
  hasContract,
  regions,
}: {
  networkLabel: string;
  chainId: number;
  records: number;
  hasContract: boolean;
  regions: number;
}) {
  const stats = [
    { label: `${networkLabel} · chain ${chainId}`, tone: "accent" as const },
    {
      label: hasContract ? `${records} record${records === 1 ? "" : "s"} on chain` : "No contract configured",
      tone: (hasContract ? "accent" : "muted") as "accent" | "muted",
    },
    { label: `${regions} supported constituencies`, tone: "accent" as const },
  ];

  return (
    <section id="top" className="t-shell mt-[22px]">
      <div className="relative isolate min-h-[660px] overflow-hidden border border-line bg-night text-[#f8fcf9] lg:min-h-[700px]">
        <div className="t-night-grid absolute inset-0 -z-10" aria-hidden="true" />
        <img
          src={consolePanel}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover opacity-[0.30] [mask-image:linear-gradient(100deg,transparent_6%,rgba(0,0,0,0.55)_46%,rgba(0,0,0,0.9)_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 top-1/3 -z-10 h-[420px] w-[420px] rounded-full bg-accent/10 blur-[90px]"
        />

        <div className="grid gap-10 px-6 py-12 sm:px-10 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-6 lg:px-14 lg:pt-16 lg:pb-28">
          <div className="max-w-[36ch]">
            <span className="t-label inline-flex items-center gap-[10px] text-accent">
              <Dot />
              {networkLabel} · Chain {chainId}
            </span>

            <h1 className="mt-6 font-display text-[clamp(3rem,8.2vw,6.6rem)] font-extrabold leading-[0.92] tracking-[-0.05em]">
              Draft the plan.
              <br />
              The delegate
              <br />
              <span className="text-accent">settles it.</span>
            </h1>

            <p className="mt-7 max-w-[46ch] text-[17px] leading-[1.6] text-[#f8fcf9]/72">
              Two constituencies, one council, one published population year. The planner who
              opens a proposal can neither supply the figures nor approve their own split, and a
              result that silences one side is frozen instead of ratified.
            </p>

            <ul className="mt-9 flex flex-wrap gap-x-8 gap-y-3">
              {stats.map((stat) => (
                <li key={stat.label} className="flex items-center gap-[10px]">
                  <Dot tone={stat.tone === "accent" ? "accent" : "muted"} />
                  <span className="t-label text-[#f8fcf9]/78">{stat.label}</span>
                </li>
              ))}
            </ul>

            <div className="mt-10 flex flex-wrap gap-3">
              <a href="#desk" className="t-btn t-btn-primary border-[#35d5b4] bg-accent text-ink hover:bg-[#4be3c4]">
                Open the draft desk
              </a>
              <a
                href="#readout"
                className="t-btn border-lightline text-[#f8fcf9] hover:border-accent hover:bg-white/5"
              >
                Read the contract
              </a>
            </div>
          </div>

          <div
            className="relative sm:min-h-[430px] lg:min-h-[500px]"
            aria-label="Proposal lifecycle"
          >
            <svg
              viewBox="0 0 600 520"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 hidden h-full w-full sm:block"
            >
              <path
                d="M120 70 C 260 130, 300 170, 470 190"
                fill="none"
                stroke="rgba(248,252,249,0.28)"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
                className="t-drift"
              />
              <path
                d="M120 90 C 200 240, 180 330, 190 400"
                fill="none"
                stroke="rgba(53,213,180,0.45)"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
                className="t-drift"
                style={{ animationDelay: "1.2s" }}
              />
              <path
                d="M470 210 C 430 300, 400 360, 420 440"
                fill="none"
                stroke="rgba(240,167,75,0.45)"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
                className="t-drift"
                style={{ animationDelay: "2.4s" }}
              />
            </svg>

            {NODES.map((node) => (
              <article
                key={node.key}
                className={`t-float mb-3 w-full border border-lightline bg-[#0b1613]/85 p-4 backdrop-blur-[6px] sm:mb-0 sm:w-auto ${node.position}`}
                style={{ animationDelay: node.delay }}
              >
                <span
                  className="mb-3 block h-[3px] w-full"
                  style={{ background: TONE[node.tone].bar }}
                  aria-hidden="true"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className={`t-label ${TONE[node.tone].chip}`}>{node.title}</span>
                  <Mark className="h-[14px] w-[14px] text-[#f8fcf9]/60" />
                </div>
                <p className="mt-2 text-[13px] leading-[1.5] text-[#f8fcf9]/62">{node.body}</p>
              </article>
            ))}

            <span className="t-label mt-4 block text-[#f8fcf9]/60 sm:absolute sm:bottom-0 sm:left-0 sm:mt-0">
              Lifecycle · immutable once settled
            </span>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 hidden border-t border-lightline px-14 py-4 lg:flex lg:items-center lg:justify-between">
          <Label className="text-[#f8fcf9]/55">
            Rules 2000–2022 · Seats 3–51 · Record ids from 1
          </Label>
          <Label className="text-[#f8fcf9]/55">Read-only until a wallet signs</Label>
        </div>
        <div className="px-6 pb-10 lg:hidden">
          <Label className="text-[#f8fcf9]/50">
            Rules 2000–2022 · Seats 3–51 · Record ids from 1
          </Label>
        </div>
      </div>
    </section>
  );
}
