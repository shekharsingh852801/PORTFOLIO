"use client";

import { useState } from "react";

export function HeroSection({ content }) {
  return (
    <section className="hero pin" id="hero" aria-label="Introduction">
      <div className="sticky-stage">
        <h1 className="hero-title display" id="hero-title">
          <span className="line"><span>{content.hero.titleFirst}</span></span>
          <span className="line line--right"><span>{content.hero.titleSecond}</span></span>
        </h1>
        <div className="hero-foot eyebrow muted">
          <span>{content.hero.tagline.split("\n").map((line, index) => (
            <span key={line}>{index > 0 && <br />}{line}</span>
          ))}</span>
          <a href="#intro">{content.hero.scrollLabel} <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  );
}

export function IntroSection({ content }) {
  return (
    <section className="intro pin" id="intro" aria-label="Introduction">
      <div className="sticky-stage intro-stage">
        <p className="intro-copy" id="intro-copy">
          {content.intro.text}
        </p>
        <span className="section-index eyebrow muted">{content.intro.label}</span>
        <a className="intro-scroll eyebrow muted" href="#work">
          Scroll to see selected work <span aria-hidden="true">↓</span>
        </a>
      </div>
    </section>
  );
}

export function WorkSection({ content }) {
  const firstProject = content.work.projects[0];
  return (
    <section className="work pin" id="work" aria-labelledby="work-heading">
      <div className="sticky-stage work-stage">
        <div className="section-label eyebrow muted">
          <span className="label-rule" aria-hidden="true" />
          <h2 id="work-heading">{content.work.heading}</h2>
          <span className="project-count" id="project-count">01 / {String(content.work.projects.length).padStart(2, "0")}</span>
        </div>
        <div className="project-copy-list" id="project-copy-list" />
        <noscript>
          <article className="noscript-project">
            <h3 className="display">{firstProject.title}</h3>
            <p>{firstProject.desc.replaceAll("**", "")}</p>
          </article>
        </noscript>
        <canvas className="project-art" id="project-art" width="1060" height="680" aria-hidden="true" />
        <nav className="project-tabs" id="project-tabs" aria-label="Select a project" />
        <span className="section-index eyebrow muted">{content.work.sectionLabel}</span>
      </div>
    </section>
  );
}

export function AboutSection({ content }) {
  const linkedinUrl = content.contact.linkedinUrl;
  return (
    <section className="about" id="about" aria-labelledby="about-heading">
      <div className="section-label eyebrow muted reveal">
        <span className="label-rule" aria-hidden="true" />
        <h2>About</h2>
      </div>
      <div className="about-head reveal" id="about-head">
        <div className={`portrait-wrap${content.about.photo ? " has-photo" : ""}`} id="portrait-wrap">
          <canvas id="portrait" width="480" height="600" aria-hidden="true" />
          {content.about.photo && (
            <img className="portrait-photo" src={content.about.photo} alt={`${content.brandName} profile portrait`} />
          )}
          <span className="portrait-tag eyebrow">{content.about.portraitTag}</span>
        </div>
        <h2 className="about-title display" id="about-heading">
          <span className="line"><span>{content.about.titleFirst}</span></span>
          <span className="line line--indent"><span>{content.about.titleSecond}</span></span>
        </h2>
      </div>
      <p className="about-caption eyebrow muted">{content.about.portraitCaption}</p>
      <div className="about-columns reveal">
        <div>
          {content.about.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          <div className="pill-row eyebrow">
            <a className="pill" href="#contact">Email ↗</a>
            {linkedinUrl
              ? <a className="pill" href={linkedinUrl} target="_blank" rel="noreferrer">LinkedIn ↗</a>
              : <span className="pill profile-pending">LinkedIn URL pending</span>}
          </div>
        </div>
        <p className="muted">{content.about.summary}</p>
      </div>
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track display" id="marquee-track">
          {content.about.skills.map(skill => (
            <span key={skill}>{skill}<span className="marquee-dot">•</span></span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ContactSection({ content }) {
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
        <h2 className="display" id="contact-heading"><span>{content.contact.titleFirst}</span><span>{content.contact.titleSecond}</span></h2>
      </div>
      <div className="contact-rows reveal">
        <div className="contact-row">
          <span className="eyebrow muted">Email</span>
          <span id="email-address">{content.contact.email}</span>
          <button className="pill eyebrow" id="copy-email" type="button">Copy</button>
        </div>
        <div className="contact-row">
          <span className="eyebrow muted">LinkedIn</span>
          {content.contact.linkedinUrl
            ? <a href={content.contact.linkedinUrl} target="_blank" rel="noreferrer">LinkedIn profile ↗</a>
            : <span className="muted">Not added</span>}
          <span className="eyebrow muted">{content.contact.linkedinUrl ? "Open" : "Optional"}</span>
        </div>
        <div className="contact-row">
          <span className="eyebrow muted">GitHub</span>
          {content.contact.githubUrl
            ? <a href={content.contact.githubUrl} target="_blank" rel="noreferrer">GitHub profile ↗</a>
            : <span className="muted">Not added</span>}
          <span className="eyebrow muted">{content.contact.githubUrl ? "Open" : "Optional"}</span>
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

export function Footer({ content }) {
  return (
    <footer className="site-footer eyebrow muted">
      <span>{content.footer.tagline}</span>
      <button id="back-to-top" type="button">{content.footer.buttonText}</button>
      <span>© {new Date().getFullYear()} <a href="#top">Back to top ↑</a></span>
    </footer>
  );
}
