
-- =========================================================
-- 001: Synchronize existing database with checked-in schema
--
-- Adds missing columns and constraints without deleting
-- existing orders, payments, inventory, or transaction data.
-- =========================================================

-- 1. INVENTORY ITEMS
-- The category column may already exist. IF NOT EXISTS
-- prevents duplicate-column errors.

ALTER TABLE inventory_items
ADD COLUMN IF NOT EXISTS category VARCHAR(80) NOT NULL DEFAULT 'Other';


-- 2. ORDERS
-- Existing orders receive the default order type DINE_IN.

ALTER TABLE orders
ADD COLUMN IF NOT EXISTS order_type VARCHAR(20) NOT NULL DEFAULT 'DINE_IN';

ALTER TABLE orders
ADD COLUMN IF NOT EXISTS table_number VARCHAR(30);

ALTER TABLE orders
ADD COLUMN IF NOT EXISTS order_notes TEXT;

ALTER TABLE orders
DROP CONSTRAINT IF EXISTS orders_order_type_check;

ALTER TABLE orders
ADD CONSTRAINT orders_order_type_check
CHECK (order_type IN ('DINE_IN', 'TAKE_OUT'));


-- 3. ORDER ITEMS
-- Add combo support without changing existing menu item records.

ALTER TABLE order_items
ADD COLUMN IF NOT EXISTS combo_id BIGINT;

-- Replace SET NULL with RESTRICT so historical order items
-- cannot lose their referenced menu item.

ALTER TABLE order_items
DROP CONSTRAINT IF EXISTS order_items_menu_item_id_fkey;

ALTER TABLE order_items
ADD CONSTRAINT order_items_menu_item_id_fkey
FOREIGN KEY (menu_item_id)
REFERENCES menu_items(id)
ON DELETE RESTRICT;

-- Add the combo foreign key.

ALTER TABLE order_items
DROP CONSTRAINT IF EXISTS order_items_combo_id_fkey;

ALTER TABLE order_items
ADD CONSTRAINT order_items_combo_id_fkey
FOREIGN KEY (combo_id)
REFERENCES combos(id)
ON DELETE RESTRICT;

-- Require exactly one item type: menu item OR combo.

ALTER TABLE order_items
DROP CONSTRAINT IF EXISTS order_items_exactly_one_item_check;

ALTER TABLE order_items
ADD CONSTRAINT order_items_exactly_one_item_check
CHECK (
    (menu_item_id IS NOT NULL AND combo_id IS NULL)
    OR
    (menu_item_id IS NULL AND combo_id IS NOT NULL)
);


-- 4. PAYMENTS
-- Replace INSTAPAY with GCASH.

ALTER TABLE payments
DROP CONSTRAINT IF EXISTS payments_method_check;

ALTER TABLE payments
ADD CONSTRAINT payments_method_check
CHECK (method IN ('CASH', 'GCASH'));
