import bcrypt from "bcryptjs"
import { getDb, isDbAvailable } from "./db"
import { signSession, type Role } from "./session"
import { fetchTokenVersion } from "./session-check"

export { COOKIE_NAME, verifySessionToken, roleAtLeast } from "./session"
export type { Role, SessionPayload } from "./session"

export interface AuthUser {
  id: number
  username: string
  email: string | null
  full_name: string | null
  role: Role
  is_active: boolean
  /** true while the account still has the seeded default password */
  must_change_password?: boolean
}

export const MIN_PASSWORD_LENGTH = 8

// Hash of the password that older releases seeded into every database.
// Any account still carrying it is forced to pick a new one. New installs seed nothing
// (see lib/bootstrap.ts).
const LEGACY_SEED_HASH = "$2b$10$qVUSfDNhBQ6/eEMqNNomeeg0k9dIphm4RyVFZzTkvnrGyqDlx0gGC"

// Mock-mode (no DATABASE_URL) fallback admin. Only available outside production, or when
// DEMO_MODE=true, and only if ADMIN_INITIAL_PASSWORD is set.
function mockAdmin(username: string): (AuthUser & { password_hash: string }) | null {
  const password = process.env.ADMIN_INITIAL_PASSWORD
  const enabled = process.env.NODE_ENV !== "production" || process.env.DEMO_MODE === "true"
  if (!enabled || !password || username !== (process.env.ADMIN_USERNAME || "admin")) return null
  return {
    id: 1,
    username,
    email: null,
    full_name: "Quản trị hệ thống (mock)",
    role: "admin",
    is_active: true,
    password_hash: bcrypt.hashSync(password, 10),
  }
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10)
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash)
}

/** Returns an error message (Vietnamese) when the password is not acceptable, otherwise null. */
export function validateNewPassword(password: unknown): string | null {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự`
  }
  if (password.length > 128) return "Mật khẩu quá dài"
  if (bcrypt.compareSync(password, LEGACY_SEED_HASH)) return "Không được dùng lại mật khẩu mặc định"
  return null
}

/** Validate username + password. Returns the user on success, null otherwise. */
export async function authenticate(username: string, password: string): Promise<AuthUser | null> {
  let record: (AuthUser & { password_hash: string }) | null = null
  const usingDb = isDbAvailable()

  if (usingDb) {
    const sql = getDb()
    const rows = await sql`
      SELECT id, username, email, full_name, role, is_active, password_hash
      FROM users WHERE username = ${username} LIMIT 1
    `
    record = (rows[0] as any) ?? null
  } else {
    record = mockAdmin(username)
  }

  // Always burn one bcrypt compare so response time does not reveal whether the user exists.
  const ok = await verifyPassword(password, record?.password_hash ?? LEGACY_SEED_HASH)
  if (!record || !record.is_active || !ok) return null

  const { password_hash, ...user } = record
  // Without a DB the password cannot be changed, so don't trap mock mode in a forced-change loop.
  return { ...user, must_change_password: usingDb && password_hash === LEGACY_SEED_HASH } as AuthUser
}

/**
 * @param tokenVersion pass the value returned by bumpTokenVersion() when re-issuing a cookie in the same
 *   request; otherwise the current users.token_version is looked up (0 in mock mode / unmigrated DB).
 */
export async function createSessionToken(user: AuthUser, tokenVersion?: number): Promise<string> {
  const tv = tokenVersion ?? (isDbAvailable() ? await fetchTokenVersion(user.id) : 0)
  return signSession(user, { mustChangePassword: user.must_change_password, tokenVersion: tv })
}
