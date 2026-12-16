import { getDatabase } from "../db/client.mjs";
import { DEFAULT_SITE_CONTENT, validateSiteContent } from "./site-content-schema.mjs";

export async function getSiteContent() {
  if (!process.env.MONGODB_URI) return DEFAULT_SITE_CONTENT;

  const db = await getDatabase();
  const record = await db.collection("site_content").findOne({ _id: "main" });
  if (!record) {
    throw new Error("Site content has not been initialized. Run npm run db:migrate.");
  }

  const content = validateSiteContent(record.content);
  if (!content) {
    throw new Error("Stored site content is invalid; correct it from the admin panel.");
  }
  return content;
}
