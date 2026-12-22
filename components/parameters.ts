// Display metadata for reading / threshold parameters (keys follow lib/thresholds.ts).
const PARAMETERS: Record<string, { labelKey: string; unit: string }> = {
  temperature: { labelKey: "temperature", unit: "°C" },
  humidity: { labelKey: "humidity", unit: "%" },
  wind_speed: { labelKey: "windSpeed", unit: "m/s" },
  rainfall: { labelKey: "rainfall", unit: "mm" },
  aqi: { labelKey: "aqi", unit: "" },
  pm25: { labelKey: "pm25", unit: "μg/m³" },
  pm10: { labelKey: "pm10", unit: "μg/m³" },
  water_level: { labelKey: "waterLevel", unit: "m" },
}

export function parameterLabel(parameter: string, t: (section: string, key: string) => string): string {
  const meta = PARAMETERS[parameter]
  return meta ? t("thresholds", meta.labelKey) : parameter
}

export function parameterUnit(parameter: string): string {
  return PARAMETERS[parameter]?.unit ?? ""
}

/** Parameters a device of this type actually reports (cameras report none). */
export function parametersForDeviceType(type: string): string[] {
  if (type === "water_level") return ["water_level"]
  if (type === "weather") return ["temperature", "humidity", "wind_speed", "rainfall", "aqi", "pm25", "pm10"]
  return []
}
