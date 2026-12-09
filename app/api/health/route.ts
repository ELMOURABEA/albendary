import { neon } from '@neondatabase/serverless'

export async function GET() {
  const databaseUrl =
    process.env.STORAGE_DATABASE_URL_DATABASE_URL ||
    process.env.STORAGE_DATABASE_URL

  if (!databaseUrl) {
    return Response.json(
      { ok: false, error: 'Database is unavailable' },
      { status: 503 },
    )
  }

  try {
    const sql = neon(databaseUrl)
    const result = await sql`
      SELECT to_regclass('public."STORAGE_DATABASE_TABLE"') IS NOT NULL AS catalog_ready
    `

    if (!result[0]?.catalog_ready) {
      return Response.json(
        { ok: false, error: 'Catalog is unavailable' },
        { status: 503 },
      )
    }

    return Response.json({ ok: true, database: 'connected' })
  } catch {
    return Response.json(
      { ok: false, error: 'Database health check failed' },
      { status: 503 },
    )
  }
}
