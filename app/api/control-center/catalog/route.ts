import { getDatabaseCatalog } from '@/lib/control-center'
import { getStaffIdentity } from '@/lib/staff'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const staff = await getStaffIdentity()
    if (!staff) {
      return Response.json({ ok: false, error: 'Staff access is required.' }, { status: 401 })
    }

    const tables = await getDatabaseCatalog(staff.isSuperControl)
    const approximateRows = tables.reduce((total, table) => total + table.approximateRows, 0)

    return Response.json(
      { ok: true, tables, summary: { tableCount: tables.length, approximateRows } },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch {
    return Response.json({ ok: false, error: 'Database catalog is temporarily unavailable.' }, { status: 503 })
  }
}
