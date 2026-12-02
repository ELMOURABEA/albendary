import { and, eq, sql } from 'drizzle-orm'
import { auth } from '@/lib/auth/server'
import { db } from '@/lib/db'
import { staffApprovals } from '@/lib/db/schema'

export type StaffIdentity = {
  userId: string
  email: string
  role: string
  isSuperControl: boolean
}

export async function getStaffIdentity(): Promise<StaffIdentity | null> {
  const { data: session } = await auth.getSession()
  const email = session?.user?.email?.trim().toLowerCase()

  if (!session?.user || !email || session.user.emailVerified !== true) {
    return null
  }

  const [approval] = await db
    .select({
      role: staffApprovals.role,
      isSuperControl: staffApprovals.isSuperControl,
    })
    .from(staffApprovals)
    .where(
      and(
        sql`lower(${staffApprovals.email}) = ${email}`,
        eq(staffApprovals.isApproved, true),
      ),
    )
    .limit(1)

  if (!approval) return null

  return {
    userId: session.user.id,
    email,
    role: approval.role,
    isSuperControl: approval.isSuperControl,
  }
}

export async function isApprovedStaffEmail(value: unknown): Promise<boolean> {
  if (typeof value !== 'string') return false
  const email = value.trim().toLowerCase()
  if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false

  const [approval] = await db
    .select({ id: staffApprovals.id })
    .from(staffApprovals)
    .where(
      and(
        sql`lower(${staffApprovals.email}) = ${email}`,
        eq(staffApprovals.isApproved, true),
      ),
    )
    .limit(1)

  return Boolean(approval)
}
