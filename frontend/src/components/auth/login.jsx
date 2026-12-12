/* eslint-disable react/prop-types */
import React, { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  User,
  CheckCircle,
  Phone,
  Building2,
  X,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { loginUser, registerUser } from "../../services/api.js/authService.js";

const REMEMBERED_EMAIL_KEY = "difmo_remembered_email";

function PasswordResetModal({ isOpen, initialEmail, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [lookupEmail, setLookupEmail] = useState(initialEmail || "");
  const [sent, setSent] = useState(false);
  const [emailError, setEmailError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setLookupEmail(initialEmail || "");
      setSent(false);
      setEmailError("");
    }
  }, [isOpen, initialEmail]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = "";
      onClose?.();
    };
    dialog.addEventListener("close", handleNativeClose);

    let cleanupBackdrop = () => {};
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onDown = (e) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      cleanupBackdrop = () => {
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleNativeClose);
      cleanupBackdrop();
    };
  }, [onClose]);

  const handleRequestAssist = (e) => {
    e.preventDefault();
    if (!lookupEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lookupEmail.trim())) {
      setEmailError("Please enter your registered work email.");
      return;
    }
    setEmailError("");
    setSent(true);
  };

  return (
    <dialog
      ref={dialogRef}
      {...{ closedby: "any" }}
      aria-labelledby={titleId}
      className="ui-modal m-auto w-[min(100%-2rem,29rem)] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#0E60A8]/20 bg-[#0E60A8]/10 text-[#0E60A8]">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#0E60A8]">
              Account Recovery
            </p>
            <h1 id={titleId} className="text-lg font-bold text-[#0F172A]">
              Password Reset Assistance
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close password reset assistance"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 px-6 py-5 text-sm text-slate-600">
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
          <p className="font-semibold text-slate-900">How password resets work on Difmo Logistics:</p>
          <ul className="list-disc space-y-1 pl-4">
            <li>
              <span className="font-medium text-slate-800">Organization Staff &amp; Admins:</span>{" "}
              Ask your Organization Administrator to issue a password reset from User Access settings.
            </li>
            <li>
              <span className="font-medium text-slate-800">Customers &amp; Drivers:</span>{" "}
              If signed in on another device, update your password under{" "}
              <span className="font-medium text-slate-800">Dashboard → Change Password</span>.
            </li>
          </ul>
        </div>

        {sent ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-slate-700"
          >
            <p className="font-semibold text-emerald-900">
              Support verification prepared for {lookupEmail.trim()}
            </p>
            <p className="mt-1">
              Click below to send a priority reset request directly to our security desk, or call{" "}
              <a href="tel:+919876543210" className="font-semibold text-[#0E60A8] hover:underline">
                +91 98765 43210
              </a>
              .
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href={`mailto:support@difmologistics.com?subject=${encodeURIComponent(
                  `Password Reset Request — ${lookupEmail.trim()}`
                )}&body=${encodeURIComponent(
                  `Hello Difmo Logistics Support,\n\nPlease assist with a password reset for account: ${lookupEmail.trim()}.\n`
                )}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B2A5B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0E60A8]"
              >
                <Mail className="h-3.5 w-3.5" />
                Email Support Desk
              </a>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRequestAssist} noValidate className="space-y-3">
            <div>
              <label htmlFor="reset-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Registered Email Address
              </label>
              <input
                id="reset-email"
                name="reset_email"
                type="email"
                autoFocus
                autoComplete="email"
                spellCheck={false}
                value={lookupEmail}
                onChange={(e) => {
                  setLookupEmail(e.target.value);
                  if (emailError) setEmailError("");
                }}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "reset-email-error" : undefined}
                placeholder="admin@difmologistics.com"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors ${
                  emailError
                    ? "border-rose-400 bg-rose-50/40"
                    : "border-slate-200 bg-slate-50/70 focus:border-[#0E60A8] focus:bg-white"
                }`}
              />
              {emailError && (
                <p id="reset-email-error" className="mt-1 text-xs text-rose-600">
                  {emailError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <a
                href="mailto:support@difmologistics.com"
                className="text-xs font-semibold text-[#0E60A8] hover:underline"
              >
                support@difmologistics.com
              </a>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => dialogRef.current?.close()}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1B2A5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E60A8]"
                >
                  Get Reset Help
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState(() =>
    location.pathname === "/register" || window.location.pathname === "/register"
      ? "register"
      : "login"
  );
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) || "";
    } catch {
      return "";
    }
  });
  const [phone, setPhone] = useState("");
  const [organizationCode, setOrganizationCode] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY));
    } catch {
      return false;
    }
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [resetOpen, setResetOpen] = useState(false);

  const nameInputRef = useRef(null);
  const orgInputRef = useRef(null);
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);

  useEffect(() => {
    if (location.pathname === "/register") {
      setMode("register");
    } else if (location.pathname === "/login") {
      setMode("login");
    }
  }, [location.pathname]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrors({});
    navigate(nextMode === "register" ? "/register" : "/login", { replace: true });
  };

  const handleRememberChange = (checked) => {
    setRememberMe(checked);
    if (!checked) {
      try {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      } catch {
        // ignore storage errors
      }
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (mode === "register") {
      if (!name.trim()) {
        newErrors.name = "Full name is required";
      }
      if (!organizationCode.trim()) {
        newErrors.organization_code = "Organization code is required";
      }
    }
    if (!email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }
    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      if (newErrors.name) nameInputRef.current?.focus();
      else if (newErrors.organization_code) orgInputRef.current?.focus();
      else if (newErrors.email) emailInputRef.current?.focus();
      else if (newErrors.password) passwordInputRef.current?.focus();
      return false;
    }

    return true;
  };

  const completeLogin = (data, activeEmail) => {
    if (!data.token || !data.user) {
      throw new Error("Login response is incomplete");
    }

    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));

    if (rememberMe && activeEmail) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, activeEmail.trim());
    } else {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    }

    const role = String(data.user.role || "").trim().toLowerCase().replace(/[-\s]+/g, "_");
    navigate(role === "customer" ? "/dashboard/tracking" : "/dashboard", { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const trimmedEmail = email.trim();
    setIsLoading(true);
    try {
      if (mode === "register") {
        const regData = await registerUser({
          name: name.trim(),
          email: trimmedEmail,
          password,
          phone: phone.trim() || undefined,
          organization_code: organizationCode.trim(),
        });
        toast.success(regData.message || "Customer account created successfully!");
        try {
          const loginData = await loginUser(trimmedEmail, password);
          completeLogin(loginData, trimmedEmail);
        } catch {
          switchMode("login");
        }
      } else {
        const data = await loginUser(trimmedEmail, password);
        toast.success(data.message || "Logged in successfully!");
        completeLogin(data, trimmedEmail);
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          (mode === "register"
            ? "Registration failed. Please try again."
            : "Login failed. Please try again.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <React.Fragment>
      <style>{`
        @keyframes auth-enter {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: no-preference) {
          .auth-card-enter {
            animation: auth-enter 320ms cubic-bezier(0.16, 1, 0.3, 1) both;
          }
        }
      `}</style>

      <div className="flex min-h-dvh flex-col items-center justify-center bg-[#F8FAFC] p-4 sm:p-6">
        <div className="mb-4 flex w-full max-w-2xl items-center justify-between gap-2 lg:max-w-5xl">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0E60A8] hover:text-[#0E60A8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <span className="hidden items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-[#F7941D]" />
            ISO/IEC 27001:2022 Secured
          </span>
        </div>

        <div className="auth-card-enter flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:max-w-5xl lg:flex-row">
          {/* Left Panel - Welcome & Brand */}
          <div className="relative flex w-full flex-col justify-between overflow-hidden bg-[#1B2A5B] p-6 text-white md:p-8 lg:w-[46%] lg:p-11">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
                backgroundSize: "32px 32px",
              }}
            />

            <div className="relative z-10">
              {/* Brand lockup */}
              <div className="mb-3 inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5 md:mb-6 lg:mb-8">
                <img
                  src="/difmo-mark.svg"
                  alt="Difmo Logistics"
                  className="h-7 w-auto object-contain sm:h-9"
                />
                <div className="leading-none">
                  <span className="block text-[15px] font-extrabold tracking-tight text-white sm:text-[17px]">
                    Difmo <span className="text-[#F7941D]">Logistics</span>
                  </span>
                  <span className="mt-1 block font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                    Enterprise TMS
                  </span>
                </div>
              </div>

              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl lg:text-3xl">
                {mode === "register" ? "Join Your Organization" : "Welcome Back!"}
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300 md:hidden">
                {mode === "register"
                  ? "Book, track, and manage shipments with your organization."
                  : "Sign in for fleet dispatch, tracking, ePOD & GST billing."}
              </p>
              <p className="mt-3 hidden text-sm leading-relaxed text-slate-300 md:block">
                Enterprise Transport Management System — sign in to manage fleet dispatch,
                LR/AWB booking, live shipment tracking, ePOD, and GST billing.
              </p>

              <div className="mt-6 hidden items-center gap-3 md:flex lg:mt-7">
                <div className="flex -space-x-2">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#1B2A5B] bg-white/15"
                    >
                      <User className="h-4 w-4 text-white/90" />
                    </div>
                  ))}
                </div>
                <span className="text-xs font-medium text-slate-300">
                  Trusted across 100+ logistics branches since 2008
                </span>
              </div>

              <div className="mt-6 hidden gap-3 border-t border-white/15 pt-5 md:grid md:grid-cols-3 lg:mt-8 lg:grid-cols-1 lg:pt-6">
                {[
                  "Real-time GPS & hub shipment tracking",
                  "Automated E-Way Bill & GSTR-ready invoicing",
                  "Photo, signature & OTP-verified ePOD",
                ].map((feature) => (
                  <div key={feature} className="flex items-start gap-2.5 text-xs text-slate-200 lg:items-center lg:gap-3 lg:text-sm">
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F7941D] lg:mt-0" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative z-10 mt-6 hidden border-t border-white/15 pt-4 text-xs text-slate-400 md:block lg:mt-8">
              Need portal assistance?{" "}
              <a
                href="mailto:support@difmologistics.com"
                className="font-semibold text-[#F7941D] hover:underline"
              >
                support@difmologistics.com
              </a>
            </div>
          </div>

          {/* Right Panel - Auth Form */}
          <div className="flex w-full flex-col justify-center bg-white p-6 sm:p-8 md:p-10 lg:w-[54%] lg:p-12">
            <div className="mx-auto w-full max-w-md md:max-w-lg lg:max-w-md">
              <div className="mb-6">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0E60A8]">
                  Secure Portal Access
                </span>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]">
                  {mode === "register" ? "Create Customer Account" : "Sign In"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {mode === "register"
                    ? "Register with your organization code to book and track shipments"
                    : "Enter your registered email and password to continue"}
                </p>

                {/* Mode switcher */}
                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "login"}
                    onClick={() => switchMode("login")}
                    className={`rounded-lg px-2 py-2 text-center text-xs font-semibold leading-tight whitespace-nowrap transition-colors ${
                      mode === "login"
                        ? "border border-slate-200 bg-white text-[#1B2A5B]"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "register"}
                    onClick={() => switchMode("register")}
                    className={`rounded-lg px-2 py-2 text-center text-xs font-semibold leading-tight whitespace-nowrap transition-colors ${
                      mode === "register"
                        ? "border border-slate-200 bg-white text-[#1B2A5B]"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <span className="sm:hidden">Create Account</span>
                    <span className="hidden sm:inline">Create Customer Account</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {mode === "register" && (
                  <>
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="mb-1.5 block text-xs font-semibold text-slate-700"
                      >
                        Full Name <span className="text-rose-600">*</span>
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
                        <input
                          ref={nameInputRef}
                          id="auth-name"
                          name="name"
                          type="text"
                          required
                          autoComplete="name"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                          }}
                          aria-invalid={Boolean(errors.name)}
                          aria-describedby={errors.name ? "auth-name-error" : undefined}
                          placeholder="e.g. Rajesh Kumar"
                          className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors ${
                            errors.name
                              ? "border-rose-400 bg-rose-50/40"
                              : "border-slate-200 bg-slate-50/70 focus:border-[#0E60A8] focus:bg-white"
                          }`}
                        />
                      </div>
                      {errors.name && (
                        <p id="auth-name-error" className="mt-1 text-xs text-rose-600">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="auth-phone"
                          className="mb-1.5 block text-xs font-semibold text-slate-700"
                        >
                          Phone Number
                        </label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
                          <input
                            id="auth-phone"
                            name="phone"
                            type="tel"
                            autoComplete="tel"
                            inputMode="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="e.g. 9876543210"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors focus:border-[#0E60A8] focus:bg-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="auth-organization-code"
                          className="mb-1.5 block text-xs font-semibold text-slate-700"
                        >
                          Organization Code <span className="text-rose-600">*</span>
                        </label>
                        <div className="relative">
                          <Building2 className="pointer-events-none absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
                          <input
                            ref={orgInputRef}
                            id="auth-organization-code"
                            name="organization_code"
                            type="text"
                            required
                            autoComplete="organization"
                            spellCheck={false}
                            autoCapitalize="characters"
                            value={organizationCode}
                            onChange={(e) => {
                              setOrganizationCode(e.target.value);
                              if (errors.organization_code) {
                                setErrors((prev) => ({ ...prev, organization_code: "" }));
                              }
                            }}
                            aria-invalid={Boolean(errors.organization_code)}
                            aria-describedby={
                              errors.organization_code ? "auth-org-error" : undefined
                            }
                            placeholder="e.g. ORG001"
                            className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm uppercase text-slate-900 outline-none transition-colors ${
                              errors.organization_code
                                ? "border-rose-400 bg-rose-50/40"
                                : "border-slate-200 bg-slate-50/70 focus:border-[#0E60A8] focus:bg-white"
                            }`}
                          />
                        </div>
                        {errors.organization_code && (
                          <p id="auth-org-error" className="mt-1 text-xs text-rose-600">
                            {errors.organization_code}
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* Email */}
                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Email Address <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
                    <input
                      ref={emailInputRef}
                      id="auth-email"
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
                      aria-describedby={errors.email ? "auth-email-error" : undefined}
                      placeholder="admin@difmologistics.com"
                      className={`w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors ${
                        errors.email
                          ? "border-rose-400 bg-rose-50/40"
                          : "border-slate-200 bg-slate-50/70 focus:border-[#0E60A8] focus:bg-white"
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p id="auth-email-error" className="mt-1 text-xs text-rose-600">
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Password <span className="text-rose-600">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setResetOpen(true)}
                      className="text-xs font-semibold text-[#0E60A8] hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
                    <input
                      ref={passwordInputRef}
                      id="auth-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete={mode === "register" ? "new-password" : "current-password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
                      }}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? "auth-password-error" : undefined}
                      placeholder="Enter password"
                      className={`w-full rounded-xl border py-2.5 pl-10 pr-11 text-sm text-slate-900 outline-none transition-colors ${
                        errors.password
                          ? "border-rose-400 bg-rose-50/40"
                          : "border-slate-200 bg-slate-50/70 focus:border-[#0E60A8] focus:bg-white"
                      }`}
                    />
                    <button
                      type="button"
                      aria-pressed={showPassword}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-800"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4.5 w-4.5" />
                      ) : (
                        <Eye className="h-4.5 w-4.5" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p id="auth-password-error" className="mt-1 text-xs text-rose-600">
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Remember Me */}
                {mode === "login" && (
                  <div className="flex items-center justify-between pt-0.5">
                    <label
                      htmlFor="auth-remember"
                      className="inline-flex cursor-pointer items-center gap-2"
                    >
                      <input
                        id="auth-remember"
                        name="remember_me"
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => handleRememberChange(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 accent-[#1B2A5B]"
                      />
                      <span className="text-xs font-medium text-slate-600">
                        Remember me on this device
                      </span>
                    </label>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B2A5B] py-3 text-sm font-bold text-white transition-colors hover:bg-[#0E60A8] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? (
                    <div
                      aria-label="Signing in"
                      className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"
                    />
                  ) : (
                    <>
                      <span>{mode === "register" ? "Create Account" : "Sign In"}</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <PasswordResetModal
        isOpen={resetOpen}
        initialEmail={email}
        onClose={() => setResetOpen(false)}
      />
    </React.Fragment>
  );
}
