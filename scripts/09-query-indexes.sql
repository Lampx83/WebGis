-- Indexes for the queries the app actually runs. Idempotent: safe on an existing database.
CREATE INDEX IF NOT EXISTS idx_hourly_series ON readings_hourly (device_id, module_type, reading_type, hour_start);
CREATE INDEX IF NOT EXISTS idx_alerts_active ON alerts (device_id, alert_type) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_detections_created ON object_detection_events (created_at DESC);
