-- Run after 003_outward_dealers_categories.sql (and 004, which was a no-op).
-- Adds counter-offer ("rebid") support: owner can counter a customer's offer,
-- customer can accept/reject/counter back, and the loop continues until
-- either side accepts or rejects.

-- Widen status so it safely accepts 'countered' regardless of original column type
ALTER TABLE offers MODIFY COLUMN status VARCHAR(20) NOT NULL DEFAULT 'pending';

SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'offers' AND column_name = 'counter_amount');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE offers ADD COLUMN counter_amount DECIMAL(12,2) NULL', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Tracks who proposed the currently-active amount, so the app knows whose turn it is to respond:
--  - status='pending' → customer proposed offer_amount, waiting on owner
--  - status='countered' AND last_action_by='owner' → waiting on customer to accept/reject/counter
--  - status='countered' AND last_action_by='customer' → waiting on owner to accept/reject/counter
SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'offers' AND column_name = 'last_action_by');
SET @sql = IF(@col_exists = 0, "ALTER TABLE offers ADD COLUMN last_action_by ENUM('customer','owner') NOT NULL DEFAULT 'customer'", 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists = (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'offers' AND column_name = 'updated_at');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE offers ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
