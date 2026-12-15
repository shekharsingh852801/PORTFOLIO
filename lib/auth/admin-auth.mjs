import { createHmac, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
export const ADMIN_COOKIE_NAME = "portfolio_admin";
export const ADMIN_SESSION_MAX_AGE = 8 * 60 * 60;

export function getAdminConfiguration() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH, ADMIN_SESSION_SECRET } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD_HASH || !ADMIN_SESSION_SECRET) {
    throw new Error("ADMIN_EMAIL, ADMIN_PASSWORD_HASH, and ADMIN_SESSION_SECRET must be configured.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ADMIN_EMAIL.trim())) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }
  if (Buffer.byteLength(ADMIN_SESSION_SECRET) < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 bytes.");
  }

  return {
    email: ADMIN_EMAIL.trim().toLowerCase(),
    passwordHash: ADMIN_PASSWORD_HASH,
    sessionSecret: ADMIN_SESSION_SECRET,
  };
}

export async function verifyAdminPassword(password, encodedHash) {
  if (typeof password !== "string" || password.length > 256) return false;
  const parts = encodedHash.split("$");
  const [algorithm, saltHex, hashHex] = parts;
  if (
    parts.length !== 3 ||
    algorithm !== "scrypt" ||
    !/^[a-f\d]{32}$/i.test(saltHex || "") ||
    !/^[a-f\d]{128}$/i.test(hashHex || "")
  ) {
    throw new Error("ADMIN_PASSWORD_HASH must use the scrypt$salt$hash format.");
  }

  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

export function createAdminSession(email, secret, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({
    email,
    expiresAt: Math.floor(now / 1000) + ADMIN_SESSION_MAX_AGE,
  })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyAdminSession(token, secret, now = Date.now()) {
  if (typeof token !== "string" || typeof secret !== "string") return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;

  const expected = createHmac("sha256", secret).update(payload).digest();
  let actual;
  try {
    actual = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (
      typeof session.email !== "string" ||
      !Number.isInteger(session.expiresAt) ||
      session.expiresAt <= Math.floor(now / 1000)
    ) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function getRequestAdminSession(request, secret) {
  const cookies = request.headers.get("cookie") || "";
  const cookie = cookies.split(";").map(value => value.trim()).find(value => value.startsWith(`${ADMIN_COOKIE_NAME}=`));
  if (!cookie) return null;
  try {
    return verifyAdminSession(decodeURIComponent(cookie.slice(ADMIN_COOKIE_NAME.length + 1)), secret);
  } catch {
    return null;
  }
}

export function hashRequestAddress(request, secret) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const address = forwardedFor?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "unknown";
  return createHmac("sha256", secret).update(address).digest("hex");
}
