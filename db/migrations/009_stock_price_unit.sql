ALTER TABLE pharmacy_stock
  ADD COLUMN IF NOT EXISTS unidad_precio VARCHAR(40) NULL AFTER precio_xaf;
