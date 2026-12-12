/* eslint-disable react/prop-types */
import { useNavigate } from "react-router-dom";
import FooterLanding from "../components/landing/FooterLanding";

export default function LandingLayout({ children, onOpenDemo }) {
  const navigate = useNavigate();

  return (
    <div className="landing-root">
      <main>{children}</main>
      <FooterLanding onOpenDemo={onOpenDemo || (() => navigate("/register"))} />
    </div>
  );
}
