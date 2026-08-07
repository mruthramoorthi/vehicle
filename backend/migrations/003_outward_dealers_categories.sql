-- Run this after 002_validations_softdelete_categories.sql
-- Adds: category IN/OUT segregation, dealer master, and the outward (sold/scrap) transaction tables.

-- ============================================================
-- 1. Categories: segregate into "in" (used on Add Vehicle) vs "out" (used on Outward page)
-- ============================================================
SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'categories' AND column_name = 'type');
SET @sql = IF(@col_exists = 0, "ALTER TABLE categories ADD COLUMN type ENUM('in','out') NOT NULL DEFAULT 'in'", 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Seed a couple of starter "out" categories - edit/add more from the Category Manager
INSERT INTO categories (name, slug, description, type)
SELECT * FROM (SELECT 'Regular Sale' AS name, 'regular-sale' AS slug, 'Standard outward sale' AS description, 'out' AS type) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'regular-sale');

INSERT INTO categories (name, slug, description, type)
SELECT * FROM (SELECT 'Scrap Disposal' AS name, 'scrap-disposal' AS slug, 'Vehicle sent to scrap' AS description, 'out' AS type) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'scrap-disposal');

-- ============================================================
-- 2. Widen vehicles.status so it safely accepts 'sold' / 'scrap' regardless of
--    how the column was originally defined (enum or varchar)
-- ============================================================
ALTER TABLE vehicles MODIFY COLUMN status VARCHAR(30) NOT NULL DEFAULT 'available';

-- ============================================================
-- 3. Dealer master (basic details + multiple mobile numbers, comma separated)
-- ============================================================
CREATE TABLE IF NOT EXISTS dealers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  mobile_numbers VARCHAR(255) NOT NULL,
  address VARCHAR(255) NULL,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  deleted_by INT NULL,
  deleted_device_info VARCHAR(255) NULL
) ENGINE=InnoDB;

-- ============================================================
-- 4. Outward transactions (mark a vehicle sold / sent to scrap)
-- ============================================================
CREATE TABLE IF NOT EXISTS vehicle_outward (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_id INT NOT NULL,
  disposal_type ENUM('sold', 'scrap') NOT NULL,
  party_type ENUM('customer', 'dealer') NULL,
  dealer_id INT NULL,
  customer_name VARCHAR(150) NULL,
  customer_mobile VARCHAR(20) NULL,
  category_id INT NULL,
  sale_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  discount DECIMAL(12,2) NOT NULL DEFAULT 0,
  commission DECIMAL(12,2) NOT NULL DEFAULT 0,
  round_off DECIMAL(12,2) NOT NULL DEFAULT 0,
  tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  final_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  sold_date DATE NOT NULL,
  sold_time TIME NOT NULL,
  notes VARCHAR(255) NULL,
  created_by INT NOT NULL,
  device_info VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  deleted_by INT NULL,
  deleted_device_info VARCHAR(255) NULL,
  INDEX idx_outward_vehicle (vehicle_id)
) ENGINE=InnoDB;

-- ============================================================
-- 5. Split/multiple payment methods per outward transaction
-- ============================================================
CREATE TABLE IF NOT EXISTS vehicle_outward_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  outward_id INT NOT NULL,
  payment_method ENUM('cash', 'card', 'upi', 'bank_transfer', 'cheque', 'other') NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  reference_note VARCHAR(150) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_payment_outward (outward_id)
) ENGINE=InnoDB;
