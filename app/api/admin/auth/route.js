import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
  createAdminSession,
  getAdminConfiguration,
  hashRequestAddress,
  verifyAdminPassword,
} from "../../../../lib/backend/admin-auth.mjs";
import { getDatabase } from "../../../../lib/backend/database.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LOGIN_ATTEMPT_LIMIT = 5;
const LOGIN_WINDOW_MINUTES = 15;
const MAX_REQUEST_BYTES = 4096;

function cookieOptions(maxAge) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

export async function POST(request) {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Request body is too large." }, { status: 413 });
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (
    !payload ||
    typeof payload.email !== "string" ||
    typeof payload.password !== "string" ||
    payload.email.length > 254 ||
    payload.password.length > 256
  ) {
    return Response.json({ error: "Enter a valid email and password." }, { status: 400 });
  }

  let configuration;
  try {
    configuration = getAdminConfiguration();
  } catch (error) {
    console.error("Admin login is not configured:", error.message);
    return Response.json({ error: "Admin login is not configured on the server." }, { status: 503 });
  }

  if (process.env.NODE_ENV !== "production" && !process.env.DATABASE_URL) {
    const passwordMatches = await verifyAdminPassword(payload.password, configuration.passwordHash);
    const emailMatches = payload.email.trim().toLowerCase() === configuration.email;
    if (!passwordMatches || !emailMatches) {
      return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    const token = createAdminSession(configuration.email, configuration.sessionSecret);
    const secure = "";
    return Response.json(
      { message: "Login successful.", localPreview: true },
      {
        status: 200,
        headers: {
          "Set-Cookie": `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${ADMIN_SESSION_MAX_AGE}${secure}`,
          "Cache-Control": "no-store",
        },
      },
    );
  }

  try {
    const sql = getDatabase();
    const addressHash = hashRequestAddress(request, configuration.sessionSecret);
    await sql`DELETE FROM admin_login_rate_limits WHERE window_started_at < NOW() - INTERVAL '1 day'`;
    const [rateLimit] = await sql`
      INSERT INTO admin_login_rate_limits (address_hash, attempts, window_started_at)
      VALUES (${addressHash}, 1, NOW())
      ON CONFLICT (address_hash) DO UPDATE SET
        attempts = CASE
          WHEN admin_login_rate_limits.window_started_at <= NOW() - (${LOGIN_WINDOW_MINUTES} * INTERVAL '1 minute') THEN 1
          ELSE admin_login_rate_limits.attempts + 1
        END,
        window_started_at = CASE
          WHEN admin_login_rate_limits.window_started_at <= NOW() - (${LOGIN_WINDOW_MINUTES} * INTERVAL '1 minute') THEN NOW()
          ELSE admin_login_rate_limits.window_started_at
        END
      RETURNING attempts, window_started_at
    `;

    if (rateLimit.attempts > LOGIN_ATTEMPT_LIMIT) {
      return Response.json(
        { error: "Too many login attempts. Please try again in 15 minutes." },
        { status: 429, headers: { "Retry-After": String(LOGIN_WINDOW_MINUTES * 60) } },
      );
    }

    const passwordMatches = await verifyAdminPassword(payload.password, configuration.passwordHash);
    const emailMatches = payload.email.trim().toLowerCase() === configuration.email;
    if (!passwordMatches || !emailMatches) {
      return Response.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    const token = createAdminSession(configuration.email, configuration.sessionSecret);
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    return Response.json(
      { message: "Login successful." },
      {
        status: 200,
        headers: {
          "Set-Cookie": `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${ADMIN_SESSION_MAX_AGE}${secure}`,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Admin login failed:", error);
    return Response.json({ error: "Unable to sign in right now. Please try again later." }, { status: 503 });
  }
}

export async function DELETE() {
  return Response.json(
    { message: "Logged out." },
    { headers: { "Set-Cookie": cookieOptions(0), "Cache-Control": "no-store" } },
  );
}
