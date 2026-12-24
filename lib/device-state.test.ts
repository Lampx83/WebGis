import { describe, expect, it } from "vitest"
import { classifyDevice } from "./device-state"

const device = (status: string, worst_alert = 0, never_reported = false) => ({ status, worst_alert, never_reported })

describe("classifyDevice", () => {
  it("does not raise an alarm for a device that has never sent anything", () => {
    expect(classifyDevice(device("offline", 0, true))).toBe("unconnected")
    expect(classifyDevice(device("online", 0, true))).toBe("unconnected")
  })

  it("raises an alarm for a device that reported before and went silent", () => {
    expect(classifyDevice(device("offline"))).toBe("alarm")
    expect(classifyDevice(device("error"))).toBe("alarm")
  })

  it("keeps an explicit error or an active alert visible on a never-connected device", () => {
    expect(classifyDevice(device("error", 0, true))).toBe("alarm")
    expect(classifyDevice(device("offline", 3, true))).toBe("alarm")
    expect(classifyDevice(device("offline", 2, true))).toBe("warning")
  })

  it("is normal for a reporting device without alerts", () => {
    expect(classifyDevice(device("online"))).toBe("normal")
  })
})
