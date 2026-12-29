import { parseId } from "@/lib/params"
import { getDb, isDbAvailable } from "@/lib/db"
import { hourlyRows, parseRange, seriesSource } from "@/lib/series"

// Reports are read in Vietnam time; timestamps are stored as UTC.
const TZ = "Asia/Ho_Chi_Minh"
const MAX_ROWS = 10000 // a year of hourly values is 8784

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const deviceId = parseId(searchParams.get("deviceId") || "1")
    if (deviceId === null) return Response.json({ error: "Invalid device id", data: [] }, { status: 400 })
    const moduleType = searchParams.get("moduleType") // 'environmental', 'water_level', 'camera'
    const readingType = searchParams.get("readingType")
    const aggregation = searchParams.get("aggregation") || "hourly" // hourly, daily

    if (!isDbAvailable()) {
      return Response.json({ error: "Database not available", data: [] }, { status: 503 })
    }
    const range = parseRange(searchParams)
    if (!range) return Response.json({ error: "Invalid date range", data: [] }, { status: 400 })
    const sql = getDb()

    if (moduleType === "camera") {
      const data = await sql`
        SELECT device_id,
               to_char((created_at AT TIME ZONE 'UTC') AT TIME ZONE ${TZ}, 'YYYY-MM-DD') AS date,
               event_type, severity, COUNT(*)::int AS count
        FROM camera_events
        WHERE device_id = ${deviceId}
          AND created_at >= ${range.start.toISOString()}
          AND created_at <= ${range.end.toISOString()}
        GROUP BY 1, 2, 3, 4
        ORDER BY 2
        LIMIT ${MAX_ROWS}
      `
      return Response.json({ success: true, data })
    }

    if (!seriesSource(moduleType || "", readingType)) {
      return Response.json({ error: "Invalid moduleType or readingType", data: [] }, { status: 400 })
    }
    const rows = hourlyRows(sql, {
      deviceId,
      module: moduleType as "environmental" | "water_level",
      readingType: readingType || "water_level",
      ...range,
    })

    const data =
      aggregation === "daily"
        ? await sql`
            SELECT to_char((hour_start AT TIME ZONE 'UTC') AT TIME ZONE ${TZ}, 'YYYY-MM-DD') AS date,
                   ROUND((SUM(avg_value * sample_count) / NULLIF(SUM(sample_count), 0))::numeric, 2) AS avg_value,
                   ROUND(MIN(min_value)::numeric, 2) AS min_value,
                   ROUND(MAX(max_value)::numeric, 2) AS max_value,
                   SUM(sample_count)::int AS sample_count
            FROM (${rows}) s
            GROUP BY 1
            ORDER BY 1
            LIMIT ${MAX_ROWS}
          `
        : await sql`
            SELECT hour_start::timestamp AS hour_start,
                   ROUND(avg_value::numeric, 2) AS avg_value,
                   ROUND(min_value::numeric, 2) AS min_value,
                   ROUND(max_value::numeric, 2) AS max_value,
                   sample_count
            FROM (${rows}) s
            ORDER BY hour_start
            LIMIT ${MAX_ROWS}
          `

    return Response.json({ success: true, data })
  } catch (error) {
    console.error("Error fetching historical data:", error)
    return Response.json({ error: "Failed to fetch historical data", data: [] }, { status: 500 })
  }
}
