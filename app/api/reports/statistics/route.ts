import { parseId } from "@/lib/params"
import { getDb, isDbAvailable } from "@/lib/db"
import { hourlyRows, parseRange, seriesSource } from "@/lib/series"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const deviceId = parseId(searchParams.get("deviceId") || "1")
    if (deviceId === null) return Response.json({ error: "Invalid device id", stats: {} }, { status: 400 })
    const moduleType = searchParams.get("moduleType")
    const readingType = searchParams.get("readingType")

    if (!isDbAvailable()) {
      return Response.json({ error: "Database not available", stats: {} }, { status: 503 })
    }
    const range = parseRange(searchParams)
    if (!range) return Response.json({ error: "Invalid date range", stats: {} }, { status: 400 })
    const period_days = Math.ceil((range.end.getTime() - range.start.getTime()) / (24 * 60 * 60 * 1000))
    const sql = getDb()

    if (moduleType === "camera") {
      const [stats] = await sql`
        SELECT COUNT(*)::int AS total_events,
               COUNT(*) FILTER (WHERE severity = 'high')::int AS high_severity,
               COUNT(*) FILTER (WHERE severity = 'medium')::int AS medium_severity,
               COUNT(*) FILTER (WHERE severity = 'low')::int AS low_severity
        FROM camera_events
        WHERE device_id = ${deviceId}
          AND created_at >= ${range.start.toISOString()}
          AND created_at <= ${range.end.toISOString()}
      `
      return Response.json({ success: true, stats, period_days })
    }

    const src = seriesSource(moduleType || "", readingType)
    if (!src) return Response.json({ error: "Invalid moduleType or readingType", stats: {} }, { status: 400 })
    const rows = hourlyRows(sql, {
      deviceId,
      module: moduleType as "environmental" | "water_level",
      readingType: src.readingType,
      ...range,
    })

    // avg/min/max/count cover the whole range; the standard deviation needs individual samples,
    // so it reflects only the raw rows still retained (null when there are none).
    const [stats] = await sql`
      SELECT ROUND((SUM(avg_value * sample_count) / NULLIF(SUM(sample_count), 0))::numeric, 2) AS avg_value,
             ROUND(MIN(min_value)::numeric, 2) AS min_value,
             ROUND(MAX(max_value)::numeric, 2) AS max_value,
             COALESCE(SUM(sample_count), 0)::int AS sample_count,
             (SELECT ROUND(STDDEV(${sql(src.column)})::numeric, 2) FROM ${sql(src.table)}
               WHERE device_id = ${deviceId}
                 AND created_at >= ${range.start.toISOString()}
                 AND created_at <= ${range.end.toISOString()}) AS std_dev
      FROM (${rows}) s
    `
    return Response.json({ success: true, stats, period_days })
  } catch (error) {
    console.error("Error calculating statistics:", error)
    return Response.json({ error: "Failed to calculate statistics", stats: {} }, { status: 500 })
  }
}
