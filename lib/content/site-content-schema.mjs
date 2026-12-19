import { achievementsData } from "../portfolio/achievements-data.mjs";

export const MAX_CONTENT_IMAGE_DATA_URL_LENGTH = 280 * 1024;
export const MAX_ABOUT_PHOTO_DATA_URL_LENGTH = MAX_CONTENT_IMAGE_DATA_URL_LENGTH;
export const MAX_ACHIEVEMENT_ITEMS = 30;
export const MAX_ACHIEVEMENT_CATEGORIES = 8;
const DEFAULT_ABOUT_PHOTO_POSITION = { x: 50, y: 50 };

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
    photoPosition: DEFAULT_ABOUT_PHOTO_POSITION,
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
  achievements: achievementsData,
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

function safeAboutPhoto(value) {
  const normalized = text(value, MAX_ABOUT_PHOTO_DATA_URL_LENGTH, { optional: true });
  if (normalized === null || normalized === "") return normalized;
  return /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z\d+/]+={0,2}$/.test(normalized)
    ? normalized
    : null;
}

function validatePhotoPosition(value) {
  if (value === undefined) return { ...DEFAULT_ABOUT_PHOTO_POSITION };
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { x, y } = value;
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    x < 0 ||
    x > 100 ||
    y < 0 ||
    y > 100
  ) {
    return null;
  }
  return { x, y };
}

function validateAchievementItem(value, fields) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = {};
  for (const [field, maxLength, optional = false] of fields) {
    const fieldValue = value[field] ?? (optional ? "" : undefined);
    const normalized = field === "href"
      ? safeLink(fieldValue, { optional: true })
      : text(fieldValue, maxLength, { optional });
    if (normalized === null) return null;
    item[field] = normalized;
  }
  return item;
}

function validateAchievementList(value, fields) {
  if (!Array.isArray(value) || value.length > MAX_ACHIEVEMENT_ITEMS) return null;
  const items = value.map(item => validateAchievementItem(item, fields));
  return items.some(item => item === null) ? null : items;
}

function validateAchievements(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { copy } = value;
  if (!copy || typeof copy !== "object" || Array.isArray(copy)) return null;
  if (!Array.isArray(value.heroCategories) || value.heroCategories.length > MAX_ACHIEVEMENT_CATEGORIES) return null;

  const copyLimits = {
    heroLabel: 80,
    heroTitleFirst: 60,
    heroTitleSecond: 60,
    heroDescription: 400,
    heroFootnote: 120,
    heroExplore: 80,
    timelineLabel: 80,
    certificationsLabel: 80,
    awardsLabel: 80,
    academicsLabel: 80,
    credentialLinkLabel: 80,
    featuredAwardLinkLabel: 80,
    awardLinkLabel: 80,
    emptyAwardsMessage: 300,
    academicCategoryLabel: 80,
    leadershipCategoryLabel: 80,
    recognitionFallback: 80,
  };
  const normalizedCopy = {};
  for (const [field, maxLength] of Object.entries(copyLimits)) {
    normalizedCopy[field] = text(copy[field], maxLength);
    if (normalizedCopy[field] === null) return null;
  }

  const heroCategories = value.heroCategories.map(category => text(category, 60));
  if (heroCategories.some(category => category === null)) return null;

  const timeline = validateAchievementList(value.timeline, [
    ["year", 20],
    ["title", 120],
    ["detail", 600],
  ]);
  const certifications = validateAchievementList(value.certifications, [
    ["title", 120],
    ["issuer", 120],
    ["year", 20],
    ["href", 2048, true],
  ]);
  const awards = validateAchievementList(value.awards, [
    ["category", 80, true],
    ["event", 120],
    ["recognition", 100],
    ["year", 20],
    ["title", 120],
    ["detail", 1200],
    ["href", 2048, true],
  ]);
  const academics = validateAchievementList(value.academics, [
    ["title", 120],
    ["organization", 120],
    ["year", 20],
    ["detail", 600],
  ]);
  const leadership = validateAchievementList(value.leadership, [
    ["title", 120],
    ["organization", 120],
    ["year", 20],
    ["detail", 600],
  ]);

  if ([timeline, certifications, awards, academics, leadership].some(items => items === null)) return null;
  return { copy: normalizedCopy, heroCategories, timeline, certifications, awards, academics, leadership };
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
  const aboutPhoto = about.photo === undefined ? "" : safeAboutPhoto(about.photo);
  const aboutPhotoPosition = validatePhotoPosition(about.photoPosition);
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
  const achievements = validateAchievements(
    value.achievements === undefined ? DEFAULT_SITE_CONTENT.achievements : value.achievements,
  );

  if (
    [
      brandName, metaTitle, metaDescription, heroTitleFirst, heroTitleSecond, heroTagline,
      heroScrollLabel, ...heroRoles, introText,
      introLabel, workHeading, workSectionLabel, aboutTitleFirst, aboutTitleSecond, portraitTag,
      portraitCaption, aboutPhoto, aboutPhotoPosition, ...aboutParagraphs, aboutSummary, ...skills, contactTitleFirst, contactTitleSecond,
      email, linkedinUrl, githubUrl, footerTagline, footerButtonText,
    ].some(field => field === null) ||
    achievements === null ||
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
      photoPosition: aboutPhotoPosition,
      paragraphs: aboutParagraphs,
      summary: aboutSummary,
      skills,
    },
    contact: { titleFirst: contactTitleFirst, titleSecond: contactTitleSecond, email, linkedinUrl, githubUrl },
    footer: { tagline: footerTagline, buttonText: footerButtonText },
    achievements,
  };
}
