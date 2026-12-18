"use client";

import { useEffect } from "react";
import styles from "./AchievementsSection.module.css";
import { achievementsData } from "../../lib/portfolio/achievements-data.mjs";

function AnimatedWords({ text, className, startIndex = 0 }) {
  return (
    <span className={className} aria-hidden="true">
      {text.trim().split(/\s+/).map((word, index) => (
        <span
          className={styles.revealWord}
          key={`${word}-${index}`}
          style={{ "--word-index": startIndex + index }}
        >
          {word}
        </span>
      ))}
    </span>
  );
}

function Timeline({ items, label }) {
  return (
    <section className={styles.section} aria-labelledby="timeline-heading">
      <div className={`${styles.sectionLabel} eyebrow muted`} data-ach-reveal>
        <span className={styles.rule} aria-hidden="true" />
        <h2 id="timeline-heading">{label}</h2>
        <span>{String(items.length).padStart(2, "0")}</span>
      </div>
      <div className={styles.timeline} data-ach-timeline>
        <span className={styles.timelineTrack} aria-hidden="true" />
        {items.map((item, index) => (
          <article
            className={styles.timelineItem}
            data-ach-reveal
            key={`${item.year}-${item.title}`}
            style={{ "--ach-index": index }}
          >
            <time className={`${styles.timelineYear} eyebrow muted`}>{item.year}</time>
            <div>
              <h3 className="display">{item.title}</h3>
              <p>{item.detail}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Certifications({ items, label }) {
  return (
    <section className={styles.section} aria-labelledby="certifications-heading">
      <div className={`${styles.sectionLabel} eyebrow muted`} data-ach-reveal>
        <span className={styles.rule} aria-hidden="true" />
        <h2 id="certifications-heading">{label}</h2>
        <span>{String(items.length).padStart(2, "0")}</span>
      </div>
      <div className={styles.cardGrid}>
        {items.map((item, index) => (
          <article
            className={styles.card}
            data-ach-reveal
            key={`${item.title}-${item.issuer}`}
            style={{ "--ach-index": index }}
          >
            <div className={`${styles.cardMeta} eyebrow muted`}>
              <span>{item.issuer}</span><span>{item.year}</span>
            </div>
            <h3 className="display">{item.title}</h3>
            {item.href && (
              <a className={styles.cardLink} href={item.href} target="_blank" rel="noreferrer">
                View credential ↗
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function Awards({ items, label }) {
  return (
    <section className={`${styles.section} ${styles.awardsSection}`} id="achievement-awards" aria-labelledby="awards-heading">
      <div className={`${styles.sectionLabel} eyebrow muted`} data-ach-reveal>
        <span className={styles.rule} aria-hidden="true" />
        <h2 id="awards-heading">{label}</h2>
        <span>{String(items.length).padStart(2, "0")}</span>
      </div>
      {items.length > 0 ? (
        <div className={styles.awardCollection}>
          <article className={styles.featuredAward} data-ach-reveal>
            <div className={`${styles.cardMeta} eyebrow muted`}>
              <span>{items[0].category || "Recognition"}</span><span>{items[0].year}</span>
            </div>
            <div className={styles.featuredAwardBody}>
              <p className={`${styles.awardRecognition} eyebrow`}>{items[0].recognition}</p>
              <h3 className="display">{items[0].title}</h3>
              <p className={styles.awardEvent}>{items[0].event}</p>
              <p className={styles.awardDetail}>{items[0].detail}</p>
            </div>
            {items[0].href && (
              <a className={styles.cardLink} href={items[0].href} target="_blank" rel="noreferrer">
                Explore the story ↗
              </a>
            )}
            <span className={styles.featuredIndex} aria-hidden="true">01</span>
          </article>
          {items.length > 1 && (
            <div className={styles.awardGrid}>
              {items.slice(1).map((item, index) => (
                <article
                  className={styles.awardCard}
                  data-ach-reveal
                  key={`${item.event}-${item.year}-${item.title}`}
                  style={{ "--ach-index": index }}
                >
                  <div className={`${styles.cardMeta} eyebrow muted`}>
                    <span>{item.category || "Recognition"}</span><span>{item.year}</span>
                  </div>
                  <div>
                    <p className={`${styles.awardRecognition} eyebrow`}>{item.recognition}</p>
                    <h3 className="display">{item.title}</h3>
                    <p className={styles.awardEvent}>{item.event}</p>
                    <p className={styles.awardDetail}>{item.detail}</p>
                  </div>
                  {item.href && (
                    <a className={styles.cardLink} href={item.href} target="_blank" rel="noreferrer">
                      Explore ↗
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className={styles.emptyState} data-ach-reveal>
          Hackathons, competitions, and startup stories will find their place here.
        </p>
      )}
    </section>
  );
}

function AcademicCommunity({ academics, leadership, label }) {
  const items = [
    ...academics.map(item => ({ ...item, category: "Academic" })),
    ...leadership.map(item => ({ ...item, category: "Leadership & community" })),
  ];

  return (
    <section className={styles.section} aria-labelledby="academic-heading">
      <div className={`${styles.sectionLabel} eyebrow muted`} data-ach-reveal>
        <span className={styles.rule} aria-hidden="true" />
        <h2 id="academic-heading">{label}</h2>
        <span>{String(items.length).padStart(2, "0")}</span>
      </div>
      <div className={styles.compactList}>
        {items.map((item, index) => (
          <article
            className={styles.compactItem}
            data-ach-reveal
            key={`${item.category}-${item.title}`}
            style={{ "--ach-index": index }}
          >
            <span className={`${styles.compactCategory} eyebrow muted`}>{item.category}</span>
            <div>
              <h3>{item.title}</h3>
              <p>{item.organization}{item.detail ? ` — ${item.detail}` : ""}</p>
            </div>
            <span className={`${styles.compactYear} eyebrow muted`}>{item.year}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function AchievementsSection({ content }) {
  const { copy } = achievementsData;
  const hasTimeline = achievementsData.timeline.length > 0;
  const hasCertifications = achievementsData.certifications.length > 0;
  const hasAcademicCommunity = achievementsData.academics.length + achievementsData.leadership.length > 0;

  useEffect(() => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hasIntersectionObserver = "IntersectionObserver" in window;
    let motion = root.dataset.motion !== "off" && !reducedMotion.matches && hasIntersectionObserver;
    let timelineFrame = 0;
    const section = document.querySelector("#achievements");
    if (!section) return undefined;
    const revealNodes = [...section.querySelectorAll("[data-ach-reveal]")];
    const timeline = section.querySelector("[data-ach-timeline]");
    const reveals = hasIntersectionObserver ? new IntersectionObserver(entries => {
      entries.forEach(entry => {
        entry.target.classList.toggle(styles.visible, entry.isIntersecting);
      });
    }, { threshold: 0.12 }) : null;

    const updateTimeline = () => {
      if (!timeline || !motion) return;
      const bounds = timeline.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (window.innerHeight * 0.75 - bounds.top) / bounds.height));
      timeline.style.setProperty("--ach-timeline-progress", String(progress));
      timelineFrame = 0;
    };
    const scheduleTimelineUpdate = () => {
      if (!timelineFrame) timelineFrame = requestAnimationFrame(updateTimeline);
    };
    const observeItems = () => {
      revealNodes.forEach(node => {
        reveals?.observe(node);
      });
      scheduleTimelineUpdate();
    };
    const showFinalState = () => {
      reveals?.disconnect();
      revealNodes.forEach(node => node.classList.add(styles.visible));
      if (timeline) timeline.style.setProperty("--ach-timeline-progress", "1");
      if (timelineFrame) cancelAnimationFrame(timelineFrame);
      timelineFrame = 0;
    };
    const syncMotion = () => {
      motion = root.dataset.motion !== "off" && !reducedMotion.matches && hasIntersectionObserver;
      if (motion) observeItems();
      else showFinalState();
    };
    const onReducedMotionChange = () => syncMotion();
    const motionObserver = new MutationObserver(syncMotion);

    if (motion) observeItems();
    else showFinalState();
    motionObserver.observe(root, { attributes: true, attributeFilter: ["data-motion"] });
    window.addEventListener("scroll", scheduleTimelineUpdate, { passive: true });
    window.addEventListener("resize", scheduleTimelineUpdate);
    reducedMotion.addEventListener("change", onReducedMotionChange);

    return () => {
      motionObserver.disconnect();
      window.removeEventListener("scroll", scheduleTimelineUpdate);
      window.removeEventListener("resize", scheduleTimelineUpdate);
      reducedMotion.removeEventListener("change", onReducedMotionChange);
      reveals?.disconnect();
      if (timelineFrame) cancelAnimationFrame(timelineFrame);
    };
  }, []);

  return (
    <section className={styles.page} id="achievements" aria-labelledby="achievements-heading">
      <div className={styles.hero}>
        <div className={`${styles.heroLabel} eyebrow muted`}>
          <span>{copy.heroLabel}</span><span>{content.brandName} / Portfolio</span>
        </div>
        <div className={styles.heroBody}>
          <h2
            className={`${styles.heroTitle} display`}
            id="achievements-heading"
            aria-label={`${copy.heroTitleFirst} ${copy.heroTitleSecond}.`}
            data-ach-reveal
          >
            <span className={styles.heroTitleLine}>
              <AnimatedWords text={copy.heroTitleFirst} className={styles.heroTitleWords} />
            </span>
            <span className={styles.heroTitleLine}>
              <AnimatedWords text={copy.heroTitleSecond} className={styles.heroTitleWords} startIndex={2} />
              <i className={styles.period} aria-hidden="true">.</i>
            </span>
          </h2>
          <p className={styles.heroDescription} aria-label={copy.heroDescription} data-ach-reveal>
            <AnimatedWords text={copy.heroDescription} className={styles.heroCopyWords} />
          </p>
        </div>
        <div className={styles.heroFooter} data-ach-reveal>
          <div className={`${styles.highlightsLabel} eyebrow muted`}>
            <span className={styles.rule} aria-hidden="true" />
            <span>{copy.heroFootnote}</span>
          </div>
          <div className={styles.heroCategories}>
            <span>Hackathons</span><span>Competitions</span><span>Startup ventures</span>
          </div>
          <a className={`${styles.heroExplore} eyebrow muted`} href="#achievement-awards">
            {copy.heroExplore} <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>

      <Awards items={achievementsData.awards} label={copy.awardsLabel} />
      {hasTimeline && <Timeline items={achievementsData.timeline} label={copy.timelineLabel} />}
      {hasCertifications && <Certifications items={achievementsData.certifications} label={copy.certificationsLabel} />}
      {hasAcademicCommunity && (
        <AcademicCommunity
          academics={achievementsData.academics}
          leadership={achievementsData.leadership}
          label={copy.academicsLabel}
        />
      )}
    </section>
  );
}
