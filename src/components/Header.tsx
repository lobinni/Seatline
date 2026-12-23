import { useEffect, useState } from "react";
import { Mark } from "./bits";

const LINKS = [
  { id: "readout", label: "Live readout" },
  { id: "desk", label: "Draft desk" },
  { id: "rule", label: "Decision rule" },
  { id: "addresses", label: "Addresses" },
  { id: "library", label: "Library" },
];

type Props = {
  networkLabel: string;
  chainId: number;
  account: string | null;
  busy: boolean;
  onConnect: () => void;
};

export function Header({ networkLabel, chainId, account, busy, onConnect }: Props) {
  const [active, setActive] = useState("readout");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const link of LINKS) {
      const node = document.getElementById(link.id);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <header className="relative z-40 pt-[22px]">
      <div className="t-shell">
        <nav
          aria-label="Primary"
          className={`grid min-h-[74px] grid-cols-1 items-center gap-4 border border-line bg-paper/85 px-4 py-3 backdrop-blur-[18px] transition-shadow duration-300 lg:grid-cols-[minmax(240px,1fr)_auto_minmax(240px,1fr)] lg:px-6 ${
            scrolled ? "shadow-[0_18px_40px_rgba(7,17,14,0.10)]" : ""
          }`}
        >
          <a href="#top" className="flex w-max items-center gap-3 text-ink">
            <Mark className="h-[26px] w-[26px]" />
            <span className="font-display text-[19px] font-bold tracking-[-0.045em]">Seatline</span>
            <span className="t-label border border-line px-2 py-[4px] leading-none text-muted">
              Registry
            </span>
          </a>

          <ul className="order-3 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 border-line lg:order-none lg:border-x lg:px-8 lg:py-2">
            {LINKS.map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  aria-current={active === link.id ? "true" : undefined}
                  className={`t-label transition-colors duration-200 ${
                    active === link.id
                      ? "text-accent-dark"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="order-2 flex justify-end lg:order-none">
            <button
              type="button"
              onClick={onConnect}
              disabled={busy}
              className="group flex min-h-[48px] items-center gap-3 border border-line bg-transparent px-3 transition-colors duration-200 hover:border-accent-dark hover:bg-accent-soft disabled:opacity-60"
            >
              <span
                aria-hidden="true"
                className={`h-[9px] w-[9px] ${busy ? "t-spin bg-accent-dark" : account ? "bg-accent t-pulse" : "bg-faint"}`}
                style={busy ? { borderTop: "2px solid #087f71", borderRight: "2px solid transparent" } : undefined}
              />
              <span className="flex flex-col items-start leading-none">
                <strong className="font-mono text-[12px] font-medium tracking-[0.08em]">
                  {busy ? "Connecting" : account ? `${account.slice(0, 6)}…${account.slice(-4)}` : "Connect wallet"}
                </strong>
                <small className="t-label mt-[6px] text-faint">{networkLabel} · {chainId}</small>
              </span>
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
