-- ============================================================
--  FarmaGuinea · Esquema de base de datos (MariaDB / MySQL)
--  Charset utf8mb4 para acentos y emojis.
--  Importar en phpMyAdmin ANTES de seed.sql
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ---------- Ciudades ----------
CREATE TABLE IF NOT EXISTS cities (
  name     VARCHAR(80)  NOT NULL PRIMARY KEY,
  lat      DECIMAL(9,6) NULL,
  lon      DECIMAL(9,6) NULL,
  orden    INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Medicamentos (CatalogoMaestro) ----------
CREATE TABLE IF NOT EXISTS medications (
  id                            VARCHAR(32) NOT NULL PRIMARY KEY,
  nombre_comercial              VARCHAR(255) NOT NULL,
  principio_activo              JSON NULL,
  concentracion                 VARCHAR(120) NULL,
  forma                         VARCHAR(120) NULL,
  presentacion                  VARCHAR(255) NULL,
  laboratorio                   VARCHAR(255) NULL,
  categoria                     VARCHAR(60)  NULL,
  requiere_receta               TINYINT(1)   NOT NULL DEFAULT 0,
  sinonimos                     JSON NULL,
  nota_ficha                    TEXT NULL,
  es_sensible                   TINYINT(1)   NOT NULL DEFAULT 0,
  excluir_de_busqueda_por_sintoma TINYINT(1) NOT NULL DEFAULT 0,
  activo                        TINYINT(1)   NOT NULL DEFAULT 1,
  fusionado_en                  VARCHAR(32)  NULL,
  created_date                  DATETIME NULL,
  updated_date                  DATETIME NULL,
  INDEX idx_med_nombre (nombre_comercial),
  INDEX idx_med_categoria (categoria),
  INDEX idx_med_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Sinónimos aprendidos (MedicineSynonym) ----------
CREATE TABLE IF NOT EXISTS medicine_synonyms (
  id               VARCHAR(32) NOT NULL PRIMARY KEY,
  term             VARCHAR(512) NULL,
  term_normalized  VARCHAR(512) NULL,
  medicine_id      VARCHAR(32)  NULL,
  confirmed_count  INT NOT NULL DEFAULT 0,
  INDEX idx_syn_med (medicine_id),
  INDEX idx_syn_norm (term_normalized(191))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Farmacias (Pharmacy) ----------
CREATE TABLE IF NOT EXISTS pharmacies (
  id                  VARCHAR(32) NOT NULL PRIMARY KEY,
  name                VARCHAR(255) NOT NULL,
  tipo_establecimiento VARCHAR(60) NULL,
  owner_name          VARCHAR(255) NULL,
  legal_representative VARCHAR(255) NULL,
  address             VARCHAR(255) NULL,
  street              VARCHAR(255) NULL,
  city                VARCHAR(80)  NULL,
  reference_point     VARCHAR(255) NULL,
  weekly_schedule     JSON NULL,
  demo_weekly_schedule JSON NULL,
  duty_shifts         JSON NULL,
  demo_on_duty        TINYINT(1) NOT NULL DEFAULT 0,
  phone               VARCHAR(40)  NULL,
  whatsapp            VARCHAR(40)  NULL,
  email               VARCHAR(190) NULL,
  license_number      VARCHAR(60)  NULL,
  estado              VARCHAR(40)  NULL,
  admin_previous_estado VARCHAR(40) NULL,
  admin_deactivated_at DATETIME NULL,
  latitude            DECIMAL(9,6) NULL,
  longitude           DECIMAL(9,6) NULL,
  is_24h              TINYINT(1)   NOT NULL DEFAULT 0,
  verified            TINYINT(1)   NOT NULL DEFAULT 0,
  description         TEXT NULL,
  created_date        DATETIME NULL,
  updated_date        DATETIME NULL,
  INDEX idx_ph_city (city),
  INDEX idx_ph_estado (estado),
  INDEX idx_ph_admin_deactivated (admin_deactivated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Propuestas de nombres comerciales revisadas por administraciÃ³n ----------
CREATE TABLE IF NOT EXISTS pharmacy_duty_confirmations (
  pharmacy_id VARCHAR(32) NOT NULL,
  duty_month CHAR(7) NOT NULL,
  confirmed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (pharmacy_id, duty_month),
  CONSTRAINT fk_pdc_pharmacy FOREIGN KEY (pharmacy_id) REFERENCES pharmacies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS medicine_alias_suggestions (
  id                  VARCHAR(32) NOT NULL PRIMARY KEY,
  pharmacy_id         VARCHAR(32) NOT NULL,
  proposed_name       VARCHAR(120) NOT NULL,
  normalized_name     VARCHAR(120) NOT NULL,
  active_ingredients  VARCHAR(500) NOT NULL,
  concentration       VARCHAR(120) NULL,
  form                VARCHAR(120) NULL,
  presentation        VARCHAR(255) NULL,
  manufacturer        VARCHAR(255) NULL,
  requested_stock     JSON NULL,
  status              ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  approved_medicine_id VARCHAR(32) NULL,
  reviewed_by         VARCHAR(32) NULL,
  review_note         VARCHAR(500) NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at         TIMESTAMP NULL,
  KEY idx_mas_status_created (status, created_at),
  KEY idx_mas_name_status (normalized_name, status),
  KEY idx_mas_pharmacy (pharmacy_id),
  CONSTRAINT fk_mas_pharmacy FOREIGN KEY (pharmacy_id) REFERENCES pharmacies(id),
  CONSTRAINT fk_mas_medicine FOREIGN KEY (approved_medicine_id) REFERENCES medications(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Catálogo de servicios (CatalogoServicios) ----------
CREATE TABLE IF NOT EXISTS services_catalog (
  id           VARCHAR(32) NOT NULL PRIMARY KEY,
  nombre       VARCHAR(255) NOT NULL,
  icono        VARCHAR(60)  NULL,
  categoria    VARCHAR(60)  NULL,
  sinonimos    JSON NULL,
  es_sensible  TINYINT(1)   NOT NULL DEFAULT 0,
  activo       TINYINT(1)   NOT NULL DEFAULT 1,
  orden        INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Servicios por farmacia (ServicioFarmacia) ----------
CREATE TABLE IF NOT EXISTS pharmacy_services (
  id            VARCHAR(32) NOT NULL PRIMARY KEY,
  farmacia_id   VARCHAR(32) NULL,
  servicio_id   VARCHAR(32) NULL,
  disponible    VARCHAR(20) NULL,
  precio_xaf    INT NULL,
  horario       VARCHAR(255) NULL,
  notas         TEXT NULL,
  INDEX idx_psv_farmacia (farmacia_id),
  INDEX idx_psv_servicio (servicio_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Síntomas (Sintoma) ----------
CREATE TABLE IF NOT EXISTS symptoms (
  id          VARCHAR(32) NOT NULL PRIMARY KEY,
  nombre      VARCHAR(255) NOT NULL,
  sinonimos   JSON NULL,
  principios  JSON NULL,
  formas      JSON NULL,
  aviso       TEXT NULL,
  orden       INT NOT NULL DEFAULT 0,
  activo      TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Dolencias (Dolencia) ----------
CREATE TABLE IF NOT EXISTS ailments (
  id                      VARCHAR(32) NOT NULL PRIMARY KEY,
  nombre                  VARCHAR(255) NOT NULL,
  nombre_corto            VARCHAR(120) NULL,
  icono                   VARCHAR(60)  NULL,
  sinonimos               JSON NULL,
  descripcion_corta       TEXT NULL,
  sintomas_frecuentes     JSON NULL,
  servicios_relacionados  JSON NULL,
  medicamentos_alivio     JSON NULL,
  medicamentos_tratamiento JSON NULL,
  aviso_principal         TEXT NULL,
  aviso_urgencia          TEXT NULL,
  prevencion              TEXT NULL,
  mostrar_en_portada      TINYINT(1) NOT NULL DEFAULT 0,
  orden                   INT NOT NULL DEFAULT 0,
  activo                  TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Stock por farmacia (StockFarmacia) ----------
-- El stock real es privado; las filas demo se añaden con la migración 005.
CREATE TABLE IF NOT EXISTS pharmacy_stock (
  id            VARCHAR(32) NOT NULL PRIMARY KEY,
  farmacia_id   VARCHAR(32) NULL,
  medicine_id   VARCHAR(32) NULL,
  disponible    VARCHAR(20) NULL,
  precio_xaf    INT NULL,
  unidad_precio VARCHAR(40) NULL,
  cantidad      INT NULL,
  is_demo       TINYINT(1) NOT NULL DEFAULT 0,
  updated_date  DATETIME NULL,
  INDEX idx_stk_farmacia (farmacia_id),
  INDEX idx_stk_medicine (medicine_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Listas de medicamentos (MedicineList) ----------
CREATE TABLE IF NOT EXISTS medicine_lists (
  id            VARCHAR(32) NOT NULL PRIMARY KEY,
  name          VARCHAR(255) NULL,
  medicines     JSON NULL,
  user_id       VARCHAR(32) NULL,
  created_date  DATETIME NULL,
  updated_date  DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
