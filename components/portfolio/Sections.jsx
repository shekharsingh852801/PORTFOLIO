"use client";

import { useState } from "react";

export function HeroSection() {
  return (
    <section className="hero pin" id="hero" aria-label="Introduction">
      <div className="sticky-stage">
        <h1 className="hero-title display" id="hero-title">
          <span className="line"><span>Data</span></span>
          <span className="line line--right"><span>Developer</span></span>
        </h1>
        <div className="hero-foot eyebrow muted">
          <span>B.Tech Student · Developer · Builder<br />Open to internships</span>
          <a href="#intro">Scroll to explore <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  );
}

export function IntroSection() {
  return (
    <section className="intro pin" id="intro" aria-label="Introduction">
      <div className="sticky-stage intro-stage">
        <p className="intro-copy" id="intro-copy">
          I build data and web projects while studying B.Tech. I like turning messy data into something people can actually use. Right now I’m looking for internships where I can keep learning by shipping.
        </p>
        <span className="section-index eyebrow muted">01 — A little about what I do</span>
      </div>
    </section>
  );
}

export function WorkSection() {
  return (
    <section className="work pin" id="work" aria-labelledby="work-heading">
      <div className="sticky-stage work-stage">
        <div className="section-label eyebrow muted">
          <span className="label-rule" aria-hidden="true" />
          <h2 id="work-heading">Selected work</h2>
          <span className="project-count" id="project-count">01 / 05</span>
        </div>
        <div className="project-copy-list" id="project-copy-list" />
        <noscript>
          <article className="noscript-project">
            <h3 className="display">Online Learning Engagement Analysis</h3>
            <p>A <strong>Streamlit dashboard</strong> exploring how students engage with online learning.</p>
          </article>
        </noscript>
        <canvas className="project-art" id="project-art" width="1060" height="680" aria-hidden="true" />
        <nav className="project-tabs" id="project-tabs" aria-label="Select a project" />
        <span className="section-index eyebrow muted">02 — Selected projects</span>
      </div>
    </section>
  );
}

export function AboutSection() {
  return (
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
  );
}

export function ContactSection() {
  const [submissionStatus, setSubmissionStatus] = useState({ type: "", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitContactForm(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setIsSubmitting(true);
    setSubmissionStatus({ type: "", message: "" });

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const result = await response.json();

      if (!response.ok) {
        setSubmissionStatus({ type: "error", message: result.error || "Unable to send your message." });
        return;
      }

      form.reset();
      setSubmissionStatus({ type: "success", message: "Thanks — your message has been received." });
    } catch {
      setSubmissionStatus({ type: "error", message: "Connection problem. Please try again later." });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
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
      <form className="contact-form reveal" onSubmit={submitContactForm}>
        <label className="contact-field">
          <span className="eyebrow muted">Name</span>
          <input name="name" type="text" autoComplete="name" maxLength={100} required />
        </label>
        <label className="contact-field">
          <span className="eyebrow muted">Email</span>
          <input name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
        <label className="contact-field">
          <span className="eyebrow muted">Message</span>
          <textarea name="message" rows={5} maxLength={5000} required />
        </label>
        <label className="contact-honeypot" aria-hidden="true">
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
        <div className="contact-form-footer">
          <p className={`contact-form-status eyebrow ${submissionStatus.type}`} role="status" aria-live="polite">
            {submissionStatus.message}
          </p>
          <button className="pill eyebrow" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Sending…" : "Send message"}
          </button>
        </div>
      </form>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="site-footer eyebrow muted">
      <span>B.Tech student · Developer</span>
      <button id="back-to-top" type="button">One more stir before you go?</button>
      <span>© 2026 <a href="#top">Back to top ↑</a></span>
    </footer>
  );
}
