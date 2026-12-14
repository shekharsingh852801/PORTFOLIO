import { requireAdmin } from "../../../../lib/backend/admin-api.mjs";
import { getDatabase } from "../../../../lib/backend/database.mjs";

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
      { submissions: [], localPreview: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const sql = getDatabase();
    const submissions = await sql`
      SELECT id::text AS id, name, email, message, is_read, created_at
      FROM contact_submissions
      ORDER BY created_at DESC
      LIMIT 100
    `;
    return Response.json({ submissions }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Unable to load contact submissions:", error);
    return Response.json({ error: "Unable to load messages right now." }, { status: 503 });
  }
}

export async function PATCH(request) {
  const auth = requireAdmin(request);
  if (!auth.ok) return authFailure(auth);

  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (typeof payload?.id !== "string" || !/^\d+$/.test(payload.id) || typeof payload.isRead !== "boolean") {
    return Response.json({ error: "A valid message id and read status are required." }, { status: 400 });
  }

  try {
    const sql = getDatabase();
    const [submission] = await sql`
      UPDATE contact_submissions
      SET is_read = ${payload.isRead}
      WHERE id = ${payload.id}
      RETURNING id::text AS id, is_read
    `;
    if (!submission) return Response.json({ error: "Message not found." }, { status: 404 });
    return Response.json({ submission });
  } catch (error) {
    console.error("Unable to update contact submission:", error);
    return Response.json({ error: "Unable to update this message right now." }, { status: 503 });
  }
}

export async function DELETE(request) {
  const auth = requireAdmin(request);
  if (!auth.ok) return authFailure(auth);

  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (typeof payload?.id !== "string" || !/^\d+$/.test(payload.id)) {
    return Response.json({ error: "A valid message id is required." }, { status: 400 });
  }

  try {
    const sql = getDatabase();
    const [submission] = await sql`
      DELETE FROM contact_submissions
      WHERE id = ${payload.id}
      RETURNING id::text AS id
    `;
    if (!submission) return Response.json({ error: "Message not found." }, { status: 404 });
    return Response.json({ message: "Message deleted." });
  } catch (error) {
    console.error("Unable to delete contact submission:", error);
    return Response.json({ error: "Unable to delete this message right now." }, { status: 503 });
  }
}
