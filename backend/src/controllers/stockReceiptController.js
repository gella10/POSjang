
import { z } from "zod";
import pool from "../config/db.js";
import { asyncHandler } from "../utils/helpers.js";

// Database limits:
// quantity_received: NUMERIC(12,3)
// unit_cost: NUMERIC(12,2)
// inventory stock: NUMERIC(12,3)

const hasAllowedDecimalPlaces = (value, scale) => {
  const fixed = Number(value).toFixed(scale + 8);
  const fraction = fixed.split(".")[1] || "";

  return fraction.replace(/0+$/, "").length <= scale;
};

const positiveId = z.preprocess(
  (value) => Number(value),
  z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
);

const validDateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === value
    );
  }, "Invalid received date.");

const receivedDateSchema = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z
    .union([
      validDateOnly,
      z.string().datetime({ offset: true }),
    ])
    .optional(),
);

const optionalText = (maxLength) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === ""
        ? null
        : value,
    z.string().trim().max(maxLength).nullable().optional(),
  );

const quantitySchema = z
  .coerce
  .number()
  .positive()
  .max(999999999.999)
  .refine((value) => hasAllowedDecimalPlaces(value, 3), {
    message: "Quantity can have a maximum of 3 decimal places.",
  });

const unitCostSchema = z
  .coerce
  .number()
  .nonnegative()
  .max(9999999999.99)
  .refine((value) => hasAllowedDecimalPlaces(value, 2), {
    message: "Unit cost can have a maximum of 2 decimal places.",
  });

const receiptItemSchema = z.object({
  inventoryItemId: positiveId,
  quantityReceived: quantitySchema,
  unitCost: unitCostSchema,
});

const createReceiptSchema = z
  .object({
    deliveryReference: optionalText(100),
    receivedDate: receivedDateSchema,
    notes: optionalText(2000),
    items: z.array(receiptItemSchema).min(1).max(100),
  })
  .superRefine((data, ctx) => {
    const ids = data.items.map(
      (item) => item.inventoryItemId,
    );

    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["items"],
        message:
          "An inventory item can only appear once in a receipt. Combine its quantities into one line.",
      });
    }
  });

const isValidId = (id) => /^[1-9]\d*$/.test(id);

// =====================================================
// GET /api/inventory/receipts
// List stock receipt history
// =====================================================

export const listStockReceipts = asyncHandler(
  async (req, res) => {
    const requestedLimit = Number(req.query.limit);
    const requestedOffset = Number(req.query.offset);

    const limit =
      Number.isInteger(requestedLimit) && requestedLimit > 0
        ? Math.min(requestedLimit, 100)
        : 50;

    const offset =
      Number.isInteger(requestedOffset) && requestedOffset >= 0
        ? requestedOffset
        : 0;

    const { rows } = await pool.query(
      `SELECT
         r.id,
         r.delivery_reference,
         r.received_date,
         r.notes,
         r.received_by,
         r.created_at,
         COUNT(ri.id)::int AS item_count,
         COALESCE(SUM(ri.line_total), 0) AS total_cost
       FROM stock_receipts r
       LEFT JOIN stock_receipt_items ri
         ON ri.stock_receipt_id = r.id
       GROUP BY r.id
       ORDER BY r.received_date DESC, r.id DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset],
    );

    res.json({
      receipts: rows,
      limit,
      offset,
    });
  },
);

// =====================================================
// GET /api/inventory/receipts/:id
// View one receipt and its items
// =====================================================

export const getStockReceipt = asyncHandler(
  async (req, res) => {
    const id = req.params.id;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Invalid stock receipt ID.",
      });
    }

    const { rows: receipts } = await pool.query(
      `SELECT
         r.id,
         r.delivery_reference,
         r.received_date,
         r.notes,
         r.received_by,
         r.created_at,
         COALESCE(SUM(ri.line_total), 0) AS total_cost
       FROM stock_receipts r
       LEFT JOIN stock_receipt_items ri
         ON ri.stock_receipt_id = r.id
       WHERE r.id = $1
       GROUP BY r.id`,
      [id],
    );

    if (receipts.length === 0) {
      return res.status(404).json({
        message: "Stock receipt not found.",
      });
    }

    const { rows: items } = await pool.query(
      `SELECT
         ri.id,
         ri.inventory_item_id,
         i.name AS inventory_item_name,
         i.unit,
         ri.quantity_received,
         ri.unit_cost,
         ri.line_total,
         ri.created_at,
         t.id AS transaction_id
       FROM stock_receipt_items ri
       JOIN inventory_items i
         ON i.id = ri.inventory_item_id
       LEFT JOIN inventory_transactions t
         ON t.stock_receipt_item_id = ri.id
       WHERE ri.stock_receipt_id = $1
       ORDER BY ri.id`,
      [id],
    );

    res.json({
      receipt: {
        ...receipts[0],
        items,
      },
    });
  },
);

// =====================================================
// POST /api/inventory/receipts
// Receive multiple items in one database transaction
// =====================================================

export const createStockReceipt = asyncHandler(
  async (req, res) => {
    const parsed = createReceiptSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Invalid stock receipt details.",
        errors: parsed.error.issues,
      });
    }

    const {
      deliveryReference,
      receivedDate,
      notes,
      items,
    } = parsed.data;

    const receivedAt = receivedDate
      ? new Date(
          receivedDate.length === 10
            ? `${receivedDate}T00:00:00.000Z`
            : receivedDate,
        )
      : new Date();

    const client = await pool.connect();
    let transactionOpen = false;

    const rollbackAndRespond = async (status, message) => {
      await client.query("ROLLBACK");
      transactionOpen = false;

      return res.status(status).json({ message });
    };

    try {
      await client.query("BEGIN");
      transactionOpen = true;

      // Lock inventory records in ID order.
      // This prevents concurrent receiving operations
      // from overwriting stock quantities.

      const inventoryIds = items.map(
        (item) => item.inventoryItemId,
      );

      const { rows: inventoryItems } = await client.query(
        `SELECT
           id,
           name,
           unit,
           stock_quantity,
           is_active
         FROM inventory_items
         WHERE id = ANY($1::bigint[])
         ORDER BY id
         FOR UPDATE`,
        [inventoryIds],
      );

      const inventoryMap = new Map(
        inventoryItems.map((item) => [
          String(item.id),
          item,
        ]),
      );

      // Validate every inventory item before changing stock.

      for (const receiptItem of items) {
        const inventoryItem = inventoryMap.get(
          String(receiptItem.inventoryItemId),
        );

        if (!inventoryItem) {
          return await rollbackAndRespond(
            404,
            `Inventory item ${receiptItem.inventoryItemId} was not found.`,
          );
        }

        if (!inventoryItem.is_active) {
          return await rollbackAndRespond(
            400,
            `${inventoryItem.name} is inactive and cannot receive stock.`,
          );
        }

        const projectedStock =
          Number(inventoryItem.stock_quantity) +
          receiptItem.quantityReceived;

        if (projectedStock > 999999999.999) {
          return await rollbackAndRespond(
            400,
            `Receiving this quantity would exceed the maximum stock for ${inventoryItem.name}.`,
          );
        }
      }

      // Create the receipt header.

      const { rows: receiptRows } = await client.query(
        `INSERT INTO stock_receipts
          (
            delivery_reference,
            received_date,
            notes,
            received_by
          )
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [
          deliveryReference ?? null,
          receivedAt,
          notes ?? null,
          req.user.id,
        ],
      );

      const receipt = receiptRows[0];
      const responseItems = [];

      // Create each receipt line, update stock,
      // and create one linked RESTOCK transaction.

      for (const receiptItem of items) {
        const inventoryItem = inventoryMap.get(
          String(receiptItem.inventoryItemId),
        );

        // Insert receipt line.
        // line_total is generated automatically by PostgreSQL.

        const { rows: receiptItemRows } = await client.query(
          `INSERT INTO stock_receipt_items
            (
              stock_receipt_id,
              inventory_item_id,
              quantity_received,
              unit_cost
            )
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [
            receipt.id,
            receiptItem.inventoryItemId,
            receiptItem.quantityReceived,
            receiptItem.unitCost,
          ],
        );

        const savedReceiptItem = receiptItemRows[0];

        // Increase inventory quantity.

        const { rows: updatedItems } = await client.query(
          `UPDATE inventory_items
           SET stock_quantity = stock_quantity + $1,
               updated_at = NOW()
           WHERE id = $2
           RETURNING
             id,
             name,
             unit,
             stock_quantity,
             reorder_level,
             is_active`,
          [
            receiptItem.quantityReceived,
            receiptItem.inventoryItemId,
          ],
        );

        const updatedItem = updatedItems[0];

        // Create the linked stock movement.

        const transactionNotes = [
          `Stock receipt #${receipt.id}`,
          deliveryReference
            ? `Reference: ${deliveryReference}`
            : null,
          notes ?? null,
        ]
          .filter(Boolean)
          .join(" | ");

        await client.query(
          `INSERT INTO inventory_transactions
            (
              inventory_item_id,
              transaction_type,
              quantity_change,
              notes,
              performed_by,
              stock_receipt_item_id
            )
           VALUES ($1, 'RESTOCK', $2, $3, $4, $5)`,
          [
            receiptItem.inventoryItemId,
            receiptItem.quantityReceived,
            transactionNotes,
            req.user.id,
            savedReceiptItem.id,
          ],
        );

        responseItems.push({
          receiptItemId: savedReceiptItem.id,
          inventoryItemId: updatedItem.id,
          inventoryItemName: updatedItem.name,
          unit: updatedItem.unit,
          quantityReceived: savedReceiptItem.quantity_received,
          unitCost: savedReceiptItem.unit_cost,
          lineTotal: savedReceiptItem.line_total,
          updatedStock: updatedItem.stock_quantity,
        });
      }

      // Get the exact total from PostgreSQL.

      const { rows: totalRows } = await client.query(
        `SELECT COALESCE(SUM(line_total), 0) AS total_cost
         FROM stock_receipt_items
         WHERE stock_receipt_id = $1`,
        [receipt.id],
      );

      // All operations succeeded. Commit everything together.

      await client.query("COMMIT");
      transactionOpen = false;

      return res.status(201).json({
        message: "Stock receipt created successfully.",
        receipt: {
          id: receipt.id,
          deliveryReference: receipt.delivery_reference,
          receivedDate: receipt.received_date,
          notes: receipt.notes,
          receivedBy: receipt.received_by,
          items: responseItems,
          totalCost: totalRows[0].total_cost,
        },
      });
    } catch (error) {
      if (transactionOpen) {
        try {
          await client.query("ROLLBACK");
        } catch {
          // Preserve the original error.
        }

        transactionOpen = false;
      }

      if (error?.code === "22003") {
        return res.status(400).json({
          message:
            "The receipt contains a quantity or cost that exceeds the database limits.",
        });
      }

      throw error;
    } finally {
      client.release();
    }
  },
);
