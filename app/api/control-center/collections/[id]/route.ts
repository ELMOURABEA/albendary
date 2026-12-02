import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { dataCollections } from '@/lib/db/schema'
import { getStaffIdentity } from '@/lib/staff'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_request: Request, context: RouteContext) {
  try {
    const staff = await getStaffIdentity()
    if (!staff) {
      return Response.json({ ok: false, error: 'Staff access is required.' }, { status: 401 })
    }

    const { id } = await context.params
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      return Response.json({ ok: false, error: 'Collection not found.' }, { status: 404 })
    }

    const ownerFilter = staff.isSuperControl ? undefined : eq(dataCollections.createdBy, staff.email)
    const [collection] = await db
      .select()
      .from(dataCollections)
      .where(and(eq(dataCollections.id, id), ownerFilter))
      .limit(1)

    if (!collection) {
      return Response.json({ ok: false, error: 'Collection not found.' }, { status: 404 })
    }

    return Response.json({ ok: true, collection }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return Response.json({ ok: false, error: 'Collection details are temporarily unavailable.' }, { status: 503 })
  }
}
