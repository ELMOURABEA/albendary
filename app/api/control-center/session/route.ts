import { getStaffIdentity } from '@/lib/staff'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const staff = await getStaffIdentity()
    if (!staff) {
      return Response.json({ ok: false, error: 'Staff access could not be verified.' }, { status: 403 })
    }
    return Response.json({ ok: true, staff }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return Response.json({ ok: false, error: 'Staff access is temporarily unavailable.' }, { status: 503 })
  }
}
