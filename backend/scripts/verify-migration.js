
import "dotenv/config";
import pool from "../src/config/db.js";

try {
  // 1. Verify that the new inventory-receiving tables exist.
  const tables = await pool.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = current_schema()
      AND table_name IN (
        'suppliers',
        'stock_receipts',
        'stock_receipt_items'
      )
    ORDER BY table_name
  `);

  console.log("\nINVENTORY RECEIVING TABLES:");
  console.table(tables.rows);

  const expectedTables = [
    "suppliers",
    "stock_receipts",
    "stock_receipt_items"
  ];

  const foundTables = tables.rows.map(row => row.table_name);
  const missingTables = expectedTables.filter(
    table => !foundTables.includes(table)
  );

  if (missingTables.length > 0) {
    throw new Error(
      `Missing inventory tables: ${missingTables.join(", ")}`
    );
  }

  // 2. Verify important inventory-receiving columns.
  const columns = await pool.query(`
    SELECT
      table_name,
      column_name,
      data_type,
      is_nullable
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND (
        table_name IN (
          'suppliers',
          'stock_receipts',
          'stock_receipt_items'
        )
        OR (
          table_name = 'inventory_transactions'
          AND column_name = 'stock_receipt_item_id'
        )
      )
    ORDER BY table_name, ordinal_position
  `);

  console.log("\nINVENTORY RECEIVING COLUMNS:");
  console.table(columns.rows);

  const receiptLink = columns.rows.some(
    row =>
      row.table_name === "inventory_transactions" &&
      row.column_name === "stock_receipt_item_id"
  );

  if (!receiptLink) {
    throw new Error(
      "Missing inventory_transactions.stock_receipt_item_id"
    );
  }

  // 3. Verify foreign keys and check constraints.
  const constraints = await pool.query(`
    SELECT
      conrelid::regclass::text AS table_name,
      conname,
      pg_get_constraintdef(oid) AS definition
    FROM pg_constraint
    WHERE conrelid IN (
      'order_items'::regclass,
      'payments'::regclass,
      'orders'::regclass,
      'suppliers'::regclass,
      'stock_receipts'::regclass,
      'stock_receipt_items'::regclass,
      'inventory_transactions'::regclass
    )
    AND contype IN ('f', 'c', 'u')
    ORDER BY conrelid::regclass::text, conname
  `);

  console.log("\nVERIFIED CONSTRAINTS:");
  console.table(constraints.rows);

  // 4. Verify that existing business records remain intact.
  const counts = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM orders) AS orders,
      (SELECT COUNT(*) FROM order_items) AS order_items,
      (SELECT COUNT(*) FROM payments) AS payments,
      (SELECT COUNT(*) FROM inventory_items) AS inventory_items,
      (SELECT COUNT(*) FROM inventory_transactions) AS inventory_transactions,
      (
        SELECT COUNT(*)
        FROM inventory_transactions
        WHERE transaction_type = 'RESTOCK'
      ) AS restock_transactions
  `);

  console.log("\nEXISTING RECORD COUNTS:");
  console.table(counts.rows);

  // 5. Verify applied migrations.
  const migration = await pool.query(`
    SELECT filename, applied_at
    FROM schema_migrations
    ORDER BY id
  `);

  console.log("\nAPPLIED MIGRATIONS:");
  console.table(migration.rows);

  const appliedFiles = migration.rows.map(row => row.filename);

  for (const filename of [
    "001_sync_existing_schema.sql",
    "002_inventory_receiving.sql"
  ]) {
    if (!appliedFiles.includes(filename)) {
      throw new Error(`Migration not recorded: ${filename}`);
    }
  }

  console.log("\nSUCCESS: Inventory receiving migration verification passed.");

} catch (error) {
  console.error("\nVerification failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
