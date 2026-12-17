import { requireAdmin } from "../../../../lib/auth/admin-api.mjs";
import { getDatabase } from "../../../../lib/db/client.mjs";
import { ObjectId } from "mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authFailure(auth) {
  if (auth.status === 503) console.error("Admin API is not configured:", auth.cause.message);
  return Response.json({ error: auth.message }, { status: auth.status });
}

export async function GET(request) {
  const auth = requireAdmin(request);
  if (!auth.ok) return authFailure(auth);

  if (process.env.NODE_ENV !== "production" && !process.env.MONGODB_URI) {
    return Response.json(
      { submissions: [], localPreview: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const db = await getDatabase();
    const records = await db.collection("contact_submissions")
      .find({}, { projection: { name: 1, email: 1, message: 1, isRead: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();
    const submissions = records.map(record => ({
      id: record._id.toString(),
      name: record.name,
      email: record.email,
      message: record.message,
      is_read: record.isRead,
      created_at: record.createdAt.toISOString(),
    }));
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
  if (typeof payload?.id !== "string" || !/^[a-f\d]{24}$/i.test(payload.id) || typeof payload.isRead !== "boolean") {
    return Response.json({ error: "A valid message id and read status are required." }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    const result = await db.collection("contact_submissions").updateOne(
      { _id: new ObjectId(payload.id) },
      { $set: { isRead: payload.isRead } },
    );
    const submission = result.matchedCount
      ? { id: payload.id, is_read: payload.isRead }
      : null;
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
  if (typeof payload?.id !== "string" || !/^[a-f\d]{24}$/i.test(payload.id)) {
    return Response.json({ error: "A valid message id is required." }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    const result = await db.collection("contact_submissions").deleteOne({ _id: new ObjectId(payload.id) });
    if (!result.deletedCount) return Response.json({ error: "Message not found." }, { status: 404 });
    return Response.json({ message: "Message deleted." });
  } catch (error) {
    console.error("Unable to delete contact submission:", error);
    return Response.json({ error: "Unable to delete this message right now." }, { status: 503 });
  }
}
