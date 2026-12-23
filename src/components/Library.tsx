import paperSurface from "../../public/images/paper.jpg";
import { useReveal } from "../lib/hooks";
import { Label, SectionHead } from "./bits";

const TEMPLATES = [
  {
    name: "Contract skeleton",
    file: "templates/skeleton.py",
    body: "The same lifecycle in miniature: an incrementing id, an immutable JSON view, a two-party open-and-close and an explicit rejection vocabulary. Bounds are yours to replace.",
    tags: ["python", "skeleton"],
  },
  {
    name: "Blank proposal input",
    file: "templates/proposal-input.json",
    body: "Every field a draft needs, with the supported codes, the year range, the seat range and the delegate rule written next to it.",
    tags: ["input", "draft"],
  },
  {
    name: "Record schema",
    file: "templates/record-schema.json",
    body: "Field-by-field shape of what record returns, which fields appear only after settlement, and the invariants an integrator can rely on.",
    tags: ["schema", "integration"],
  },
];

const SAMPLES = [
  {
    name: "Settled allocation",
    file: "samples/settled-allocation.json",
    body: "Both constituencies keep a seat and the leftover seat lands on the larger remainder. Asserted by the unit tests and recomputed by the walkthrough above.",
    tags: ["ratified"],
  },
  {
    name: "Frozen allocation",
    file: "samples/frozen-allocation.json",
    body: "One side is left with no representation, so the plan freezes. This is a final outcome, not a pending correction.",
    tags: ["frozen"],
  },
  {
    name: "Remainder tie",
    file: "samples/remainder-tie.json",
    body: "Identical remainders on both sides, resolved by the lexicographically greater constituency code.",
    tags: ["tie-break"],
  },
];

const STEPS = [
  {
    title: "Fund two identities",
    body: "Request test gas from the funding method listed for your network, then prepare a planner identity and a separate delegate address. The protocol refuses to let one address play both parts, so a single-account run stops at the first write by design.",
  },
  {
    title: "Publish the contract",
    body: "Publish contracts/main.py from your own identity. The run records the address, the transaction and the timestamp back into the address book, then reads the records back to confirm the deployment answers.",
  },
  {
    title: "Draft and read it back",
    body: "Open a proposal with two distinct supported codes, a year, a seat count and the delegate. Confirm the record count advanced by one and that the new record reads DRAFT. Its id was created by your transaction and appears in no sample file.",
  },
  {
    title: "Prove the planner cannot settle",
    body: "Attempt settlement from the planner wallet. It must be rejected with DELEGATE_REQUIRED and the record must still read DRAFT afterwards. A success here is a failure of the run.",
  },
  {
    title: "Settle from the delegate",
    body: "Switch to the delegate identity and settle. Validators read the published series independently and must agree on the ordered counts. The record becomes RATIFIED or FROZEN, the stored populations are that agreed pair, and the allocation sums to the requested seats. Settling a second time must be rejected as final.",
  },
  {
    title: "Re-read without writing",
    body: "Run the read-only verification. It compares the chain id, every recorded receipt and every stored record against the live network, and it performs no writes at all.",
  },
];

const LIMITS = [
  "Records are immutable once settled. There is no cancellation, appeal or revision.",
  "An unavailable delegate permanently stalls a proposal in DRAFT.",
  "Agreed counts are the validators' reading of the published source. The record stores no citation, and the source may revise a historical figure before settlement.",
  "Distinct addresses establish distinct signers only; no identity is verified.",
  "The contract holds no funds, transfers no value and executes no vote.",
];

export function Library() {
  const ref = useReveal<HTMLDivElement>();

  return (
    <section id="library" className="relative mt-24 overflow-hidden border-y border-line lg:mt-32" ref={ref}>
      <img
        src={paperSurface}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90"
        loading="lazy"
      />
      <div className="t-shell relative py-16 lg:py-24">
      <SectionHead
        index="05"
        kicker="Library"
        title={
          <>
            Templates to start from, samples the tests{" "}
            <span className="text-accent-dark">assert against.</span>
          </>
        }
        lead="Templates are starting points and carry no address. Samples are deterministic inputs with their expected outputs, used by the unit tests and by the walkthrough above — never sent to a network."
      />

      <div className="t-reveal mt-10 grid gap-12 lg:grid-cols-2 lg:gap-16">
        <ListBlock label="Templates" items={TEMPLATES} />
        <ListBlock label="Samples" items={SAMPLES} accent />
      </div>

      <div id="guide" className="t-reveal mt-20 border-t border-line pt-12">
        <SectionHead
          index="06"
          kicker="Live testing"
          title={
            <>
              Six steps against a contract{" "}
              <span className="text-accent-dark">you deployed.</span>
            </>
          }
          lead="There is no fixture address, no recorded receipt and no pre-filled record anywhere in this run. If the chain has not been written to by you in this session, the steps fail rather than fall back to sample data."
        />

        <ol className="mt-10 grid gap-px bg-line md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="group bg-paper p-7 transition-colors duration-200 hover:bg-accent-soft/50">
              <span className="t-label t-nums block text-accent-dark">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 font-display text-[19px] font-bold leading-[1.2] tracking-[-0.03em] text-ink">
                {step.title}
              </h3>
              <p className="mt-3 text-[14px] leading-[1.62] text-muted">{step.body}</p>
            </li>
          ))}
        </ol>

        <div className="mt-12 grid gap-10 border-t border-line pt-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <Label className="text-muted">What a run does not prove</Label>
          <ul className="space-y-4">
            {LIMITS.map((limit) => (
              <li key={limit} className="flex gap-4 text-[15px] leading-[1.65] text-muted">
                <span aria-hidden="true" className="mt-[9px] h-[6px] w-[6px] shrink-0 bg-warn" />
                <span className="max-w-[70ch]">{limit}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      </div>
    </section>
  );
}

function ListBlock({
  label,
  items,
  accent = false,
}: {
  label: string;
  items: { name: string; file: string; body: string; tags: string[] }[];
  accent?: boolean;
}) {
  return (
    <div>
      <div className="flex items-center justify-between border-b border-line pb-4">
        <Label className="text-muted">{label}</Label>
        <Label className="t-nums text-faint">{items.length}</Label>
      </div>
      <ul>
        {items.map((item, index) => (
          <li key={item.name} className="group border-b border-line-soft py-6">
            <div className="flex items-baseline gap-4">
              <span className="t-label t-nums shrink-0 text-faint">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-[19px] font-bold leading-[1.25] tracking-[-0.03em] text-ink transition-colors duration-200 group-hover:text-accent-dark">
                  {item.name}
                </h3>
                <p className="t-label mt-2 break-all text-faint">{item.file}</p>
                <p className="mt-3 text-[14px] leading-[1.62] text-muted">{item.body}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className={`t-label border px-2 py-[5px] leading-none ${
                        accent ? "border-warn/50 bg-[#fdf1e2] text-[#a66816]" : "border-line text-muted"
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
