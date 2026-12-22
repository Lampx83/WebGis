import { getDb, isDbAvailable } from "@/lib/db"
import { authorize } from "@/lib/authz"
import { recordAudit } from "@/lib/audit"

/** Close an alert by hand (manual alerts, or ones whose cause no longer reports). */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorize(request)
  if (!auth.ok) return auth.response
  try {
    const { id } = await params
    const { status } = await request.json().catch(() => ({}))
    if (status !== "resolved" && status !== "dismissed") {
      return Response.json({ error: "status must be resolved or dismissed" }, { status: 400 })
    }
    if (!isDbAvailable()) {
      return Response.json({ error: "Database not configured" }, { status: 503 })
    }

    const sql = getDb()
    const resolvedBy = auth.actor.kind === "user" ? auth.actor.id : null
    const [alert] = await sql`
      UPDATE alerts SET status = ${status}, resolved_at = NOW(), resolved_by = ${resolvedBy}
      WHERE id = ${Number.parseInt(id) || 0} AND status = 'active'
      RETURNING *
    `
    if (!alert) return Response.json({ error: "Không có cảnh báo đang hoạt động với mã này" }, { status: 404 })

    await recordAudit(auth.actor, {
      action: status === "resolved" ? "alert.resolve" : "alert.dismiss",
      resource_type: "alert",
      resource_id: alert.id,
      changes: { device_id: alert.device_id, alert_type: alert.alert_type },
    })
    return Response.json(alert)
  } catch (error) {
    console.error("Error updating alert:", error)
    return Response.json({ error: "Failed to update alert" }, { status: 500 })
  }
}
