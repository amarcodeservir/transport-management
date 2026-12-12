import { useEffect, useRef, useState } from "react";
import { Star, Map, Monitor, AlertTriangle } from "lucide-react";

/**
 * Difmo Logistics — "The Real Problem" section
 * Clean flat-first cards with crisp hairline borders and colored top accent bars.
 */

const PROBLEMS = [
  {
    icon: Star,
    iconBg: "bg-rose-50",
    iconColor: "text-rose-600",
    accent: "#E11D48",
    title: "Billing Delays & Revenue Leakage",
    description:
      "Unbilled shipments, missed charges, and manual invoice errors silently cut into your margins every month. By the time you catch it, the money is gone.",
    tag: "Revenue walking out the door",
  },
  {
    icon: Map,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    accent: "#F7941D",
    title: "Zero Branch Visibility",
    description:
      "Your team in Mumbai has no idea what's happening in Chennai. Managers call drivers for updates. Customers chase you for delivery status. Chaos becomes normal.",
    tag: "Delayed decisions, angry clients",
  },
  {
    icon: Monitor,
    iconBg: "bg-sky-50",
    iconColor: "text-[#0E60A8]",
    accent: "#0E60A8",
    title: "E-Way Bill & Compliance Nightmares",
    description:
      "E-Way Bill expiry alerts missed. GST invoices done manually. GSTR returns taking 2 days every month. One compliance mistake can stop your entire operation.",
    tag: "Penalties & business disruption",
  },
];

export default function ProblemSection() {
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
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <>
      <style>{`
        @keyframes ps-rise {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ps-divider-grow {
          from { transform: scaleX(0); }
          to   { transform: scaleX(1); }
        }
        .ps-item {
          opacity: 0;
          animation: ps-rise 0.65s cubic-bezier(0.16,1,0.3,1) forwards;
          animation-play-state: paused;
        }
        .ps-active .ps-item { animation-play-state: running; }
        .ps-divider {
          transform-origin: center;
          transform: scaleX(0);
        }
        .ps-active .ps-divider {
          animation: ps-divider-grow 0.6s cubic-bezier(0.16,1,0.3,1) forwards;
          animation-delay: 0.2s;
        }
        .ps-card {
          position: relative;
          height: 100%;
          display: flex;
          flex-direction: column;
          border-radius: 1rem;
          background: #ffffff;
          border: 1px solid #E2E8F0;
          border-top: 3px solid var(--ps-accent);
          padding: 1.5rem;
          transition: transform 0.25s cubic-bezier(0.16,1,0.3,1), border-color 0.25s ease;
        }
        .ps-card:hover {
          transform: translateY(-4px);
          border-color: var(--ps-accent);
        }
        @media (prefers-reduced-motion: reduce) {
          .ps-item { opacity: 1 !important; animation: none !important; }
          .ps-divider { transform: scaleX(1) !important; animation: none !important; }
          .ps-card:hover { transform: none !important; }
        }
      `}</style>

      <section
        id="problem"
        ref={ref}
        className={`relative w-full overflow-hidden bg-white px-5 py-14 sm:px-8 sm:py-16 ${active ? "ps-active" : ""}`}
      >
        {/* dotted texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.28]"
          style={{
            backgroundImage: "radial-gradient(#1B2A5B22 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="relative mx-auto max-w-6xl">
          {/* Eyebrow badge */}
          <div className="ps-item flex justify-center" style={{ animationDelay: "0.02s" }}>
            <span className="inline-flex items-center gap-2.5 rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#B4680F]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F7941D]" />
              The Real Problem
              <span className="h-1.5 w-1.5 rounded-full bg-[#F7941D]" />
            </span>
          </div>

          {/* Heading */}
          <h2
            className="ps-item mt-5 text-center font-sans text-[1.6rem] font-bold leading-[1.25] tracking-tight text-[#1B2A5B] sm:text-[1.95rem] lg:text-[2.2rem]"
            style={{ animationDelay: "0.1s" }}
          >
            Still Running Your Logistics on{" "}
            <span className="text-[#F7941D]">Spreadsheets</span> and Phone Calls?
          </h2>

          {/* Divider */}
          <div className="ps-item mx-auto mt-4 flex justify-center" style={{ animationDelay: "0.16s" }}>
            <span className="ps-divider h-[3px] w-14 rounded-full bg-[#F7941D]" />
          </div>

          {/* Subtext */}
          <p
            className="ps-item mx-auto mt-4 max-w-2xl text-center text-[13.5px] leading-relaxed text-slate-600 sm:text-[14.5px]"
            style={{ animationDelay: "0.22s" }}
          >
            As your business grows across branches, cities, and warehouses —
            manual processes quietly drain your revenue and your time every
            single day.
          </p>

          {/* Cards */}
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PROBLEMS.map((p, i) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  className="ps-item ps-card"
                  style={{
                    animationDelay: `${0.26 + i * 0.1}s`,
                    "--ps-accent": p.accent,
                  }}
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/80 ${p.iconBg} ${p.iconColor}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2.2} />
                  </span>

                  <h3 className="mt-4 text-[16px] font-bold text-[#0F172A]">
                    {p.title}
                  </h3>

                  <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-slate-600">
                    {p.description}
                  </p>

                  <span className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[12px] font-medium text-rose-700">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {p.tag}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
