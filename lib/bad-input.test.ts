// Public endpoints must answer bad input with 4xx, not a database error turned into 500.
// No DATABASE_URL here: the input has to be rejected before the database is touched.
import { describe, expect, it } from "vitest"
import { GET as getDevice } from "../app/api/devices/[id]/route"
import { GET as getEvents } from "../app/api/devices/[id]/events/route"
import { GET as getReadings } from "../app/api/devices/[id]/readings/route"
import { GET as getHistorical } from "../app/api/reports/historical/route"
import { GET as getStatistics } from "../app/api/reports/statistics/route"
import { POST as check } from "../app/api/thresholds/check/route"
import { POST as checkWindow } from "../app/api/thresholds/check-window/route"
import { parseId } from "./params"

const BAD_IDS = ["abc", "1abc", "-1", "0", "99999999999"]
const url = (path: string) => new Request("http://test" + path)
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const post = (body: string) => new Request("http://test", { method: "POST", body })

describe("parseId", () => {
  it("accepts positive 32-bit integers, as number or string", () => {
    expect(parseId("7")).toBe(7)
    expect(parseId(7)).toBe(7)
  })
  it("rejects everything else", () => {
    for (const v of [...BAD_IDS, "", "1.5", 1.5, null, undefined, {}]) expect(parseId(v)).toBeNull()
  })
})

describe("bad input on public endpoints", () => {
  it.each(BAD_IDS)("device id %s is rejected", async (id) => {
    for (const GET of [getDevice, getEvents, getReadings]) {
      expect((await GET(url("/x"), ctx(id))).status).toBe(400)
    }
    for (const GET of [getHistorical, getStatistics]) {
      const res = await GET(url(`/x?deviceId=${id}&moduleType=environmental&readingType=temperature`))
      expect(res.status).toBe(400)
    }
  })

  it("threshold checks reject broken JSON and non-numeric values", async () => {
    for (const POST of [check, checkWindow]) {
      expect((await POST(post("{"))).status).toBe(400)
      expect((await POST(post("null"))).status).toBe(400)
      const body = { device_id: "abc", parameter_type: "wind_speed", current_value: 1 }
      expect((await POST(post(JSON.stringify(body)))).status).toBe(400)
    }
    const body = { device_id: 1, parameter_type: "wind_speed", current_value: "nóng" }
    expect((await check(post(JSON.stringify(body)))).status).toBe(400)
  })
})
