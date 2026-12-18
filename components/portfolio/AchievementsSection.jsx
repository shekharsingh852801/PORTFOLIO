"use client";

import { useEffect } from "react";
import styles from "./AchievementsSection.module.css";

const ACHIEVEMENT_ANIMATION_SPEED = 0.7;

function AnimatedWords({ text, className }) {
  return (
    <span className={className} aria-hidden="true">
      {text.trim().split(/\s+/).map((word, index) => (
        <span
          className={styles.revealWord}
          key={`${word}-${index}`}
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
        {items.map(item => (
          <article
            className={styles.timelineItem}
            data-ach-reveal
            key={`${item.year}-${item.title}`}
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

function Certifications({ items, label, linkLabel }) {
  return (
    <section className={styles.section} aria-labelledby="certifications-heading">
      <div className={`${styles.sectionLabel} eyebrow muted`} data-ach-reveal>
        <span className={styles.rule} aria-hidden="true" />
        <h2 id="certifications-heading">{label}</h2>
        <span>{String(items.length).padStart(2, "0")}</span>
      </div>
      <div className={styles.cardGrid}>
        {items.map(item => (
          <article
            className={styles.card}
            data-ach-reveal
            key={`${item.title}-${item.issuer}`}
          >
            <div className={`${styles.cardMeta} eyebrow muted`}>
              <span>{item.issuer}</span><span>{item.year}</span>
            </div>
            <h3 className="display">{item.title}</h3>
            {item.href && (
              <a className={styles.cardLink} href={item.href} target="_blank" rel="noreferrer">
                {linkLabel} ↗
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function Awards({ items, label, copy }) {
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
              <span>{items[0].category || copy.recognitionFallback}</span><span>{items[0].year}</span>
            </div>
            <div className={styles.featuredAwardBody}>
              <p className={`${styles.awardRecognition} eyebrow`}>{items[0].recognition}</p>
              <h3 className="display">{items[0].title}</h3>
              <p className={styles.awardEvent}>{items[0].event}</p>
              <p className={styles.awardDetail}>{items[0].detail}</p>
            </div>
            {items[0].href && (
              <a className={styles.cardLink} href={items[0].href} target="_blank" rel="noreferrer">
                {copy.featuredAwardLinkLabel} ↗
              </a>
            )}
            <span className={styles.featuredIndex} aria-hidden="true">01</span>
          </article>
          {items.length > 1 && (
            <div className={styles.awardGrid}>
              {items.slice(1).map(item => (
                <article
                  className={styles.awardCard}
                  data-ach-reveal
                  key={`${item.event}-${item.year}-${item.title}`}
                >
                  <div className={`${styles.cardMeta} eyebrow muted`}>
                    <span>{item.category || copy.recognitionFallback}</span><span>{item.year}</span>
                  </div>
                  <div>
                    <p className={`${styles.awardRecognition} eyebrow`}>{item.recognition}</p>
                    <h3 className="display">{item.title}</h3>
                    <p className={styles.awardEvent}>{item.event}</p>
                    <p className={styles.awardDetail}>{item.detail}</p>
                  </div>
                  {item.href && (
                    <a className={styles.cardLink} href={item.href} target="_blank" rel="noreferrer">
                      {copy.awardLinkLabel} ↗
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className={styles.emptyState} data-ach-reveal>
          {copy.emptyAwardsMessage}
        </p>
      )}
    </section>
  );
}

function AcademicCommunity({ academics, leadership, label, copy }) {
  const items = [
    ...academics.map(item => ({ ...item, category: copy.academicCategoryLabel })),
    ...leadership.map(item => ({ ...item, category: copy.leadershipCategoryLabel })),
  ];

  return (
    <section className={styles.section} aria-labelledby="academic-heading">
      <div className={`${styles.sectionLabel} eyebrow muted`} data-ach-reveal>
        <span className={styles.rule} aria-hidden="true" />
        <h2 id="academic-heading">{label}</h2>
        <span>{String(items.length).padStart(2, "0")}</span>
      </div>
      <div className={styles.compactList}>
        {items.map(item => (
          <article
            className={styles.compactItem}
            data-ach-reveal
            key={`${item.category}-${item.title}`}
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
  const { copy, heroCategories, timeline, certifications, awards, academics, leadership } = content.achievements;
  const hasTimeline = timeline.length > 0;
  const hasCertifications = certifications.length > 0;
  const hasAcademicCommunity = academics.length + leadership.length > 0;

  useEffect(() => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let motion = root.dataset.motion !== "off" && !reducedMotion.matches;
    let frame = 0;
    const section = document.querySelector("#achievements");
    if (!section) return undefined;
    const revealNodes = [...section.querySelectorAll("[data-ach-reveal]")];
    const timeline = section.querySelector("[data-ach-timeline]");

    const clamp = value => Math.max(0, Math.min(1, value));
    const viewportTop = element => {
      let documentTop = 0;
      for (let current = element; current; current = current.offsetParent) {
        documentTop += current.offsetTop;
      }
      return documentTop - window.scrollY;
    };
    const smoothstep = value => {
      const progress = clamp(value);
      return progress * progress * (3 - 2 * progress);
    };
    const scrubProgress = value => clamp(0.5 + (value - 0.5) * ACHIEVEMENT_ANIMATION_SPEED);

    const updateScrollProgress = () => {
      const viewportHeight = window.innerHeight;
      if (motion) {
        revealNodes.forEach(node => {
          const top = viewportTop(node);
          const progress = smoothstep(scrubProgress((viewportHeight * 0.88 - top) / (viewportHeight * 0.6)));
          node.style.opacity = String(progress);
          node.style.transform = `translateY(${(1 - progress) * 20}px)`;

          const words = node.querySelectorAll(`.${styles.revealWord}`);
          words.forEach((word, index) => {
            const wordProgress = smoothstep(progress * words.length - index);
            word.style.transform = `translateY(${(1 - wordProgress) * 115}%)`;
          });
        });

        if (timeline) {
          const bounds = timeline.getBoundingClientRect();
          const progress = scrubProgress((viewportHeight * 0.75 - bounds.top) / bounds.height);
          timeline.style.setProperty("--ach-timeline-progress", String(progress));
        }
      } else {
        revealNodes.forEach(node => {
          node.style.opacity = "1";
          node.style.transform = "none";
          node.querySelectorAll(`.${styles.revealWord}`).forEach(word => {
            word.style.transform = "none";
          });
        });
        if (timeline) timeline.style.setProperty("--ach-timeline-progress", "1");
      }

      frame = 0;
    };
    const scheduleUpdate = () => {
      if (!frame) frame = requestAnimationFrame(updateScrollProgress);
    };
    const syncMotion = () => {
      motion = root.dataset.motion !== "off" && !reducedMotion.matches;
      scheduleUpdate();
    };
    const motionObserver = new MutationObserver(syncMotion);

    motionObserver.observe(root, { attributes: true, attributeFilter: ["data-motion"] });
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    reducedMotion.addEventListener("change", syncMotion);
    scheduleUpdate();

    return () => {
      motionObserver.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      reducedMotion.removeEventListener("change", syncMotion);
      if (frame) cancelAnimationFrame(frame);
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
              <AnimatedWords text={copy.heroTitleSecond} className={styles.heroTitleWords} />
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
            {heroCategories.map((category, index) => <span key={`achievement-category-${index}`}>{category}</span>)}
          </div>
          <a className={`${styles.heroExplore} eyebrow muted`} href="#achievement-awards">
            {copy.heroExplore} <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>

      <Awards items={awards} label={copy.awardsLabel} copy={copy} />
      {hasTimeline && <Timeline items={timeline} label={copy.timelineLabel} />}
      {hasCertifications && (
        <Certifications items={certifications} label={copy.certificationsLabel} linkLabel={copy.credentialLinkLabel} />
      )}
      {hasAcademicCommunity && (
        <AcademicCommunity
          academics={academics}
          leadership={leadership}
          label={copy.academicsLabel}
          copy={copy}
        />
      )}
    </section>
  );
}
