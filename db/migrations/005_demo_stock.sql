-- Marca el inventario sintético para no confundirlo con existencias reales.
ALTER TABLE pharmacy_stock
  ADD COLUMN IF NOT EXISTS is_demo TINYINT(1) NOT NULL DEFAULT 0 AFTER cantidad;

-- Añade hasta 200 medicamentos activos por farmacia, sin sustituir stock existente.
INSERT INTO pharmacy_stock
  (id, farmacia_id, medicine_id, disponible, precio_xaf, cantidad, updated_date, is_demo)
SELECT
  CONCAT('demo_', LEFT(MD5(CONCAT(p.id, ':', m.id)), 27)),
  p.id,
  m.id,
  'si',
  600 + MOD(CRC32(CONCAT(m.id, ':demo-price')), 18000)
    + 1000 * (SELECT COUNT(*) FROM pharmacies p2 WHERE p2.id < p.id),
  1 + MOD(CRC32(CONCAT(p.id, ':', m.id, ':demo-quantity')), 20),
  NOW(),
  1
FROM pharmacies p
CROSS JOIN (
  SELECT id FROM medications
  WHERE activo = 1
  ORDER BY nombre_comercial
  LIMIT 200
) m
LEFT JOIN pharmacy_stock existing
  ON existing.farmacia_id = p.id
  AND existing.medicine_id = m.id
WHERE existing.id IS NULL;
