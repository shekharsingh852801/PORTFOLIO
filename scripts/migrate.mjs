import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

nextEnv.loadEnvConfig(process.cwd());

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL must be set before running database migrations.");
}

const schemaPath = new URL("../db/schema.sql", import.meta.url);
const schema = await readFile(fileURLToPath(schemaPath), "utf8");
const statements = schema.split(";").map(statement => statement.trim()).filter(Boolean);
const sql = neon(databaseUrl);

for (const statement of statements) {
  await sql.query(statement);
}

console.log(`Database migration complete (${statements.length} statements).`);