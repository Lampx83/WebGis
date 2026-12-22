export const DEVICE_TYPES = ["weather", "camera", "water_level"]

/** Returns an error message (Vietnamese) for a device payload that must not be stored, otherwise null. */
export function validateDevice(d: { name: unknown; type: unknown; latitude: unknown; longitude: unknown }): string | null {
  if (typeof d.name !== "string" || !d.name.trim() || d.name.length > 255) return "Tên thiết bị không hợp lệ"
  if (!DEVICE_TYPES.includes(d.type as string)) return "Loại thiết bị không hợp lệ"
  const within = (v: unknown, limit: number) => v !== "" && v !== null && Number.isFinite(Number(v)) && Math.abs(Number(v)) <= limit
  if (!within(d.latitude, 90) || !within(d.longitude, 180)) return "Tọa độ không hợp lệ"
  return null
}
