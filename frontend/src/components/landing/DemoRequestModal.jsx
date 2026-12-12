/* eslint-disable react/prop-types */
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { X, CheckCircle2, ArrowRight, Video, CalendarCheck2 } from "lucide-react";

const FLEET_RANGES = [
  "Under 500 shipments / month",
  "500 – 2,500 shipments / month",
  "2,500 – 10,000 shipments / month",
  "10,000+ shipments / month (Multi-branch)",
];

export default function DemoRequestModal({ isOpen, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [volume, setVolume] = useState(FLEET_RANGES[1]);
  const [submitted, setSubmitted] = useState(false);
  const [ticketId, setTicketId] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = "";
      setSubmitted(false);
      setTicketId("");
      setErrors({});
      onClose?.();
    };

    dialog.addEventListener("close", handleNativeClose);

    // Fallback light-dismiss for browsers without dialog closedBy support
    let cleanupBackdrop = () => {};
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (event) => {
        const rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };
      const onPointerDown = (event) => {
        pressedOutside = isOutside(event);
      };
      const onPointerUp = (event) => {
        if (pressedOutside && isOutside(event)) {
          dialog.close();
        }
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupBackdrop = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleNativeClose);
      cleanupBackdrop();
    };
  }, [onClose]);

  const handleClose = () => {
    setSubmitted(false);
    setTicketId("");
    setErrors({});
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    } else {
      onClose?.();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = "Please enter your full name.";
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Please enter a valid work email.";
    }
    if (!phone.trim() || phone.replace(/\D/g, "").length < 8) {
      nextErrors.phone = "Please enter a valid contact number.";
    }
    if (!company.trim()) nextErrors.company = "Please enter your company name.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const generatedTicketId = `DFL-${String(Date.now()).slice(-6)}`;
    try {
      const existing = JSON.parse(localStorage.getItem("difmo_demo_requests") || "[]");
      const next = Array.isArray(existing) ? existing : [];
      next.push({
        ticketId: generatedTicketId,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        company: company.trim(),
        volume,
        submittedAt: new Date().toISOString(),
      });
      localStorage.setItem("difmo_demo_requests", JSON.stringify(next));
    } catch {
      // Ignore storage quota or private-mode restrictions cleanly
    }

    setTicketId(generatedTicketId);
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setName("");
    setEmail("");
    setPhone("");
    setCompany("");
    setVolume(FLEET_RANGES[1]);
    handleClose();
  };

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: "any" }}
      aria-labelledby={titleId}
      className="ui-modal m-auto max-h-[90dvh] w-[min(100%-2rem,32rem)] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-0 text-slate-900"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6 sm:py-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F7941D]/30 bg-[#F7941D]/10 text-[#F7941D]">
            <Video className="h-5 w-5" />
          </span>
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0E60A8]">
              Difmo Logistics
            </p>
            <h1 id={titleId} className="text-lg font-bold tracking-tight text-[#0F172A]">
              {submitted ? "Demo Request Confirmed" : "Request a Personalized Demo"}
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close modal"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {submitted ? (
        <div className="space-y-5 px-6 py-6" role="status" aria-live="polite">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div className="text-sm leading-relaxed text-slate-700">
              <p className="font-semibold text-slate-900">
                Thank you, {name.trim()}! Your walkthrough for {company.trim()} is queued.
              </p>
              <p className="mt-1 text-slate-600">
                A Difmo Logistics product specialist will contact you at{" "}
                <span className="font-medium text-slate-900">{email.trim()}</span> or{" "}
                <span className="font-medium text-slate-900">{phone.trim()}</span> within 1 business day.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-slate-800">
                <CalendarCheck2 className="h-4 w-4 text-[#0E60A8]" />
                Selected scale: {volume}
              </div>
              {ticketId && (
                <span className="rounded-md border border-[#1B2A5B]/20 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1B2A5B]">
                  Ref: {ticketId}
                </span>
              )}
            </div>
            <p className="mt-1.5">
              Need immediate assistance? Reach us at{" "}
              <a
                href="mailto:support@difmologistics.com"
                className="font-semibold text-[#0E60A8] underline-offset-2 hover:underline"
              >
                support@difmologistics.com
              </a>
              .
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Back to Page
            </button>
            <Link
              to="/register"
              onClick={resetAndClose}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B2A5B] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0E60A8]"
            >
              Create Customer Account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4 px-5 py-4 sm:px-6 sm:py-5">
          <p className="text-sm text-slate-600">
            See LR/AWB booking, E-Way Bill automation, branch visibility, and GST billing tailored to your fleet.
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="demo-name" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="demo-name"
                name="name"
                type="text"
                autoFocus
                required
                autoComplete="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                }}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "demo-name-error" : undefined}
                placeholder="Rajesh Sharma"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors ${
                  errors.name ? "border-rose-400 bg-rose-50/40" : "border-slate-200 bg-slate-50/70 focus:border-[#0E60A8] focus:bg-white"
                }`}
              />
              {errors.name && (
                <p id="demo-name-error" className="mt-1 text-xs text-rose-600">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="demo-phone" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Phone Number <span className="text-rose-600">*</span>
              </label>
              <input
                id="demo-phone"
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
                }}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "demo-phone-error" : undefined}
                placeholder="+91 80000 12345"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors ${
                  errors.phone ? "border-rose-400 bg-rose-50/40" : "border-slate-200 bg-slate-50/70 focus:border-[#0E60A8] focus:bg-white"
                }`}
              />
              {errors.phone && (
                <p id="demo-phone-error" className="mt-1 text-xs text-rose-600">
                  {errors.phone}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="demo-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Work Email <span className="text-rose-600">*</span>
              </label>
              <input
                id="demo-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                spellCheck={false}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "demo-email-error" : undefined}
                placeholder="ops@company.com"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors ${
                  errors.email ? "border-rose-400 bg-rose-50/40" : "border-slate-200 bg-slate-50/70 focus:border-[#0E60A8] focus:bg-white"
                }`}
              />
              {errors.email && (
                <p id="demo-email-error" className="mt-1 text-xs text-rose-600">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="demo-company" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Company Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="demo-company"
                name="company"
                type="text"
                required
                autoComplete="organization"
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value);
                  if (errors.company) setErrors((prev) => ({ ...prev, company: "" }));
                }}
                aria-invalid={Boolean(errors.company)}
                aria-describedby={errors.company ? "demo-company-error" : undefined}
                placeholder="Apex Freight Carriers"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors ${
                  errors.company ? "border-rose-400 bg-rose-50/40" : "border-slate-200 bg-slate-50/70 focus:border-[#0E60A8] focus:bg-white"
                }`}
              />
              {errors.company && (
                <p id="demo-company-error" className="mt-1 text-xs text-rose-600">
                  {errors.company}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="demo-volume" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Monthly Consignment Volume
            </label>
            <select
              id="demo-volume"
              name="volume"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-[#0E60A8] focus:bg-white"
            >
              {FLEET_RANGES.map((range) => (
                <option key={range} value={range}>
                  {range}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Link
              to="/register"
              onClick={handleClose}
              className="text-center text-xs font-semibold text-[#0E60A8] hover:underline sm:text-left"
            >
              Already have an organization code? Register →
            </Link>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B2A5B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0E60A8]"
              >
                Book Demo
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>
      )}
    </dialog>
  );
}
