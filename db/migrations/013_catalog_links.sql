CREATE TABLE IF NOT EXISTS global_medicine_catalog_links (
  global_medicine_id CHAR(36) NOT NULL PRIMARY KEY,
  medication_id VARCHAR(32) NOT NULL,
  KEY idx_global_link_medication (medication_id),
  CONSTRAINT fk_global_link_medicine FOREIGN KEY (global_medicine_id) REFERENCES global_medicines(id),
  CONSTRAINT fk_global_link_catalog FOREIGN KEY (medication_id) REFERENCES medications(id)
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
)
UNION ALL
SELECT NULL AS id, b.pharmacy_id AS farmacia_id, l.medication_id AS medicine_id, 0 AS is_demo,
       MAX(CASE WHEN b.sync_status = 'SYNCED' AND b.stock_quantity > 0
         AND b.expiry_date >= DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 HOUR))
         THEN 1 ELSE 0 END) AS is_available,
       MIN(CASE WHEN b.sync_status = 'SYNCED' AND b.stock_quantity > 0
         AND b.expiry_date >= DATE(DATE_ADD(UTC_TIMESTAMP(), INTERVAL 1 HOUR))
         THEN b.unit_price_xaf ELSE NULL END) AS precio_xaf,
       NULL AS unidad_precio
FROM pharmacy_inventory_batches b
JOIN global_medicine_catalog_links l ON l.global_medicine_id = b.medicine_id
GROUP BY b.pharmacy_id, l.medication_id;
