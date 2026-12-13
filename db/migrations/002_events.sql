-- ============================================================
--  FarmaGuinea · Migración 002 — Eventos de farmacia (estadísticas)
--  Registra visitas a la ficha y clics de contacto (WhatsApp/teléfono).
-- ============================================================

CREATE TABLE IF NOT EXISTS pharmacy_events (
  id           BIGINT AUTO_INCREMENT PRIMARY KEY,
  farmacia_id  VARCHAR(32) NOT NULL,
  tipo         VARCHAR(20) NOT NULL,  -- 'view' | 'whatsapp' | 'telefono'
  created_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ev_farm (farmacia_id, tipo),
  INDEX idx_ev_date (created_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
