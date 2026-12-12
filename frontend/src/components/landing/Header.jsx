/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { Menu, X, ChevronRight, LogIn } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Why Us", href: "#why-us" },
  { label: "Compliance", href: "#compliance" },
  { label: "Industries", href: "#industries" },
  { label: "Contact", href: "#contact" },
];

export default function LogisticsHeader({ onOpenDemo }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const scrollRafRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const scrollToTarget = (element) => {
    const offset = 80;
    const elementPosition = element.getBoundingClientRect().top + window.scrollY;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: Math.max(0, elementPosition - offset),
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const waitForTargetAndScroll = (targetId) => {
    if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
    let frames = 0;

    const step = () => {
      const element = document.querySelector(targetId);
      if (element) {
        scrollToTarget(element);
        scrollRafRef.current = null;
        return;
      }
      if (frames < 30) {
        frames += 1;
        scrollRafRef.current = requestAnimationFrame(step);
      } else {
        scrollRafRef.current = null;
      }
    };

    scrollRafRef.current = requestAnimationFrame(step);
  };

  const handleNavClick = (e, targetId) => {
    e.preventDefault();
    setMenuOpen(false);

    if (location.pathname !== "/") {
      navigate("/", { state: { scrollTo: targetId } });
      waitForTargetAndScroll(targetId);
      return;
    }

    const element = document.querySelector(targetId);
    if (element) scrollToTarget(element);
  };

  const handleLogoClick = (e) => {
    e.preventDefault();
    setMenuOpen(false);
    if (location.pathname !== "/") {
      navigate("/");
    } else {
      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    }
  };

  const handleDemoClick = () => {
    setMenuOpen(false);
    if (onOpenDemo) {
      onOpenDemo();
    } else {
      navigate("/register");
    }
  };

  const solid = scrolled || menuOpen;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 w-full transition-colors duration-200 ${
        solid
          ? "border-b border-slate-200 bg-white/95 backdrop-blur-md"
          : "border-b border-slate-200/70 bg-white/90 backdrop-blur-sm"
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-[#1B2A5B] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
        {/* Brand Lockup */}
        <a
          href="#home"
          onClick={handleLogoClick}
          className="flex shrink-0 items-center gap-2.5 rounded-lg py-1"
        >
          <img
            src="/difmo-mark.svg"
            alt="Difmo Logistics"
            className="h-9 w-auto object-contain"
          />
          <div className="flex flex-col leading-none">
            <span className="text-[17px] font-extrabold tracking-tight text-[#0F172A]">
              Difmo <span className="text-[#F7941D]">Logistics</span>
            </span>
            <span className="mt-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Enterprise TMS
            </span>
          </div>
        </a>

        {/* Desktop nav */}
        <nav aria-label="Primary" className="hidden flex-1 items-center justify-center gap-5 lg:flex xl:gap-7">
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="group relative whitespace-nowrap text-[14px] font-semibold text-slate-700 transition-colors hover:text-[#0E60A8]"
            >
              {link.label}
              <span className="absolute -bottom-1.5 left-0 h-[2px] w-0 rounded-full bg-[#F7941D] transition-all duration-200 group-hover:w-full" />
            </a>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={handleDemoClick}
            className="whitespace-nowrap rounded-xl border border-slate-300 bg-white px-4 py-2 text-[14px] font-semibold text-[#1B2A5B] transition-colors hover:border-[#0E60A8] hover:bg-slate-50 hover:text-[#0E60A8]"
          >
            Request Free Demo
          </button>

          <Link
            to="/login"
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#1B2A5B] px-4 py-2 text-[14px] font-semibold text-white transition-colors hover:bg-[#0E60A8]"
          >
            <LogIn className="h-4 w-4 shrink-0" />
            Login
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-primary-nav"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((v) => !v)}
          className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50 lg:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      <div
        id="mobile-primary-nav"
        inert={!menuOpen ? "" : undefined}
        aria-hidden={!menuOpen}
        className={`grid overflow-hidden bg-white transition-[grid-template-rows,visibility] duration-200 ease-out lg:hidden ${
          menuOpen
            ? "visible grid-rows-[1fr] border-t border-slate-200"
            : "invisible grid-rows-[0fr] border-t-0"
        }`}
      >
        <div className="min-h-0 max-h-[calc(100dvh-76px)] overflow-y-auto">
          <nav aria-label="Mobile" className="flex flex-col gap-1 px-5 py-4">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="flex items-center justify-between rounded-lg px-3 py-2.5 text-[15px] font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                {link.label}
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </a>
            ))}
            <div className="mt-2 flex flex-col gap-2.5 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={handleDemoClick}
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-[15px] font-semibold text-[#1B2A5B] transition-colors hover:bg-slate-50"
              >
                Request Free Demo
              </button>
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#1B2A5B] px-5 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#0E60A8]"
              >
                <LogIn className="h-4 w-4" />
                Login
              </Link>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}
