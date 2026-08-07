-- Run after 006_vehicle_category_fk.sql

-- ============================================================
-- 1. One-off data fix: any vehicle with an active outward (sale) record that
--    never actually got marked 'sold', because of the bug where outwardModel's
--    create() inserted the transaction but never updated vehicles.status.
-- ============================================================
UPDATE vehicles v
JOIN vehicle_outward o ON o.vehicle_id = v.id
SET v.status = 'sold'
WHERE o.deleted_at IS NULL AND v.status NOT IN ('sold', 'scrap');

-- ============================================================
-- 2. Common used-vehicle detail fields (all optional/nullable so existing
--    listings aren't broken)
-- ============================================================
SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'fuel_type');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE vehicles ADD COLUMN fuel_type VARCHAR(20) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'transmission');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE vehicles ADD COLUMN transmission VARCHAR(20) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'body_type');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE vehicles ADD COLUMN body_type VARCHAR(30) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'number_of_owners');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE vehicles ADD COLUMN number_of_owners VARCHAR(20) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'color');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE vehicles ADD COLUMN color VARCHAR(30) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'registration_number');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE vehicles ADD COLUMN registration_number VARCHAR(30) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'registration_state');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE vehicles ADD COLUMN registration_state VARCHAR(50) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'insurance_valid_till');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE vehicles ADD COLUMN insurance_valid_till DATE NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
