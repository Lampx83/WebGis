// First-run provisioning of the administrator account.
//
// There is deliberately no built-in password: a fresh install gets its first admin from
// ADMIN_INITIAL_PASSWORD (and optionally ADMIN_USERNAME). Databases that already contain
// users are left untouched.
import { hashPassword, validateNewPassword } from "./auth"
import { getDb, isDbAvailable } from "./db"

export type BootstrapPlan =
  | { create: false; reason: "has_users" | "no_password" | "weak_password"; message?: string }
  | { create: true; username: string; password: string }

/** Pure decision, kept separate from the database so it can be tested. */
export function planAdminBootstrap(
  userCount: number,
  env: { ADMIN_USERNAME?: string; ADMIN_INITIAL_PASSWORD?: string },
): BootstrapPlan {
  if (userCount > 0) return { create: false, reason: "has_users" }
  const password = env.ADMIN_INITIAL_PASSWORD
  if (!password) return { create: false, reason: "no_password" }
  const invalid = validateNewPassword(password)
  if (invalid) return { create: false, reason: "weak_password", message: invalid }
  return { create: true, username: env.ADMIN_USERNAME?.trim() || "admin", password }
}

export async function ensureAdmin(attempts = 5, delayMs = 3000): Promise<void> {
  if (!isDbAvailable()) return
  for (let i = 1; i <= attempts; i++) {
    try {
      const sql = getDb()
      const [{ count }] = await sql`SELECT COUNT(*)::int AS count FROM users`
      const plan = planAdminBootstrap(count, process.env as Record<string, string | undefined>)
      if (!plan.create) {
        if (plan.reason !== "has_users") {
          console.warn(
            `[startup] No user account exists. Set ADMIN_INITIAL_PASSWORD and restart to create one. ${plan.message ?? ""}`,
          )
        }
        return
      }
      await sql`
        INSERT INTO users (username, password_hash, full_name, role)
        VALUES (${plan.username}, ${await hashPassword(plan.password)}, ${"Quản trị hệ thống"}, 'admin')
        ON CONFLICT (username) DO NOTHING
      `
      console.log("[startup] Created the initial administrator account.")
      return
    } catch (e) {
      if (i === attempts) console.error("[startup] Could not check the administrator account:", (e as Error).message)
      else await new Promise((r) => setTimeout(r, delayMs))
    }
  }
}
