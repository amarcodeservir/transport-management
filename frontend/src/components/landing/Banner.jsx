/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Clock } from "lucide-react";
import { Link } from "react-router-dom";

/**
 * Difmo Logistics — Urgency CTA Banner
 * Shares the "manifest" design language with a border-safe dog-ear notch
 * (keeping the rotated stamp badge unclipped), a dashed edge, and a dashed route line.
 */

export default function CtaBanner({ loginHref = "/login" }) {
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

  return (
    <>
      <style>{`
        @keyframes cb-rise {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes cb-route-dash {
          to { stroke-dashoffset: -24; }
        }
        @keyframes cb-stamp-in {
          from { opacity: 0; transform: rotate(-18deg) scale(0.7); }
          to   { opacity: 1; transform: rotate(-8deg) scale(1); }
        }
        .cb-item {
          opacity: 0;
          animation: cb-rise 0.65s cubic-bezier(0.16,1,0.3,1) forwards;
          animation-play-state: paused;
        }
        .cb-active .cb-item { animation-play-state: running; }
        .cb-stamp {
          opacity: 0;
          animation: cb-stamp-in 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards;
          animation-play-state: paused;
          animation-delay: 0.35s;
        }
        .cb-active .cb-stamp { animation-play-state: running; }
        .cb-route-line {
          stroke-dasharray: 5 7;
          animation: cb-route-dash 1s linear infinite;
        }
        .cb-card {
          --cb-notch: rgba(247, 148, 29, 0.5);
          transition: border-color 0.2s ease;
        }
        .cb-card:hover {
          --cb-notch: #F7941D;
        }
        .cb-arrow { transition: transform 0.25s cubic-bezier(0.34,1.56,0.64,1); }
        .cb-btn:hover .cb-arrow { transform: translateX(4px); }
        @media (prefers-reduced-motion: reduce) {
          .cb-item { opacity: 1 !important; animation: none !important; }
          .cb-stamp { opacity: 1 !important; animation: none !important; transform: rotate(-8deg) !important; }
          .cb-route-line { animation: none !important; }
        }
      `}</style>

      <section
        ref={ref}
        className={`w-full bg-[#F8FAFC] py-8 sm:py-10 ${active ? "cb-active" : ""}`}
      >
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          <div
            className="cb-item cb-card relative overflow-visible rounded-[14px] rounded-tr-none border border-dashed border-[#F7941D]/45 bg-[#1B2A5B] hover:border-[#F7941D]"
            style={{ animationDelay: "0.05s" }}
          >
          {/* dog-ear corner notch without clip-path so badge and dashed border stay intact */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-px -top-px z-10 h-[22px] w-[22px]"
            style={{ background: "linear-gradient(45deg, transparent 50%, var(--cb-notch) 50%)" }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-px -top-px z-10 h-[19px] w-[19px]"
            style={{ background: "linear-gradient(45deg, transparent 50%, #F8FAFC 50%)" }}
          />

          {/* rotated "urgent" stamp badge — positioned cleanly outside clipped body */}
          <div className="cb-stamp absolute -left-2.5 -top-4 z-20 flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-dashed border-[#F7941D] bg-[#141B3C] text-center">
            <Clock className="h-3.5 w-3.5 text-[#F7941D]" strokeWidth={2.4} />
            <span className="mt-1 font-mono text-[8px] font-bold leading-none tracking-[0.1em] text-[#F7941D]">
              URGENT
            </span>
          </div>

          {/* overflow-hidden body wrapper clips subtle grid texture to card radius */}
          <div className="relative overflow-hidden rounded-[13px] rounded-tr-none">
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
                  Fleet Billing · Consignment Backlog
                </div>
                <h2 className="font-sans text-[1.45rem] font-bold leading-snug tracking-tight text-white sm:text-[1.75rem]">
                  The longer you wait, the more it{" "}
                  <span className="text-[#F7941D]">costs you.</span>
                </h2>
                <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-slate-300 sm:text-[14.5px]">
                  Every month on spreadsheets means unreconciled freight, delayed
                  PODs, and e-way bills that don&apos;t match your invoices.
                </p>
              </div>

              <Link
                to={loginHref}
                className="cb-btn group flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F7941D] px-6 py-3.5 text-[14.5px] font-bold text-[#0F172A] transition-colors hover:bg-amber-400 sm:w-auto"
              >
                Log In to Fix This
                <ArrowRight className="cb-arrow h-4 w-4" />
              </Link>
            </div>

            {/* dashed route line */}
            <div className="pointer-events-none relative h-5" aria-hidden="true">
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
                  className="cb-route-line"
                />
              </svg>
            </div>
          </div>
        </div>
        </div>
      </section>
    </>
  );
}
