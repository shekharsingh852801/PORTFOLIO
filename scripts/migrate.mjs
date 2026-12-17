import nextEnv from "@next/env";
import { MongoClient } from "mongodb";
import { DEFAULT_SITE_CONTENT } from "../lib/content/site-content-schema.mjs";

nextEnv.loadEnvConfig(process.cwd());

const databaseUrl = process.env.MONGODB_URI;

if (!databaseUrl) {
  throw new Error("MONGODB_URI must be set before running database migrations.");
}

const client = new MongoClient(databaseUrl);

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB_NAME || "portfolio");

  await Promise.all([
    db.collection("contact_submissions").createIndex({ email: 1, createdAt: -1 }),
    db.collection("admin_login_rate_limits").createIndex(
      { windowStartedAt: 1 },
      { expireAfterSeconds: 86400 },
    ),
  ]);
  await db.collection("site_content").updateOne(
    { _id: "main" },
    { $setOnInsert: { content: DEFAULT_SITE_CONTENT, updatedAt: new Date() } },
    { upsert: true },
  );

  console.log("MongoDB migration complete.");
} finally {
  await client.close();
}
