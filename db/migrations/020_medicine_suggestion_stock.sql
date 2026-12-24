SET @fg_has_requested_stock = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'medicine_alias_suggestions'
    AND column_name = 'requested_stock'
);
SET @fg_stock_migration_sql = IF(
  @fg_has_requested_stock = 0,
  'ALTER TABLE medicine_alias_suggestions ADD COLUMN requested_stock JSON NULL AFTER manufacturer',
  'SELECT 1'
);
PREPARE fg_stock_migration FROM @fg_stock_migration_sql;
EXECUTE fg_stock_migration;
DEALLOCATE PREPARE fg_stock_migration;
