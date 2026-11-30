
import { Router } from "express";

import {
  listInventory,
  createInventory,
  updateInventory,
  restockInventory,
  adjustInventory,
} from "../controllers/inventoryController.js";

import {
  listStockReceipts,
  getStockReceipt,
  createStockReceipt,
} from "../controllers/stockReceiptController.js";

import { authenticate, authorize } from "../middleware/auth.js";

const router = Router();

router.use(authenticate);

// ==========================================
// INVENTORY ITEMS
// ==========================================

// Owner and staff can view inventory.
router.get("/", listInventory);

// Only owners can manage inventory.
router.post("/", authorize("OWNER"), createInventory);
router.patch("/:id", authorize("OWNER"), updateInventory);

router.post(
  "/:id/restock",
  authorize("OWNER"),
  restockInventory,
);

router.post(
  "/:id/adjustment",
  authorize("OWNER"),
  adjustInventory,
);

// ==========================================
// STOCK RECEIVING
// ==========================================

// Owner and staff can view receipt history.
router.get("/receipts", listStockReceipts);
router.get("/receipts/:id", getStockReceipt);

// Only owners can receive stock.
router.post(
  "/receipts",
  authorize("OWNER"),
  createStockReceipt,
);

export default router;
