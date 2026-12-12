/* eslint-disable react/prop-types */
import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail, Phone, MapPin, ShieldCheck, X } from "lucide-react";
import { CiInstagram, CiLinkedin, CiFacebook, CiTwitter } from "react-icons/ci";

const LINK_GROUPS = [
  {
    title: "Product",
    items: [
      { label: "Features", href: "#features" },
      { label: "E-Way Bill & GST", href: "#compliance" },
      { label: "Why Difmo", href: "#why-us" },
      { label: "Industries", href: "#industries" },
      { label: "Portal Login", to: "/login" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "Overview", href: "#home" },
      { label: "The Problem", href: "#problem" },
      { label: "Track Record", href: "#stats" },
      { label: "Compliance", href: "#compliance" },
      { label: "Contact", href: "#contact" },
    ],
  },
  {
    title: "Resources",
    items: [
      { label: "Live Demo", action: "demo" },
      { label: "Customer Sign Up", to: "/register" },
      { label: "Client Portal", to: "/login" },
      { label: "Compliance Guide", href: "#compliance" },
      { label: "Email Support", href: "mailto:support@difmologistics.com" },
    ],
  },
];

const SOCIALS = [
  { icon: CiLinkedin, label: "Difmo Logistics on LinkedIn", href: "https://www.linkedin.com" },
  { icon: CiTwitter, label: "Difmo Logistics on X (Twitter)", href: "https://x.com" },
  { icon: CiFacebook, label: "Difmo Logistics on Facebook", href: "https://www.facebook.com" },
  { icon: CiInstagram, label: "Difmo Logistics on Instagram", href: "https://www.instagram.com" },
];

const POLICIES = {
  privacy: {
    title: "Privacy Policy",
    updated: "Effective January 2026",
    sections: [
      "Difmo Logistics collects only the operational, shipment, and contact information necessary to deliver enterprise transport management, ePOD verification, E-Way Bill automation, and GST invoicing services.",
      "Customer consignment records, branch ledgers, and driver telemetry remain strictly isolated per organization tenant under ISO/IEC 27001:2022 security practices and role-based access controls.",
      "For data access, correction, or deletion requests, contact our compliance desk at support@difmologistics.com.",
    ],
  },
  terms: {
    title: "Terms of Service",
    updated: "Effective January 2026",
    sections: [
      "Use of the Difmo Logistics Transport Management System is governed by your organization's active service subscription and authorized user role permissions.",
      "Account administrators are responsible for managing branch credentials, organization codes, and GSTIN/E-Way Bill regulatory accuracy within their workspace.",
      "Service availability, support SLAs, and onboarding terms are supported by our team at support@difmologistics.com.",
    ],
  },
  refund: {
    title: "Refund & Cancellation Policy",
    updated: "Effective January 2026",
    sections: [
      "Monthly and annual SaaS subscriptions can be cancelled prior to the next billing cycle from your organization billing settings or by notifying support@difmologistics.com.",
      "Duplicate charges or verified billing discrepancies are refunded in full within 7 business days to the original payment method.",
      "For enterprise custom setup or billing adjustments, reach our billing support desk at 1800-120-4500.",
    ],
  },
};

function PolicyModal({ policyKey, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const policy = policyKey ? POLICIES[policyKey] : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (policy) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [policy]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onNativeClose = () => {
      dialog.returnValue = "";
      onClose?.();
    };
    dialog.addEventListener("close", onNativeClose);

    let cleanupBackdrop = () => {};
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e) => { pressedOutside = isOutside(e); };
      const onUp = (e) => { if (pressedOutside && isOutside(e)) dialog.close(); };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      cleanupBackdrop = () => {
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", onNativeClose);
      cleanupBackdrop();
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: "any" }}
      aria-labelledby={titleId}
      className="ui-modal m-auto max-h-[90dvh] w-[min(100%-2rem,30rem)] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-0 text-slate-900"
    >
      {policy && (
        <>
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div>
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#0E60A8]">
                Difmo Logistics · {policy.updated}
              </p>
              <h1 id={titleId} className="mt-0.5 text-lg font-bold text-[#0F172A]">
                {policy.title}
              </h1>
            </div>
            <button
              type="button"
              autoFocus
              onClick={() => dialogRef.current?.close()}
              aria-label="Close policy dialog"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-3 px-6 py-5 text-sm leading-relaxed text-slate-600">
            {policy.sections.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
          <div className="flex justify-end border-t border-slate-200 px-6 py-3.5">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-xl bg-[#1B2A5B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0E60A8]"
            >
              Close
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

export default function Footer({ onOpenDemo }) {
  const [activePolicy, setActivePolicy] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const handleDemoClick = () => {
    if (onOpenDemo) {
      onOpenDemo();
    } else {
      navigate("/register");
    }
  };

  const handleAnchorScroll = (e, href) => {
    if (!href?.startsWith("#")) return;
    e.preventDefault();
    if (location.pathname !== "/") {
      navigate("/", { state: { scrollTo: href } });
      return;
    }
    const target = document.querySelector(href);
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
    <footer className="relative w-full overflow-hidden bg-gradient-to-b from-[#141B3C] to-[#0B1230]">
      {/* Ambient glow */}
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/4 h-96 w-96 rounded-full bg-[#F7941D]/10 blur-[110px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-indigo-500/10 blur-[100px]" />

      <div className="relative mx-auto w-full max-w-7xl px-5 pb-20 pt-12 sm:px-8">
        {/* Main grid */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr]">
          {/* Brand column */}
          <div>
            <div className="mb-4 flex items-center gap-2.5">
              <img
                src="/difmo-mark.svg"
                alt="Difmo Logistics"
                className="h-9 w-auto object-contain"
              />
              <span className="text-lg font-extrabold tracking-tight text-white">
                Difmo <span className="text-[#F7941D]">Logistics</span>
              </span>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-[#B4BCD8]">
              Purpose-built logistics software for Indian transport &amp; courier
              companies — compliance, operations, and growth in one platform.
            </p>

            <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#F0B978]">
              <ShieldCheck className="h-4 w-4" />
              ISO/IEC 27001:2022 Certified
            </div>

            {/* Socials */}
            <div className="mt-5 flex gap-3">
              {SOCIALS.map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-[#B4BCD8] transition-colors hover:border-[#F7941D]/50 hover:bg-[#F7941D]/20 hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {LINK_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="mb-3 text-sm font-bold text-white">{group.title}</h3>
              <ul className="space-y-2.5">
                {group.items.map((item) => (
                  <li key={item.label}>
                    {item.to ? (
                      <Link
                        to={item.to}
                        className="text-sm text-[#B4BCD8] transition-colors hover:text-[#F7941D]"
                      >
                        {item.label}
                      </Link>
                    ) : item.action === "demo" ? (
                      <button
                        type="button"
                        onClick={handleDemoClick}
                        className="text-left text-sm text-[#B4BCD8] transition-colors hover:text-[#F7941D]"
                      >
                        {item.label}
                      </button>
                    ) : (
                      <a
                        href={item.href}
                        onClick={(e) => handleAnchorScroll(e, item.href)}
                        className="text-sm text-[#B4BCD8] transition-colors hover:text-[#F7941D]"
                      >
                        {item.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Contact strip */}
        <div className="mt-8 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 md:grid-cols-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/5">
              <Phone className="h-4 w-4 text-[#F7941D]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8D96B5]">
                Call Us
              </p>
              <a
                href="tel:18001204500"
                className="text-sm font-medium text-white transition-colors hover:text-[#F7941D]"
              >
                1800-120-4500
              </a>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/5">
              <Mail className="h-4 w-4 text-[#F7941D]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8D96B5]">
                Email Us
              </p>
              <a
                href="mailto:support@difmologistics.com"
                className="block min-w-0 break-all text-sm font-medium text-white transition-colors hover:text-[#F7941D]"
              >
                support@difmologistics.com
              </a>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/5">
              <MapPin className="h-4 w-4 text-[#F7941D]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8D96B5]">
                Location
              </p>
              <p className="text-sm font-medium text-white">
                Lucknow, Uttar Pradesh, India
              </p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-5 sm:flex-row">
          <p className="text-center text-xs text-[#8D96B5] sm:text-left">
            © 2026 Difmo Logistics. All rights reserved.
          </p>
          <div className="flex flex-wrap justify-center gap-4 sm:justify-end sm:gap-6">
            <button
              type="button"
              onClick={() => setActivePolicy("privacy")}
              className="text-xs text-[#8D96B5] transition-colors hover:text-[#F7941D]"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setActivePolicy("terms")}
              className="text-xs text-[#8D96B5] transition-colors hover:text-[#F7941D]"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => setActivePolicy("refund")}
              className="text-xs text-[#8D96B5] transition-colors hover:text-[#F7941D]"
            >
              Refund Policy
            </button>
          </div>
        </div>
      </div>

      <PolicyModal policyKey={activePolicy} onClose={() => setActivePolicy(null)} />
    </footer>
  );
}
