// Report series are read from readings_hourly (kept 1 year) plus whatever raw rows have not been
// aggregated yet, so old ranges survive the 30-day raw cleanup and the current hour still shows.
import type postgres from "postgres"
import { PARAMETER_TO_COLUMN } from "./thresholds"

export interface SeriesQuery {
  deviceId: number
  module: "environmental" | "water_level"
  /** ignored for water_level */
  readingType: string
  start: Date
  end: Date
}

/** Table/column a series comes from, or null for an unknown reading type. Both are whitelisted identifiers. */
export function seriesSource(module: string, readingType: string | null) {
  if (module === "water_level") {
    return { table: "water_level_readings", column: "water_level", readingType: "water_level" }
  }
  const column = readingType ? PARAMETER_TO_COLUMN[readingType] : undefined
  if (module !== "environmental" || !column || column === "water_level") return null
  return { table: "environmental_readings", column, readingType: readingType as string }
}

/** Sub-query yielding one row per hour: hour_start, avg_value, min_value, max_value, sample_count. */
export function hourlyRows(sql: postgres.Sql, q: SeriesQuery) {
  const src = seriesSource(q.module, q.readingType)
  if (!src) throw new Error("Unknown series")
  const start = q.start.toISOString()
  const end = q.end.toISOString()
  const same = sql`h.device_id = ${q.deviceId} AND h.module_type = ${q.module} AND h.reading_type = ${src.readingType}`
  return sql`
    SELECT h.hour_start, h.avg_value, h.min_value, h.max_value, h.sample_count
    FROM readings_hourly h
    WHERE ${same} AND h.hour_start >= ${start} AND h.hour_start <= ${end}
    UNION ALL
    SELECT date_trunc('hour', r.created_at), AVG(r.${sql(src.column)}), MIN(r.${sql(src.column)}),
           MAX(r.${sql(src.column)}), COUNT(*)::int
    FROM ${sql(src.table)} r
    WHERE r.device_id = ${q.deviceId} AND r.${sql(src.column)} IS NOT NULL
      AND r.created_at >= ${start} AND r.created_at <= ${end}
      AND NOT EXISTS (SELECT 1 FROM readings_hourly h WHERE ${same} AND h.hour_start = date_trunc('hour', r.created_at))
    GROUP BY date_trunc('hour', r.created_at)
  `
}

/** Parse ?startDate/&endDate (or ?days). Returns null for unusable dates. */
export function parseRange(params: URLSearchParams, defaultDays = 30): { start: Date; end: Date } | null {
  const end = params.get("endDate") ? new Date(params.get("endDate")!) : new Date()
  const days = Math.min(Math.max(Number.parseInt(params.get("days") || "") || defaultDays, 1), 366)
  const start = params.get("startDate")
    ? new Date(params.get("startDate")!)
    : new Date(end.getTime() - days * 24 * 60 * 60 * 1000)
  return Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end ? null : { start, end }
}
