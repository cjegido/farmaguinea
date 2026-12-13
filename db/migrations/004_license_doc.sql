-- ============================================================
--  FarmaGuinea · Migración 004 — Documento de autorización
--  Guarda el nombre del archivo del permiso del Ministerio de Sanidad.
--  (El número de licencia ya existe en pharmacies.license_number.)
-- ============================================================

ALTER TABLE pharmacies
  ADD COLUMN IF NOT EXISTS license_doc VARCHAR(255) NULL;
