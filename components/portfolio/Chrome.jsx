"use client";

export function Chrome({ brandName }) {
  const [firstName, ...lastName] = brandName.split(/\s+/);
  return (
    <>
      <canvas className="particle-field" id="particle-field" aria-hidden="true" />
      <div className="cursor" id="cursor" aria-hidden="true" />
      <div className="scroll-rail" aria-hidden="true"><span id="scroll-progress" /></div>

      <header className="site-header" id="site-header">
        <a className="wordmark" href="#top" aria-label={`${brandName}, back to top`}>
          {firstName}<br />{lastName.join(" ")}
        </a>
        <nav className="desktop-nav eyebrow" aria-label="Main navigation">
          <a href="#work">Work</a>
          <a href="#about">About</a>
          <a href="#achievements">Achievements</a>
          <a href="#work">Playground</a>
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
        <a className="display" href="#achievements">Achievements</a>
        <a className="display" href="#contact">Contact</a>
      </nav>

      <button className="theme-toggle" id="theme-toggle" type="button" aria-label="Switch to light theme">
        <span aria-hidden="true" />
      </button>
    </>
  );
}
