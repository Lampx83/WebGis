import { getDb, isDbAvailable } from "@/lib/db"
import { classifyDevice } from "@/lib/device-state"

const MOCK_STATUS = {
  modules: [
    {
      id: 1,
      name: "Air pollution detection",
      total_devices: 5,
      normal_count: 5,
      warning_count: 0,
      alarm_count: 0,
      updated_at: new Date().toISOString(),
    },
    {
      id: 2,
      name: "CCTV Monitoring",
      total_devices: 6,
      normal_count: 6,
      warning_count: 0,
      alarm_count: 0,
      updated_at: new Date().toISOString(),
    },
    {
      id: 3,
      name: "Water Level Monitoring",
      total_devices: 6,
      normal_count: 5,
      warning_count: 1,
      alarm_count: 0,
      updated_at: new Date().toISOString(),
    },
  ],
  summary: {
    total_devices: 17,
    normal_count: 16,
    warning_count: 1,
    alarm_count: 0,
  },
}

// Which device types feed each module row. Module names come from the seed scripts.
const MODULE_DEVICE_TYPES: Record<string, string[]> = {
  air_quality: ["weather"],
  cctv: ["camera"],
  water_level: ["water_level"],
  maritime_security: ["camera"],
}

export async function GET() {
  try {
    if (!isDbAvailable()) {
      return Response.json(MOCK_STATUS)
    }

    const sql = getDb()
    const modules = await sql`SELECT * FROM monitoring_modules ORDER BY name`

    // Live per-device state. Active alerts are collapsed to the worst severity per device.
    const devices = await sql`
      SELECT
        d.type,
        d.status,
        -- A new device gets last_signal_time = created_at; it moves on with the first real signal.
        (d.last_signal_time IS NULL OR d.last_signal_time <= d.created_at) AS never_reported,
        COALESCE(
          MAX(CASE a.severity WHEN 'high' THEN 3 WHEN 'medium' THEN 2 WHEN 'low' THEN 1 ELSE 0 END),
          0
        )::int AS worst_alert
      FROM devices d
      LEFT JOIN alerts a ON a.device_id = d.id AND a.status = 'active' AND a.resolved_at IS NULL
      GROUP BY d.id, d.type, d.status, d.last_signal_time, d.created_at
    `

    const live = modules.map((m: any) => {
      const types = MODULE_DEVICE_TYPES[m.name]
      // Unknown module name: keep whatever the row holds rather than reporting zeros.
      if (!types) return m
      const scoped = devices.filter((d: any) => types.includes(d.type))
      const counts = { normal: 0, warning: 0, alarm: 0, unconnected: 0 }
      for (const d of scoped) counts[classifyDevice(d as any)]++
      return {
        ...m,
        total_devices: scoped.length,
        normal_count: counts.normal,
        warning_count: counts.warning,
        alarm_count: counts.alarm,
        unconnected_count: counts.unconnected,
        updated_at: new Date().toISOString(),
      }
    })

    // Totals come from the device list: a camera feeds two modules but is still one device.
    const totals = { normal: 0, warning: 0, alarm: 0, unconnected: 0 }
    for (const d of devices) totals[classifyDevice(d as any)]++

    const status = {
      modules: live,
      summary: {
        total_devices: devices.length,
        normal_count: totals.normal,
        warning_count: totals.warning,
        alarm_count: totals.alarm,
        unconnected_count: totals.unconnected,
      },
    }

    return Response.json(status)
  } catch (error) {
    console.error("Error fetching monitoring status:", error)
    return Response.json({ error: "Failed to fetch monitoring status" }, { status: 500 })
  }
}
