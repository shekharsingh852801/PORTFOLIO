import { requireAdmin } from "../../../../lib/auth/admin-api.mjs";
import { getDatabase } from "../../../../lib/db/client.mjs";
import { DEFAULT_SITE_CONTENT, validateSiteContent } from "../../../../lib/content/site-content-schema.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authFailure(auth) {
  if (auth.status === 503) console.error("Admin API is not configured:", auth.cause.message);
  return Response.json({ error: auth.message }, { status: auth.status });
}

export async function GET(request) {
  const auth = requireAdmin(request);
  if (!auth.ok) return authFailure(auth);

  if (process.env.NODE_ENV !== "production" && !process.env.DATABASE_URL) {
    return Response.json(
      { content: DEFAULT_SITE_CONTENT, updatedAt: null, localPreview: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const sql = getDatabase();
    const [record] = await sql`SELECT content, updated_at FROM site_content WHERE id = 1`;
    if (!record) {
      return Response.json({ error: "Site content is not initialized. Run the database migration." }, { status: 503 });
    }
    return Response.json(
      { content: record.content, updatedAt: record.updated_at },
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
  if (Number.isFinite(contentLength) && contentLength > 64 * 1024) {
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

  if (process.env.NODE_ENV !== "production" && !process.env.DATABASE_URL) {
    return Response.json(
      { content, updatedAt: new Date().toISOString(), localPreview: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const sql = getDatabase();
    const [record] = await sql`
      UPDATE site_content
      SET content = ${JSON.stringify(content)}::jsonb, updated_at = NOW()
      WHERE id = 1
      RETURNING content, updated_at
    `;
    if (!record) {
      return Response.json({ error: "Site content is not initialized. Run the database migration." }, { status: 503 });
    }
    return Response.json(
      { content: record.content, updatedAt: record.updated_at },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Unable to save site content:", error);
    return Response.json({ error: "Unable to save site content right now." }, { status: 503 });
  }
}
