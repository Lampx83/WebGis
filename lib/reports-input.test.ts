import { describe, expect, it } from "vitest"
import { validateDevice } from "./device-input"
import { parseRange, seriesSource } from "./series"
import { validateThreshold, worstViolations } from "./thresholds"

describe("seriesSource", () => {
  it("maps only known reading types to columns", () => {
    expect(seriesSource("environmental", "aqi")).toMatchObject({ column: "air_quality_index" })
    expect(seriesSource("environmental", "1; DROP TABLE users")).toBeNull()
    expect(seriesSource("environmental", "water_level")).toBeNull()
    expect(seriesSource("other", "aqi")).toBeNull()
  })
})

describe("parseRange", () => {
  it("rejects garbage and reversed ranges", () => {
    expect(parseRange(new URLSearchParams("startDate=abc"))).toBeNull()
    expect(parseRange(new URLSearchParams("startDate=2026-02-02&endDate=2026-01-01"))).toBeNull()
  })
  it("honours days", () => {
    const r = parseRange(new URLSearchParams("days=7&endDate=2026-01-08T00:00:00Z"))!
    expect(r.start.toISOString()).toBe("2026-01-01T00:00:00.000Z")
  })
})

describe("threshold rules", () => {
  const low = { parameter_type: "temperature", comparison_operator: "<", warning_threshold: 15, alert_threshold: 10 }
  const high = { parameter_type: "temperature", comparison_operator: ">", warning_threshold: 35, alert_threshold: 40 }

  it("a satisfied rule does not cancel a violated one, in either order", () => {
    for (const rules of [[low, high], [high, low]]) {
      expect(worstViolations(rules, { temperature: 42 }).get("temperature")?.violation).toBe("alert")
    }
  })
  it("rejects unusable thresholds", () => {
    expect(validateThreshold(high)).toBeNull()
    expect(validateThreshold({ ...high, parameter_type: "windSpeed" })).not.toBeNull()
    expect(validateThreshold({ ...high, alert_threshold: 30 })).not.toBeNull()
    expect(validateThreshold({ ...low, comparison_operator: "=" })).not.toBeNull()
  })
})

describe("validateDevice", () => {
  const ok = { name: "Trạm 1", type: "weather", latitude: 20.8, longitude: "106.7" }
  it("accepts a normal device and rejects bad input", () => {
    expect(validateDevice(ok)).toBeNull()
    expect(validateDevice({ ...ok, type: "drone" })).not.toBeNull()
    expect(validateDevice({ ...ok, latitude: "" })).not.toBeNull()
    expect(validateDevice({ ...ok, longitude: 400 })).not.toBeNull()
  })
})
