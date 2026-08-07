-- Remove scrap support from vehicle_outward table
-- This migration is optional if you want to clean up the disposal_type column

-- First, update any existing scrap records to sold (or keep them)
-- UPDATE vehicle_outward SET disposal_type = 'sold' WHERE disposal_type = 'scrap';

-- Then drop the disposal_type column
-- ALTER TABLE vehicle_outward DROP COLUMN disposal_type;

-- Note: This migration is commented out as it's optional.
-- The code changes above already handle the removal of disposal_type. 