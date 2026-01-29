-- Migration: Remove Opportunities and Add Contact to Quotes
-- This migration removes the opportunity system and adds contact_id and lost_reason to quotes

-- Step 1: Add new fields to quote table
ALTER TABLE quote 
ADD COLUMN IF NOT EXISTS contact_id UUID REFERENCES contact(id) ON DELETE SET NULL;

ALTER TABLE quote 
ADD COLUMN IF NOT EXISTS lost_reason TEXT;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_quote_contact_id ON quote(contact_id);

-- Step 2: Migrate existing data (if any quotes have opportunity_id)
-- For existing quotes that have opportunity_id, try to get the contact from the opportunity
UPDATE quote q
SET contact_id = o.primary_contact_id
FROM opportunity o
WHERE q.opportunity_id = o.id 
  AND o.primary_contact_id IS NOT NULL
  AND q.contact_id IS NULL;

-- Step 3: Remove opportunity_id from quote table
-- Drop foreign key constraint first
ALTER TABLE quote 
DROP CONSTRAINT IF EXISTS quote_opportunity_id_fkey;

-- Remove opportunity_id column
ALTER TABLE quote 
DROP COLUMN IF EXISTS opportunity_id;

-- Step 4: Remove opportunity_id from activity table
-- Drop foreign key constraint first
ALTER TABLE activity 
DROP CONSTRAINT IF EXISTS activity_opportunity_id_fkey;

-- Remove opportunity_id column
ALTER TABLE activity 
DROP COLUMN IF EXISTS opportunity_id;

-- Step 5: Drop opportunity-related tables
-- Drop opportunity table (this will cascade to any remaining foreign keys)
DROP TABLE IF EXISTS opportunity CASCADE;

-- Drop opportunity_stage table
DROP TABLE IF EXISTS opportunity_stage CASCADE;

