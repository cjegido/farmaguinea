-- Aggregate usage counters only; no visitor, IP, location, or search-term data.
CREATE TABLE IF NOT EXISTS analytics_daily (
  event_date DATE NOT NULL,
  event_name VARCHAR(40) NOT NULL,
  dimension VARCHAR(40) NOT NULL DEFAULT '',
  event_count BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (event_date, event_name, dimension),
  INDEX idx_analytics_event_date (event_name, event_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
