-- Estado explícito de la revisión del permiso y trazabilidad administrativa.
ALTER TABLE pharmacies
  ADD COLUMN license_review_status VARCHAR(20) NOT NULL DEFAULT 'pending' AFTER license_doc,
  ADD COLUMN license_reviewed_by INT NULL AFTER license_review_status,
  ADD COLUMN license_reviewed_at DATETIME NULL AFTER license_reviewed_by,
  ADD COLUMN license_review_note VARCHAR(500) NULL AFTER license_reviewed_at;

-- Conserva la revisión que ya tenían las farmacias verificadas antes de este flujo.
UPDATE pharmacies
SET license_review_status='approved', license_reviewed_at=COALESCE(updated_date, created_date)
WHERE verified=1 AND license_doc IS NOT NULL AND license_doc<>'' AND license_number IS NOT NULL AND license_number<>'';

CREATE TABLE IF NOT EXISTS admin_action_log (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  admin_user_id INT NOT NULL,
  pharmacy_id VARCHAR(32) NULL,
  action VARCHAR(40) NOT NULL,
  from_status VARCHAR(40) NULL,
  to_status VARCHAR(40) NULL,
  note VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_action_pharmacy (pharmacy_id, created_at),
  INDEX idx_admin_action_date (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
