import { executeReadOnlyQuery, QueryPolicyError } from '@/lib/control-center'
import { getStaffIdentity } from '@/lib/staff'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const staff = await getStaffIdentity()
    if (!staff) {
      return Response.json({ ok: false, error: 'Staff access is required.' }, { status: 401 })
    }

    const contentLength = Number(request.headers.get('content-length') ?? 0)
    if (contentLength > 12_000) {
      return Response.json({ ok: false, error: 'Query request is too large.' }, { status: 413 })
    }

    let body: unknown
    try {
      const rawBody = await request.text()
      if (Buffer.byteLength(rawBody, 'utf8') > 12_000) {
        return Response.json({ ok: false, error: 'Query request is too large.' }, { status: 413 })
      }
      body = JSON.parse(rawBody)
    } catch {
      return Response.json({ ok: false, error: 'Invalid request body.' }, { status: 400 })
    }

    const query = body && typeof body === 'object' ? (body as { query?: unknown }).query : null
    if (typeof query !== 'string') {
      return Response.json({ ok: false, error: 'Enter a SQL query.' }, { status: 400 })
    }

    const result = await executeReadOnlyQuery(query, staff.isSuperControl)
    return Response.json({ ok: true, result }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof QueryPolicyError) {
      return Response.json({ ok: false, error: error.message }, { status: 400 })
    }
    console.error('[control-center] Read-only query failed')
    return Response.json(
      { ok: false, error: 'The query could not be completed. Check the table and column names.' },
      { status: 400 },
    )
  }
}
