import type postgres from "postgres"

/** Delete a device and every row referencing it, children first. Caller owns the transaction. */
export async function deleteDeviceCascade(tx: postgres.TransactionSql, id: number) {
  const detections = () => tx`SELECT id FROM object_detection_events WHERE device_id = ${id}`
  // The security log is kept; only its pointers to the removed detections are cleared.
  await tx`
    UPDATE security_audit_log SET detection_event_id = NULL, incident_id = NULL
    WHERE detection_event_id IN (${detections()})
       OR incident_id IN (SELECT id FROM intrusion_incidents WHERE detection_event_id IN (${detections()}))
  `
  await tx`DELETE FROM media_storage WHERE detection_event_id IN (${detections()})`
  await tx`DELETE FROM intrusion_incidents WHERE detection_event_id IN (${detections()})`
  await tx`DELETE FROM object_detection_events WHERE device_id = ${id}`
  await tx`DELETE FROM alert_threshold_violations WHERE device_id = ${id}`
  await tx`DELETE FROM threshold_configurations WHERE device_id = ${id}`
  await tx`DELETE FROM iot_data_logging WHERE device_id = ${id}`
  await tx`DELETE FROM environmental_anomalies WHERE device_id = ${id}`
  await tx`DELETE FROM readings_hourly WHERE device_id = ${id}`
  await tx`DELETE FROM readings_daily WHERE device_id = ${id}`
  await tx`DELETE FROM readings_monthly WHERE device_id = ${id}`
  await tx`DELETE FROM environmental_readings WHERE device_id = ${id}`
  await tx`DELETE FROM water_level_readings WHERE device_id = ${id}`
  await tx`DELETE FROM camera_events WHERE device_id = ${id}`
  await tx`DELETE FROM alerts WHERE device_id = ${id}`
  await tx`DELETE FROM devices WHERE id = ${id}`
}
