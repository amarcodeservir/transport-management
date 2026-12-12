import { useEffect, useRef, useState } from "react";
import { ArrowRight, Clock } from "lucide-react";

/**
 * Difmo Logistics — Reconciliation CTA Banner
 * Shares the "manifest" design language with a border-safe dog-ear notch,
 * rotated stamp badge, and dashed route line.
 */

export default function Banners() {
  const [active, setActive] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleScrollToFeatures = () => {
    const target = document.querySelector("#features") || document.querySelector("#industries");
    if (!target) return;
    const offset = 80;
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <>
      <style>{`
        @keyframes cb2-rise {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes cb2-route-dash { to { stroke-dashoffset: -24; } }
        @keyframes cb2-stamp-in {
          from { opacity: 0; transform: rotate(-18deg) scale(0.7); }
          to   { opacity: 1; transform: rotate(-8deg) scale(1); }
        }
        .cb2-item {
          opacity: 0;
          animation: cb2-rise 0.65s cubic-bezier(0.16,1,0.3,1) forwards;
          animation-play-state: paused;
        }
        .cb2-active .cb2-item { animation-play-state: running; }
        .cb2-stamp {
          opacity: 0;
          animation: cb2-stamp-in 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards;
          animation-play-state: paused;
          animation-delay: 0.35s;
        }
        .cb2-active .cb2-stamp { animation-play-state: running; }
        .cb2-route-line { stroke-dasharray: 5 7; animation: cb2-route-dash 1s linear infinite; }
        .cb2-arrow { transition: transform 0.25s cubic-bezier(0.34,1.56,0.64,1); }
        .cb2-btn:hover .cb2-arrow { transform: translateX(4px); }
        @media (prefers-reduced-motion: reduce) {
          .cb2-item { opacity: 1 !important; animation: none !important; }
          .cb2-stamp { opacity: 1 !important; animation: none !important; transform: rotate(-8deg) !important; }
          .cb2-route-line { animation: none !important; }
        }
      `}</style>

      <section
        ref={ref}
        className={`w-full bg-[#F4F5FA] py-12 sm:py-16 ${active ? "cb2-active" : ""}`}
      >
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          <div
            className="cb2-item relative overflow-visible rounded-[14px] rounded-tr-none border border-dashed border-[#F7941D]/45 bg-[#1B2A5B]"
            style={{ animationDelay: "0.05s" }}
          >
          {/* dog-ear corner notch */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 h-[22px] w-[22px]"
            style={{ background: "linear-gradient(135deg, transparent 50%, rgba(247,148,29,0.5) 50%)" }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 h-[19px] w-[19px]"
            style={{ background: "linear-gradient(135deg, transparent 50%, #F4F5FA 50%)" }}
          />

          {/* rotated "pending" stamp badge */}
          <div className="cb2-stamp absolute -left-2.5 -top-4 z-10 flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-dashed border-[#F7941D] bg-[#141B3C] text-center">
            <Clock className="h-3.5 w-3.5 text-[#F7941D]" strokeWidth={2.4} />
            <span className="mt-1 font-mono text-[7.5px] font-bold leading-none tracking-[0.1em] text-[#F7941D]">
              PENDING
            </span>
          </div>

          {/* subtle grid texture */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
              backgroundSize: "36px 36px",
            }}
          />

          <div className="relative flex flex-col items-start gap-6 px-6 pb-6 pt-14 sm:flex-row sm:items-center sm:justify-between sm:pb-8 sm:pl-16 sm:pr-12 sm:pt-10">
            <div>
              <div className="mb-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#F7941D]/90">
                Manual Reconciliation · Every Month
              </div>
              <h2
                className="text-[1.45rem] font-bold leading-snug text-white sm:text-[1.75rem]"
                style={{ fontFamily: "'Oswald', sans-serif" }}
              >
                Your trucks are moving.{" "}
                <span className="text-[#F7941D]">Your billing shouldn&apos;t lag behind.</span>
              </h2>
              <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-slate-300 sm:text-[14.5px]">
                Every trip logged on paper or a spreadsheet is a trip that
                gets billed late, disputed, or missed entirely. Bring booking,
                POD, and invoicing onto one platform and close the gap.
              </p>
            </div>

            <button
              type="button"
              onClick={handleScrollToFeatures}
              className="cb2-btn group flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F7941D] px-6 py-3.5 text-[14.5px] font-bold text-[#0F172A] transition-colors hover:bg-amber-400 sm:w-auto"
            >
              See How We Fix This
              <ArrowRight className="cb2-arrow h-4 w-4" />
            </button>
          </div>

          {/* dashed route line */}
          <div className="pointer-events-none relative h-5 overflow-hidden rounded-b-[14px]" aria-hidden="true">
            <svg
              className="absolute inset-x-6 top-1/2 h-2 w-[calc(100%-3rem)] -translate-y-1/2 sm:inset-x-10 sm:w-[calc(100%-5rem)]"
              viewBox="0 0 100 2"
              preserveAspectRatio="none"
            >
              <line
                x1="0"
                y1="1"
                x2="100"
                y2="1"
                stroke="#F7941D"
                strokeOpacity="0.4"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
                className="cb2-route-line"
              />
            </svg>
          </div>
        </div>
        </div>
      </section>
    </>
  );
}
