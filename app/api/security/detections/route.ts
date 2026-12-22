import type postgres from "postgres"
import { getDb, isDbAvailable } from "@/lib/db"
import { authorize } from "@/lib/authz"

interface DetectionPayload {
  device_id: number
  detection_type: string
  confidence_score: number
  detected_objects: string
  image_url?: string
  video_url?: string
  video_duration?: number
  location_description?: string
  severity: string
}

const MOCK_DETECTIONS = [
  {
    id: 1,
    device_id: 3,
    detection_type: "unauthorized_access",
    confidence_score: 95.2,
    detected_objects: '["person", "suspicious_bag"]',
    image_url: "/api/placeholder?height=200&width=300&query=unauthorized+person",
    video_url: null,
    severity: "high",
    created_at: new Date(Date.now() - 5 * 60000).toISOString(),
    processed: false,
  },
  {
    id: 2,
    device_id: 4,
    detection_type: "vessel",
    confidence_score: 88.5,
    detected_objects: '["cargo_vessel", "container_ship"]',
    image_url: "/api/placeholder?height=200&width=300&query=cargo+vessel",
    video_url: null,
    severity: "medium",
    created_at: new Date(Date.now() - 15 * 60000).toISOString(),
    processed: true,
  },
]

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = Math.min(Math.max(Number.parseInt(searchParams.get("limit") || "50") || 50, 1), 500)
    const processed = searchParams.get("processed")
    const severity = searchParams.get("severity")

    if (!isDbAvailable()) {
      return Response.json(MOCK_DETECTIONS.slice(0, limit))
    }

    const sql = getDb()
    // All supplied filters apply together (they used to overwrite one another).
    const conditions = []
    if (processed !== null) conditions.push(sql`processed = ${processed === "true"}`)
    if (severity) conditions.push(sql`severity = ${severity}`)
    const where = conditions.length
      ? sql`WHERE ${conditions.reduce((acc, c) => sql`${acc} AND ${c}`)}`
      : sql``

    const detections = await sql`
      SELECT * FROM object_detection_events
      ${where}
      ORDER BY created_at DESC
      LIMIT ${limit}
    `
    return Response.json(detections)
  } catch (error) {
    console.error("Error fetching detections:", error)
    return Response.json({ error: "Failed to fetch detections" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await authorize(request)
  if (!auth.ok) return auth.response
  try {
    const payload: DetectionPayload = await request.json()

    if (!payload.device_id || !payload.detection_type || payload.confidence_score === undefined) {
      return Response.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!isDbAvailable()) {
      return Response.json(
        {
          id: Math.random(),
          ...payload,
          created_at: new Date().toISOString(),
          processed: false,
        },
        { status: 201 },
      )
    }

    const severity = payload.severity || "medium"
    if (!["low", "medium", "high"].includes(severity)) {
      return Response.json({ error: "severity must be low, medium or high" }, { status: 400 })
    }
    const confidence = Number(payload.confidence_score)
    if (!Number.isFinite(confidence) || confidence < 0 || confidence > 100) {
      return Response.json({ error: "confidence_score must be a number from 0 to 100" }, { status: 400 })
    }
    const objects = Array.isArray(payload.detected_objects)
      ? JSON.stringify(payload.detected_objects)
      : (payload.detected_objects ?? null)

    const sql = getDb()
    const [device] = await sql`SELECT id, name FROM devices WHERE id = ${Number(payload.device_id) || 0}`
    if (!device) return Response.json({ error: "Device not found" }, { status: 404 })

    const result = await sql.begin(async (tx: postgres.TransactionSql) => {
      // A detection is also a heartbeat, otherwise a busy camera gets flagged as offline.
      await tx`UPDATE devices SET last_signal_time = NOW(), status = 'online', updated_at = NOW() WHERE id = ${device.id}`

      let alertId: number | null = null
      if (severity === "high") {
        const [active] = await tx`
          SELECT id FROM alerts WHERE device_id = ${device.id} AND alert_type = 'security_detection' AND status = 'active' LIMIT 1
        `
        const [alert] = active
          ? [active]
          : await tx`
              INSERT INTO alerts (device_id, alert_type, title, description, severity)
              VALUES (${device.id}, 'security_detection', ${"Phát hiện an ninh: " + device.name},
                      ${String(payload.detection_type).slice(0, 100)}, 'high')
              RETURNING id
            `
        alertId = alert.id
      }

      return tx`
        INSERT INTO object_detection_events 
        (device_id, detection_type, confidence_score, detected_objects, image_url, video_url, video_duration, location_description, severity, alert_id)
        VALUES (
          ${device.id},
          ${payload.detection_type},
          ${confidence},
          ${objects},
          ${payload.image_url || null},
          ${payload.video_url || null},
          ${payload.video_duration ?? null},
          ${payload.location_description || null},
          ${severity},
          ${alertId}
        )
        RETURNING *
      `
    })

    return Response.json(result[0], { status: 201 })
  } catch (error) {
    console.error("Error creating detection:", error)
    return Response.json({ error: "Failed to create detection" }, { status: 500 })
  }
}
