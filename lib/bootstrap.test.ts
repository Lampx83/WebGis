import { describe, expect, it } from "vitest"
import { planAdminBootstrap } from "./bootstrap"

describe("planAdminBootstrap", () => {
  it("never touches a database that already has users", () => {
    expect(planAdminBootstrap(3, { ADMIN_INITIAL_PASSWORD: "a-long-password" })).toMatchObject({ create: false })
  })
  it("creates nothing without a configured password", () => {
    expect(planAdminBootstrap(0, {})).toMatchObject({ create: false, reason: "no_password" })
  })
  it("rejects a weak password", () => {
    expect(planAdminBootstrap(0, { ADMIN_INITIAL_PASSWORD: "short" })).toMatchObject({
      create: false,
      reason: "weak_password",
    })
  })
  it("creates the admin with the configured name", () => {
    expect(planAdminBootstrap(0, { ADMIN_USERNAME: " quantri ", ADMIN_INITIAL_PASSWORD: "a-long-password" })).toEqual({
      create: true,
      username: "quantri",
      password: "a-long-password",
    })
  })
})
