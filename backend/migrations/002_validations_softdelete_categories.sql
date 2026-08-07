-- Run this against your existing `vehicleconnect` database.
-- Safe to re-run: every statement checks for existence first.
-- MySQL 8+ required (uses IF NOT EXISTS for columns/tables).

-- ============================================================
-- 1. OTP table (separate from users, as requested)
-- ============================================================
CREATE TABLE IF NOT EXISTS otp_verifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  email VARCHAR(191) NOT NULL,
  otp_code VARCHAR(6) NOT NULL,
  purpose ENUM('register', 'login') NOT NULL DEFAULT 'register',
  attempts INT NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  verified_at DATETIME NULL,
  device_info VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_otp_email (email),
  INDEX idx_otp_user (user_id)
) ENGINE=InnoDB;

-- ============================================================
-- 2. Categories master table
-- ============================================================
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  description VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  deleted_by INT NULL,
  deleted_device_info VARCHAR(255) NULL,
  UNIQUE KEY uniq_category_slug (slug)
) ENGINE=InnoDB;

-- Seed the two categories the app already uses, so existing vehicles keep working
INSERT INTO categories (name, slug, description)
SELECT * FROM (SELECT 'Old/Used' AS name, 'old' AS slug, 'Pre-owned vehicles' AS description) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'old');

INSERT INTO categories (name, slug, description)
SELECT * FROM (SELECT 'Exclusive' AS name, 'exclusive' AS slug, 'Premium / exclusive vehicles' AS description) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'exclusive');

-- ============================================================
-- 3. Per-device view tracking (dedupe views by device)
-- ============================================================
CREATE TABLE IF NOT EXISTS vehicle_views (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_id INT NOT NULL,
  device_id VARCHAR(100) NOT NULL,
  user_id INT NULL,
  viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_vehicle_device (vehicle_id, device_id)
) ENGINE=InnoDB;

-- ============================================================
-- 4. Soft-delete audit columns on all core business tables
--    (deleted_at, deleted_by, deleted_device_info)
-- ============================================================

-- users
SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'deleted_at');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE users ADD COLUMN deleted_at DATETIME NULL, ADD COLUMN deleted_by INT NULL, ADD COLUMN deleted_device_info VARCHAR(255) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- vehicles
SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'deleted_at');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE vehicles ADD COLUMN deleted_at DATETIME NULL, ADD COLUMN deleted_by INT NULL, ADD COLUMN deleted_device_info VARCHAR(255) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- vehicle_images
SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'vehicle_images' AND column_name = 'deleted_at');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE vehicle_images ADD COLUMN deleted_at DATETIME NULL, ADD COLUMN deleted_by INT NULL, ADD COLUMN deleted_device_info VARCHAR(255) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- offers
SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'offers' AND column_name = 'deleted_at');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE offers ADD COLUMN deleted_at DATETIME NULL, ADD COLUMN deleted_by INT NULL, ADD COLUMN deleted_device_info VARCHAR(255) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- interests
SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'interests' AND column_name = 'deleted_at');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE interests ADD COLUMN deleted_at DATETIME NULL, ADD COLUMN deleted_by INT NULL, ADD COLUMN deleted_device_info VARCHAR(255) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- chats
SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'chats' AND column_name = 'deleted_at');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE chats ADD COLUMN deleted_at DATETIME NULL, ADD COLUMN deleted_by INT NULL, ADD COLUMN deleted_device_info VARCHAR(255) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- sales
SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'sales' AND column_name = 'deleted_at');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE sales ADD COLUMN deleted_at DATETIME NULL, ADD COLUMN deleted_by INT NULL, ADD COLUMN deleted_device_info VARCHAR(255) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ============================================================
-- 5. users table: make sure otp_verified defaults to false for new signups
--    (kept from the old columns, still fine to leave otp_code/otp_expiry there unused)
-- ============================================================
