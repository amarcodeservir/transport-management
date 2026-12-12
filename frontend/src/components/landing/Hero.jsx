/* eslint-disable react/prop-types */
import { Link } from "react-router-dom";
import {
  Video,
  BadgeCheck,
  ShieldCheck,
  Users,
  Truck,
  Package,
  Plane,
  Ship,
  MapPin,
  Bell,
  ArrowRight,
} from "lucide-react";

const TRUST_BADGES = [
  { icon: BadgeCheck, label: "18+ Years Experience" },
  { icon: ShieldCheck, label: "ISO/IEC 27001:2022 Certified" },
  { icon: Users, label: "100+ Happy Clients" },
];

/* ---------------------------------------------------------
   Right-side decorative graphic: isometric package with
   floating notification / analytics / tracking cards.
--------------------------------------------------------- */
function TransportGraphic() {
  return (
    <div className="relative mx-auto h-[340px] w-[340px] lg:h-[380px] lg:w-[380px] xl:h-[440px] xl:w-[440px]">
      {/* soft glow behind the whole cluster */}
      <div className="absolute inset-0 rounded-full bg-[#F7941D]/10 blur-[70px]" />

      {/* base shadow platform */}
      <svg
        viewBox="0 0 400 400"
        aria-hidden="true"
        className="lh-float-slow absolute inset-0 h-full w-full overflow-visible"
      >
        <polygon
          points="200,250 320,300 200,350 80,300"
          fill="url(#platformGradient)"
          opacity="0.55"
        />
        <defs>
          <linearGradient id="platformGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F7941D" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#F7941D" stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id="cubeTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE7C6" />
            <stop offset="100%" stopColor="#F7C877" />
          </linearGradient>
          <linearGradient id="cubeLeft" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1B2A5B" />
            <stop offset="100%" stopColor="#131F45" />
          </linearGradient>
          <linearGradient id="cubeRight" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#243570" />
            <stop offset="100%" stopColor="#1B2A5B" />
          </linearGradient>
        </defs>

        {/* dashed connector lines */}
        <g stroke="#F7941D" strokeWidth="1.6" strokeDasharray="4 5" opacity="0.55">
          <path d="M150,130 L70,95" fill="none" />
          <path d="M255,140 L330,105" fill="none" />
          <path d="M255,225 L330,255" fill="none" />
        </g>

        {/* isometric package/cube */}
        <g className="lh-box">
          <polygon points="200,90 280,130 200,170 120,130" fill="url(#cubeTop)" />
          <polygon points="120,130 200,170 200,265 120,225" fill="url(#cubeLeft)" />
          <polygon points="280,130 200,170 200,265 280,225" fill="url(#cubeRight)" />

          <line x1="160" y1="112" x2="240" y2="150" stroke="#F7941D" strokeWidth="2" opacity="0.7" />
          <line x1="200" y1="93" x2="200" y2="168" stroke="#FCEBD1" strokeWidth="1.5" opacity="0.6" />

          <circle cx="200" cy="103" r="9" fill="#FFFFFF" opacity="0.9" />
          <circle cx="200" cy="103" r="9" fill="none" stroke="#F7941D" strokeWidth="2" />
        </g>
      </svg>

      {/* Card 1 — shipment notification */}
      <div
        className="lh-card-float ui-popover absolute left-0 top-[14%] flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
        style={{ animationDelay: "0.2s" }}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F7941D]/15 text-[#F7941D]">
          <Bell className="h-4 w-4" strokeWidth={2.4} />
        </span>
        <div>
          <p className="text-[11.5px] font-bold leading-tight text-slate-800">
            Order Shipped
          </p>
          <p className="font-mono text-[10px] leading-tight text-slate-500">AWB #48213</p>
        </div>
      </div>

      {/* Card 2 — analytics */}
      <div
        className="lh-card-float ui-popover absolute right-0 top-[22%] flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
        style={{ animationDelay: "0.9s" }}
      >
        <div className="flex items-end gap-[3px]">
          <span className="h-3 w-1.5 rounded-sm bg-[#F7941D]/40" />
          <span className="h-5 w-1.5 rounded-sm bg-[#F7941D]/70" />
          <span className="h-7 w-1.5 rounded-sm bg-[#F7941D]" />
        </div>
        <div>
          <p className="text-[11.5px] font-bold leading-tight text-slate-800">
            Live Dashboard
          </p>
          <p className="text-[10px] leading-tight text-slate-500">All branches</p>
        </div>
      </div>

      {/* Card 3 — tracking */}
      <div
        className="lh-card-float ui-popover absolute bottom-[8%] right-[6%] flex items-center gap-2.5 rounded-2xl border border-[#1B2A5B] bg-[#1B2A5B] p-2.5"
        style={{ animationDelay: "1.5s" }}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F7941D]/20 text-[#F7941D]">
          <MapPin className="h-4.5 w-4.5" strokeWidth={2.3} />
        </span>
        <div>
          <p className="text-[11.5px] font-bold leading-tight text-white">
            Live Tracking
          </p>
          <p className="text-[10px] leading-tight text-slate-300">On the way</p>
        </div>
      </div>
    </div>
  );
}

export default function Hero({ onOpenDemo }) {
  return (
    <>
      <style>{`
        @keyframes lh-rise {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes lh-glow {
          0%, 100% { opacity: 0.6; }
          50%      { opacity: 1; }
        }
        @keyframes lh-blob-a {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50%      { transform: translate(24px, -16px) scale(1.1); }
        }
        @keyframes lh-blob-b {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50%      { transform: translate(-20px, 20px) scale(1.08); }
        }
        @keyframes lh-drift {
          0%   { transform: translateY(0) translateX(0); opacity: 0; }
          10%  { opacity: 0.65; }
          90%  { opacity: 0.35; }
          100% { transform: translateY(-140px) translateX(20px); opacity: 0; }
        }
        @keyframes lh-truck-move {
          0%   { left: 0%; opacity: 0; }
          8%   { opacity: 1; }
          92%  { opacity: 1; }
          100% { left: calc(100% - 32px); opacity: 0; }
        }
        @keyframes lh-rail-dash {
          to { stroke-dashoffset: -24; }
        }
        @keyframes lh-dash {
          to { stroke-dashoffset: -28; }
        }
        @keyframes lh-box-bob {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-6px); }
        }
        @keyframes lh-node-bob {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-5px); }
        }
        @keyframes lh-spark {
          0%   { offset-distance: 0%; opacity: 0; }
          8%   { opacity: 1; }
          92%  { opacity: 1; }
          100% { offset-distance: 100%; opacity: 0; }
        }
        @keyframes lh-card-bob {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-8px); }
        }
        @keyframes lh-float-slow {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(5px); }
        }
        .lh-rail-dash { stroke-dasharray: 5 7; animation: lh-rail-dash 0.9s linear infinite; }
        .lh-node { animation: lh-node-bob 4s ease-in-out infinite; }
        .lh-spark {
          offset-path: path("M12,24 L12,456");
          animation: lh-spark 4.5s linear infinite;
        }
        .lh-item { opacity: 0; animation: lh-rise 0.7s cubic-bezier(0.16,1,0.3,1) forwards; }
        .lh-bar-glow { animation: lh-glow 3.5s ease-in-out infinite; }
        .lh-blob-a { animation: lh-blob-a 9s ease-in-out infinite; }
        .lh-blob-b { animation: lh-blob-b 11s ease-in-out infinite; }
        .lh-particle { animation: lh-drift linear infinite; }
        .lh-truck { animation: lh-truck-move 8s ease-in-out infinite; }
        .lh-dash-line { stroke-dasharray: 6 8; animation: lh-dash 1s linear infinite; }
        .lh-box { animation: lh-box-bob 3.2s ease-in-out infinite; transform-origin: 200px 265px; }
        .lh-card-float { animation: lh-card-bob 4.2s ease-in-out infinite; }
        .lh-float-slow { animation: lh-float-slow 5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .lh-item { opacity: 1 !important; animation: none !important; }
          .lh-bar-glow, .lh-blob-a, .lh-blob-b, .lh-particle,
          .lh-truck, .lh-dash-line, .lh-box,
          .lh-rail-dash, .lh-node, .lh-spark,
          .lh-card-float, .lh-float-slow { animation: none !important; }
        }
      `}</style>

      <section className="relative isolate flex min-h-[500px] w-full items-center overflow-hidden bg-white pt-28 pb-14 sm:min-h-[540px] lg:min-h-[600px]">
        {/* Top accent bar positioned directly below 76px fixed header */}
        <div className="lh-bar-glow absolute inset-x-0 top-[76px] z-20 h-[3px] bg-gradient-to-r from-[#F7941D] via-amber-400 to-[#F7941D]" />

        {/* Ambient glow graphics — soft on white */}
        <div className="pointer-events-none absolute inset-0 -z-20 overflow-hidden">
          <div className="lh-blob-a absolute -left-24 top-0 h-80 w-80 rounded-full bg-[#F7941D]/10 blur-[100px]" />
          <div className="lh-blob-b absolute bottom-0 right-0 h-96 w-96 rounded-full bg-[#1B2A5B]/8 blur-[110px]" />
        </div>

        {/* Fine grid texture */}
        <div
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #1B2A5B 1px, transparent 1px), linear-gradient(to bottom, #1B2A5B 1px, transparent 1px)",
            backgroundSize: "42px 42px",
          }}
        />

        {/* Drifting particles */}
        <div className="pointer-events-none absolute inset-0 -z-10 hidden sm:block" aria-hidden="true">
          {[
            { left: "10%", delay: "0s", dur: "7s", size: 3 },
            { left: "24%", delay: "1.4s", dur: "9s", size: 2 },
            { left: "38%", delay: "2.6s", dur: "8s", size: 3 },
            { left: "55%", delay: "0.6s", dur: "10s", size: 2 },
            { left: "70%", delay: "3.2s", dur: "7.5s", size: 3 },
          ].map((p, i) => (
            <span
              key={i}
              className="lh-particle absolute bottom-0 rounded-full bg-[#F7941D]/50"
              style={{
                left: p.left,
                width: p.size,
                height: p.size,
                animationDelay: p.delay,
                animationDuration: p.dur,
              }}
            />
          ))}
        </div>

        {/* Floating package icons */}
        <div className="pointer-events-none absolute inset-0 -z-10 hidden lg:block" aria-hidden="true">
          <Package
            className="lh-box absolute left-[6%] top-[24%] h-5 w-5 text-[#F7941D]/35"
            style={{ animationDelay: "0.3s" }}
          />
          <Package
            className="lh-box absolute left-[16%] top-[64%] h-4 w-4 text-[#1B2A5B]/25"
            style={{ animationDelay: "1.5s" }}
          />
        </div>

        {/* Left-side transport route graphic — aligned to x=12 centerline in wide-screen gutter */}
        <div
          className="pointer-events-none absolute bottom-4 left-[max(0.75rem,calc(50%-42.5rem))] top-[76px] z-0 hidden w-6 min-[1360px]:block"
          aria-hidden="true"
        >
          <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 24 480" preserveAspectRatio="none">
            <line
              x1="12"
              y1="24"
              x2="12"
              y2="456"
              stroke="#F7941D"
              strokeOpacity="0.28"
              strokeWidth="1.5"
              className="lh-rail-dash"
            />
            <circle className="lh-spark" r="3" fill="#F7941D" opacity="0.9" />
          </svg>

          <div className="absolute left-1/2 top-[16%] -translate-x-1/2 -translate-y-1/2">
            <div className="lh-node flex h-6 w-6 items-center justify-center rounded-full border border-[#F7941D]/40 bg-white">
              <Ship className="h-3.5 w-3.5 text-[#F7941D]" strokeWidth={2.2} />
            </div>
          </div>
          <div className="absolute left-1/2 top-[50%] -translate-x-1/2 -translate-y-1/2">
            <div className="lh-node flex h-6 w-6 items-center justify-center rounded-full border border-[#F7941D]/40 bg-white" style={{ animationDelay: "0.6s" }}>
              <Truck className="h-3.5 w-3.5 text-[#F7941D]" strokeWidth={2.2} />
            </div>
          </div>
          <div className="absolute left-1/2 top-[84%] -translate-x-1/2 -translate-y-1/2">
            <div className="lh-node flex h-6 w-6 items-center justify-center rounded-full border border-[#F7941D]/40 bg-white" style={{ animationDelay: "1.2s" }}>
              <Plane className="h-3.5 w-3.5 rotate-90 text-[#F7941D]" strokeWidth={2.2} />
            </div>
          </div>
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center gap-10 px-5 py-6 sm:px-8 sm:py-10 lg:flex-row lg:items-center lg:justify-between lg:gap-8 xl:gap-10">
          <div className="min-w-0 max-w-3xl flex-1">
            <div
              className="lh-item mb-5 inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-center text-xs font-bold uppercase leading-snug tracking-[0.08em] text-[#B4680F] sm:gap-2.5 sm:px-4 sm:text-left sm:tracking-[0.12em]"
              style={{ animationDelay: "0s" }}
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F7941D]" />
              <span>Trusted by 100+ logistics companies since 2008</span>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#F7941D]" />
            </div>

            <h1 className="font-sans text-[1.85rem] font-extrabold leading-[1.15] tracking-tight text-[#1B2A5B] sm:text-[2.35rem] lg:text-[2.45rem] xl:text-[2.85rem]">
              <span className="lh-item block" style={{ animationDelay: "0.05s" }}>
                Replace Spreadsheets
              </span>
              <span className="lh-item block" style={{ animationDelay: "0.14s" }}>
                with a Complete{" "}
                <span className="text-[#F7941D]">Logistics</span>
              </span>
              <span className="lh-item block" style={{ animationDelay: "0.23s" }}>
                <span className="text-[#F7941D]">Management Software</span> — Built for India
              </span>
            </h1>

            <div
              className="lh-item mt-4 h-[3px] w-14 rounded-full bg-[#F7941D]"
              style={{ animationDelay: "0.35s" }}
            />

            <p
              className="lh-item mt-4 max-w-xl text-[14.5px] leading-relaxed text-slate-600 sm:text-[15.5px]"
              style={{ animationDelay: "0.42s" }}
            >
              Stop managing pickups on WhatsApp, billing on Excel, and E-Way
              Bills separately. Difmo Logistics connects your entire operation —
              across every branch, every shipment, every rupee.
            </p>

            <div className="lh-item mt-7 flex flex-wrap items-center gap-3" style={{ animationDelay: "0.54s" }}>
              <button
                type="button"
                onClick={onOpenDemo}
                className="group inline-flex items-center gap-2.5 rounded-xl bg-[#1B2A5B] px-6 py-3 text-[14.5px] font-semibold text-white transition-colors hover:bg-[#0E60A8]"
              >
                <Video className="h-[18px] w-[18px]" />
                Request Free Demo
              </button>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-[14.5px] font-semibold text-[#1B2A5B] transition-colors hover:border-[#0E60A8] hover:bg-slate-50 hover:text-[#0E60A8]"
              >
                Sign In to Portal
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div
              className="lh-item mt-8 flex flex-wrap items-center gap-x-7 gap-y-3"
              style={{ animationDelay: "0.66s" }}
            >
              {TRUST_BADGES.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 text-[13px] font-medium text-slate-600 sm:text-[13.5px]"
                >
                  <Icon className="h-4 w-4 text-[#F7941D]" />
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* Right-side isometric transport graphic */}
          <div
            className="lh-item hidden shrink-0 lg:block"
            style={{ animationDelay: "0.35s" }}
          >
            <TransportGraphic />
          </div>
        </div>

        {/* Animated truck-on-route graphic */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 hidden sm:block" aria-hidden="true">
          <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
            <div className="relative mx-auto h-8 w-full max-w-md sm:max-w-lg lg:mx-0">
              <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 400 20">
                <line
                  x1="0"
                  y1="10"
                  x2="400"
                  y2="10"
                  stroke="#F7941D"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="lh-dash-line"
                  opacity="0.45"
                />
              </svg>
              <div className="lh-truck absolute top-1/2 -translate-y-1/2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#F7941D]">
                  <Truck className="h-4 w-4 text-white" strokeWidth={2.5} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
