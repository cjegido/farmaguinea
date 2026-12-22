CREATE TABLE IF NOT EXISTS pharmacy_duty_confirmations (
  pharmacy_id VARCHAR(32) NOT NULL,
  duty_month CHAR(7) NOT NULL,
  confirmed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (pharmacy_id, duty_month),
  CONSTRAINT fk_pdc_pharmacy FOREIGN KEY (pharmacy_id) REFERENCES pharmacies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
