-- ============================================================
--  FarmaGuinea · Migración 001 — Autenticación de farmacias
--  Tabla de usuarios que gestionan una farmacia (o admin).
--  Las sesiones las crea automáticamente express-mysql-session.
-- ============================================================

CREATE TABLE IF NOT EXISTS pharmacy_users (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  pharmacy_id    VARCHAR(32) NULL,
  nombre         VARCHAR(255) NOT NULL,
  email          VARCHAR(190) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,
  telefono       VARCHAR(40)  NULL,
  rol            ENUM('farmacia','admin') NOT NULL DEFAULT 'farmacia',
  estado         ENUM('pendiente','activa','suspendida') NOT NULL DEFAULT 'pendiente',
  last_login     DATETIME NULL,
  created_date   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_date   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  INDEX idx_users_pharmacy (pharmacy_id),
  CONSTRAINT fk_users_pharmacy FOREIGN KEY (pharmacy_id)
    REFERENCES pharmacies (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
