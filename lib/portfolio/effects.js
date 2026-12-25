"use strict";

export function init(siteContent) {
  const root = document.documentElement;
  const body = document.body;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const cleanups = [];
  const PATH_SEGMENTS = 256;
  const REFERENCE_FRAME_MS = 1000 / 60;
  const PROJECT_REVEAL_SPAN = .4;
  const MARQUEE_IDLE_DELAY_MS = 900;
  const MARQUEE_IDLE_SPEED = .012;
  const CONTACT_SCRUB_SPEED = .7;
  const siteHeader = $("#site-header");
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const smoothstep = (start, end, value) => {
    const t = clamp((value - start) / (end - start));
    return t * t * (3 - 2 * t);
  };
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;

  let motion = !reducedMotion;
  root.dataset.motion = motion ? "on" : "off";

  try {
    const savedTheme = localStorage.getItem("portfolio-theme");
    if (savedTheme === "light" || savedTheme === "dark") root.dataset.theme = savedTheme;
  } catch {
    root.dataset.theme = "dark";
  }

  const themeToggle = $("#theme-toggle");
  const motionToggle = $("#motion-toggle");
  const menuTrigger = $("#menu-trigger");
  const menuPanel = $("#menu-panel");
  const menuClose = $("#menu-close");
  const cursor = $("#cursor");
  const loader = $("#loader");
  const loaderCount = $("#loader-count");
  const dustCanvas = $("#particle-field");
  const dustContext = dustCanvas.getContext("2d");
  const projectCanvas = $("#project-art");
  const projectContext = projectCanvas.getContext("2d");
  const portraitCanvas = $("#portrait");
  const portraitContext = portraitCanvas.getContext("2d");
  const portraitWrap = $("#portrait-wrap");
  portraitWrap.classList.remove("is-photo-ready");
  const projects = siteContent.work.projects;
  const hasProfilePhoto = Boolean(siteContent.about.photo);
  let projectSources;
  let projectReveals;
  let projectDust = [];
  let portraitReveal;
  let portraitDust = [];
  let portraitRequest = 0;
  const projectCopyList = $("#project-copy-list");
  const projectTabs = $("#project-tabs");
  const projectCount = $("#project-count");
  const workSection = $("#work");
  workSection.classList.toggle("is-static", !motion);
  const introCopy = $("#intro-copy");
  const introWords = splitIntoWords(introCopy);
  const hero = $("#hero");
  const heroTitle = $("#hero-title");
  const heroFoot = $(".hero-foot");
  const intro = $("#intro");
  const contactHeading = $(".contact-heading");
  const contactLines = $$(".contact-heading h2 span");
  const scrollProgress = $("#scroll-progress");
  const marquee = $("#marquee-track");
  const emailAddress = $("#email-address");
  const copyStatus = $("#copy-status");
  const sparks = [];
  const dustRibbons = [
    { curve: [-.16, .22, .18, -.12, .66, -.1], spread: .052, share: .2, center: .48 },
    { curve: [-.16, .58, .24, .12, 1.16, .28], spread: .072, share: .22, center: .62 },
    { curve: [-.1, 1.12, .34, .58, 1.15, .76], spread: .082, share: .2, center: .4 },
    { curve: [.52, 1.14, .92, .76, 1.12, .12], spread: .064, share: .2, center: .55 },
    { curve: [.1, -.14, .22, .46, .78, 1.14], spread: .05, share: .18, center: .46 }
  ];
  let ambient = [];
  let width = window.innerWidth;
  let height = window.innerHeight;
  let pixelRatio = 1;
  let accent = readAccent();
  projectSources = createProjectArtwork(projects);
  let glowSprite;
  let sparkleSprite;
  let mouseX = width / 2;
  let mouseY = height / 2;
  let cursorX = mouseX;
  let cursorY = mouseY;
  let previousPointerX = mouseX;
  let previousPointerY = mouseY;
  let lastStirPoint = null;
  let stirAmount = 0;
  let lastPortraitProgress = -1;
  let lastFrameTime = 0;
  let motionTime = 0;
  let animationFrame = 0;
  let scrollFrame = 0;
  let marqueeLength = 0;
  let marqueeOffset = 0;
  let lastScrollTime = performance.now();
  let loaderFrame = 0;
  let loaderTimeout = 0;
  let revealObserver;
  let marqueeClone;
  let heroRoleIndex = 0;
  let heroRoleTimer = 0;
  let lastWorkState;
  let workIsVisible = false;
  let workVisibility = 0;

  function listen(target, eventName, handler, options) {
    target.addEventListener(eventName, handler, options);
    cleanups.push(() => target.removeEventListener(eventName, handler, options));
  }

  function readAccent() {
    return getComputedStyle(root).getPropertyValue("--accent").split(",").map(Number);
  }

  function makeCanvas(canvasWidth, canvasHeight, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    if (draw) draw(canvas.getContext("2d"), canvasWidth, canvasHeight);
    return canvas;
  }

  function seededRandom(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function hashNoise(x, y) {
    let value = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    value = Math.imul(value ^ (value >>> 13), 1274126177);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
  }

  function readCanvasPixels(canvas) {
    return canvas.getContext("2d", { willReadFrequently: true })
      .getImageData(0, 0, canvas.width, canvas.height).data;
  }

  class GrainImage {
    constructor(source) {
      this.source = source;
      this.width = source.width;
      this.height = source.height;
      this.scale = 2;
      this.previewWidth = Math.ceil(this.width / this.scale);
      this.previewHeight = Math.ceil(this.height / this.scale);
      this.preview = makeCanvas(this.previewWidth, this.previewHeight);
      this.previewContext = this.preview.getContext("2d", { willReadFrequently: true });
      this.canvas = makeCanvas(this.width, this.height);
      this.context = this.canvas.getContext("2d");
      this.frame = this.previewContext.createImageData(this.previewWidth, this.previewHeight);
      const sample = makeCanvas(this.previewWidth, this.previewHeight);
      sample.getContext("2d").drawImage(source, 0, 0, this.previewWidth, this.previewHeight);
      const pixels = readCanvasPixels(sample);
      const pixelCount = this.previewWidth * this.previewHeight;
      this.threshold = new Float32Array(pixelCount);
      this.exitThreshold = new Float32Array(pixelCount);
      this.random = new Float32Array(pixelCount);
      this.color = new Uint8Array(pixelCount * 3);
      this.lastKey = "";

      const exitX = this.previewWidth * .28;
      const exitY = this.previewHeight * .42;
      const maxExitDistance = Math.hypot(this.previewWidth - exitX, this.previewHeight - exitY);
      for (let y = 0; y < this.previewHeight; y++) {
        for (let x = 0; x < this.previewWidth; x++) {
          const index = y * this.previewWidth + x;
          const pixel = index * 4;
          const color = index * 3;
          const grain = hashNoise(x + 83, y + 271);
          const nx = Math.abs((x + .5) / this.previewWidth - .5) * 2;
          const ny = Math.abs((y + .5) / this.previewHeight - .5) * 2;
          const radius = Math.pow(Math.pow(nx, 4) + Math.pow(ny, 4), .25);
          const warp = (
            Math.sin(x * .038 + Math.sin(y * .025) * 1.8) +
            Math.cos(y * .032 + Math.sin(x * .02) * 1.6)
          ) * .018;

          this.threshold[index] = .08 + .84 * clamp(
            Math.pow(clamp(radius), 1.25) + warp + (grain - .5) * .12
          );
          const exitDistance = Math.hypot(x - exitX, y - exitY) / maxExitDistance;
          this.exitThreshold[index] = .08 + .84 * clamp(
            1 - exitDistance + warp + (grain - .5) * .12
          );
          this.random[index] = hashNoise(x + 417, y + 59);
          this.color[color] = pixels[pixel];
          this.color[color + 1] = pixels[pixel + 1];
          this.color[color + 2] = pixels[pixel + 2];
        }
      }
    }

    reset() {
      this.lastKey = "";
    }

    draw(progress, reverse = false) {
      const amount = clamp(progress);
      const key = `${Math.round(amount * 500)}:${reverse}:${accent.join(",")}`;
      if (key === this.lastKey) return this.canvas;
      this.lastKey = key;
      const context = this.context;

      context.clearRect(0, 0, this.width, this.height);
      if (amount >= .998) {
        context.drawImage(this.source, 0, 0);
        return this.canvas;
      }
      if (amount <= .002) return this.canvas;

      const output = this.frame.data;
      for (let i = 0; i < this.threshold.length; i++) {
        const edge = amount - (reverse ? this.exitThreshold[i] : this.threshold[i]);
        let fade = (edge + .009) * (1 / .018);
        if (fade < 0) fade = 0;
        else if (fade > 1) fade = 1;
        const visible = fade * fade * (3 - 2 * fade);
        let fleck = 0;
        if (edge > -.035 && edge < .035 && this.random[i] > .88) {
          const distance = edge < 0 ? -edge : edge;
          fleck = (1 - distance / .035) * .3;
        }
        const alpha = visible > fleck ? visible : fleck;
        const pixel = i * 4;
        if (alpha < .004) {
          output[pixel + 3] = 0;
          continue;
        }

        const color = i * 3;
        const grayscale = this.color[color] * .299 +
          this.color[color + 1] * .587 +
          this.color[color + 2] * .114;
        const colorBlend = smoothstep(.08, .92, amount);
        let red = grayscale + (this.color[color] - grayscale) * colorBlend;
        let green = grayscale + (this.color[color + 1] - grayscale) * colorBlend;
        let blue = grayscale + (this.color[color + 2] - grayscale) * colorBlend;
        if (fleck > visible) {
          red += (accent[0] - red) * fleck * .3;
          green += (accent[1] - green) * fleck * .3;
          blue += (accent[2] - blue) * fleck * .3;
        }

        output[pixel] = red;
        output[pixel + 1] = green;
        output[pixel + 2] = blue;
        output[pixel + 3] = alpha * 255;
      }

      this.previewContext.putImageData(this.frame, 0, 0);
      context.drawImage(this.preview, 0, 0, this.width, this.height);
      return this.canvas;
    }
  }

  projectReveals = projectSources.map(source => new GrainImage(source));
  projectDust = projects.map((_, index) => createProjectDust(index));
  portraitReveal = new GrainImage(createPortrait());
  portraitDust = createPortraitDust(portraitReveal.source);

  function roundedRect(context, x, y, rectWidth, rectHeight, radius, color) {
    const r = Math.min(radius, rectWidth / 2, rectHeight / 2);
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + rectWidth, y, x + rectWidth, y + rectHeight, r);
    context.arcTo(x + rectWidth, y + rectHeight, x, y + rectHeight, r);
    context.arcTo(x, y + rectHeight, x, y, r);
    context.arcTo(x, y, x + rectWidth, y, r);
    context.closePath();
    context.fill();
  }

  function createProjectArtwork(projectList) {
    const styles = getComputedStyle(root);
    const backgroundColor = styles.getPropertyValue("--bg").trim();
    const foregroundColor = styles.getPropertyValue("--fg").trim();
    const mutedColor = styles.getPropertyValue("--muted").trim();
    const lineColor = styles.getPropertyValue("--line").trim();
    const accentColor = `rgba(${accent.join(",")},.7)`;

    return projectList.map((project, index) => {
      const canvas = makeCanvas(900, 560);
      const context = canvas.getContext("2d");
      const background = context.createLinearGradient(0, 0, 900, 560);
      background.addColorStop(0, `rgba(${accent.join(",")},.16)`);
      background.addColorStop(1, backgroundColor);
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);

      const panelX = 36 + (index % 2) * 12;
      const panelY = 34 + (index % 3) * 8;
      roundedRect(context, panelX, panelY, 828, 492, 14, backgroundColor);
      context.strokeStyle = lineColor;
      context.strokeRect(panelX + .5, panelY + .5, 827, 491);
      roundedRect(context, panelX + 18, panelY + 18, 142, 456, 8, backgroundColor);
      context.strokeStyle = lineColor;
      context.strokeRect(panelX + 18.5, panelY + 18.5, 141, 455);
      context.fillStyle = accentColor;
      roundedRect(context, panelX + 36, panelY + 39, 74, 7, 4, accentColor);

      for (let row = 0; row < 7; row++) {
        context.fillStyle = row === index % 7 ? accentColor : mutedColor;
        context.globalAlpha = row === index % 7 ? .72 : .34;
        roundedRect(context, panelX + 36, panelY + 82 + row * 42, 82, 5, 3, context.fillStyle);
      }
      context.globalAlpha = 1;

      for (let card = 0; card < 3; card++) {
        const x = panelX + 180 + card * 207;
        roundedRect(context, x, panelY + 18, 188, 74, 8, backgroundColor);
        context.strokeStyle = lineColor;
        context.strokeRect(x + .5, panelY + 18.5, 187, 73);
        context.fillStyle = mutedColor;
        roundedRect(context, x + 16, panelY + 34, 82, 5, 3, mutedColor);
        context.fillStyle = accentColor;
        roundedRect(context, x + 16, panelY + 53, 48 + card * 19, 10, 5, accentColor);
      }

      roundedRect(context, panelX + 180, panelY + 110, 394, 344, 8, backgroundColor);
      roundedRect(context, panelX + 588, panelY + 110, 220, 344, 8, backgroundColor);
      context.strokeStyle = lineColor;
      context.strokeRect(panelX + 180.5, panelY + 110.5, 393, 343);
      context.strokeRect(panelX + 588.5, panelY + 110.5, 219, 343);

      for (let row = 0; row < 5; row++) {
        context.strokeStyle = lineColor;
        context.beginPath();
        context.moveTo(panelX + 198, panelY + 150 + row * 55);
        context.lineTo(panelX + 556, panelY + 150 + row * 55);
        context.stroke();
      }

      for (let bar = 0; bar < 10; bar++) {
        const barHeight = 45 + ((bar * 29 + index * 17) % 145);
        context.globalAlpha = .32 + (bar % 3) * .2;
        roundedRect(
          context,
          panelX + 204 + bar * 34,
          panelY + 418 - barHeight,
          20,
          barHeight,
          4,
          accentColor
        );
      }
      context.globalAlpha = 1;
      context.fillStyle = mutedColor;
      for (let line = 0; line < 6; line++) {
        roundedRect(context, panelX + 608, panelY + 143 + line * 42, 160 - (line % 3) * 26, 5, 3, mutedColor);
      }
      context.strokeStyle = foregroundColor;
      context.globalAlpha = .65;
      context.beginPath();
      for (let point = 0; point < 8; point++) {
        const x = panelX + 610 + point * 25;
        const y = panelY + 382 - Math.sin((point + index) * .75) * 42 - point * 7;
        if (point === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
      context.globalAlpha = 1;

      if (project.image) {
        const imageUrl = new URL(project.image, window.location.href);
        if (imageUrl.protocol === "data:" || imageUrl.origin === window.location.origin) {
          const image = new Image();
          image.onload = () => {
            context.clearRect(0, 0, canvas.width, canvas.height);
            const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
            const sourceWidth = canvas.width / scale;
            const sourceHeight = canvas.height / scale;
            context.drawImage(
              image,
              (image.naturalWidth - sourceWidth) / 2,
              (image.naturalHeight - sourceHeight) / 2,
              sourceWidth,
              sourceHeight,
              0,
              0,
              canvas.width,
              canvas.height,
            );
            projectReveals[index] = new GrainImage(canvas);
            const staticCanvas = $$(".project-static-art", projectCopyList)[index];
            if (staticCanvas) {
              const staticContext = staticCanvas.getContext("2d");
              staticContext.clearRect(0, 0, staticCanvas.width, staticCanvas.height);
              staticContext.drawImage(canvas, 0, 0);
            }
            scheduleScrollUpdate();
          };
          image.onerror = () => console.error(`Unable to load project image: ${project.image}`);
          image.src = imageUrl.href;
        } else {
          console.error(`Project images must be data URIs or same-origin files: ${project.image}`);
        }
      }
      return canvas;
    });
  }

  function refreshProjectArtwork() {
    projectSources = createProjectArtwork(projects);
    projectReveals = projectSources.map(source => new GrainImage(source));
    $$(".project-static-art", projectCopyList).forEach((canvas, index) => {
      const context = canvas.getContext("2d");
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(projectSources[index], 0, 0);
    });
  }

  function createProjectDust(index) {
    const random = seededRandom(7321 + index * 104729);
    const count = width <= 760 ? 280 : 760;
    return Array.from({ length: count }, () => ({
      x: random(),
      y: random(),
      startX: (random() * 1.16 - .08) * 900,
      startY: (random() * 1.16 - .08) * 560,
      driftX: 24 + random() * 82,
      driftY: -18 - random() * 68,
      size: .7 + random() * 1.8,
      alpha: .2 + random() * .7,
      phase: random() * Math.PI * 2
    }));
  }

  function createPortraitDust(source) {
    const random = seededRandom(48271);
    const count = width <= 760 ? 110 : 300;
    const pixels = readCanvasPixels(source);
    const background = pixels.slice(0, 3);
    const particles = [];
    let attempts = 0;

    while (particles.length < count && attempts < count * 20) {
      attempts++;
      const x = Math.floor(random() * source.width);
      const y = Math.floor(random() * source.height);
      const pixel = (y * source.width + x) * 4;
      const contrast = Math.max(
        Math.abs(pixels[pixel] - background[0]),
        Math.abs(pixels[pixel + 1] - background[1]),
        Math.abs(pixels[pixel + 2] - background[2])
      );
      if (contrast < 36) continue;

      particles.push({
        x: (x + .5) / source.width,
        y: (y + .5) / source.height,
        startX: (random() * 1.36 - .18) * source.width,
        startY: (random() * 1.36 - .18) * source.height,
        driftX: 12 + random() * 44,
        driftY: -10 - random() * 42,
        size: .7 + random() * 1.5,
        alpha: .2 + random() * .7,
        phase: random() * Math.PI * 2
      });
    }

    return particles;
  }

  function createPortrait() {
    const request = ++portraitRequest;
    const styles = getComputedStyle(root);
    const background = styles.getPropertyValue("--bg").trim();
    const foreground = styles.getPropertyValue("--fg").trim();
    const muted = styles.getPropertyValue("--muted").trim();
    const canvas = makeCanvas(480, 600, (context, canvasWidth, canvasHeight) => {
      context.fillStyle = background;
      context.fillRect(0, 0, canvasWidth, canvasHeight);

      const silhouette = context.createLinearGradient(105, 140, 370, canvasHeight);
      silhouette.addColorStop(0, muted);
      silhouette.addColorStop(1, foreground);
      context.fillStyle = silhouette;
      context.beginPath();
      context.moveTo(64, canvasHeight);
      context.lineTo(91, 489);
      context.bezierCurveTo(108, 427, 150, 394, 205, 376);
      context.lineTo(211, 331);
      context.lineTo(269, 331);
      context.lineTo(275, 376);
      context.bezierCurveTo(330, 394, 372, 427, 389, 489);
      context.lineTo(416, canvasHeight);
      context.closePath();
      context.fill();

      context.beginPath();
      context.ellipse(240, 224, 73, 94, 0, 0, Math.PI * 2);
      context.fill();
    });

    if (siteContent.about.photo) {
      const image = new Image();
      image.onload = () => {
        if (request !== portraitRequest) return;

        const sourceAspect = image.width / image.height;
        const targetAspect = canvas.width / canvas.height;
        const { x, y } = siteContent.about.photoPosition;
        let sourceX = 0;
        let sourceY = 0;
        let sourceWidth = image.width;
        let sourceHeight = image.height;

        if (sourceAspect > targetAspect) {
          sourceWidth = image.height * targetAspect;
          sourceX = (image.width - sourceWidth) * x / 100;
        } else {
          sourceHeight = image.width / targetAspect;
          sourceY = (image.height - sourceHeight) * y / 100;
        }

        const context = canvas.getContext("2d");
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(
          image,
          sourceX,
          sourceY,
          sourceWidth,
          sourceHeight,
          0,
          0,
          canvas.width,
          canvas.height
        );
        portraitReveal = new GrainImage(canvas);
        portraitDust = createPortraitDust(portraitReveal.source);
        lastPortraitProgress = -1;
        portraitWrap.classList.add("is-photo-ready");
        scheduleScrollUpdate();
      };
      image.onerror = () => console.error("Unable to load the About profile photo.");
      image.src = siteContent.about.photo;
    }

    return canvas;
  }

  function splitIntoWords(element) {
    const words = element.textContent.trim().split(/\s+/);
    const fragment = document.createDocumentFragment();
    const spans = [];
    words.forEach((word, index) => {
      const span = document.createElement("span");
      span.textContent = word;
      spans.push(span);
      fragment.append(span);
      if (index < words.length - 1) fragment.append(document.createTextNode(" "));
    });
    element.replaceChildren(fragment);
    return spans;
  }

  function buildProjectContent() {
    const copyFragment = document.createDocumentFragment();
    const tabFragment = document.createDocumentFragment();

    projects.forEach((project, index) => {
      const article = document.createElement("article");
      article.className = "project-copy";
      article.setAttribute("aria-label", project.title);
      const staticArtwork = document.createElement("canvas");
      staticArtwork.className = "project-static-art";
      staticArtwork.width = 900;
      staticArtwork.height = 560;
      staticArtwork.setAttribute("aria-hidden", "true");
      staticArtwork.getContext("2d").drawImage(projectSources[index], 0, 0);

      const heading = document.createElement("h3");
      heading.className = "display";
      heading.setAttribute("aria-label", project.title);
      let letterIndex = 0;
      project.title.split(" ").forEach((word, wordIndex) => {
        if (wordIndex > 0) heading.append(document.createTextNode(" "));
        const wordSpan = document.createElement("span");
        wordSpan.className = "project-title-word";
        wordSpan.setAttribute("aria-hidden", "true");
        for (const character of word) {
          const letter = document.createElement("span");
          letter.className = "project-title-letter";
          letter.style.setProperty("--letter-index", letterIndex++);
          letter.setAttribute("aria-hidden", "true");
          letter.textContent = character;
          wordSpan.append(letter);
        }
        heading.append(wordSpan);
      });
      const category = document.createElement("span");
      category.className = "project-meta eyebrow muted";
      category.textContent = project.meta;
      const description = document.createElement("p");
      const descriptionParts = project.desc.split("**");
      descriptionParts.forEach((part, partIndex) => {
        if (partIndex % 2 === 0) {
          description.append(document.createTextNode(part));
        } else {
          const highlight = document.createElement("strong");
          highlight.textContent = part;
          description.append(highlight);
        }
      });
      const link = document.createElement("a");
      link.className = "project-link eyebrow";
      link.href = project.href;
      link.textContent = "View case study →";
      article.append(staticArtwork, heading, category, description, link);
      copyFragment.append(article);

      const tab = document.createElement("button");
      tab.className = "project-tab";
      tab.type = "button";
      tab.setAttribute("aria-label", `Go to project ${index + 1}: ${project.title}`);
      const number = document.createElement("span");
      number.className = "project-tab__number";
      number.textContent = String(index + 1).padStart(2, "0");
      const label = document.createElement("span");
      label.textContent = project.title.split(" ")[0];
      tab.append(number, label);
      listen(tab, "click", () => {
        const progress = (index + .5) / projects.length;
        const top = workSection.offsetTop +
          progress * (workSection.offsetHeight - window.innerHeight);
        window.scrollTo({ top, behavior: motion ? "smooth" : "auto" });
      });
      tabFragment.append(tab);
    });

    projectCopyList.replaceChildren(copyFragment);
    projectTabs.replaceChildren(tabFragment);
  }

  function makeSprites() {
    glowSprite = makeCanvas(32, 32, context => {
      const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
      gradient.addColorStop(0, `rgba(${accent.join(",")},.5)`);
      gradient.addColorStop(.35, `rgba(${accent.join(",")},.18)`);
      gradient.addColorStop(1, `rgba(${accent.join(",")},0)`);
      context.fillStyle = gradient;
      context.fillRect(0, 0, 32, 32);
    });
    sparkleSprite = makeCanvas(32, 32, context => {
      const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
      gradient.addColorStop(0, "rgba(255,255,255,.95)");
      gradient.addColorStop(.12, `rgba(${accent.join(",")},.9)`);
      gradient.addColorStop(.42, `rgba(${accent.join(",")},.34)`);
      gradient.addColorStop(1, `rgba(${accent.join(",")},0)`);
      context.fillStyle = gradient;
      context.fillRect(0, 0, 32, 32);
      context.strokeStyle = "rgba(255,255,255,.68)";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(16, 5);
      context.lineTo(16, 27);
      context.moveTo(5, 16);
      context.lineTo(27, 16);
      context.stroke();
    });
  }

  function buildAmbientField() {
    ambient = [];
    const random = seededRandom(4817);
    const count = clamp(Math.round(width * height / 180), 1100, 3600);
    dustRibbons.forEach((ribbon, index) => {
      ribbon.path = buildRibbonPath(ribbon);
      const amount = Math.round(count * ribbon.share);
      const direction = index % 2 === 0 ? 1 : -1;
      for (let i = 0; i < amount; i++) {
        const cloud = random() < .72;
        const clusterOffset = (random() + random() + random() - 1.5) * .11;
        const progress = cloud
          ? (ribbon.center + clusterOffset + 1) % 1
          : random();
        const lane = (random() + random() + random() - 1.5) * (cloud ? 1.5 : 2.4);
        ambient.push({
          ribbon,
          progress,
          direction,
          speed: .024 + random() * .018,
          lane,
          wobble: .001 + random() * .002,
          size: .55 + random() * 1.25,
          alpha: cloud ? .25 + random() * .38 : .1 + random() * .2,
          phase: random() * Math.PI * 2,
          glow: random() < (cloud ? .16 : .04),
          glint: random() < (cloud ? .055 : .02),
          streak: random() < .2,
          tail: 3 + random() * 6
        });
      }
    });
  }

  function resizeCanvases() {
    width = window.innerWidth;
    height = window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    dustCanvas.width = Math.round(width * pixelRatio);
    dustCanvas.height = Math.round(height * pixelRatio);
    dustContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    workSection.style.height = motion
      ? `${projects.length * (width <= 760 ? 185 : 205) + (width <= 760 ? 80 : 100)}vh`
      : "auto";
    projectDust = projects.map((_, index) => createProjectDust(index));
    portraitDust = createPortraitDust(portraitReveal.source);
    buildAmbientField();
    sparks.length = 0;
    if (marqueeClone) marqueeLength = marquee.getBoundingClientRect().width;
    if (!motion) paintDust(motionTime);
    scheduleScrollUpdate();
  }

  function spawnSparks(x, y, count, speed, burst = false) {
    const cap = 700;
    for (let i = 0; i < count && sparks.length < cap; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = (.18 + Math.random() * .82) * speed;
      const spread = burst ? 18 : 7;
      sparks.push({
        x: x + (Math.random() - .5) * spread,
        y: y + (Math.random() - .5) * spread,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - .08,
        life: 1,
        decay: .007 + Math.random() * .01,
        size: 1.6 + Math.random() * 3.8,
        phase: Math.random() * Math.PI * 2,
        drag: .982 + Math.random() * .012
      });
    }
  }

  function buildRibbonPath(ribbon) {
    const [startX, startY, controlX, controlY, endX, endY] = ribbon.curve;
    const path = new Float32Array((PATH_SEGMENTS + 1) * 4);
    for (let index = 0; index <= PATH_SEGMENTS; index++) {
      const progress = index / PATH_SEGMENTS;
      const inverse = 1 - progress;
      const tangentX = 2 * inverse * (controlX - startX) + 2 * progress * (endX - controlX);
      const tangentY = 2 * inverse * (controlY - startY) + 2 * progress * (endY - controlY);
      const tangentLength = Math.hypot(tangentX * width, tangentY * height) || 1;
      const offset = index * 4;
      path[offset] = (
        inverse * inverse * startX +
        2 * inverse * progress * controlX +
        progress * progress * endX
      ) * width;
      path[offset + 1] = (
        inverse * inverse * startY +
        2 * inverse * progress * controlY +
        progress * progress * endY
      ) * height;
      path[offset + 2] = tangentX * width / tangentLength;
      path[offset + 3] = tangentY * height / tangentLength;
    }
    return path;
  }

  function paintDust(time, delta = REFERENCE_FRAME_MS) {
    dustContext.clearRect(0, 0, width, height);
    dustContext.globalCompositeOperation = "lighter";
    dustContext.fillStyle = `rgb(${accent.join(",")})`;
    dustContext.strokeStyle = `rgba(${accent.join(",")},.8)`;
    dustContext.lineCap = "round";
    const seconds = time * .001;
    const minSide = Math.min(width, height);
    const frameScale = delta / REFERENCE_FRAME_MS;

    for (const particle of ambient) {
      const travel = seconds * particle.speed * particle.direction;
      const progress = ((particle.progress + travel) % 1 + 1) % 1;
      const pathPosition = progress * PATH_SEGMENTS;
      const pathIndex = Math.min(PATH_SEGMENTS - 1, Math.floor(pathPosition));
      const pathAmount = pathPosition - pathIndex;
      const path = particle.ribbon.path;
      const pathOffset = pathIndex * 4;
      const curveX = path[pathOffset] + (path[pathOffset + 4] - path[pathOffset]) * pathAmount;
      const curveY = path[pathOffset + 1] +
        (path[pathOffset + 5] - path[pathOffset + 1]) * pathAmount;
      const tangentX = path[pathOffset + 2] +
        (path[pathOffset + 6] - path[pathOffset + 2]) * pathAmount;
      const tangentY = path[pathOffset + 3] +
        (path[pathOffset + 7] - path[pathOffset + 3]) * pathAmount;
      const crosswind =
        Math.sin(seconds * .62 + particle.phase + progress * 14) * particle.wobble * minSide;
      const lane = particle.lane * particle.ribbon.spread * minSide + crosswind;
      const x = curveX - tangentY * lane;
      const y = curveY + tangentX * lane;
      if (x < -24 || x > width + 24 || y < -24 || y > height + 24) continue;

      const twinkle =
        .3 + .7 * (.5 + .5 * Math.sin(seconds * 1.7 + particle.phase + progress * 13));
      const alpha = particle.alpha * twinkle;
      const flowX = tangentX * particle.direction;
      const flowY = tangentY * particle.direction;

      if (particle.streak) {
        dustContext.globalAlpha = alpha * .24;
        dustContext.lineWidth = Math.max(.45, particle.size * .5);
        dustContext.beginPath();
        dustContext.moveTo(x - flowX * particle.tail, y - flowY * particle.tail);
        dustContext.lineTo(x, y);
        dustContext.stroke();
      }

      if (particle.glow) {
        const halo = 12 + particle.size * 18;
        dustContext.globalAlpha = alpha * .17;
        dustContext.drawImage(glowSprite, x - halo / 2, y - halo / 2, halo, halo);
      }
      dustContext.globalAlpha = alpha;
      if (particle.glint) {
        const size = 2.2 + particle.size * 2;
        dustContext.drawImage(sparkleSprite, x - size / 2, y - size / 2, size, size);
      } else {
        dustContext.fillRect(x, y, particle.size, particle.size);
      }
    }

    if (motion) {
      for (let i = sparks.length - 1; i >= 0; i--) {
        const spark = sparks[i];
        spark.x += (spark.vx + Math.sin(spark.y * .012 + time * .0006) * .12) * frameScale;
        spark.y += (spark.vy + Math.cos(spark.x * .012 + time * .0006) * .12) * frameScale;
        const drag = Math.pow(spark.drag, frameScale);
        spark.vx *= drag;
        spark.vy = spark.vy * drag + .004 * frameScale;
        spark.life -= spark.decay * frameScale;
        if (spark.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        dustContext.globalAlpha = spark.life * (
          .55 + .45 * (.5 + .5 * Math.sin(time * .012 + spark.phase))
        );
        dustContext.drawImage(
          sparkleSprite,
          spark.x - spark.size / 2,
          spark.y - spark.size / 2,
          spark.size,
          spark.size
        );
      }
    }

    dustContext.globalAlpha = 1;
    dustContext.globalCompositeOperation = "source-over";
  }

  function scrollProgressFor(element) {
    const rect = element.getBoundingClientRect();
    return clamp(-rect.top / Math.max(1, rect.height - height));
  }

  function updatePortrait() {
    const rect = portraitWrap.getBoundingClientRect();
    const revealStart = height * .88;
    const revealEnd = -rect.height * .12;
    const scrollReveal = smoothstep(
      0,
      1,
      (revealStart - rect.top) / (revealStart - revealEnd)
    );
    const amount = motion
      ? clamp(scrollReveal + stirAmount * (1 - scrollReveal))
      : (scrollReveal > .12 ? 1 : 0);
    const isVisible = rect.bottom > 0 && rect.top < height;
    if (Math.abs(amount - lastPortraitProgress) < .004 && (!motion || !isVisible)) return;
    lastPortraitProgress = amount;
    portraitContext.clearRect(0, 0, portraitCanvas.width, portraitCanvas.height);
    portraitContext.drawImage(portraitReveal.draw(amount), 0, 0);

    if (!motion) return;
    const dustOpacity = 1 - smoothstep(.12, .78, amount);
    if (dustOpacity <= 0) return;

    const drift = 1 - amount;
    for (const particle of portraitDust) {
      const targetX = particle.x * portraitCanvas.width;
      const targetY = particle.y * portraitCanvas.height;
      const x = particle.startX + (targetX - particle.startX) * drift;
      const y = particle.startY + (targetY - particle.startY) * drift +
        Math.sin(motionTime * .001 + particle.phase) * 1.4;
      const alpha = particle.alpha * dustOpacity;
      portraitContext.fillStyle = `rgba(${accent.join(",")},${alpha})`;
      portraitContext.fillRect(x, y, particle.size, particle.size);
    }
  }

  function projectWeights(progress) {
    const position = clamp(progress) * projects.length;
    const index = Math.min(projects.length - 1, Math.floor(position));
    const local = Math.min(1, position - index);
    const weights = new Array(projects.length).fill(0);

    if (index === 0 && local < PROJECT_REVEAL_SPAN) {
      weights[0] = smoothstep(0, PROJECT_REVEAL_SPAN, local);
    } else {
      weights[index] = 1;
    }

    const transitionStart = 1 - PROJECT_REVEAL_SPAN;
    if (index < projects.length - 1 && local > transitionStart) {
      const transition = smoothstep(transitionStart, 1, local);
      weights[index] = 1 - transition;
      weights[index + 1] = transition;
    } else if (index === projects.length - 1 && local > transitionStart) {
      weights[index] = 1 - smoothstep(transitionStart, 1, local);
    }

    return { index, local, weights };
  }

  function drawProjectLayer(index, progress, reverse, time) {
    const reveal = projectReveals[index].draw(progress, reverse);
    const imageX = 80;
    const imageY = 60;
    const waveAmplitude = 3 / (projectCanvas.clientWidth / projectCanvas.width || 1);
    if (motion) {
      projectContext.save();
      projectContext.beginPath();
      for (let point = 0; point <= 24; point++) {
        const x = imageX + reveal.width * point / 24;
        const y = imageY + Math.sin(point * .62 + time * .0012 + index) * waveAmplitude;
        if (point === 0) projectContext.moveTo(x, y);
        else projectContext.lineTo(x, y);
      }
      for (let point = 0; point <= 16; point++) {
        const y = imageY + reveal.height * point / 16;
        projectContext.lineTo(
          imageX + reveal.width + Math.sin(point * .78 + time * .0014 + index) * waveAmplitude,
          y
        );
      }
      for (let point = 24; point >= 0; point--) {
        const x = imageX + reveal.width * point / 24;
        const y = imageY + reveal.height +
          Math.sin(point * .62 + time * .0012 + index + 2.4) * waveAmplitude;
        projectContext.lineTo(x, y);
      }
      for (let point = 16; point >= 0; point--) {
        const y = imageY + reveal.height * point / 16;
        projectContext.lineTo(
          imageX + Math.sin(point * .78 + time * .0014 + index + 2.4) * waveAmplitude,
          y
        );
      }
      projectContext.closePath();
      projectContext.clip();
      projectContext.drawImage(reveal, imageX, imageY);
      projectContext.restore();
    } else {
      projectContext.drawImage(reveal, imageX, imageY);
    }

    const amount = reverse ? 1 - progress : progress;
    const dustOpacity = reverse
      ? smoothstep(.01, .28, amount) * (1 - smoothstep(.58, 1, amount))
      : 1 - smoothstep(.12, .78, amount);
    if (dustOpacity <= 0) return;

    for (const particle of projectDust[index]) {
      const drift = reverse ? amount : 1 - amount;
      const targetX = 80 + particle.x * reveal.width;
      const targetY = 60 + particle.y * reveal.height;
      const startX = reverse ? targetX : particle.startX + 80;
      const startY = reverse ? targetY : particle.startY + 60;
      const endX = reverse ? targetX + particle.driftX : targetX;
      const endY = reverse ? targetY + particle.driftY : targetY;
      const x = startX + (endX - startX) * drift;
      const y = startY + (endY - startY) * drift +
        Math.sin(time * .001 + particle.phase) * 1.4;
      const alpha = particle.alpha * dustOpacity;
      projectContext.fillStyle = `rgba(${accent.join(",")},${alpha})`;
      projectContext.fillRect(x, y, particle.size, particle.size);
    }
  }

  function renderProjectArtwork(state, time = motionTime, visibility = 1) {
    projectContext.clearRect(0, 0, projectCanvas.width, projectCanvas.height);
    if (!motion) {
      projectContext.drawImage(projectReveals[state.index].draw(1), 80, 60);
      return;
    }

    projectContext.globalAlpha = visibility;
    const active = state.weights
      .map((weight, index) => ({ weight, index }))
      .filter(item => item.weight > .001);

    if (active.length === 2 && state.index < projects.length - 1) {
      const transition = active.find(item => item.index === state.index + 1).weight;
      drawProjectLayer(state.index, 1 - transition, true, time);
      drawProjectLayer(state.index + 1, transition, false, time);
    } else {
      const selected = active[0];
      if (selected) {
        const isFinalExit =
          selected.index === projects.length - 1 &&
          state.local > 1 - PROJECT_REVEAL_SPAN;
        drawProjectLayer(selected.index, selected.weight, isFinalExit, time);
      } else if (state.index === 0 && state.local < PROJECT_REVEAL_SPAN) {
        drawProjectLayer(0, 0, false, time);
      }
    }
    projectContext.globalAlpha = 1;
  }

  function updateProjectCopy(state) {
    const cards = $$(".project-copy", projectCopyList);
    const tabs = $$(".project-tab", projectTabs);
    let dominantIndex = state.index;
    if (state.weights[state.index + 1] > (state.weights[state.index] || 0)) {
      dominantIndex = state.index + 1;
    }
    projectCount.textContent = `${String(dominantIndex + 1).padStart(2, "0")} / ${String(projects.length).padStart(2, "0")}`;

    cards.forEach((card, index) => {
      const opacity = motion
        ? Math.max(state.weights[index] || 0, index === 0 && state.index === 0 ? .18 : 0)
        : 1;
      card.style.opacity = opacity;
      card.style.filter = "none";
      if (width <= 760) {
        card.style.transform = motion
          ? `translateY(${(1 - opacity) * 18}px)`
          : "none";
      } else {
        card.style.transform = motion
          ? `translate(${-(1 - opacity) * 22}px, -50%)`
          : "translate(0, -50%)";
      }
      card.style.pointerEvents = opacity > .7 ? "auto" : "none";
      card.setAttribute("aria-hidden", opacity < .05 ? "true" : "false");
      card.inert = opacity < .05;
      const titleProgress = clamp(opacity / .72);
      const letters = $$(".project-title-letter", card);
      letters.forEach((letter, letterIndex) => {
        const stagger = letterIndex * .014;
        const reveal = clamp((titleProgress - stagger) / .48);
        letter.style.opacity = reveal;
        letter.style.filter = motion ? `blur(${(1 - reveal) * 12}px)` : "none";
        letter.style.textShadow = reveal > 0 && reveal < 1 ? "0 0 12px var(--fg)" : "none";
      });
      const detailOpacity = motion ? smoothstep(.44, .74, opacity) : opacity;
      for (const detail of card.querySelectorAll(".project-meta, p, .project-link")) {
        detail.style.opacity = detailOpacity;
        detail.style.transform = motion
          ? `translateY(${(1 - detailOpacity) * 12}px)`
          : "none";
      }
    });

    tabs.forEach((tab, index) => {
      tab.classList.toggle("is-active", index === dominantIndex);
      tab.setAttribute("aria-current", index === dominantIndex ? "true" : "false");
      tab.style.setProperty("--fill", !motion
        ? (index <= dominantIndex ? 1 : 0)
        : index < dominantIndex ? 1 : index === state.index ? state.local : 0);
    });
  }

  function setMarqueeOffset(offset) {
    if (!marqueeLength) return;
    marqueeOffset = offset % marqueeLength;
    const transform = `translateX(-${marqueeOffset}px)`;
    marquee.style.transform = transform;
    if (marqueeClone) marqueeClone.style.transform = transform;
  }

  function updateScrollEffects() {
    const y = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - height);
    const isScrolled = y > height * .5;
    const workBounds = workSection.getBoundingClientRect();
    body.classList.toggle("is-scrolled", isScrolled);
    body.classList.toggle("is-work-active", workBounds.top < height && workBounds.bottom > 0);
    siteHeader.inert = isScrolled;
    root.style.setProperty("--scroll-y", `${(y / maxScroll) * Math.max(0, height - 46)}px`);

    const heroProgress = scrollProgressFor(hero);
    const firstOpacity = motion ? 1 - smoothstep(.6, .98, heroProgress) : (heroProgress < .98 ? 1 : 0);
    heroTitle.style.opacity = firstOpacity;
    heroTitle.style.filter = motion ? `blur(${(1 - firstOpacity) * 18}px)` : "none";
    heroTitle.style.transform = motion ? `translateY(${-(1 - firstOpacity) * 36}px)` : "none";
    heroFoot.style.opacity = motion ? 1 - smoothstep(0, .14, heroProgress) : 1;

    const introProgress = scrollProgressFor(intro);
    const wordPosition = clamp((introProgress - .06) / .68) * introWords.length;
    introWords.forEach((word, index) => {
      const reveal = motion ? .16 + .84 * clamp(wordPosition - index) : 1;
      word.style.opacity = reveal;
      word.style.filter = motion ? `blur(${(1 - reveal) * 1.5}px)` : "none";
      word.style.transform = motion ? `translateY(${(1 - reveal) * 3}px)` : "none";
    });

    const contactTop = contactHeading.getBoundingClientRect().top;
    const contactScrollProgress = (height * .84 - contactTop) / (height * .62);
    const contactProgress = motion
      ? smoothstep(0, 1, .5 + (contactScrollProgress - .5) * CONTACT_SCRUB_SPEED)
      : 1;
    contactLines.forEach((line, index) => {
      const direction = index === 0 ? -1 : 1;
      line.style.opacity = contactProgress;
      line.style.transform = motion
        ? `translateX(${direction * (1 - contactProgress) * 105}%)`
        : "none";
    });

    workIsVisible = workBounds.top < height && workBounds.bottom > 0;
    workSection.classList.toggle("is-visible", workIsVisible);
    workVisibility = smoothstep(0, .35, (height - workBounds.top) / height);
    lastWorkState = projectWeights(scrollProgressFor(workSection));
    updateProjectCopy(lastWorkState);
    renderProjectArtwork(lastWorkState, motionTime, workIsVisible ? workVisibility : 0);
    updatePortrait();

    if (!marqueeLength) marqueeLength = marquee.getBoundingClientRect().width;
    setMarqueeOffset(motion ? y * .38 : 0);
  }

  function scheduleScrollUpdate() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      updateScrollEffects();
    });
  }

  function animate(time) {
    animationFrame = 0;
    if (!motion || document.hidden) {
      lastFrameTime = 0;
      return;
    }
    const delta = lastFrameTime ? Math.min(time - lastFrameTime, 50) : 16;
    lastFrameTime = time;

    motionTime += delta;
    paintDust(motionTime, delta);
    if (marqueeLength && time - lastScrollTime >= MARQUEE_IDLE_DELAY_MS) {
      setMarqueeOffset(marqueeOffset + delta * MARQUEE_IDLE_SPEED);
    }
    if (workIsVisible && lastWorkState) {
      renderProjectArtwork(lastWorkState, motionTime, workVisibility);
    }
    const cursorEase = 1 - Math.pow(1 - .18, delta / REFERENCE_FRAME_MS);
    cursorX += (mouseX - cursorX) * cursorEase;
    cursorY += (mouseY - cursorY) * cursorEase;
    cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0)`;
    if (stirAmount > 0) stirAmount = Math.max(0, stirAmount - delta * .000025);
    updatePortrait();
    animationFrame = requestAnimationFrame(animate);
  }

  function startAnimation() {
    if (!animationFrame && motion && !document.hidden) animationFrame = requestAnimationFrame(animate);
  }

  function setMotion(enabled) {
    motion = enabled;
    root.dataset.motion = motion ? "on" : "off";
    workSection.classList.toggle("is-static", !motion);
    workSection.style.height = motion
      ? `${projects.length * (width <= 760 ? 185 : 205) + (width <= 760 ? 80 : 100)}vh`
      : "auto";
    motionToggle.setAttribute("aria-pressed", String(motion));
    if (!motion) {
      if (animationFrame) cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      sparks.length = 0;
      stirAmount = 0;
      updateScrollEffects();
      paintDust(motionTime);
    } else {
      lastFrameTime = 0;
      updateScrollEffects();
      startAnimation();
    }
  }

  function setTheme(theme) {
    root.dataset.theme = theme;
    accent = readAccent();
    makeSprites();
    refreshProjectArtwork();
    if (!hasProfilePhoto) {
      portraitReveal = new GrainImage(createPortrait());
      portraitDust = createPortraitDust(portraitReveal.source);
    }
    lastPortraitProgress = -1;
    themeToggle.setAttribute(
      "aria-label",
      theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
    );
    try {
      localStorage.setItem("portfolio-theme", theme);
    } catch {
      copyStatus.textContent = "Theme changed for this visit.";
    }
    scheduleScrollUpdate();
    if (motion) startAnimation();
    else paintDust(motionTime);
  }

  function openMenu() {
    menuPanel.inert = false;
    menuPanel.setAttribute("aria-hidden", "false");
    menuPanel.classList.add("is-open");
    menuTrigger.setAttribute("aria-expanded", "true");
    body.classList.add("menu-is-open");
    menuClose.focus();
  }

  function closeMenu(returnFocus = true) {
    menuPanel.classList.remove("is-open");
    menuPanel.setAttribute("aria-hidden", "true");
    menuPanel.inert = true;
    menuTrigger.setAttribute("aria-expanded", "false");
    body.classList.remove("menu-is-open");
    if (returnFocus) menuTrigger.focus();
  }

  function startHeroRoles() {
    if (!motion) return;
    const roles = siteContent.hero.roles;
    if (roles.length < 2) return;
    const lineSpans = heroTitle.querySelectorAll(".line > span");

    heroRoleTimer = window.setInterval(() => {
      if (!motion) {
        clearInterval(heroRoleTimer);
        heroRoleTimer = 0;
        return;
      }
      heroRoleIndex = (heroRoleIndex + 1) % roles.length;
      heroTitle.classList.add("is-leaving");

      window.setTimeout(() => {
        lineSpans[0].textContent = roles[heroRoleIndex].first;
        lineSpans[1].textContent = roles[heroRoleIndex].second;
        heroTitle.classList.remove("is-leaving");
        heroTitle.classList.add("is-entering");

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            heroTitle.classList.remove("is-entering");
          });
        });
      }, 500);
    }, 3600);
  }

  function runLoader() {
    loader.hidden = false;
    body.classList.add("is-ready");
    const openAtTop = () => {
      if (!window.location.hash) {
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      }
    };
    if (!motion) {
      loader.hidden = true;
      openAtTop();
      return;
    }

    const start = performance.now();
    const duration = 620;
    const tick = now => {
      const progress = clamp((now - start) / duration);
      loaderCount.textContent = String(Math.round(progress * 100)).padStart(2, "0");
      if (progress < 1) {
        loaderFrame = requestAnimationFrame(tick);
      } else {
        loaderFrame = 0;
        loader.classList.add("is-done");
        loaderTimeout = window.setTimeout(() => {
          loader.hidden = true;
          openAtTop();
        }, 760);
      }
    };
    loaderFrame = requestAnimationFrame(tick);
  }

  function copyEmail() {
    const value = emailAddress.textContent.trim();
    if (!value || value === "your.email@example.com") {
      copyStatus.textContent = "Add a public email address before copying.";
      return;
    }
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      copyStatus.textContent = `Copy unavailable — select ${value}`;
      return;
    }
    navigator.clipboard.writeText(value).then(() => {
      copyStatus.textContent = "Email copied.";
    }).catch(() => {
      copyStatus.textContent = `Copy unavailable — select ${value}`;
    });
  }

  function initializeMarquee() {
    marqueeClone = marquee.cloneNode(true);
    marqueeClone.removeAttribute("id");
    marqueeClone.setAttribute("aria-hidden", "true");
    marquee.parentElement.append(marqueeClone);
    marqueeLength = marquee.getBoundingClientRect().width;
  }

  function initializeReveals() {
    const revealElements = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      revealElements.forEach(element => element.classList.add("is-visible"));
      return;
    }
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: .12 });
    revealElements.forEach(element => revealObserver.observe(element));
  }

  buildProjectContent();
  makeSprites();
  resizeCanvases();
  initializeMarquee();
  initializeReveals();

  const initialTheme = root.dataset.theme;
  themeToggle.setAttribute(
    "aria-label",
    initialTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"
  );
  motionToggle.setAttribute("aria-pressed", String(motion));
  listen(motionToggle, "click", () => setMotion(!motion));
  listen(themeToggle, "click", () => {
    setTheme(root.dataset.theme === "dark" ? "light" : "dark");
  });
  listen(menuTrigger, "click", openMenu);
  listen(menuClose, "click", () => closeMenu());
  $$(".menu-panel a").forEach(link => {
    listen(link, "click", () => closeMenu());
  });
  listen(document, "keydown", event => {
    if (event.key === "Escape" && menuPanel.classList.contains("is-open")) closeMenu();
  });
  let adminShortcut = "";
  let adminShortcutTime = 0;
  listen(document, "keydown", event => {
    const target = event.target;
    const isEditing = target instanceof HTMLElement && (
      target.isContentEditable ||
      target.matches("input, textarea, select")
    );
    if (isEditing || event.ctrlKey || event.altKey || event.metaKey || event.key.length !== 1) {
      adminShortcut = "";
      return;
    }

    const now = performance.now();
    if (now - adminShortcutTime > 1500) adminShortcut = "";
    adminShortcutTime = now;
    const key = event.key.toLowerCase();
    adminShortcut = key === "a" ? "a" : `${adminShortcut}${key}`.slice(-5);
    if (adminShortcut === "admin") window.location.assign("/admin");
  });

  listen(window, "scroll", () => {
    lastScrollTime = performance.now();
    scheduleScrollUpdate();
  }, { passive: true });
  listen(window, "resize", resizeCanvases, { passive: true });
  listen(document, "visibilitychange", () => {
    if (document.hidden) {
      if (animationFrame) cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      lastFrameTime = 0;
    } else {
      startAnimation();
    }
  });
  listen(window, "pointermove", event => {
    mouseX = event.clientX;
    mouseY = event.clientY;
    cursor.classList.toggle("is-hovering", Boolean(event.target.closest("a, button")));
    const distance = Math.hypot(mouseX - previousPointerX, mouseY - previousPointerY);
    if (motion && distance > 14) {
      spawnSparks(mouseX, mouseY, Math.min(3, Math.ceil(distance / 48)), 1.2);
      previousPointerX = mouseX;
      previousPointerY = mouseY;
    }
  }, { passive: true });
  listen(projectCanvas, "pointermove", event => {
    if (!motion || width <= 760) return;
    const bounds = projectCanvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    projectCanvas.style.setProperty("--tilt-x", `${x * 5}deg`);
    projectCanvas.style.setProperty("--tilt-y", `${-y * 4}deg`);
  }, { passive: true });
  listen(projectCanvas, "pointerleave", () => {
    projectCanvas.style.setProperty("--tilt-x", "0deg");
    projectCanvas.style.setProperty("--tilt-y", "0deg");
  });
  listen(window, "pointerdown", event => {
    if (motion && !event.target.closest("a, button")) {
      spawnSparks(event.clientX, event.clientY, 64, 3.2, true);
    }
  });

  listen(portraitWrap, "pointermove", event => {
    if (!motion) return;
    if (lastStirPoint) {
      const distance = Math.hypot(event.clientX - lastStirPoint.x, event.clientY - lastStirPoint.y);
      stirAmount = clamp(stirAmount + distance / Math.max(portraitWrap.clientWidth, portraitWrap.clientHeight) * .58);
      updatePortrait();
    }
    lastStirPoint = { x: event.clientX, y: event.clientY };
  });
  listen(portraitWrap, "pointerleave", () => { lastStirPoint = null; });

  listen($("#copy-email"), "click", copyEmail);
  listen($("#back-to-top"), "click", () => {
    window.scrollTo({ top: 0, behavior: motion ? "smooth" : "auto" });
    if (motion) {
      for (let i = 0; i < 6; i++) {
        spawnSparks(Math.random() * width, Math.random() * height, 90, 3.4, true);
      }
    }
  });

  if (finePointer) root.classList.add("has-custom-cursor");
  if (!motion) paintDust(motionTime);
  updateScrollEffects();
  runLoader();
  startHeroRoles();
  startAnimation();

  return () => {
    cleanups.forEach(cleanup => cleanup());
    portraitRequest++;
    portraitWrap.classList.remove("is-photo-ready");
    revealObserver?.disconnect();
    marqueeClone?.remove();
    if (animationFrame) cancelAnimationFrame(animationFrame);
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    if (loaderFrame) cancelAnimationFrame(loaderFrame);
    if (loaderTimeout) clearTimeout(loaderTimeout);
    if (heroRoleTimer) clearInterval(heroRoleTimer);
    root.classList.remove("has-custom-cursor");
    body.classList.remove("is-ready", "menu-is-open");
    menuPanel.classList.remove("is-open");
    menuPanel.setAttribute("aria-hidden", "true");
    menuPanel.inert = true;
    menuTrigger.setAttribute("aria-expanded", "false");
    loader.classList.remove("is-done");
    loader.hidden = true;
  };
}
