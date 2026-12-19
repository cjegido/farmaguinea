CREATE TABLE IF NOT EXISTS pharmacy_manual_medicine_batches (
  id                CHAR(36) NOT NULL PRIMARY KEY,
  pharmacy_id       VARCHAR(32) NOT NULL,
  medication_id     VARCHAR(32) NOT NULL,
  batch_number      VARCHAR(100) NULL,
  expiry_date       DATE NOT NULL,
  stock_quantity    INT NOT NULL DEFAULT 0,
  unit_price_xaf    DECIMAL(10,2) NULL,
  client_updated_at DATETIME(3) NOT NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_manual_batch_pharmacy_medicine (pharmacy_id, medication_id),
  CONSTRAINT fk_manual_batch_pharmacy FOREIGN KEY (pharmacy_id) REFERENCES pharmacies(id),
  CONSTRAINT fk_manual_batch_catalog FOREIGN KEY (medication_id) REFERENCES medications(id),
  CONSTRAINT chk_manual_batch_quantity CHECK (stock_quantity >= 0),
  CONSTRAINT chk_manual_batch_price CHECK (unit_price_xaf IS NULL OR unit_price_xaf >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE OR REPLACE VIEW pharmacy_public_inventory AS
SELECT ps.id, ps.farmacia_id, ps.medicine_id, ps.is_demo,
       CASE WHEN ps.is_demo = 1 AND
         ((ps.disponible = 'si' AND (ps.cantidad IS NULL OR ps.cantidad > 0))
          OR (ps.disponible IS NULL AND ps.cantidad > 0)) THEN 1 ELSE 0 END AS is_available,
       CASE WHEN ps.is_demo = 1 THEN ps.precio_xaf ELSE NULL END AS precio_xaf,
       CASE WHEN ps.is_demo = 1 THEN ps.unidad_precio ELSE NULL END AS unidad_precio
FROM pharmacy_stock ps
WHERE NOT EXISTS (
  SELECT 1 FROM pharmacy_inventory_batches b
  JOIN global_medicine_catalog_links l ON l.global_medicine_id = b.medicine_id
  WHERE b.pharmacy_id = ps.farmacia_id AND l.medication_id = ps.medicine_id
) AND NOT EXISTS (
  SELECT 1 FROM pharmacy_manual_medicine_batches b
  WHERE b.pharmacy_id = ps.farmacia_id AND b.medication_id = ps.medicine_id
)
UNION ALL
SELECT NULL AS id, b.pharmacy_id AS farmacia_id, b.medication_id AS medicine_id, 0 AS is_demo,
       MAX(CASE WHEN b.stock_quantity > 0
         AND b.expiry_date >= DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 HOUR))
         THEN 1 ELSE 0 END) AS is_available,
       MIN(CASE WHEN b.stock_quantity > 0
         AND b.expiry_date >= DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 HOUR))
         THEN b.unit_price_xaf ELSE NULL END) AS precio_xaf,
       NULL AS unidad_precio
FROM (
  SELECT b.pharmacy_id, l.medication_id, b.expiry_date,
         CASE WHEN b.sync_status = 'SYNCED' THEN b.stock_quantity ELSE 0 END AS stock_quantity,
         b.unit_price_xaf
  FROM pharmacy_inventory_batches b
  JOIN global_medicine_catalog_links l ON l.global_medicine_id = b.medicine_id
  UNION ALL
  SELECT pharmacy_id, medication_id, expiry_date, stock_quantity, unit_price_xaf
  FROM pharmacy_manual_medicine_batches
) b
GROUP BY b.pharmacy_id, b.medication_id
UNION ALL
SELECT NULL, p.pharmacy_id, p.catalog_id, 0,
       CASE WHEN p.stock_quantity > 0 AND
         (p.expiry_date IS NULL OR p.expiry_date >= DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 HOUR)))
         THEN 1 ELSE 0 END,
       CASE WHEN p.stock_quantity > 0 AND
         (p.expiry_date IS NULL OR p.expiry_date >= DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 HOUR)))
         THEN p.unit_price_xaf ELSE NULL END,
       NULL
FROM pharmacy_products p;
