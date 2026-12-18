ALTER TABLE pharmacies
  ADD COLUMN IF NOT EXISTS demo_weekly_schedule JSON NULL AFTER weekly_schedule,
  ADD COLUMN IF NOT EXISTS demo_on_duty TINYINT(1) NOT NULL DEFAULT 0 AFTER duty_shifts;
