import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pool from "../src/config/db.js";

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);
const migrationsDirectory = path.resolve(currentDirectory, "../migrations");

// A fixed PostgreSQL advisory lock prevents two migration runners
// from applying migrations at the same time.
const MIGRATION_LOCK_ID = 2026112901;

async function runMigrations() {
  const client = await pool.connect();
  let lockAcquired = false;

  try {
    await client.query(
      "SELECT pg_advisory_lock($1)",
      [MIGRATION_LOCK_ID]
    );
    lockAcquired = true;

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id BIGSERIAL PRIMARY KEY,
        filename TEXT NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const files = (await fs.readdir(migrationsDirectory))
      .filter((file) => /^\d+_[a-zA-Z0-9_-]+\.sql$/.test(file))
      .sort();

    const appliedResult = await client.query(
      "SELECT filename FROM schema_migrations"
    );

    const appliedFiles = new Set(
      appliedResult.rows.map((row) => row.filename)
    );

    const pendingFiles = files.filter(
      (file) => !appliedFiles.has(file)
    );

    console.log(`Migration files found: ${files.length}`);
    console.log(`Already applied: ${appliedFiles.size}`);
    console.log(`Pending migrations: ${pendingFiles.length}`);

    if (pendingFiles.length === 0) {
      console.log("Database is already up to date.");
      return;
    }

    for (const filename of pendingFiles) {
      const filePath = path.join(migrationsDirectory, filename);
      const sql = await fs.readFile(filePath, "utf8");

      if (!sql.trim()) {
        throw new Error(`Migration file is empty: ${filename}`);
      }

      console.log(`Applying: ${filename}`);

      await client.query("BEGIN");

      try {
        await client.query(sql);

        await client.query(
          "INSERT INTO schema_migrations (filename) VALUES ($1)",
          [filename]
        );

        await client.query("COMMIT");
        console.log(`Completed: ${filename}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw new Error(
          `Migration failed: ${filename}\n${error.message}`
        );
      }
    }

    console.log("All pending migrations completed successfully.");
  } finally {
    if (lockAcquired) {
      try {
        await client.query(
          "SELECT pg_advisory_unlock($1)",
          [MIGRATION_LOCK_ID]
        );
      } catch (error) {
        console.error("Could not release migration lock:", error.message);
      }
    }

    client.release();
    await pool.end();
  }
}

runMigrations().catch((error) => {
  console.error("Migration runner stopped:", error.message);
  process.exitCode = 1;
});
