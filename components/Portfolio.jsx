"use client";

import { useEffect } from "react";
import { init } from "../lib/portfolio/effects";
import { Chrome } from "./portfolio/Chrome";
import {
  AboutSection,
  ContactSection,
  Footer,
  HeroSection,
  IntroSection,
  WorkSection,
} from "./portfolio/Sections";

export default function Portfolio() {
  useEffect(() => init(), []);

  return (
    <>
      <div className="loader" id="loader" aria-hidden="true" hidden>
        <span className="eyebrow">Shekhar Singh</span>
        <span className="loader__count" id="loader-count">00</span>
        <span className="eyebrow muted">Developing the page</span>
        <span className="loader__line" />
      </div>
      <Chrome />

      <main id="top">
        <HeroSection />
        <IntroSection />
        <WorkSection />
        <AboutSection />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
