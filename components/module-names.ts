const KNOWN_MODULES = ["air_quality", "cctv", "water_level", "maritime_security"]

// The database names modules by key; the no-database mock data uses English titles.
const TITLE_ALIASES: Record<string, string> = {
  "air pollution detection": "air_quality",
  "cctv monitoring": "cctv",
  "water level monitoring": "water_level",
  "maritime security": "maritime_security",
}

export function moduleKey(name: string): string {
  const lower = name.toLowerCase()
  return TITLE_ALIASES[lower] ?? lower
}

export function moduleLabel(name: string, t: (section: string, key: string) => string): string {
  const key = moduleKey(name)
  return KNOWN_MODULES.includes(key) ? t("moduleNames", key) : name.replace(/_/g, " ")
}
