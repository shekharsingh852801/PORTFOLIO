import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_MAX_AGE,
  createAdminSession,
  getAdminConfiguration,
  hashRequestAddress,
  verifyAdminPassword,
} from "../../../../lib/auth/admin-auth.mjs";
import { getDatabase } from "../../../../lib/db/client.mjs";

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

  if (process.env.NODE_ENV !== "production" && !process.env.MONGODB_URI) {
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
    const db = await getDatabase();
    const addressHash = hashRequestAddress(request, configuration.sessionSecret);
    const now = new Date();
    const cutoff = new Date(now.getTime() - LOGIN_WINDOW_MINUTES * 60 * 1000);
    const expiredBefore = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const rateLimit = await db.collection("admin_login_rate_limits").findOneAndUpdate(
      { _id: addressHash },
      [{
        $set: {
          attempts: {
            $cond: [
              { $lte: [{ $ifNull: ["$windowStartedAt", new Date(0)] }, cutoff] },
              1,
              { $add: [{ $ifNull: ["$attempts", 0] }, 1] },
            ],
          },
          windowStartedAt: {
            $cond: [
              { $lte: [{ $ifNull: ["$windowStartedAt", new Date(0)] }, cutoff] },
              now,
              "$windowStartedAt",
            ],
          },
        },
      }],
      { upsert: true, returnDocument: "after" },
    );
    await db.collection("admin_login_rate_limits").deleteMany({
      windowStartedAt: { $lt: expiredBefore },
    });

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
