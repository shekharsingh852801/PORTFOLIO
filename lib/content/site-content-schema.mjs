export const MAX_CONTENT_IMAGE_DATA_URL_LENGTH = 280 * 1024;

export const DEFAULT_SITE_CONTENT = {
  brandName: "Shekhar Singh",
  metaTitle: "Shekhar Singh — Developer & Builder",
  metaDescription: "Shekhar Singh — B.Tech student, developer, and builder.",
  hero: {
    titleFirst: "Data",
    titleSecond: "Developer",
    tagline: "B.Tech Student · Developer · Builder\nOpen to internships",
    scrollLabel: "Scroll to explore",
    roles: [
      { first: "Data", second: "Developer" },
      { first: "Python", second: "Builder" },
      { first: "B.Tech", second: "Student" },
    ],
  },
  intro: {
    text: "I build data and web projects while studying B.Tech. I like turning messy data into something people can actually use. Right now I’m looking for internships where I can keep learning by shipping.",
    label: "01 — A little about what I do",
  },
  work: {
    heading: "Selected work",
    sectionLabel: "02 — Selected projects",
    projects: [
      {
        title: "Online Learning Engagement Analysis",
        meta: "B.Tech Project",
        desc: "A **Streamlit dashboard** exploring how students engage with online learning.",
        href: "#contact",
        image: "",
      },
      {
        title: "Portfolio Analytics",
        meta: "Data Visualization · Placeholder",
        desc: "A placeholder for a future project and its key outcome.",
        href: "#contact",
        image: "",
      },
      {
        title: "Python Automation Toolkit",
        meta: "Python · Placeholder",
        desc: "A placeholder for a useful tool built to simplify a repetitive task.",
        href: "#contact",
        image: "",
      },
      {
        title: "Data Storytelling",
        meta: "Exploration · Placeholder",
        desc: "A placeholder for a clear, human-friendly story told with data.",
        href: "#contact",
        image: "",
      },
      {
        title: "Creative Coding",
        meta: "Experiments · Placeholder",
        desc: "A placeholder for visual experiments and ideas in progress.",
        href: "#contact",
        image: "",
      },
    ],
  },
  about: {
    titleFirst: "Hi, I’m",
    titleSecond: "Shekhar.",
    portraitTag: "Data · Developer",
    portraitCaption: "Move through the illustration. Let it develop.",
    photo: "",
    paragraphs: [
      "I’m currently doing my B.Tech and spending most of my time building projects that teach me something new.",
      "I’m interested in data analysis and building clear, useful dashboards with Python and Streamlit.",
    ],
    summary: "Studying B.Tech · Python · Streamlit · Data analysis · Open to internships",
    skills: ["Python", "Streamlit", "Data analysis", "Dashboards"],
  },
  contact: {
    titleFirst: "Let’s",
    titleSecond: "Connect!",
    email: "your.email@example.com",
    linkedinUrl: "",
    githubUrl: "",
  },
  footer: {
    tagline: "B.Tech student · Developer",
    buttonText: "One more stir before you go?",
  },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INVALID_CONTROL_CHARACTERS = /[\u0000-\u0008\u000b-\u001f\u007f]/;

function text(value, maxLength, { optional = false, multiline = false } = {}) {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  if ((!optional && normalized.length === 0) || normalized.length > maxLength) return null;
  const controlCharacters = multiline
    ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/
    : INVALID_CONTROL_CHARACTERS;
  return controlCharacters.test(normalized) ? null : normalized;
}

function safeLink(value, { optional = false, httpsOnly = false } = {}) {
  const normalized = text(value, 2048, { optional });
  if (normalized === null || normalized === "") return normalized;
  if (normalized.startsWith("#")) return normalized;
  if (normalized.startsWith("/") && !normalized.startsWith("//")) return normalized;

  try {
    const url = new URL(normalized);
    if (
      (httpsOnly ? url.protocol !== "https:" : !["http:", "https:"].includes(url.protocol)) ||
      url.username ||
      url.password
    ) {
      return null;
    }
    return normalized;
  } catch {
    return null;
  }
}

function safeImage(value) {
  const normalized = text(value, MAX_CONTENT_IMAGE_DATA_URL_LENGTH, { optional: true });
  if (normalized === null || normalized === "") return normalized;
  if (normalized.startsWith("/") && !normalized.startsWith("//") && !normalized.includes("\\")) return normalized;
  return /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z\d+/]+={0,2}$/.test(normalized)
    ? normalized
    : null;
}

export function validateSiteContent(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { hero, intro, work, about, contact, footer } = value;
  if (!hero || !intro || !work || !about || !contact || !footer) return null;
  if (!Array.isArray(work.projects) || work.projects.length < 1 || work.projects.length > 10) return null;
  if (!Array.isArray(about.paragraphs) || about.paragraphs.length !== 2) return null;
  if (!Array.isArray(about.skills) || about.skills.length > 12) return null;

  const brandName = text(value.brandName, 80);
  const metaTitle = text(value.metaTitle, 120);
  const metaDescription = text(value.metaDescription, 240);
  const heroTitleFirst = text(hero.titleFirst, 40);
  const heroTitleSecond = text(hero.titleSecond, 40);
  const heroTagline = text(hero.tagline, 180, { multiline: true });
  const heroScrollLabel = text(hero.scrollLabel ?? DEFAULT_SITE_CONTENT.hero.scrollLabel, 80);
  const heroRolesInput = hero.roles === undefined
    ? [
      { first: hero.titleFirst, second: hero.titleSecond },
      ...DEFAULT_SITE_CONTENT.hero.roles.slice(1),
    ]
    : hero.roles;
  if (!Array.isArray(heroRolesInput) || heroRolesInput.length < 1 || heroRolesInput.length > 10) return null;
  const heroRoles = heroRolesInput.map(role => {
    if (!role || typeof role !== "object" || Array.isArray(role)) return null;
    const first = text(role.first, 40);
    const second = text(role.second, 40);
    return first && second ? { first, second } : null;
  });
  const introText = text(intro.text, 1200, { multiline: true });
  const introLabel = text(intro.label, 80);
  const workHeading = text(work.heading, 60);
  const workSectionLabel = text(work.sectionLabel, 80);
  const aboutTitleFirst = text(about.titleFirst, 50);
  const aboutTitleSecond = text(about.titleSecond, 50);
  const portraitTag = text(about.portraitTag, 80);
  const portraitCaption = text(about.portraitCaption, 140);
  const aboutPhoto = about.photo === undefined ? "" : safeImage(about.photo);
  const aboutParagraphs = about.paragraphs.map(paragraph => text(paragraph, 1200, { multiline: true }));
  const aboutSummary = text(about.summary, 240, { multiline: true });
  const skills = about.skills.map(skill => text(skill, 40));
  const contactTitleFirst = text(contact.titleFirst, 50);
  const contactTitleSecond = text(contact.titleSecond, 50);
  const email = text(contact.email, 254, { optional: true });
  const linkedinUrl = safeLink(contact.linkedinUrl, { optional: true, httpsOnly: true });
  const githubUrl = safeLink(contact.githubUrl, { optional: true, httpsOnly: true });
  const footerTagline = text(footer.tagline, 100);
  const footerButtonText = text(footer.buttonText, 100);

  if (
    [
      brandName, metaTitle, metaDescription, heroTitleFirst, heroTitleSecond, heroTagline,
      heroScrollLabel, ...heroRoles, introText,
      introLabel, workHeading, workSectionLabel, aboutTitleFirst, aboutTitleSecond, portraitTag,
      portraitCaption, ...aboutParagraphs, aboutSummary, ...skills, contactTitleFirst, contactTitleSecond,
      aboutPhoto, email, linkedinUrl, githubUrl, footerTagline, footerButtonText,
    ].some(field => field === null) ||
    (email && !EMAIL_PATTERN.test(email)) ||
    skills.length < 1
  ) {
    return null;
  }

  const projects = work.projects.map(project => {
    if (!project || typeof project !== "object" || Array.isArray(project)) return null;
    const title = text(project.title, 100);
    const meta = text(project.meta, 120);
    const desc = text(project.desc, 1200, { multiline: true });
    const href = safeLink(project.href);
    const image = project.image === undefined ? "" : safeImage(project.image);
    return title && meta && desc && href && image !== null ? { title, meta, desc, href, image } : null;
  });

  if (projects.some(project => project === null)) return null;

  return {
    brandName,
    metaTitle,
    metaDescription,
    hero: {
      titleFirst: heroRoles[0].first,
      titleSecond: heroRoles[0].second,
      tagline: heroTagline,
      scrollLabel: heroScrollLabel,
      roles: heroRoles,
    },
    intro: { text: introText, label: introLabel },
    work: { heading: workHeading, sectionLabel: workSectionLabel, projects },
    about: {
      titleFirst: aboutTitleFirst,
      titleSecond: aboutTitleSecond,
      portraitTag,
      portraitCaption,
      photo: aboutPhoto,
      paragraphs: aboutParagraphs,
      summary: aboutSummary,
      skills,
    },
    contact: { titleFirst: contactTitleFirst, titleSecond: contactTitleSecond, email, linkedinUrl, githubUrl },
    footer: { tagline: footerTagline, buttonText: footerButtonText },
  };
}
