import { requireAdmin } from "../../../../lib/auth/admin-api.mjs";
import { getDatabase } from "../../../../lib/db/client.mjs";
import { DEFAULT_SITE_CONTENT, validateSiteContent } from "../../../../lib/content/site-content-schema.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_CONTENT_REQUEST_BYTES = 15 * 1024 * 1024;

function authFailure(auth) {
  if (auth.status === 503) console.error("Admin API is not configured:", auth.cause.message);
  return Response.json({ error: auth.message }, { status: auth.status });
}

export async function GET(request) {
  const auth = requireAdmin(request);
  if (!auth.ok) return authFailure(auth);

  if (process.env.NODE_ENV !== "production" && !process.env.MONGODB_URI) {
    return Response.json(
      { content: DEFAULT_SITE_CONTENT, updatedAt: null, localPreview: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const db = await getDatabase();
    const record = await db.collection("site_content").findOne({ _id: "main" });
    if (!record) {
      return Response.json({ error: "Site content is not initialized. Run the database migration." }, { status: 503 });
    }
    const content = validateSiteContent(record.content);
    if (!content) {
      return Response.json({ error: "Stored site content is invalid; correct it from the admin panel." }, { status: 503 });
    }
    return Response.json(
      { content, updatedAt: record.updatedAt.toISOString() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Unable to load site content:", error);
    return Response.json({ error: "Unable to load site content right now." }, { status: 503 });
  }
}

export async function PUT(request) {
  const auth = requireAdmin(request);
  if (!auth.ok) return authFailure(auth);

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_CONTENT_REQUEST_BYTES) {
    return Response.json({ error: "Request body is too large." }, { status: 413 });
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const content = validateSiteContent(payload);
  if (!content) {
    return Response.json({ error: "Some content fields are invalid. Review the limits and links." }, { status: 400 });
  }

  if (process.env.NODE_ENV !== "production" && !process.env.MONGODB_URI) {
    return Response.json(
      { content, updatedAt: new Date().toISOString(), localPreview: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const db = await getDatabase();
    const updatedAt = new Date();
    const result = await db.collection("site_content").updateOne(
      { _id: "main" },
      { $set: { content, updatedAt } },
    );
    if (!result.matchedCount) {
      return Response.json({ error: "Site content is not initialized. Run the database migration." }, { status: 503 });
    }
    return Response.json(
      { content, updatedAt: updatedAt.toISOString() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Unable to save site content:", error);
    return Response.json({ error: "Unable to save site content right now." }, { status: 503 });
  }
}
