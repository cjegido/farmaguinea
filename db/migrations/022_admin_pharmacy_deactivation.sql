ALTER TABLE pharmacies
  ADD COLUMN admin_previous_estado VARCHAR(40) NULL,
  ADD COLUMN admin_deactivated_at DATETIME NULL,
  ADD INDEX idx_ph_admin_deactivated (admin_deactivated_at);
