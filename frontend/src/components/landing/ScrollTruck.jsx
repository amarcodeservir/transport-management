import { useEffect, useRef } from "react";
import { Truck } from "lucide-react";

export default function ScrollTruck() {
  const barRef = useRef(null);
  const trackRef = useRef(null);
  const badgeRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    const updateTruck = () => {
      if (!barRef.current || !trackRef.current || !badgeRef.current) return;

      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? scrollTop / docHeight : 0;
      const trackWidth = trackRef.current.clientWidth;
      const pad = Math.min(15, trackWidth / 2);
      const xPos = Math.min(Math.max(pct * trackWidth, pad), Math.max(pad, trackWidth - pad));

      badgeRef.current.style.transform = `translate(calc(${xPos}px - 50%), -50%)`;
      barRef.current.style.opacity = docHeight > 0 && pct >= 0.97 ? "0" : "1";
    };

    const onScroll = () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      frameRef.current = requestAnimationFrame(updateTruck);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    updateTruck();

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={barRef} className="truck-bottom-bar" aria-hidden="true">
      <div ref={trackRef} className="truck-track">
        <div className="truck-line" />
        <div ref={badgeRef} className="truck-badge" style={{ left: 0 }}>
          <Truck size={15} />
        </div>
      </div>
    </div>
  );
}
