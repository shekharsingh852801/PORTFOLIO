"use client";

import { useEffect } from "react";
import { init } from "../../lib/portfolio/effects";
import { Chrome } from "./Chrome";
import AchievementsSection from "./AchievementsSection";
import {
  AboutSection,
  ContactSection,
  Footer,
  HeroSection,
  IntroSection,
  WorkSection,
} from "./Sections";

export default function Portfolio({ siteContent }) {
  useEffect(() => init(siteContent), [siteContent]);

  return (
    <>
      <div className="loader" id="loader" aria-hidden="true" hidden>
        <span className="eyebrow">Shekhar Singh</span>
        <span className="loader__count" id="loader-count">00</span>
        <span className="eyebrow muted">Developing the page</span>
        <span className="loader__line" />
      </div>
      <Chrome brandName={siteContent.brandName} />

      <main id="top">
        <HeroSection content={siteContent} />
        <IntroSection content={siteContent} />
        <WorkSection content={siteContent} />
        <AboutSection content={siteContent} />
        <AchievementsSection content={siteContent} />
        <ContactSection content={siteContent} />
      </main>
      <Footer content={siteContent} />
    </>
  );
}
