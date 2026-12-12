import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Hero from "../components/landing/Hero";
import StatsSection from "../components/landing/CTA";
import ProblemSection from "../components/landing/RealProblem";
import Banner from "../components/landing/Banner";
import FeatureSection from "../components/landing/FeatureGrid";
import WhyChooseUs from "../components/landing/Whysection";
import IndiaComplianceSection from "../components/landing/Complaince";
import Footer from "../components/landing/FooterLanding";
import Header from "../components/landing/Header";
import IndustriesWeServe from "../components/landing/Industriweservices";
import ScrollTruck from "../components/landing/ScrollTruck";
import DemoRequestModal from "../components/landing/DemoRequestModal";

export default function Home() {
  const [demoOpen, setDemoOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const targetId = location.state?.scrollTo;
    if (!targetId) return;

    let rafId;
    let frames = 0;

    const tryScroll = () => {
      const element = document.querySelector(targetId);
      if (element) {
        const offset = 80;
        const top = Math.max(0, element.getBoundingClientRect().top + window.scrollY - offset);
        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top, behavior: prefersReducedMotion ? "auto" : "smooth" });
        navigate(location.pathname, { replace: true, state: null });
        return;
      }
      if (frames < 30) {
        frames += 1;
        rafId = requestAnimationFrame(tryScroll);
      }
    };

    rafId = requestAnimationFrame(tryScroll);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [location.pathname, location.state, navigate]);

  return (
    <div className="min-h-screen overflow-x-clip bg-white text-slate-900">
      <Header onOpenDemo={() => setDemoOpen(true)} />
      <main id="main-content">
        <div id="home">
          <Hero onOpenDemo={() => setDemoOpen(true)} />
        </div>
        <StatsSection />
        <ProblemSection />
        <Banner />
        <div id="features">
          <FeatureSection />
        </div>
        <div id="why-us">
          <WhyChooseUs />
        </div>
        <IndiaComplianceSection />
        <IndustriesWeServe />
      </main>
      <ScrollTruck />
      <div id="contact">
        <Footer onOpenDemo={() => setDemoOpen(true)} />
      </div>
      <DemoRequestModal isOpen={demoOpen} onClose={() => setDemoOpen(false)} />
    </div>
  );
}
