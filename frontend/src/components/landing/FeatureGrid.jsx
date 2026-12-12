import { useEffect, useRef, useState } from "react";
import {
  FileText,
  LayoutDashboard,
  CalendarClock,
  Truck,
  MapPin,
  Wallet,
  Receipt,
  FileBarChart,
  Users,
  BarChart3,
  Lock,
  Package,
} from "lucide-react";

const MODULES = [
  {
    id: 1,
    icon: FileText,
    key: false,
    title: "E-Way Bill — Integrated & Auto-Managed",
    description: "Auto-generate, extend, and track E-Way Bills within the platform. Expiry alerts before they lapse. No third-party tool needed.",
    tags: ["Auto-extend", "Expiry alerts", "No add-on cost"],
  },
  {
    id: 2,
    icon: LayoutDashboard,
    key: true,
    title: "Multi-Branch Real-Time Dashboard",
    description: "See every branch's performance live — consignments, in-transit, delivered, RTO, delayed and unbilled — all in one screen.",
    tags: ["Multi-branch", "Real-time"],
  },
  {
    id: 3,
    icon: CalendarClock,
    key: false,
    title: "Pickup & Booking with LR/AWB Auto-Gen",
    description: "Schedule pickups, auto-generate AWB/LR numbers, capture volumetric weight, assign vehicles, and generate field runsheets instantly.",
    tags: ["AWB Auto-gen", "Runsheet"],
  },
  {
    id: 4,
    icon: Truck,
    key: true,
    title: "Dispatch, Manifest & Transit Tracking",
    description: "Create manifests, allocate vehicles, and track every shipment in-transit with arrival scans at hubs across your branch network.",
    tags: ["Manifest gen", "Hub scanning"],
  },
  {
    id: 5,
    icon: MapPin,
    key: false,
    title: "Delivery & ePOD — Photo, Sign & OTP",
    description: "Assign delivery runsheets. Field team captures photo proof, signature, or OTP-based ePOD from the mobile app. Customers get SMS/email instantly.",
    tags: ["Photo POD", "OTP verify", "SMS alerts"],
  },
  {
    id: 6,
    icon: Wallet,
    key: false,
    title: "COD Collection & Auto-Reconciliation",
    description: "Track COD from the field in real-time. Field agents confirm via mobile. Client-wise outstanding and full ledger — auto-reconciled.",
    tags: ["OTP confirm", "Client ledger"],
  },
  {
    id: 7,
    icon: Receipt,
    key: true,
    title: "Smart Billing & Auto Invoice",
    description: "Client-wise billing with fuel surcharge, FOV, and other charges auto-calculated by rate contracts. Unbilled shipments flagged instantly.",
    tags: ["GST billing", "Rate contract"],
  },
  {
    id: 8,
    icon: FileBarChart,
    key: false,
    title: "GSTR Reports — One-Click, CA-Ready",
    description: "GSTR-1 & GSTR-3B reports auto-generated. State-wise GST, RCM billing, and E-invoicing — all automated. No more 2-day month-end struggle.",
    tags: ["GSTR-1 & 3B", "RCM billing", "E-invoice"],
  },
  {
    id: 9,
    icon: Users,
    key: false,
    title: "Client & Contract Management",
    description: "Manage customers, pricing contracts, SLAs, and per-client performance data. Per-client SMS/email alerts for booking, delivery, and non-delivery events.",
    tags: ["SLA tracking", "Auto-alerts"],
  },
  {
    id: 10,
    icon: BarChart3,
    key: false,
    title: "MIS, Sales & Admin Reports",
    description: "Branch-wise performance, TAT analysis, booking/dispatch/delivery reports — filterable by date, branch, client. Management-ready analytics in one click.",
    tags: ["TAT analysis", "Admin reports", "Sales analytics"],
  },
  {
    id: 11,
    icon: Lock,
    key: false,
    title: "Role-Based User Access Control",
    description: "Secure, role-based access for admins, branch managers, billing staff, and field agents. Each user sees only what they need.",
    tags: ["ISO certified", "Branch-level", "Role-based"],
  },
  {
    id: 12,
    icon: Package,
    key: false,
    title: "Shipment Booking & LR/AWB",
    description: "Standardized LR and AWB generation with GSTIN validation, consignor/consignee details, and volumetric weight — the way Indian logistics actually works.",
    tags: ["LR gen", "GSTIN validate", "Volumetric weight"],
  },
];

export default function FeaturesGrid() {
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
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <>
      <style>{`
        @keyframes fg-rise {
          from { opacity: 0; transform: translateY(18px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fg-icon-pop {
          0%   { transform: scale(0.8) rotate(-4deg); }
          60%  { transform: scale(1.06) rotate(2deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
        .fg-item {
          opacity: 0;
          animation: fg-rise 0.6s cubic-bezier(0.16,1,0.3,1) forwards;
          animation-play-state: paused;
        }
        .fg-active .fg-item { animation-play-state: running; }
        .fg-card {
          transition: transform 0.25s cubic-bezier(0.16,1,0.3,1), border-color 0.25s ease;
        }
        .fg-card:hover {
          transform: translateY(-4px);
          border-color: #F7941D;
          --fg-notch: #F7941D;
        }
        .fg-card:hover .fg-icon-box { animation: fg-icon-pop 0.45s cubic-bezier(0.34,1.56,0.64,1); }
        @media (prefers-reduced-motion: reduce) {
          .fg-item { opacity: 1 !important; animation: none !important; }
          .fg-card, .fg-icon-box { animation: none !important; }
          .fg-card:hover { transform: none !important; }
        }
      `}</style>

      <section
        ref={ref}
        className={`w-full bg-white py-16 sm:py-20 ${active ? "fg-active" : ""}`}
      >
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          {/* Eyebrow */}
          <div
            className="fg-item flex items-center justify-center gap-2.5 text-center font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#F7941D] sm:gap-3 sm:text-[11px] sm:tracking-[0.18em]"
            style={{ animationDelay: "0.02s" }}
          >
            <span className="h-px w-6 shrink-0 bg-[#F7941D]/40 sm:w-8" />
            <span>Manifest of Modules · 12 Items</span>
            <span className="h-px w-6 shrink-0 bg-[#F7941D]/40 sm:w-8" />
          </div>

          {/* Heading */}
          <h2
            className="fg-item mt-4 text-center font-sans text-[1.85rem] font-bold leading-tight tracking-tight text-[#1B2A5B] sm:text-4xl lg:text-[2.4rem]"
            style={{ animationDelay: "0.1s" }}
          >
            Twelve Modules. One Manifest Built for{" "}
            <span className="text-[#F7941D]">Indian Logistics.</span>
          </h2>

          {/* Subtext */}
          <p
            className="fg-item mx-auto mt-4 max-w-2xl text-center text-[14.5px] leading-relaxed text-slate-600 sm:text-base"
            style={{ animationDelay: "0.18s" }}
          >
            Not a generic ERP retrofitted for logistics. Every feature was
            built from the ground up for how Indian transport and logistics
            companies actually operate.
          </p>

          {/* Grid */}
          <div className="mt-11 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => {
              const Icon = m.icon;
              const borderColor = m.key ? "rgba(247,148,29,0.5)" : "#E2E8F0";
              return (
                <div
                  key={m.id}
                  className={`fg-item fg-card relative flex flex-col rounded-xl rounded-tr-none border bg-white p-6 sm:min-h-[280px] ${
                    m.key ? "border-[#F7941D]/50" : "border-slate-200"
                  }`}
                  style={{
                    animationDelay: `${0.22 + (m.id - 1) * 0.04}s`,
                    "--fg-notch": borderColor,
                  }}
                >
                  {/* dog-ear corner notch */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-px -top-px h-4 w-4"
                    style={{ background: "linear-gradient(45deg, transparent 50%, var(--fg-notch) 50%)" }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-px -top-px h-[14px] w-[14px]"
                    style={{ background: "linear-gradient(45deg, transparent 50%, #ffffff 50%)" }}
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold tracking-[0.1em] text-slate-400">
                      MOD·{String(m.id).padStart(2, "0")}
                    </span>
                    {m.key && (
                      <span className="inline-flex items-center rounded-full border border-[#F7941D]/30 bg-[#F7941D]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#B4680F]">
                        Core
                      </span>
                    )}
                  </div>

                  <div
                    className={`fg-icon-box mt-3 flex h-11 w-11 items-center justify-center rounded-lg border ${
                      m.key
                        ? "border-[#F7941D]/25 bg-[#F7941D]/10 text-[#F7941D]"
                        : "border-slate-200 bg-slate-50 text-[#1B2A5B]"
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2.2} />
                  </div>

                  <h3 className="mt-4 min-h-[46px] font-sans text-[16px] font-bold leading-snug tracking-tight text-[#0F172A]">
                    {m.title}
                  </h3>

                  <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-slate-600">
                    {m.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {m.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-dashed border-slate-300 px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.03em] text-slate-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
