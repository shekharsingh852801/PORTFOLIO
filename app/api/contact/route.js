import { neon } from "@neondatabase/serverless";
import { Resend } from "resend";
import { validateContactSubmission } from "../../../lib/backend/validation.mjs";

export const runtime = "nodejs";

const RATE_LIMIT = 3;
const RATE_WINDOW_MINUTES = 10;
const MAX_REQUEST_BYTES = 16 * 1024;

function getDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return neon(databaseUrl);
}

async function sendNotification(submission) {
  const { RESEND_API_KEY, CONTACT_FROM_EMAIL, CONTACT_TO_EMAIL } = process.env;
  if (!RESEND_API_KEY || !CONTACT_FROM_EMAIL || !CONTACT_TO_EMAIL) {
    console.warn("Contact notification skipped because Resend is not fully configured.");
    return;
  }

  const resend = new Resend(RESEND_API_KEY);
  try {
    const { error } = await resend.emails.send({
      from: CONTACT_FROM_EMAIL,
      to: CONTACT_TO_EMAIL,
      replyTo: submission.email,
      subject: `Portfolio contact from ${submission.name}`,
      text: `Name: ${submission.name}\nEmail: ${submission.email}\n\n${submission.message}`,
    });

    if (error) {
      console.error("Contact notification failed:", error.message);
    }
  } catch (error) {
    console.error("Contact notification failed:", error);
  }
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

  const submission = validateContactSubmission(payload);
  if (!submission) {
    return Response.json({ error: "Please provide a valid name, email, and message." }, { status: 400 });
  }
  if (submission.website) {
    return Response.json({ error: "Unable to process this submission." }, { status: 400 });
  }

  try {
    const sql = getDatabase();
    const [recentSubmissions] = await sql`
      SELECT COUNT(*)::int AS count
      FROM contact_submissions
      WHERE email = ${submission.email}
        AND created_at >= NOW() - (${RATE_WINDOW_MINUTES} * INTERVAL '1 minute')
    `;

    if (recentSubmissions.count >= RATE_LIMIT) {
      return Response.json(
        { error: "Too many messages. Please try again in a few minutes." },
        { status: 429, headers: { "Retry-After": String(RATE_WINDOW_MINUTES * 60) } },
      );
    }

    await sql`
      INSERT INTO contact_submissions (name, email, message)
      VALUES (${submission.name}, ${submission.email}, ${submission.message})
    `;

    await sendNotification(submission);
    return Response.json({ message: "Your message has been received." }, { status: 201 });
  } catch (error) {
    console.error("Contact submission could not be saved:", error);
    return Response.json({ error: "Unable to save your message right now. Please try again later." }, { status: 500 });
  }
}
