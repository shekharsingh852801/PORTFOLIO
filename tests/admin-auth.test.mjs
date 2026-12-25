import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";
import {
  createAdminSession,
  verifyAdminPassword,
  verifyAdminSession,
} from "../lib/auth/admin-auth.mjs";
import {
  DEFAULT_SITE_CONTENT,
  MAX_CONTENT_IMAGE_DATA_URL_LENGTH,
  validateSiteContent,
} from "../lib/content/site-content-schema.mjs";

test("admin sessions are signed, expire, and reject tampering", () => {
  const secret = "a".repeat(32);
  const now = 1_800_000_000_000;
  const token = createAdminSession("admin@example.com", secret, now);

  assert.equal(verifyAdminSession(token, secret, now)?.email, "admin@example.com");
  assert.equal(verifyAdminSession(token, "b".repeat(32), now), null);
  assert.equal(verifyAdminSession(`${token}x`, secret, now), null);
  assert.equal(verifyAdminSession(token, secret, now + 9 * 60 * 60 * 1000), null);
});

test("admin password verification uses the configured scrypt hash", async () => {
  const salt = randomBytes(16);
  const hash = scryptSync("a-long-admin-password", salt, 64).toString("hex");
  const encoded = `scrypt$${salt.toString("hex")}$${hash}`;

  assert.equal(await verifyAdminPassword("a-long-admin-password", encoded), true);
  assert.equal(await verifyAdminPassword("wrong-password", encoded), false);
  await assert.rejects(() => verifyAdminPassword("password", "invalid-hash"));
});

test("site content validation accepts defaults and rejects unsafe project links", () => {
  assert.deepEqual(validateSiteContent(DEFAULT_SITE_CONTENT), DEFAULT_SITE_CONTENT);
  const unsafe = structuredClone(DEFAULT_SITE_CONTENT);
  unsafe.work.projects[0].href = "javascript:alert(1)";
  assert.equal(validateSiteContent(unsafe), null);
});

test("achievements content defaults legacy records and validates all editable collections", () => {
  const legacy = structuredClone(DEFAULT_SITE_CONTENT);
  delete legacy.achievements;
  assert.deepEqual(validateSiteContent(legacy).achievements, DEFAULT_SITE_CONTENT.achievements);

  const editable = structuredClone(DEFAULT_SITE_CONTENT);
  editable.achievements.awards.push({
    category: "Hackathon",
    event: "Build Weekend",
    recognition: "First place",
    year: "2026",
    title: "Open Data Explorer",
    detail: "Built a tool to make public datasets easier to explore.",
    href: "https://example.com/project",
  });
  editable.achievements.certifications.push({
    title: "Data analysis",
    issuer: "Example Academy",
    year: "2026",
    href: "",
  });
  editable.achievements.timeline.push({ year: "2026", title: "First milestone", detail: "A useful detail." });
  editable.achievements.academics.push({
    title: "Dean's list",
    organization: "Example University",
    year: "2026",
    detail: "Academic milestone.",
  });
  editable.achievements.leadership.push({
    title: "Club coordinator",
    organization: "Developer Club",
    year: "2026",
    detail: "Community contribution.",
  });

  assert.deepEqual(validateSiteContent(editable).achievements, editable.achievements);
});

test("achievements validation rejects unsafe links, missing copy, and oversized lists", () => {
  const unsafeLink = structuredClone(DEFAULT_SITE_CONTENT);
  unsafeLink.achievements.awards.push({
    category: "Award",
    event: "Event",
    recognition: "Winner",
    year: "2026",
    title: "Achievement",
    detail: "Description",
    href: "javascript:alert(1)",
  });
  assert.equal(validateSiteContent(unsafeLink), null);

  const missingCopy = structuredClone(DEFAULT_SITE_CONTENT);
  delete missingCopy.achievements.copy.heroDescription;
  assert.equal(validateSiteContent(missingCopy), null);

  const tooManyItems = structuredClone(DEFAULT_SITE_CONTENT);
  tooManyItems.achievements.timeline = Array.from({ length: 31 }, () => ({
    year: "2026",
    title: "Milestone",
    detail: "Description",
  }));
  assert.equal(validateSiteContent(tooManyItems), null);
});

test("site content validation accepts compressed project images and rejects unsafe or oversized values", () => {
  const legacy = structuredClone(DEFAULT_SITE_CONTENT);
  delete legacy.work.projects[0].image;
  assert.equal(validateSiteContent(legacy).work.projects[0].image, "");

  const withImage = structuredClone(DEFAULT_SITE_CONTENT);
  withImage.work.projects[0].image = "data:image/webp;base64,AAAA";
  assert.equal(validateSiteContent(withImage).work.projects[0].image, withImage.work.projects[0].image);

  const unsafeImage = structuredClone(DEFAULT_SITE_CONTENT);
  unsafeImage.work.projects[0].image = "data:image/svg+xml;base64,PHN2Zz4=";
  assert.equal(validateSiteContent(unsafeImage), null);

  const unsafePath = structuredClone(DEFAULT_SITE_CONTENT);
  unsafePath.work.projects[0].image = "/\\external.example/image.webp";
  assert.equal(validateSiteContent(unsafePath), null);

  const maxImage = structuredClone(DEFAULT_SITE_CONTENT);
  const prefix = "data:image/webp;base64,";
  maxImage.work.projects[0].image = `${prefix}${"A".repeat(MAX_CONTENT_IMAGE_DATA_URL_LENGTH - prefix.length)}`;
  assert.ok(validateSiteContent(maxImage));

  const oversizedImage = structuredClone(DEFAULT_SITE_CONTENT);
  oversizedImage.work.projects[0].image = `${prefix}${"A".repeat(MAX_CONTENT_IMAGE_DATA_URL_LENGTH - prefix.length + 1)}`;
  assert.equal(validateSiteContent(oversizedImage), null);
});

test("site content validation normalizes legacy and uploaded profile photos", () => {
  const legacy = structuredClone(DEFAULT_SITE_CONTENT);
  delete legacy.about.photo;
  assert.equal(validateSiteContent(legacy).about.photo, "");

  const withPhoto = structuredClone(DEFAULT_SITE_CONTENT);
  withPhoto.about.photo = "data:image/webp;base64,AAAA";
  assert.equal(validateSiteContent(withPhoto).about.photo, withPhoto.about.photo);
});

test("site content validation keeps legacy hero content and normalizes editable headline roles", () => {
  const legacy = structuredClone(DEFAULT_SITE_CONTENT);
  delete legacy.hero.roles;
  delete legacy.hero.scrollLabel;
  legacy.hero.titleFirst = "Analytics";
  legacy.hero.titleSecond = "Builder";

  const normalizedLegacy = validateSiteContent(legacy);
  assert.deepEqual(normalizedLegacy.hero.roles, [
    { first: "Analytics", second: "Builder" },
    ...DEFAULT_SITE_CONTENT.hero.roles.slice(1),
  ]);
  assert.equal(normalizedLegacy.hero.scrollLabel, DEFAULT_SITE_CONTENT.hero.scrollLabel);

  const editable = structuredClone(DEFAULT_SITE_CONTENT);
  editable.hero.roles[0] = { first: "Product", second: "Engineer" };
  editable.hero.roles[1].first = "Research";
  const normalizedEditable = validateSiteContent(editable);
  assert.equal(normalizedEditable.hero.titleFirst, "Product");
  assert.equal(normalizedEditable.hero.titleSecond, "Engineer");
  assert.equal(normalizedEditable.hero.roles[1].first, "Research");
});

test("site content validation rejects invalid rotating hero roles", () => {
  const missingLine = structuredClone(DEFAULT_SITE_CONTENT);
  missingLine.hero.roles[0].first = " ";
  assert.equal(validateSiteContent(missingLine), null);

  const tooManyRoles = structuredClone(DEFAULT_SITE_CONTENT);
  tooManyRoles.hero.roles = Array.from({ length: 11 }, () => ({ first: "One", second: "Two" }));
  assert.equal(validateSiteContent(tooManyRoles), null);
});

test("site content validation supports and bounds About photo framing", () => {
  const legacy = structuredClone(DEFAULT_SITE_CONTENT);
  delete legacy.about.photo;
  delete legacy.about.photoPosition;
  const normalizedLegacy = validateSiteContent(legacy);
  assert.equal(normalizedLegacy.about.photo, "");
  assert.deepEqual(normalizedLegacy.about.photoPosition, { x: 50, y: 50 });

  const withPhoto = structuredClone(DEFAULT_SITE_CONTENT);
  withPhoto.about.photo = "data:image/webp;base64,AAAA";
  withPhoto.about.photoPosition = { x: 24, y: 76 };
  const normalizedPhoto = validateSiteContent(withPhoto);
  assert.equal(normalizedPhoto.about.photo, withPhoto.about.photo);
  assert.deepEqual(normalizedPhoto.about.photoPosition, { x: 24, y: 76 });

  const unsafePhoto = structuredClone(withPhoto);
  unsafePhoto.about.photo = "data:image/svg+xml;base64,PHN2Zz4=";
  assert.equal(validateSiteContent(unsafePhoto), null);

  const outOfBoundsPosition = structuredClone(withPhoto);
  outOfBoundsPosition.about.photoPosition.x = 101;
  assert.equal(validateSiteContent(outOfBoundsPosition), null);
});
