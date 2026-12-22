// Pure threshold logic shared by the API routes and the ingest-time alerting.

export type Violation = "alert" | "warning" | null

/**
 * Compare a value against a (warning, alert) pair.
 * `alert` wins over `warning`; unknown operators never violate.
 */
export function evaluateThreshold(value: number, operator: string, warning: number, alert: number): Violation {
  let cmp: (a: number, b: number) => boolean
  switch (operator) {
    case ">":
      cmp = (a, b) => a > b
      break
    case "<":
      cmp = (a, b) => a < b
      break
    case ">=":
      cmp = (a, b) => a >= b
      break
    case "<=":
      cmp = (a, b) => a <= b
      break
    default:
      return null
  }
  if (cmp(value, alert)) return "alert"
  if (cmp(value, warning)) return "warning"
  return null
}

/** threshold_configurations.parameter_type -> column of the reading row that holds its value. */
export const PARAMETER_TO_COLUMN: Record<string, string> = {
  temperature: "temperature",
  humidity: "humidity",
  wind_speed: "wind_speed",
  rainfall: "rainfall",
  aqi: "air_quality_index",
  pm25: "pm25",
  pm10: "pm10",
  water_level: "water_level",
}

export const COMPARISON_OPERATORS = [">", ">=", "<", "<="]

export interface ThresholdInput {
  parameter_type: string
  comparison_operator: string
  warning_threshold: number
  alert_threshold: number
}

/** Returns an error message (Vietnamese) when a threshold could never work, otherwise null. */
export function validateThreshold(t: ThresholdInput): string | null {
  if (!PARAMETER_TO_COLUMN[t.parameter_type]) return "Thông số không hợp lệ"
  if (!COMPARISON_OPERATORS.includes(t.comparison_operator)) return "Phép so sánh không hợp lệ"
  if (![t.warning_threshold, t.alert_threshold].every((n) => typeof n === "number" && Number.isFinite(n))) {
    return "Ngưỡng phải là số"
  }
  const rising = t.comparison_operator.startsWith(">")
  if (rising ? t.alert_threshold < t.warning_threshold : t.alert_threshold > t.warning_threshold) {
    return "Ngưỡng báo động phải nghiêm trọng hơn ngưỡng cảnh báo"
  }
  return null
}

export interface ThresholdRow {
  parameter_type: string
  warning_threshold: number
  alert_threshold: number
  comparison_operator: string
}

/**
 * A parameter may have several rules (e.g. "too low" and "too high"). Judge them together so one
 * rule that is satisfied cannot resolve the alert another one raised.
 */
export function worstViolations<T extends ThresholdRow>(
  rules: readonly T[],
  values: Record<string, number | null>,
): Map<string, { value: number; violation: Violation; rule: T }> {
  const out = new Map<string, { value: number; violation: Violation; rule: T }>()
  for (const rule of rules) {
    const column = PARAMETER_TO_COLUMN[rule.parameter_type]
    const value = column ? values[column] : undefined
    if (value === undefined || value === null) continue // parameter not part of this reading
    const violation = evaluateThreshold(value, rule.comparison_operator, rule.warning_threshold, rule.alert_threshold)
    const current = out.get(rule.parameter_type)
    if (!current || violation === "alert" || (violation === "warning" && current.violation === null)) {
      out.set(rule.parameter_type, { value, violation, rule })
    }
  }
  return out
}
