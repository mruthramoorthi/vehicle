-- Run after 005_offer_counter_rebid.sql
-- Vehicles used to store category as a loose VARCHAR matching categories.slug,
-- with no real relationship to the categories table. This adds a proper
-- category_id column, backfills it from the existing slug values, and all
-- listing/detail queries now JOIN categories to show the category name.

SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND column_name = 'category_id');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE vehicles ADD COLUMN category_id INT NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Backfill category_id for existing rows by matching the old category slug text
UPDATE vehicles v
JOIN categories c ON v.category = c.slug
SET v.category_id = c.id
WHERE v.category_id IS NULL;

SET @idx_exists = (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'vehicles' AND index_name = 'idx_vehicles_category');
SET @sql = IF(@idx_exists = 0, 'ALTER TABLE vehicles ADD INDEX idx_vehicles_category (category_id)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- The old `category` VARCHAR column is left in place (not dropped) as a safety
-- net / historical record, but the app no longer reads or writes it after this
-- migration - category_id is now the source of truth.
