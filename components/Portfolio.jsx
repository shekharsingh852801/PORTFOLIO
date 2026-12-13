"use client";

import { useEffect } from "react";
import { init } from "../lib/portfolio";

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

      <canvas className="particle-field" id="particle-field" aria-hidden="true" />
      <div className="cursor" id="cursor" aria-hidden="true" />
      <div className="scroll-rail" aria-hidden="true"><span id="scroll-progress" /></div>

      <header className="site-header" id="site-header">
        <a className="wordmark" href="#top" aria-label="Shekhar Singh, back to top">
          Shekhar<br />Singh
        </a>
        <nav className="desktop-nav eyebrow" aria-label="Main navigation">
          <a href="#work">Work</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
          <button className="motion-toggle eyebrow" id="motion-toggle" type="button" aria-pressed="true">
            Motion <span className="toggle-track" aria-hidden="true"><i /></span>
          </button>
        </nav>
      </header>

      <button className="menu-trigger eyebrow" id="menu-trigger" type="button" aria-expanded="false" aria-controls="menu-panel">
        <span>Menu</span><i aria-hidden="true" />
      </button>
      <nav className="menu-panel" id="menu-panel" aria-label="Full-screen navigation" aria-hidden="true" inert>
        <button className="menu-close eyebrow" id="menu-close" type="button">
          Close <span aria-hidden="true">×</span>
        </button>
        <a className="display" href="#work">Work</a>
        <a className="display" href="#about">About</a>
        <a className="display" href="#contact">Contact</a>
      </nav>

      <button className="theme-toggle" id="theme-toggle" type="button" aria-label="Switch to light theme">
        <span aria-hidden="true" />
      </button>

      <main id="top">
        <section className="hero pin" id="hero" aria-label="Introduction">
          <div className="sticky-stage">
            <p className="hero-kicker eyebrow muted">B.Tech student · Developer · Builder</p>
            <h1 className="hero-title display" id="hero-title">
              <span className="line"><span>Data</span></span>
              <span className="line line--right"><span>Developer</span></span>
            </h1>
            <p className="hero-title hero-title--alternate display" id="hero-title-alternate" aria-hidden="true">
              <span className="line"><span>B.Tech</span></span>
              <span className="line line--right"><span>Student</span></span>
            </p>
            <div className="hero-foot eyebrow muted">
              <span>Building useful things with data<br />Open to internships</span>
              <a href="#intro">Scroll to explore <span aria-hidden="true">↓</span></a>
            </div>
            <span className="hero-index eyebrow" aria-hidden="true">Portfolio / 2026</span>
          </div>
        </section>

        <section className="intro pin" id="intro" aria-label="Introduction">
          <div className="sticky-stage intro-stage">
            <p className="intro-copy" id="intro-copy">
              I build data and web projects while studying B.Tech. I like turning messy data into something people can actually use. Right now I’m looking for internships where I can keep learning by shipping.
            </p>
            <span className="section-index eyebrow muted">01 — A little about what I do</span>
          </div>
        </section>

        <section className="work pin" id="work" aria-labelledby="work-heading">
          <div className="sticky-stage work-stage">
            <div className="section-label eyebrow muted">
              <span className="label-rule" aria-hidden="true" />
              <h2 id="work-heading">Selected work</h2>
              <span className="project-count" id="project-count">01 / 04</span>
            </div>
            <div className="project-copy-list" id="project-copy-list" />
            <noscript>
              <article className="noscript-project">
                <h3 className="display">Online Learning Engagement Analysis</h3>
                <p>A Streamlit dashboard that analyses how students engage with online learning.</p>
              </article>
            </noscript>
            <canvas className="project-art" id="project-art" width="900" height="560" aria-hidden="true" />
            <nav className="project-tabs" id="project-tabs" aria-label="Select a project" />
            <span className="section-index eyebrow muted">02 — Selected projects</span>
          </div>
        </section>

        <section className="about" id="about" aria-labelledby="about-heading">
          <div className="section-label eyebrow muted reveal">
            <span className="label-rule" aria-hidden="true" />
            <h2>About</h2>
          </div>
          <div className="about-head reveal" id="about-head">
            <div className="portrait-wrap" id="portrait-wrap">
              <canvas id="portrait" width="480" height="600" aria-hidden="true" />
              <span className="portrait-tag eyebrow">Data · Developer</span>
            </div>
            <h2 className="about-title display" id="about-heading">
              <span className="line"><span>Hi, I’m</span></span>
              <span className="line line--indent"><span>Shekhar.</span></span>
            </h2>
          </div>
          <p className="about-caption eyebrow muted">Move through the illustration. Let it develop.</p>
          <div className="about-columns reveal">
            <div>
              <p>I’m currently doing my B.Tech and spending most of my time building projects that teach me something new.</p>
              <p>I’m interested in data analysis and building clear, useful dashboards with Python and Streamlit.</p>
              <div className="pill-row eyebrow">
                <a className="pill" href="#contact">Email ↗</a>
                <span className="pill profile-pending">LinkedIn URL pending</span>
              </div>
            </div>
            <p className="muted">Studying B.Tech · Python · Streamlit · Data analysis · Open to internships</p>
          </div>
          <div className="marquee" aria-hidden="true">
            <div className="marquee-track display" id="marquee-track">
              <span>Python</span><span className="marquee-dot">•</span><span>Streamlit</span><span className="marquee-dot">•</span>
              <span>Data analysis</span><span className="marquee-dot">•</span><span>Dashboards</span><span className="marquee-dot">•</span>
            </div>
          </div>
        </section>

        <section className="contact" id="contact" aria-labelledby="contact-heading">
          <div className="contact-heading reveal">
            <h2 className="display" id="contact-heading"><span>Let’s</span><span>Connect!</span></h2>
          </div>
          <div className="contact-rows reveal">
            <div className="contact-row">
              <span className="eyebrow muted">Email</span>
              <span id="email-address">your.email@example.com</span>
              <button className="pill eyebrow" id="copy-email" type="button">Copy</button>
            </div>
            <div className="contact-row">
              <span className="eyebrow muted">LinkedIn</span>
              <span>linkedin.com/in/your-name</span>
              <span className="eyebrow muted">Pending</span>
            </div>
            <div className="contact-row">
              <span className="eyebrow muted">GitHub</span>
              <span>github.com/your-name</span>
              <span className="eyebrow muted">Pending</span>
            </div>
            <p className="copy-status eyebrow muted" id="copy-status" aria-live="polite" />
          </div>
        </section>
      </main>

      <footer className="site-footer eyebrow muted">
        <span>B.Tech student · Developer</span>
        <button id="back-to-top" type="button">One more stir before you go?</button>
        <span>© 2026 <a href="#top">Back to top ↑</a></span>
      </footer>

    </>
  );
}
