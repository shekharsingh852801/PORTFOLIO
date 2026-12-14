"use strict";

export function init() {
  const root = document.documentElement;
  const body = document.body;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const cleanups = [];
  const PATH_SEGMENTS = 256;
  const REFERENCE_FRAME_MS = 1000 / 60;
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
  const projects = [
    {
      title: "Online Learning Engagement Analysis",
      category: "Data · In progress",
      description: "A Streamlit dashboard exploring how students engage with online learning.",
      label: "Engagement"
    },
    {
      title: "Next project",
      category: "Coming soon",
      description: "Details for the next project will be added when it is ready.",
      label: "Coming soon"
    },
    {
      title: "More work soon",
      category: "Coming soon",
      description: "More project details will appear here as new work is ready.",
      label: "More work"
    },
    {
      title: "Playground",
      category: "Experiments",
      description: "Small sketches, experiments, and ideas in progress.",
      label: "Playground"
    }
  ];
  const projectSources = createProjectArtwork();
  let projectReveals;
  let portraitReveal;
  const projectCopyList = $("#project-copy-list");
  const projectTabs = $("#project-tabs");
  const projectCount = $("#project-count");
  const workSection = $("#work");
  const introCopy = $("#intro-copy");
  const introWords = splitIntoWords(introCopy);
  const hero = $("#hero");
  const heroTitle = $("#hero-title");
  const alternateTitle = $("#hero-title-alternate");
  const heroFoot = $(".hero-foot");
  const intro = $("#intro");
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
  let loaderFrame = 0;
  let loaderTimeout = 0;
  let revealObserver;
  let marqueeClone;
  let heroRoleIndex = 0;
  let heroRoleTimer = 0;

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
      this.random = new Float32Array(pixelCount);
      this.color = new Uint8Array(pixelCount * 3);
      this.lastKey = "";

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

    draw(progress) {
      const amount = clamp(progress);
      const key = `${Math.round(amount * 500)}:${accent.join(",")}`;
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
        const edge = amount - this.threshold[i];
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
        const visibleBlend = visible * visible;
        const fleckBlend = fleck * .16;
        const blend = visibleBlend > fleckBlend ? visibleBlend : fleckBlend;
        let red = accent[0] + (this.color[color] - accent[0]) * blend;
        let green = accent[1] + (this.color[color + 1] - accent[1]) * blend;
        let blue = accent[2] + (this.color[color + 2] - accent[2]) * blend;
        if (fleck > visible) {
          red += (255 - red) * fleck * .15;
          green += (255 - green) * fleck * .15;
          blue += (255 - blue) * fleck * .15;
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
  portraitReveal = new GrainImage(createPortrait());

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

  function createProjectArtwork() {
    const art = [
      context => {
        const background = context.createLinearGradient(0, 0, 800, 500);
        background.addColorStop(0, "#192158");
        background.addColorStop(1, "#454ad0");
        context.fillStyle = background;
        context.fillRect(0, 0, 800, 500);
        roundedRect(context, 42, 38, 716, 424, 16, "#f5f5fa");
        roundedRect(context, 58, 56, 120, 386, 10, "#e8eaf3");
        roundedRect(context, 76, 80, 84, 12, 6, "#353f9d");
        for (let i = 0; i < 5; i++) {
          roundedRect(context, 76, 119 + i * 43, 74, 7, 4, "#c8ccdc");
        }
        for (let i = 0; i < 4; i++) {
          roundedRect(context, 198 + i * 132, 60, 118, 62, 9, "#e5e7f2");
          roundedRect(context, 213 + i * 132, 75, 58, 7, 4, "#b8bed3");
          roundedRect(context, 213 + i * 132, 94, 38, 12, 6, "#454ad0");
        }
        roundedRect(context, 198, 139, 360, 279, 10, "#fff");
        roundedRect(context, 573, 139, 165, 279, 10, "#fff");
        context.fillStyle = "#e7e9f2";
        for (let i = 0; i < 5; i++) context.fillRect(215, 164 + i * 47, 326, 1);
        context.fillStyle = "#454ad0";
        for (let i = 0; i < 10; i++) {
          const barHeight = 42 + (i * 31) % 114;
          roundedRect(context, 220 + i * 29, 390 - barHeight, 17, barHeight, 4, "#454ad0");
        }
        context.strokeStyle = "#e15454";
        context.lineWidth = 3;
        context.beginPath();
        for (let i = 0; i < 8; i++) {
          const x = 592 + i * 17;
          const y = 340 - Math.sin(i * .9) * 36 - i * 9;
          if (i === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.stroke();
        roundedRect(context, 592, 176, 120, 8, 4, "#daddE8");
        roundedRect(context, 592, 196, 86, 8, 4, "#daddE8");
      },
      context => {
        const background = context.createLinearGradient(0, 0, 800, 500);
        background.addColorStop(0, "#ded6fa");
        background.addColorStop(1, "#a18bfa");
        context.fillStyle = background;
        context.fillRect(0, 0, 800, 500);
        const phoneColors = ["#fff", "#171620", "#fff"];
        for (let i = 0; i < 3; i++) {
          const x = 126 + i * 205;
          const y = i === 1 ? 54 : 86;
          roundedRect(context, x, y, 174, 350, 24, phoneColors[i]);
          roundedRect(context, x + 13, y + 22, 148, 88, 12, i === 1 ? "#242331" : "#ebe7fa");
          roundedRect(context, x + 15, y + 132, 112, 9, 4, i === 1 ? "#8170dc" : "#b7a9ef");
          roundedRect(context, x + 15, y + 154, 138, 7, 4, "#ded9ef");
          roundedRect(context, x + 15, y + 174, 124, 7, 4, "#ded9ef");
          roundedRect(context, x + 15, y + 218, 144, 58, 9, i === 1 ? "#343142" : "#f1eff8");
          roundedRect(context, x + 15, y + 294, 144, 34, 17, "#7656eb");
        }
        context.fillStyle = "rgba(255,255,255,.55)";
        context.beginPath();
        context.arc(405, 247, 126, 0, Math.PI * 2);
        context.fill();
        roundedRect(context, 360, 236, 92, 12, 6, "#7656eb");
      },
      context => {
        context.fillStyle = "#18382e";
        context.fillRect(0, 0, 800, 500);
        const colors = ["#f0e8d8", "#e8d36e", "#42846c", "#c95d43", "#9dba8c"];
        for (let i = 0; i < 12; i++) {
          const x = 78 + (i % 4) * 207;
          const y = 83 + Math.floor(i / 4) * 150;
          const radius = 37 + (i * 13) % 25;
          context.fillStyle = colors[i % colors.length];
          context.beginPath();
          context.arc(x, y, radius, 0, Math.PI * 2);
          context.fill();
          context.fillStyle = "#18382e";
          context.beginPath();
          context.arc(x, y, radius * .36, 0, Math.PI * 2);
          context.fill();
        }
        roundedRect(context, 555, 325, 182, 91, 12, "#f0e8d8");
        context.fillStyle = "#3e745a";
        context.font = "300 38px Inter, sans-serif";
        context.fillText("DATA", 581, 383);
      },
      context => {
        context.fillStyle = "#f0e9df";
        context.fillRect(0, 0, 800, 500);
        const colors = ["#ed503a", "#f0aa3e", "#3157d4", "#eaa3bc", "#171717"];
        for (let row = 0; row < 5; row++) {
          for (let column = 0; column < 8; column++) {
            const x = column * 100;
            const y = row * 100;
            const kind = (column * 3 + row * 5) % 4;
            context.fillStyle = colors[(column + row * 2) % colors.length];
            context.beginPath();
            if (kind === 0) context.arc(x + 50, y + 50, 39, 0, Math.PI * 2);
            else if (kind === 1) context.arc(x, y, 100, 0, Math.PI / 2);
            else if (kind === 2) context.arc(x + 50, y + 50, 45, Math.PI, Math.PI * 2);
            else context.rect(x + 12, y + 12, 76, 76);
            context.fill();
            context.fillStyle = colors[(column + row * 2 + 2) % colors.length];
            context.beginPath();
            context.arc(x + 50, y + 50, 13, 0, Math.PI * 2);
            context.fill();
          }
        }
      }
    ];

    return art.map(draw => {
      const canvas = makeCanvas(900, 560);
      const context = canvas.getContext("2d");
      context.scale(900 / 800, 560 / 500);
      draw(context);
      return canvas;
    });
  }

  function createPortrait() {
    return makeCanvas(480, 600, (context, canvasWidth, canvasHeight) => {
      const background = context.createLinearGradient(0, 0, canvasWidth, canvasHeight);
      background.addColorStop(0, "#1c3028");
      background.addColorStop(.56, "#111b17");
      background.addColorStop(1, "#0b100e");
      context.fillStyle = background;
      context.fillRect(0, 0, canvasWidth, canvasHeight);

      context.strokeStyle = "rgba(226,197,135,.075)";
      context.lineWidth = .7;
      for (let x = 32; x < canvasWidth; x += 32) {
        context.beginPath();
        context.moveTo(x, 20);
        context.lineTo(x, canvasHeight - 20);
        context.stroke();
      }
      for (let y = 28; y < canvasHeight; y += 32) {
        context.beginPath();
        context.moveTo(20, y);
        context.lineTo(canvasWidth - 20, y);
        context.stroke();
      }

      const glow = context.createRadialGradient(240, 276, 12, 240, 276, 220);
      glow.addColorStop(0, "rgba(205,170,104,.19)");
      glow.addColorStop(1, "rgba(205,170,104,0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, canvasWidth, canvasHeight);

      context.strokeStyle = "rgba(226,197,135,.32)";
      context.lineWidth = 1.2;
      context.beginPath();
      context.arc(240, 278, 188, -.95, .95);
      context.stroke();
      context.strokeStyle = "rgba(151,187,154,.25)";
      context.beginPath();
      context.arc(240, 278, 188, Math.PI - .95, Math.PI + .95);
      context.stroke();

      const medallion = context.createRadialGradient(205, 218, 16, 240, 278, 158);
      medallion.addColorStop(0, "#32463a");
      medallion.addColorStop(1, "#15221b");
      context.fillStyle = medallion;
      context.beginPath();
      context.arc(240, 278, 137, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "rgba(226,197,135,.55)";
      context.lineWidth = 1.5;
      context.stroke();

      context.fillStyle = "#eee7d7";
      context.font = "500 108px 'Inter Tight', sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText("SS", 240, 267);
      context.fillStyle = "#d6c18f";
      context.font = "500 15px 'DM Mono', monospace";
      context.fillText("SHEKHAR SINGH", 240, 346);
      context.fillStyle = "rgba(238,231,215,.64)";
      context.font = "400 10px 'DM Mono', monospace";
      context.fillText("DEVELOPER  /  DATA", 240, 371);

      roundedRect(context, 34, 76, 116, 94, 12, "rgba(16,25,20,.92)");
      context.strokeStyle = "rgba(226,197,135,.42)";
      context.lineWidth = 1;
      context.strokeRect(34.5, 76.5, 115, 93);
      context.fillStyle = "#d6c18f";
      context.font = "500 28px 'DM Mono', monospace";
      context.fillText("</>", 92, 113);
      context.fillStyle = "rgba(238,231,215,.64)";
      context.font = "400 9px 'DM Mono', monospace";
      context.fillText("BUILD / SHIP", 92, 146);

      roundedRect(context, 330, 426, 116, 104, 12, "rgba(16,25,20,.94)");
      context.strokeStyle = "rgba(151,187,154,.44)";
      context.strokeRect(330.5, 426.5, 115, 103);
      context.strokeStyle = "#d6c18f";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(350, 492);
      context.lineTo(350, 474);
      context.lineTo(364, 474);
      context.lineTo(364, 492);
      context.moveTo(375, 492);
      context.lineTo(375, 460);
      context.lineTo(389, 460);
      context.lineTo(389, 492);
      context.moveTo(400, 492);
      context.lineTo(400, 446);
      context.lineTo(414, 446);
      context.lineTo(414, 492);
      context.stroke();
      context.fillStyle = "rgba(238,231,215,.64)";
      context.font = "400 9px 'DM Mono', monospace";
      context.fillText("DATA / INSIGHT", 388, 513);

      context.fillStyle = "#d6c18f";
      for (const [x, y] of [[404, 105], [73, 445], [271, 478]]) {
        context.beginPath();
        context.arc(x, y, 2.5, 0, Math.PI * 2);
        context.fill();
      }

      context.strokeStyle = "rgba(226,197,135,.35)";
      context.strokeRect(18.5, 18.5, canvasWidth - 37, canvasHeight - 37);
    });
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
      const heading = document.createElement("h3");
      heading.className = "display";
      heading.textContent = project.title;
      const category = document.createElement("span");
      category.className = "eyebrow muted";
      category.textContent = project.category;
      const description = document.createElement("p");
      description.textContent = project.description;
      const link = document.createElement("a");
      link.className = "project-link eyebrow";
      link.href = "#contact";
      link.textContent = "Ask about this project +";
      article.append(heading, category, description, link);
      copyFragment.append(article);

      const tab = document.createElement("button");
      tab.className = "project-tab";
      tab.type = "button";
      tab.setAttribute("aria-label", `Go to project ${index + 1}: ${project.label}`);
      const number = document.createElement("span");
      number.className = "project-tab__number";
      number.textContent = `${String(index + 1).padStart(2, "0")} `;
      const label = document.createElement("span");
      label.textContent = project.label;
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
    workSection.style.height = `${projects.length * (width <= 760 ? 185 : 205) + (width <= 760 ? 80 : 100)}vh`;
    buildAmbientField();
    sparks.length = 0;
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
    const visible = clamp((height - rect.top) / (height + rect.height));
    const amount = motion ? visible * (.72 + .28 * stirAmount) : (visible > .12 ? 1 : 0);
    if (Math.abs(amount - lastPortraitProgress) < .004) return;
    lastPortraitProgress = amount;
    portraitContext.clearRect(0, 0, portraitCanvas.width, portraitCanvas.height);
    portraitContext.drawImage(portraitReveal.draw(amount), 0, 0);
  }

  function projectWeights(progress) {
    const position = clamp(progress) * projects.length;
    const index = Math.min(projects.length - 1, Math.floor(position));
    const local = Math.min(1, position - index);
    const weights = new Array(projects.length).fill(0);

    if (index === 0 && local < .18) {
      weights[0] = smoothstep(0, .18, local);
    } else {
      weights[index] = 1;
    }

    if (index < projects.length - 1 && local > .82) {
      const transition = smoothstep(.82, 1, local);
      weights[index] = 1 - transition;
      weights[index + 1] = transition;
    }

    return { index, local, weights };
  }

  function renderProjectArtwork(state) {
    projectContext.clearRect(0, 0, projectCanvas.width, projectCanvas.height);
    if (!motion) {
      projectContext.drawImage(projectReveals[state.index].draw(1), 0, 0);
      return;
    }

    const active = state.weights
      .map((weight, index) => ({ weight, index }))
      .filter(item => item.weight > .001);

    if (active.length === 2 && state.index < projects.length - 1) {
      const transition = active.find(item => item.index === state.index + 1).weight;
      const outgoing = projectReveals[state.index].draw(1 - transition);
      const incoming = projectReveals[state.index + 1].draw(transition);
      projectContext.drawImage(outgoing, 0, 0);
      projectContext.drawImage(incoming, 0, 0);
      return;
    }

    const selected = active[0];
    if (!selected) return;
    let reveal = selected.weight;
    if (selected.index === 0 && state.local < .18) reveal = smoothstep(0, .18, state.local);
    projectContext.drawImage(projectReveals[selected.index].draw(reveal), 0, 0);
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
        ? (state.weights[index] || 0)
        : (index === dominantIndex ? 1 : 0);
      card.style.opacity = opacity;
      card.style.filter = motion ? `blur(${(1 - opacity) * 12}px)` : "none";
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
    });

    tabs.forEach((tab, index) => {
      tab.classList.toggle("is-active", index === dominantIndex);
      tab.setAttribute("aria-current", index === dominantIndex ? "true" : "false");
      tab.style.setProperty("--fill", !motion
        ? (index <= dominantIndex ? 1 : 0)
        : index < dominantIndex ? 1 : index === state.index ? state.local : 0);
    });
  }

  function updateScrollEffects() {
    const y = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - height);
    const isScrolled = y > height * .5;
    body.classList.toggle("is-scrolled", isScrolled);
    siteHeader.inert = isScrolled;
    root.style.setProperty("--scroll-y", `${(y / maxScroll) * Math.max(0, height - 46)}px`);

    const heroProgress = scrollProgressFor(hero);
    const firstOpacity = motion ? 1 - smoothstep(.25, .44, heroProgress) : (heroProgress < .48 ? 1 : 0);
    heroTitle.style.opacity = firstOpacity;
    heroTitle.style.filter = motion ? `blur(${(1 - firstOpacity) * 18}px)` : "none";
    heroTitle.style.transform = motion ? `translateY(${-(1 - firstOpacity) * 36}px)` : "none";
    alternateTitle.style.opacity = 0;
    heroFoot.style.opacity = motion ? 1 - smoothstep(0, .14, heroProgress) : 1;

    const introProgress = scrollProgressFor(intro);
    const wordPosition = clamp((introProgress - .06) / .68) * introWords.length;
    introWords.forEach((word, index) => {
      const reveal = motion ? .16 + .84 * clamp(wordPosition - index) : 1;
      word.style.opacity = reveal;
      word.style.filter = motion ? `blur(${(1 - reveal) * 1.5}px)` : "none";
      word.style.transform = motion ? `translateY(${(1 - reveal) * 3}px)` : "none";
    });

    const workState = projectWeights(scrollProgressFor(workSection));
    updateProjectCopy(workState);
    renderProjectArtwork(workState);
    updatePortrait();

    if (!marqueeLength) marqueeLength = marquee.getBoundingClientRect().width;
    if (motion && marqueeLength) {
      marquee.style.transform = `translateX(-${(y * .38) % marqueeLength}px)`;
    } else {
      marquee.style.transform = "translateX(0)";
    }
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
    const cursorEase = 1 - Math.pow(1 - .18, delta / REFERENCE_FRAME_MS);
    cursorX += (mouseX - cursorX) * cursorEase;
    cursorY += (mouseY - cursorY) * cursorEase;
    cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0)`;
    if (stirAmount > 0) {
      stirAmount = Math.max(0, stirAmount - delta * .000025);
      updatePortrait();
    }
    animationFrame = requestAnimationFrame(animate);
  }

  function startAnimation() {
    if (!animationFrame && motion && !document.hidden) animationFrame = requestAnimationFrame(animate);
  }

  function setMotion(enabled) {
    motion = enabled;
    root.dataset.motion = motion ? "on" : "off";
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
    projectReveals.forEach(image => image.reset());
    portraitReveal.reset();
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
    const roles = [
      ["Data", "Developer"],
      ["Python", "Builder"],
      ["B.Tech", "Student"]
    ];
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
        lineSpans[0].textContent = roles[heroRoleIndex][0];
        lineSpans[1].textContent = roles[heroRoleIndex][1];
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
    if (!motion) {
      loader.hidden = true;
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
        loaderTimeout = window.setTimeout(() => { loader.hidden = true; }, 760);
      }
    };
    loaderFrame = requestAnimationFrame(tick);
  }

  function copyEmail() {
    const value = emailAddress.textContent.trim();
    if (value === "your.email@example.com") {
      copyStatus.textContent = "Replace the sample email before copying.";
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

  listen(window, "scroll", scheduleScrollUpdate, { passive: true });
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
