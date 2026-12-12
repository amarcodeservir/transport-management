/* eslint-disable react/prop-types */
import { useEffect, useId, useRef, useState } from "react";
import { Check, X, Minus, ShieldCheck } from "lucide-react";

const ROWS = [
  {
    feature: "Built for Indian logistics (LR, AWB, Docket workflows)",
    difmo: { type: "yes", label: "Built-in logistics workflows" },
    other: { type: "no", label: "Expensive customisation" },
  },
  {
    feature: "E-Way Bill & GST compliance integrated",
    difmo: { type: "yes", label: "Built-in, no extra cost" },
    other: { type: "partial", label: "Add-on or third-party" },
  },
  {
    feature: "Multi-branch real-time operational dashboard",
    difmo: { type: "yes", label: "Live across all branches" },
    other: { type: "partial", label: "Custom dev required" },
  },
  {
    feature: "COD collection with OTP field confirmation",
    difmo: { type: "yes", label: "OTP + auto-reconcile" },
    other: { type: "no", label: "Not available" },
  },
  {
    feature: "AWB / LR auto-generation with volumetric weight",
    difmo: { type: "yes", label: "Auto-numbered" },
    other: { type: "no", label: "Manual entry" },
  },
  {
    feature: "GSTR-1 & GSTR-3B report auto-generation",
    difmo: { type: "yes", label: "One click, CA-ready" },
    other: { type: "partial", label: "Manual or third-party" },
  },
  {
    feature: "Photo + Signature ePOD from mobile field app",
    difmo: { type: "yes", label: "Photo, signature, OTP" },
    other: { type: "partial", label: "Basic or absent" },
  },
  {
    feature: "Logistics domain expertise behind the product",
    difmo: { type: "yes", label: "18 Yrs, 100+ clients" },
    other: { type: "no", label: "Generic software company" },
  },
  {
    feature: "Data security certification",
    difmo: { type: "yes", label: "ISO/IEC 27001:2022" },
    other: { type: "partial", label: "Varies / self-declared" },
  },
];

function StatusPill({ status }) {
  const styles = {
    yes: "border-emerald-200 bg-emerald-50 text-emerald-700",
    no: "border-rose-200 bg-rose-50 text-rose-700",
    partial: "border-amber-200 bg-amber-50 text-amber-800",
  };
  const icons = {
    yes: <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.75} />,
    no: <X className="h-3.5 w-3.5 shrink-0" strokeWidth={2.75} />,
    partial: <Minus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.75} />,
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.03em] ${styles[status.type]}`}
    >
      {icons[status.type]}
      {status.label}
    </span>
  );
}

export default function LogisticsComparison() {
  const [active, setActive] = useState(false);
  const ref = useRef(null);
  const headingId = useId();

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
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <>
      <style>{`
        @keyframes lc-rise {
          from { opacity: 0; transform: translateY(18px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes lc-row-fade {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        .lc-item {
          opacity: 0;
          animation: lc-rise 0.6s cubic-bezier(0.16,1,0.3,1) forwards;
          animation-play-state: paused;
        }
        .lc-active .lc-item { animation-play-state: running; }
        .lc-row {
          opacity: 0;
          animation: lc-row-fade 0.45s ease forwards;
          animation-play-state: paused;
        }
        .lc-active .lc-row { animation-play-state: running; }
        @media (prefers-reduced-motion: reduce) {
          .lc-item, .lc-row { opacity: 1 !important; animation: none !important; }
        }
      `}</style>

      <section
        ref={ref}
        className={`w-full border-y border-slate-200/80 bg-[#F8FAFC] py-14 sm:py-16 ${
          active ? "lc-active" : ""
        }`}
      >
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          {/* eyebrow */}
          <div
            className="lc-item flex items-center justify-center gap-2.5 text-center font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#F7941D] sm:gap-3 sm:text-[11px] sm:tracking-[0.18em]"
            style={{ animationDelay: "0.02s" }}
          >
            <span className="h-px w-6 shrink-0 bg-[#F7941D]/40 sm:w-8" />
            <span>Platform Comparison · 9 Capabilities</span>
            <span className="h-px w-6 shrink-0 bg-[#F7941D]/40 sm:w-8" />
          </div>

          {/* Heading */}
          <h2
            id={headingId}
            className="lc-item mt-4 text-center font-sans text-[1.65rem] font-bold leading-tight tracking-tight text-[#1B2A5B] sm:text-4xl"
            style={{ animationDelay: "0.08s" }}
          >
            Built Only for Logistics.{" "}
            <span className="text-[#F7941D]">Not Adapted From Something Else.</span>
          </h2>
          <p
            className="lc-item mx-auto mt-4 max-w-2xl text-center text-sm leading-relaxed text-slate-600 sm:text-base"
            style={{ animationDelay: "0.14s" }}
          >
            Generic ERPs and foreign logistics software force you to adapt your
            business to their system. Difmo Logistics was designed ground-up
            for Indian logistics companies — and the difference shows in every
            workflow, every report, and every compliance feature.
          </p>

          {/* Accessible responsive semantic table */}
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={headingId}
            className="lc-item table-wrapper mt-10 border border-slate-200 bg-white"
            style={{ animationDelay: "0.2s", maxBlockSize: "none" }}
          >
            <table className="w-full min-w-[620px] text-left">
              <caption className="sr-only">
                Feature comparison between Difmo Logistics and Generic ERP systems
              </caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="bg-slate-50 px-5 py-4 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 sm:px-7"
                  >
                    Feature / Capability
                  </th>
                  <th
                    scope="col"
                    className="bg-[#1B2A5B] px-4 py-4 text-center text-xs font-bold text-white sm:px-5 sm:text-sm"
                  >
                    <span className="inline-flex items-center justify-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-[#F7941D]" />
                      Difmo Logistics
                    </span>
                  </th>
                  <th
                    scope="col"
                    className="bg-slate-50 px-4 py-4 text-center font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-slate-500 sm:px-5"
                  >
                    Generic ERP / Other
                  </th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row, i) => (
                  <tr
                    key={row.feature}
                    className="lc-row border-b border-dashed border-slate-200 last:border-b-0"
                    style={{ animationDelay: `${0.26 + i * 0.04}s` }}
                  >
                    <th
                      scope="row"
                      className="bg-white px-5 py-4 text-[13.5px] font-medium text-slate-800 sm:px-7 sm:text-sm"
                    >
                      {row.feature}
                    </th>
                    <td className="bg-[#F7941D]/[0.05] px-3 py-3 text-center sm:px-4">
                      <StatusPill status={row.difmo} />
                    </td>
                    <td className="px-3 py-3 text-center sm:px-4">
                      <StatusPill status={row.other} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
