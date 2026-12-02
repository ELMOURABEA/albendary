import { neon } from '@neondatabase/serverless'

export async function GET() {
  const databaseUrl = process.env.DATABASE_URL ?? process.env.STORAGE_DATABASE_URL
  if (!databaseUrl) return Response.json({ ok: false }, { status: 503 })

  try {
    await neon(databaseUrl)`SELECT 1`
    return Response.json(
      { ok: true, database: 'connected' },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch {
    return Response.json({ ok: false }, { status: 503 })
  }
}
