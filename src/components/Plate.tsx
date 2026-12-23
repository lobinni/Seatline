import chamber from "../../public/images/chamber.jpg";
import { useReveal } from "../lib/hooks";
import { Label } from "./bits";

export function Plate() {
  const ref = useReveal<HTMLElement>(80);

  return (
    <figure
      ref={ref}
      className="t-reveal relative mt-24 overflow-hidden border-y border-line lg:mt-32"
    >
      <img
        src={chamber}
        alt="Two facing rows of desks around a central aisle in an empty council chamber."
        className="h-[44vh] min-h-[300px] w-full object-cover object-center"
        loading="lazy"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#07110e]/92 via-[#07110e]/62 to-[#07110e]/15"
      />
      <figcaption className="absolute inset-0 flex items-end">
        <div className="t-shell pb-8 sm:pb-12">
          <Label className="text-accent">The chamber</Label>
          <p className="mt-4 max-w-[24ch] font-display text-[clamp(1.5rem,3.6vw,2.75rem)] font-extrabold leading-[1.06] tracking-[-0.045em] text-[#f8fcf9]">
            Every seat in this room is one division.
          </p>
          <p className="mt-4 max-w-[52ch] text-[15px] leading-[1.62] text-[#f8fcf9]/70">
            Two delegations, one count, one published year. The record that comes back is either
            RATIFIED or FROZEN, and it is never rewritten.
          </p>
        </div>
      </figcaption>
    </figure>
  );
}
