import type postgres from "postgres"
import { worstViolations, type ThresholdRow } from "./thresholds"

type Sql = postgres.Sql

const SEVERITY_FOR = { alert: "high", warning: "medium" } as const
const RANK: Record<string, number> = { low: 1, medium: 2, high: 3 }

export const thresholdAlertType = (parameter: string) => `threshold:${parameter}`

/**
 * Evaluate the device's enabled thresholds against a freshly stored reading and keep `alerts` in sync:
 *  - new violation          -> one active alert (plus an alert_threshold_violations row)
 *  - worse violation        -> the active alert is escalated
 *  - value back to normal   -> the active alert is resolved
 * Runs inside the caller's transaction so a reading never lands without its alert.
 * `values` is keyed by reading column name (e.g. air_quality_index, water_level).
 */
export async function applyThresholdAlerts(tx: Sql, deviceId: number, values: Record<string, number | null>) {
  const thresholds = await tx`
    SELECT id, parameter_type, warning_threshold, alert_threshold, comparison_operator
    FROM threshold_configurations
    WHERE device_id = ${deviceId} AND enabled = true
  `

  const results = worstViolations(thresholds as unknown as (ThresholdRow & { id: number })[], values)
  for (const [parameter, { value, violation, rule: th }] of results) {
    const type = thresholdAlertType(parameter)

    const [active] = await tx`
      SELECT id, severity FROM alerts
      WHERE device_id = ${deviceId} AND alert_type = ${type} AND status = 'active'
      ORDER BY created_at DESC LIMIT 1
    `

    if (!violation) {
      if (active) {
        await tx`UPDATE alerts SET status = 'resolved', resolved_at = NOW() WHERE id = ${active.id}`
      }
      continue
    }

    const severity = SEVERITY_FOR[violation]
    const limit = violation === "alert" ? th.alert_threshold : th.warning_threshold
    const title = `${violation === "alert" ? "Vượt ngưỡng báo động" : "Vượt ngưỡng cảnh báo"}: ${th.parameter_type}`
    const description = `${th.parameter_type} = ${value} (ngưỡng ${th.comparison_operator} ${limit})`

    let alertId: number
    if (!active) {
      const [row] = await tx`
        INSERT INTO alerts (device_id, alert_type, title, description, severity)
        VALUES (${deviceId}, ${type}, ${title}, ${description}, ${severity})
        RETURNING id
      `
      alertId = row.id
    } else if (RANK[severity] > RANK[active.severity] ) {
      await tx`UPDATE alerts SET severity = ${severity}, title = ${title}, description = ${description} WHERE id = ${active.id}`
      alertId = active.id
    } else {
      continue // already alerting at this level or worse: no duplicate rows
    }

    await tx`
      INSERT INTO alert_threshold_violations (device_id, parameter_type, current_value, threshold_value, violation_type, alert_id)
      VALUES (${deviceId}, ${th.parameter_type}, ${value}, ${limit}, ${violation}, ${alertId})
    `
  }
}

/** After a threshold is disabled or deleted nothing would ever resolve its alert, so do it now. */
export async function resolveOrphanedThresholdAlerts(sql: Sql, deviceId: number, parameter: string) {
  await sql`
    UPDATE alerts SET status = 'resolved', resolved_at = NOW()
    WHERE device_id = ${deviceId} AND alert_type = ${thresholdAlertType(parameter)} AND status = 'active'
      AND NOT EXISTS (
        SELECT 1 FROM threshold_configurations
        WHERE device_id = ${deviceId} AND parameter_type = ${parameter} AND enabled = true
      )
  `
}
