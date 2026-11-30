
-- =========================================================
-- 002: Inventory suppliers and stock receiving
--
-- Suppliers are optional.
-- Existing inventory transactions are preserved.
-- =========================================================

-- 1. SUPPLIERS

CREATE TABLE IF NOT EXISTS suppliers (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(160) NOT NULL UNIQUE,
    contact_person VARCHAR(120),
    phone VARCHAR(40),
    email VARCHAR(160),
    address TEXT,
    notes TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 2. STOCK RECEIPTS

CREATE TABLE IF NOT EXISTS stock_receipts (
    id BIGSERIAL PRIMARY KEY,

    supplier_id BIGINT
        REFERENCES suppliers(id) ON DELETE RESTRICT,

    delivery_reference VARCHAR(100),

    received_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    notes TEXT,

    received_by BIGINT
        REFERENCES users(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_receipts_supplier
ON stock_receipts(supplier_id);

CREATE INDEX IF NOT EXISTS idx_stock_receipts_received_date
ON stock_receipts(received_date);


-- 3. STOCK RECEIPT ITEMS

CREATE TABLE IF NOT EXISTS stock_receipt_items (
    id BIGSERIAL PRIMARY KEY,

    stock_receipt_id BIGINT NOT NULL
        REFERENCES stock_receipts(id) ON DELETE RESTRICT,

    inventory_item_id BIGINT NOT NULL
        REFERENCES inventory_items(id) ON DELETE RESTRICT,

    quantity_received NUMERIC(12,3) NOT NULL
        CHECK (quantity_received > 0),

    unit_cost NUMERIC(12,2) NOT NULL
        CHECK (unit_cost >= 0),

    line_total NUMERIC(14,2)
        GENERATED ALWAYS AS (
            ROUND(quantity_received * unit_cost, 2)
        ) STORED,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_receipt_items_receipt
ON stock_receipt_items(stock_receipt_id);

CREATE INDEX IF NOT EXISTS idx_stock_receipt_items_inventory
ON stock_receipt_items(inventory_item_id);


-- 4. LINK INVENTORY TRANSACTIONS TO RECEIPT ITEMS

ALTER TABLE inventory_transactions
ADD COLUMN IF NOT EXISTS stock_receipt_item_id BIGINT
UNIQUE
REFERENCES stock_receipt_items(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_inventory_transactions_receipt_item
ON inventory_transactions(stock_receipt_item_id);
