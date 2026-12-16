CREATE TABLE IF NOT EXISTS pharmacy_push_subscriptions (
  id           CHAR(64) NOT NULL PRIMARY KEY,
  pharmacy_id  VARCHAR(32) NOT NULL,
  endpoint     TEXT NOT NULL,
  p256dh       VARCHAR(255) NOT NULL,
  auth         VARCHAR(255) NOT NULL,
  created_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_push_pharmacy (pharmacy_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
