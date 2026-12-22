import type postgres from "postgres"
import { getDb, isDbAvailable } from "@/lib/db"
import { hashPassword, validateNewPassword, type Role } from "@/lib/auth"
import { authorize } from "@/lib/authz"
import { bumpTokenVersion } from "@/lib/session-check"
import { planUserUpdateAudit, recordAudit, recordAuditAll, summarize, USER_FIELDS } from "@/lib/audit"

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorize(request)
  if (!auth.ok) return auth.response
  try {
    const { id } = await params
    const body = await request.json()
    const { email, full_name, role, is_active, password } = body

    if (password) {
      const pwProblem = validateNewPassword(password)
      if (pwProblem) return Response.json({ error: pwProblem }, { status: 400 })
    }

    if (!isDbAvailable()) {
      return Response.json({ id: Number(id), email, full_name, role, is_active })
    }

    const userId = Number(id)
    const sql = getDb()
    const hash = password ? await hashPassword(password) : null

    const outcome = await sql.begin(async (tx: postgres.TransactionSql) => {
      // Locking the active admins serialises two admins demoting each other.
      const admins = await tx<{ id: number }[]>`SELECT id FROM users WHERE role = 'admin' AND is_active FOR UPDATE`
      const [before] = await tx`SELECT id, username, email, full_name, role, is_active FROM users WHERE id = ${userId}`
      if (!before) return { status: 404, error: "Không tìm thấy người dùng" } as const

      // Fields missing from the body keep their current value.
      const validRole: Role = ["admin", "operator", "viewer"].includes(role) ? role : before.role
      const nextEmail = email === undefined ? before.email : email || null
      const nextName = full_name === undefined ? before.full_name : full_name || null
      const nextActive = typeof is_active === "boolean" ? is_active : before.is_active

      const losesAdmin = before.role === "admin" && before.is_active && (validRole !== "admin" || !nextActive)
      if (losesAdmin && !admins.some((a) => a.id !== userId)) {
        return { status: 409, error: "Phải còn ít nhất một quản trị viên đang hoạt động" } as const
      }

      const [after] = await tx`
        UPDATE users
        SET email = ${nextEmail},
            full_name = ${nextName},
            role = ${validRole},
            is_active = ${nextActive},
            password_hash = COALESCE(${hash}, password_hash),
            updated_at = NOW()
        WHERE id = ${userId}
        RETURNING id, username, email, full_name, role, is_active
      `
      return { before, after }
    })
    if ("error" in outcome) return Response.json({ error: outcome.error }, { status: outcome.status })
    const { before, after } = outcome

    // Anything that changes what this account may do (or its credentials) also kills its existing sessions,
    // so a later re-activation / re-promotion cannot resurrect an old token.
    if (password || before.role !== after.role || before.is_active !== after.is_active) {
      await bumpTokenVersion(userId)
    }

    await recordAuditAll(auth.actor, planUserUpdateAudit(userId, before, after, !!password))
    return Response.json(after)
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return Response.json({ error: "Email đã được dùng cho tài khoản khác" }, { status: 409 })
    }
    console.error("Error updating user:", error)
    return Response.json({ error: "Lỗi cập nhật người dùng" }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await authorize(request)
  if (!auth.ok) return auth.response
  try {
    const { id } = await params
    if (Number(id) === 1) {
      return Response.json({ error: "Không thể xóa tài khoản quản trị gốc" }, { status: 400 })
    }
    if (!isDbAvailable()) return Response.json({ ok: true })

    const sql = getDb()
    const [others] = await sql`SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin' AND is_active AND id <> ${Number(id)}`
    if (others.n === 0) {
      return Response.json({ error: "Phải còn ít nhất một quản trị viên đang hoạt động" }, { status: 409 })
    }
    const deleted = await sql`DELETE FROM users WHERE id = ${Number(id)} RETURNING id, username, email, full_name, role, is_active`
    if (deleted[0]) {
      await recordAudit(auth.actor, {
        action: "user.delete",
        resource_type: "user",
        resource_id: deleted[0].id,
        changes: { before: summarize(deleted[0], USER_FIELDS) },
      })
    }
    return Response.json({ ok: true })
  } catch (error) {
    console.error("Error deleting user:", error)
    return Response.json({ error: "Lỗi xóa người dùng" }, { status: 500 })
  }
}
