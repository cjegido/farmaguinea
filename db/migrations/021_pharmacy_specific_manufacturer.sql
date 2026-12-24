SET @fg_has_manual_laboratory = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'pharmacy_manual_medicine_batches'
    AND column_name = 'pharmacy_laboratory'
);
SET @fg_sql = IF(@fg_has_manual_laboratory = 0,
  'ALTER TABLE pharmacy_manual_medicine_batches ADD COLUMN pharmacy_laboratory VARCHAR(255) NULL AFTER medication_id',
  'SELECT 1');
PREPARE fg_stmt FROM @fg_sql;
EXECUTE fg_stmt;
DEALLOCATE PREPARE fg_stmt;

SET @fg_has_barcode_laboratory = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'pharmacy_inventory_batches'
    AND column_name = 'pharmacy_laboratory'
);
SET @fg_sql = IF(@fg_has_barcode_laboratory = 0,
  'ALTER TABLE pharmacy_inventory_batches ADD COLUMN pharmacy_laboratory VARCHAR(255) NULL AFTER medicine_id',
  'SELECT 1');
PREPARE fg_stmt FROM @fg_sql;
EXECUTE fg_stmt;
DEALLOCATE PREPARE fg_stmt;
