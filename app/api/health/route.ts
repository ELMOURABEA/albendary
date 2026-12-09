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
  const databaseUrl = process.env.DATABASE_URL ?? process.env.STORAGE_DATABASE_URL;
  if (!databaseUrl) {
    return Response.json({ ok: false, error: 'Database connection missing' }, { status: 500 });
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
    const sql = neon(databaseUrl);
    const db = await sql`SELECT 1 AS ok`;
    const tables = await sql`SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name`;
    let products = null;
    let productsError = null;
    try {
      const r = await sql`SELECT COUNT(*)::int AS c FROM products`;
      products = r[0].c;
    } catch (e: any) {
      productsError = String(e?.message || e);
    }

    return Response.json({ ok: true, database: 'connected' })
  } catch {
    return Response.json(
      { ok: false, error: 'Database health check failed' },
      { status: 503 },
    )
  }
}
