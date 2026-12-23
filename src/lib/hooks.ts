import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Adds the in-view class to the anchored node and to every reveal marker
 * inside it, so a section can carry markers on its children.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(delay = 0) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const targets: Element[] = [];
    if (node.classList.contains("t-reveal")) targets.push(node);
    node.querySelectorAll(".t-reveal").forEach((el) => targets.push(el));
    if (targets.length === 0) return;

    const reveal = (el: Element) => {
      window.setTimeout(() => el.classList.add("is-in"), delay);
    };

    if (typeof IntersectionObserver === "undefined") {
      targets.forEach(reveal);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            reveal(entry.target);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0, rootMargin: "0px 0px -8% 0px" },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [delay]);

  return ref;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const handler = () => setReduced(query.matches);
    query.addEventListener("change", handler);
    return () => query.removeEventListener("change", handler);
  }, []);
  return reduced;
}

/**
 * Reveals a list of status lines one character at a time, then holds the
 * cursor. Re-running with a new list restarts the readout.
 */
export function useReadout(lines: string[], enabled: boolean) {
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setShown([]);
      setTyping(false);
      return;
    }
    if (lines.length === 0) {
      setShown([]);
      setTyping(false);
      return;
    }
    if (reduced) {
      setShown(lines);
      setTyping(false);
      return;
    }

    setShown([]);
    setTyping(true);
    let line = 0;
    let char = 0;
    let timer = 0;

    const tick = () => {
      const current = lines[line];
      if (current === undefined) {
        setTyping(false);
        return;
      }
      char += 1;
      setShown((prev) => {
        const next = prev.slice(0, line);
        next.push(current.slice(0, char));
        return next;
      });
      if (char >= current.length) {
        line += 1;
        char = 0;
        timer = window.setTimeout(tick, 320);
      } else {
        timer = window.setTimeout(tick, 14);
      }
    };

    timer = window.setTimeout(tick, 260);
    return () => window.clearTimeout(timer);
  }, [lines, enabled, reduced]);

  return { shown, typing };
}

export function useCountUp(target: number, active: boolean) {
  const [value, setValue] = useState(0);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (!active) return;
    if (reduced) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const from = 0;
    const duration = 900;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, active, reduced]);

  return value;
}

export function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }, []);
  return { copied, copy };
}
