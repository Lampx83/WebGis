// The inline <head> script decides the holiday colours before the first paint. Its rules mirror public/le-hoi.js.
import { describe, expect, it } from "vitest"
import { SEASON_SCRIPT } from "./season"

function run(at: string, { path = "/", search = "", off = null as string | null, framed = false } = {}) {
  const attrs: Record<string, string> = {}
  const clicks: (() => void)[] = []
  const stored: Record<string, string> = off ? { "le-hoi-off:/": off } : {}
  const location = { pathname: path, search }
  const win: Record<string, unknown> = {}
  const top = {}
  class FakeDate extends Date {
    constructor(ms?: number) { super(ms ?? Date.parse(at)) }
    static now() { return Date.parse(at) }
  }
  new Function("window", "self", "top", "location", "document", "localStorage", "addEventListener", "setTimeout", "Date", SEASON_SCRIPT)(
    win,
    framed ? {} : top,
    top,
    location,
    { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v), removeAttribute: (k: string) => delete attrs[k] } },
    { getItem: (k: string) => stored[k] ?? null },
    (_: string, fn: () => void) => clicks.push(fn),
    (fn: () => void) => fn(),
    FakeDate,
  )
  return {
    season: () => attrs["data-mua"] ?? null,
    go: (next: string) => { location.pathname = next; (win.__season as () => void)() },
    turnOff: (value: string) => { stored["le-hoi-off:/"] = value; clicks.forEach((fn) => fn()) },
  }
}

describe("season script", () => {
  it("follows the Christmas window in Vietnam time", () => {
    expect(run("2026-12-14T16:59:00Z").season()).toBeNull()
    expect(run("2026-12-14T17:00:00Z").season()).toBe("noel")
    expect(run("2027-01-01T16:59:00Z").season()).toBe("noel")
    expect(run("2027-01-01T17:00:00Z").season()).toBeNull()
  })
  it("honours the off button, also in January for the previous year's season", () => {
    expect(run("2026-12-29T05:00:00Z", { off: "noel-2026" }).season()).toBeNull()
    expect(run("2027-01-01T05:00:00Z", { off: "noel-2026" }).season()).toBeNull()
    expect(run("2027-12-20T05:00:00Z", { off: "noel-2026" }).season()).toBe("noel")
  })
  it("honours ?le=", () => {
    expect(run("2026-07-01T05:00:00Z", { search: "?le=noel" }).season()).toBe("noel")
    expect(run("2026-12-29T05:00:00Z", { search: "?le=0" }).season()).toBeNull()
    expect(run("2026-12-29T05:00:00Z", { search: "?x=1&le=tet" }).season()).toBeNull()
    expect(run("2026-12-29T05:00:00Z", { search: "?le=noel", off: "noel-2026" }).season()).toBe("noel")
  })
  it("leaves the admin area and framed pages alone", () => {
    expect(run("2026-12-29T05:00:00Z", { path: "/admin/devices" }).season()).toBeNull()
    expect(run("2026-12-29T05:00:00Z", { framed: true }).season()).toBeNull()
  })
  it("updates on client navigation and on turning decorations off", () => {
    const page = run("2026-12-29T05:00:00Z")
    page.go("/admin")
    expect(page.season()).toBeNull()
    page.go("/reports")
    expect(page.season()).toBe("noel")
    page.turnOff("noel-2026")
    expect(page.season()).toBeNull()
  })
  it("stays tiny", () => expect(SEASON_SCRIPT.length).toBeLessThan(1024))
})
