/** A database id (positive 32-bit integer) from a URL or JSON value; null when it is anything else. */
export function parseId(value: unknown): number | null {
  if (typeof value !== "number" && !(typeof value === "string" && /^\d+$/.test(value))) return null
  const n = Number(value)
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : null
}
