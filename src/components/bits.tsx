import type { ReactNode } from "react";
import { useReveal } from "../lib/hooks";

export function Mark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <rect x="1.25" y="1.25" width="21.5" height="21.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <rect x="4.5" y="4.5" width="6" height="15" fill="currentColor" />
      <rect x="14.5" y="4.5" width="5" height="15" fill="#35d5b4" />
    </svg>
  );
}

export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`t-label ${className}`}>{children}</span>;
}

export function Dot({ tone = "accent", pulse = true }: { tone?: "accent" | "warn" | "muted"; pulse?: boolean }) {
  const color = tone === "accent" ? "#35d5b4" : tone === "warn" ? "#f0a74b" : "#8a938e";
  return (
    <i
      aria-hidden="true"
      className={`inline-block h-[7px] w-[7px] shrink-0 ${pulse ? "t-pulse" : ""}`}
      style={{ background: color }}
    />
  );
}

export type StatusTone = "ratified" | "frozen" | "draft" | "idle";

export function StatusChip({ status, tone }: { status: string; tone: StatusTone }) {
  const styles: Record<StatusTone, string> = {
    ratified: "border-accent-dark/40 bg-accent-soft text-accent-dark",
    frozen: "border-warn/50 bg-[#fdf1e2] text-[#a66816]",
    draft: "border-line bg-bg text-muted",
    idle: "border-line bg-transparent text-faint",
  };
  return (
    <span
      className={`t-label inline-flex items-center border px-2 py-[5px] leading-none ${styles[tone]}`}
    >
      {status}
    </span>
  );
}

export function toneFor(status: string | undefined): StatusTone {
  if (status === "RATIFIED") return "ratified";
  if (status === "FROZEN") return "frozen";
  if (status === "DRAFT") return "draft";
  return "idle";
}

export function SectionHead({
  index,
  kicker,
  title,
  lead,
  tone = "light",
}: {
  index: string;
  kicker: string;
  title: ReactNode;
  lead?: ReactNode;
  tone?: "light" | "dark";
}) {
  const ref = useReveal<HTMLDivElement>();
  const dark = tone === "dark";
  return (
    <div
      ref={ref}
      className={`t-reveal grid gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)] ${
        dark ? "text-[#f8fcf9]" : "text-ink"
      }`}
    >
      <div className="flex items-baseline gap-4 lg:flex-col lg:gap-3">
        <span
          className={`t-label t-nums ${dark ? "text-accent" : "text-accent-dark"}`}
          aria-hidden="true"
        >
          {index}
        </span>
        <span className={`t-label ${dark ? "text-[#f8fcf9]/55" : "text-muted"}`}>{kicker}</span>
      </div>
      <div className="max-w-[62ch]">
        <h2 className="font-display text-[clamp(2rem,4.4vw,3.4rem)] font-bold leading-[1.02] tracking-[-0.04em]">
          {title}
        </h2>
        {lead ? (
          <p
            className={`mt-5 text-[17px] leading-[1.62] ${
              dark ? "text-[#f8fcf9]/70" : "text-muted"
            }`}
          >
            {lead}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function Hairline({ tone = "light" }: { tone?: "light" | "dark" }) {
  return <div className={`h-px w-full ${tone === "dark" ? "bg-lightline" : "bg-line"}`} />;
}
