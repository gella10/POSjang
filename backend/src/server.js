
import "dotenv/config";
import app from "./app.js";
import pool from "./config/db.js";

const PORT = process.env.PORT || 5000;

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is missing in .env");
  process.exit(1);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters long");
  process.exit(1);
}

// Temporary production database diagnostic
const checkDatabase = async () => {
  try {
    const db = await pool.query(`
      SELECT
        current_database() AS database,
        current_schema() AS schema,
        current_setting('search_path') AS search_path
    `);

    console.log("DATABASE DIAGNOSTIC:", db.rows[0]);

    const columns = await pool.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND table_name = 'menu_items'
      ORDER BY ordinal_position
    `);

    console.log(
      "MENU_ITEMS COLUMNS:",
      columns.rows.map((column) => column.column_name)
    );

    console.log(
      "IMAGE_URL EXISTS:",
      columns.rows.some((column) => column.column_name === "image_url")
    );
  } catch (error) {
    console.error("DATABASE DIAGNOSTIC FAILED:", error.message);
  }
};

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  checkDatabase();
});
