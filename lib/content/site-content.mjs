import { neon } from "@neondatabase/serverless";
import { DEFAULT_SITE_CONTENT, validateSiteContent } from "./site-content-schema.mjs";

export async function getSiteContent() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return DEFAULT_SITE_CONTENT;

  const sql = neon(databaseUrl);
  const [record] = await sql`SELECT content FROM site_content WHERE id = 1`;
  if (!record) {
    throw new Error("Site content has not been initialized. Run npm run db:migrate.");
  }

  const content = validateSiteContent(record.content);
  if (!content) {
    throw new Error("Stored site content is invalid; correct it from the admin panel.");
  }
  return content;
}
