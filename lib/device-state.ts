export type DeviceState = "normal" | "warning" | "alarm" | "unconnected"

/**
 * How a device counts on the dashboard. `worst_alert` is the highest severity of its active
 * alerts (3 high, 2 medium, 1 low, 0 none); `never_reported` means no signal since it was
 * registered, which is not an outage and must not raise an alarm on its own.
 */
export function classifyDevice(d: { status: string; worst_alert: number; never_reported: boolean }): DeviceState {
  if (d.status === "error" || d.worst_alert >= 3) return "alarm"
  if (d.worst_alert >= 1) return "warning"
  if (d.never_reported) return "unconnected"
  return d.status === "offline" ? "alarm" : "normal"
}
