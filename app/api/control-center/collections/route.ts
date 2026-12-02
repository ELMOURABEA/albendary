import { and, desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { dataCollections } from '@/lib/db/schema'
import { executeReadOnlyQuery, QueryPolicyError } from '@/lib/control-center'
import { getStaffIdentity } from '@/lib/staff'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const staff = await getStaffIdentity()
    if (!staff) {
      return Response.json({ ok: false, error: 'Staff access is required.' }, { status: 401 })
    }

    const filters = staff.isSuperControl ? undefined : eq(dataCollections.createdBy, staff.email)
    const collections = await db
      .select({
        id: dataCollections.id,
        title: dataCollections.title,
        rowCount: dataCollections.rowCount,
        createdBy: dataCollections.createdBy,
        createdAt: dataCollections.createdAt,
      })
      .from(dataCollections)
      .where(filters)
      .orderBy(desc(dataCollections.createdAt))
      .limit(40)

    return Response.json({ ok: true, collections }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return Response.json({ ok: false, error: 'Saved collections are temporarily unavailable.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  try {
    const staff = await getStaffIdentity()
    if (!staff) {
      return Response.json({ ok: false, error: 'Staff access is required.' }, { status: 401 })
    }

    const contentLength = Number(request.headers.get('content-length') ?? 0)
    if (contentLength > 12_000) {
      return Response.json({ ok: false, error: 'Collection request is too large.' }, { status: 413 })
    }

    let body: unknown
    try {
      const rawBody = await request.text()
      if (Buffer.byteLength(rawBody, 'utf8') > 12_000) {
        return Response.json({ ok: false, error: 'Collection request is too large.' }, { status: 413 })
      }
      body = JSON.parse(rawBody)
    } catch {
      return Response.json({ ok: false, error: 'Invalid request body.' }, { status: 400 })
    }

    const values = body && typeof body === 'object' ? body as { title?: unknown; query?: unknown } : {}
    const title = typeof values.title === 'string' ? values.title.trim() : ''
    const query = typeof values.query === 'string' ? values.query : ''
    if (title.length < 1 || title.length > 120 || query.length < 1 || query.length > 5000) {
      return Response.json({ ok: false, error: 'Add a title and a valid read-only query.' }, { status: 400 })
    }

    const result = await executeReadOnlyQuery(query, staff.isSuperControl)
    const [collection] = await db
      .insert(dataCollections)
      .values({
        title,
        sourceQuery: query.trim(),
        columns: result.columns,
        rows: result.rows,
        rowCount: result.rowCount,
        createdBy: staff.email,
      })
      .returning({ id: dataCollections.id, title: dataCollections.title })

    return Response.json({ ok: true, collection }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof QueryPolicyError) {
      return Response.json({ ok: false, error: error.message }, { status: 400 })
    }
    console.error('[control-center] Collection save failed')
    return Response.json({ ok: false, error: 'The collection could not be saved.' }, { status: 500 })
  }
}
