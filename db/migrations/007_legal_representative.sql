ALTER TABLE pharmacies
  ADD COLUMN IF NOT EXISTS legal_representative VARCHAR(255) NULL AFTER owner_name;
