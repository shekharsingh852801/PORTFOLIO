import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";
import {
  createAdminSession,
  verifyAdminPassword,
  verifyAdminSession,
} from "../lib/auth/admin-auth.mjs";
import { DEFAULT_SITE_CONTENT, validateSiteContent } from "../lib/content/site-content-schema.mjs";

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

  const oversizedImage = structuredClone(DEFAULT_SITE_CONTENT);
  oversizedImage.work.projects[0].image = `data:image/webp;base64,${"A".repeat(280 * 1024)}`;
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
