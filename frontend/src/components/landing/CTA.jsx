/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { Clock, Building2, LayoutGrid, ShieldCheck, Truck, Route } from "lucide-react";

/**
 * Difmo Logistics — Stats / Trust Bar
 * Themed as a waybill / consignment manifest: crisp hairline ticket-stub cards
 * with a torn perforation line and a curved route connecting each stat waypoint.
 */

const STATS = [
  { icon: Clock, value: 18, suffix: "+", label: "Years in Business", code: "SINCE 2008" },
  { icon: Building2, value: 100, suffix: "+", label: "Logistics Companies", code: "PAN-INDIA" },
  { icon: LayoutGrid, value: 12, suffix: "+", label: "Core Modules", code: "PLATFORM" },
  { icon: ShieldCheck, value: null, title: "100% GST Ready", label: "E-Way Bill & ISO 27001:2022", code: "GST & SECURITY" },
];

const PAGE_BG = "#F8FAFC";

function useCountUp(target, active, duration = 1200) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active || target === null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }

    let start = null;
    let raf;

    const step = (ts) => {
      if (start === null) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(eased * target));
      if (progress < 1) raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, target, duration]);

  return value;
}

function StampCard({ stat, index }) {
  const Icon = stat.icon;
  return (
    <div
      className="lm-stat-item relative flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-7 text-center transition-colors duration-200 hover:border-[#F7941D]/60"
      style={{ animationDelay: `${0.1 * index}s` }}
    >
      <div className="flex h-14 w-14 -rotate-6 items-center justify-center rounded-full border-2 border-dashed border-[#F7941D]/70 text-[#1B2A5B]">
        <Icon className="h-6 w-6" strokeWidth={2.2} />
      </div>
      <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F7941D]">
        {stat.code}
      </div>
      <div className="font-sans text-[16px] font-bold leading-snug tracking-tight text-[#1B2A5B]">
        {stat.title}
      </div>
      <div className="text-[12px] font-medium leading-snug text-slate-500">
        {stat.label}
      </div>
    </div>
  );
}

function StatItem({ stat, active, index }) {
  const count = useCountUp(stat.value, active);
  const Icon = stat.icon;

  if (stat.value === null) {
    return <StampCard stat={stat} index={index} />;
  }

  return (
    <div
      className="lm-stat-item group relative flex items-stretch rounded-xl border border-slate-200 bg-white pr-4 transition-colors duration-200 hover:border-[#F7941D]/60"
      style={{ animationDelay: `${0.1 * index}s` }}
    >
      {/* icon / code stub */}
      <div className="flex w-16 flex-none flex-col items-center justify-center gap-2 py-6 sm:w-[4.5rem]">
        <span className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-[#F7941D]">
          <Icon className="h-4.5 w-4.5" strokeWidth={2.2} />
        </span>
      </div>

      {/* torn perforation divider */}
      <div className="relative w-px flex-none border-l-2 border-dashed border-slate-200">
        <span
          aria-hidden="true"
          className="absolute -top-px left-1/2 h-2 w-4 -translate-x-1/2 rounded-b-full border-x border-b border-slate-200 transition-colors duration-200 group-hover:border-[#F7941D]/60"
          style={{ backgroundColor: PAGE_BG }}
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-px left-1/2 h-2 w-4 -translate-x-1/2 rounded-t-full border-x border-t border-slate-200 transition-colors duration-200 group-hover:border-[#F7941D]/60"
          style={{ backgroundColor: PAGE_BG }}
        />
      </div>

      {/* value */}
      <div className="flex flex-1 flex-col justify-center gap-1 py-5 pl-4 text-left">
        <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F7941D]">
          {stat.code}
        </div>
        <div className="tabular-nums font-sans text-[2rem] font-extrabold leading-none tracking-tight text-[#1B2A5B] sm:text-[2.15rem]">
          {count}
          {stat.suffix}
        </div>
        <div className="text-[12.5px] font-medium leading-snug text-slate-500">
          {stat.label}
        </div>
      </div>
    </div>
  );
}

export default function StatsSection() {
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
        @keyframes lm-stat-rise {
          from { opacity: 0; transform: translateY(18px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes lm-bar-sweep {
          from { transform: scaleX(0); }
          to   { transform: scaleX(1); }
        }
        @keyframes lm-truck-drive {
          0%   { left: 0%; opacity: 0; }
          6%   { opacity: 1; }
          94%  { opacity: 1; }
          100% { left: calc(100% - 20px); opacity: 0; }
        }
        @keyframes lm-route-dash {
          to { stroke-dashoffset: -24; }
        }
        @keyframes lm-waypoint-pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.2); }
        }
        .lm-stat-item {
          opacity: 0;
          animation: lm-stat-rise 0.65s cubic-bezier(0.16,1,0.3,1) forwards;
          animation-play-state: paused;
        }
        .lm-stats-active .lm-stat-item { animation-play-state: running; }
        .lm-bar-sweep {
          transform-origin: left;
          transform: scaleX(0);
        }
        .lm-stats-active .lm-bar-sweep {
          animation: lm-bar-sweep 1s cubic-bezier(0.16,1,0.3,1) forwards;
          animation-delay: 0.1s;
        }
        .lm-truck-runner {
          animation: lm-truck-drive 14s linear infinite;
        }
        .lm-route-line {
          stroke-dasharray: 5 7;
          animation: lm-route-dash 1s linear infinite;
        }
        .lm-waypoint {
          animation: lm-waypoint-pulse 2.4s ease-in-out infinite;
        }
        .lm-waypoint:nth-child(2) { animation-delay: 0.3s; }
        .lm-waypoint:nth-child(3) { animation-delay: 0.6s; }
        .lm-waypoint:nth-child(4) { animation-delay: 0.9s; }
        @media (prefers-reduced-motion: reduce) {
          .lm-stat-item { opacity: 1 !important; animation: none !important; }
          .lm-bar-sweep { transform: scaleX(1) !important; animation: none !important; }
          .lm-truck-runner, .lm-route-line, .lm-waypoint { animation: none !important; }
        }
      `}</style>

      <section
        id="stats"
        ref={ref}
        className={`relative w-full overflow-hidden border-y border-slate-200/80 ${active ? "lm-stats-active" : ""}`}
        style={{ backgroundColor: PAGE_BG }}
      >
        {/* dispatch-map grid texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              "linear-gradient(#1B2A5B0d 1px, transparent 1px), linear-gradient(90deg, #1B2A5B0d 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* top accent line */}
        <div className="lm-bar-sweep absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#F7941D] via-amber-400 to-[#1B2A5B]" />

        {/* driving truck graphic */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[6px] h-6 overflow-hidden opacity-75">
          <div className="lm-truck-track relative h-full w-full">
            <div className="lm-truck-runner absolute top-0">
              <Truck className="h-4 w-4 text-[#1B2A5B]" strokeWidth={2.4} />
            </div>
          </div>
        </div>

        <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16">
          {/* manifest document header */}
          <div className="mb-3 flex items-center justify-between border-b border-dashed border-[#1B2A5B]/20 pb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1B2A5B]/75">
            <span className="flex items-center gap-1.5">
              <Route className="h-3.5 w-3.5 text-[#F7941D]" strokeWidth={2.4} />
              Manifest — Track Record
            </span>
            <span className="hidden sm:inline">VERIFIED METRICS</span>
          </div>

          <h2 className="mb-9 font-sans text-2xl font-bold tracking-tight text-[#1B2A5B] sm:text-3xl">
            The numbers behind every consignment
          </h2>

          {/* curved route connecting each stat */}
          <div aria-hidden="true" className="relative mb-3 hidden h-6 lg:block">
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 100 20"
              preserveAspectRatio="none"
            >
              <path
                d="M12.5,14 Q25,4 37.5,14 T62.5,14 T87.5,14"
                fill="none"
                stroke="#1B2A5B"
                strokeOpacity="0.25"
                strokeWidth="1.4"
                vectorEffect="non-scaling-stroke"
                className="lm-route-line"
              />
            </svg>
            {[12.5, 37.5, 62.5, 87.5].map((pos, i) => (
              <span
                key={i}
                className="lm-waypoint absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#F7941D] ring-2 ring-[#1B2A5B]/15"
                style={{ left: `${pos}%` }}
              />
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {STATS.map((stat, i) => (
              <StatItem key={stat.label} stat={stat} active={active} index={i} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
