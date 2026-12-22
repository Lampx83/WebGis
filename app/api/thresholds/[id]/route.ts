import { getDb, isDbAvailable } from "@/lib/db"
import { authorize } from "@/lib/authz"
import { validateThreshold } from "@/lib/thresholds"
import { resolveOrphanedThresholdAlerts } from "@/lib/alerting"
import { THRESHOLD_FIELDS, diffRecords, recordAudit, summarize } from "@/lib/audit"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    if (!isDbAvailable()) {
      return Response.json({ error: "Database not configured" }, { status: 503 })
    }

    const sql = getDb()
    const result = await sql`
      SELECT * FROM threshold_configurations WHERE id = ${Number.parseInt(id)}
    `

    if (!result.length) {
      return Response.json({ error: "Threshold not found" }, { status: 404 })
    }

    return Response.json(result[0])
  } catch (error) {
    console.error("Error fetching threshold:", error)
    return Response.json({ error: "Failed to fetch threshold" }, { status: 500 })
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorize(request)
  if (!auth.ok) return auth.response
  try {
    const { id } = await params
    const body = await request.json()
    const { warning_threshold, alert_threshold, comparison_operator, enabled, description } = body

    if (!isDbAvailable()) {
      return Response.json({ error: "Database not configured" }, { status: 503 })
    }

    const sql = getDb()
    const [before] = await sql`SELECT * FROM threshold_configurations WHERE id = ${Number.parseInt(id) || 0}`
    if (!before) return Response.json({ error: "Threshold not found" }, { status: 404 })

    // Partial update: anything absent from the body keeps its current value.
    const next = {
      parameter_type: before.parameter_type,
      warning_threshold: warning_threshold === undefined ? before.warning_threshold : Number(warning_threshold),
      alert_threshold: alert_threshold === undefined ? before.alert_threshold : Number(alert_threshold),
      comparison_operator: comparison_operator ?? before.comparison_operator,
      enabled: typeof enabled === "boolean" ? enabled : before.enabled,
      description: description === undefined ? before.description : description || null,
    }
    const problem = validateThreshold(next)
    if (problem) return Response.json({ error: problem }, { status: 400 })

    const result = await sql`
      UPDATE threshold_configurations 
      SET warning_threshold = ${next.warning_threshold},
          alert_threshold = ${next.alert_threshold},
          comparison_operator = ${next.comparison_operator},
          enabled = ${next.enabled},
          description = ${next.description},
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ${before.id}
      RETURNING *
    `
    if (!next.enabled) await resolveOrphanedThresholdAlerts(sql, before.device_id, before.parameter_type)

    const changes = diffRecords(before, result[0], THRESHOLD_FIELDS)
    if (changes) {
      await recordAudit(auth.actor, { action: "threshold.update", resource_type: "threshold", resource_id: result[0].id, changes })
    }
    return Response.json(result[0])
  } catch (error) {
    console.error("Error updating threshold:", error)
    return Response.json({ error: "Failed to update threshold" }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorize(request)
  if (!auth.ok) return auth.response
  try {
    const { id } = await params

    if (!isDbAvailable()) {
      return Response.json({ error: "Database not configured" }, { status: 503 })
    }

    const sql = getDb()
    const deleted = await sql`
      DELETE FROM threshold_configurations WHERE id = ${Number.parseInt(id)} RETURNING *
    `
    if (deleted[0]) {
      await resolveOrphanedThresholdAlerts(sql, deleted[0].device_id, deleted[0].parameter_type)
      await recordAudit(auth.actor, {
        action: "threshold.delete",
        resource_type: "threshold",
        resource_id: deleted[0].id,
        changes: { before: summarize(deleted[0], THRESHOLD_FIELDS) },
      })
    }

    return Response.json({ success: true })
  } catch (error) {
    console.error("Error deleting threshold:", error)
    return Response.json({ error: "Failed to delete threshold" }, { status: 500 })
  }
}
