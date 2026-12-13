-- ============================================================
--  FarmaGuinea · Migración 003 — Cambio de contraseña obligatorio
--  Marca cuentas creadas con contraseña por defecto para forzar
--  el cambio en el primer acceso.
-- ============================================================

ALTER TABLE pharmacy_users
  ADD COLUMN IF NOT EXISTS must_change_password TINYINT(1) NOT NULL DEFAULT 0;
