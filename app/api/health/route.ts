import { neon } from '@neondatabase/serverless';
export async function GET() {
  if (!process.env.DATABASE_URL) {
    return Response.json({ ok: false, error: 'DATABASE_URL missing in Vercel' }, { status: 500 });
  }
  try {
    const sql = neon(process.env.DATABASE_URL);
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
    return Response.json({
      ok: true,
      neon: 'connected',
      db: db[0],
      tables: tables.map((t: any) => t.table_name),
      products,
      productsError, // لو مش null يبقى جدول products مش موجود أو DATABASE_URL غلط
    });
  } catch (e: any) {
    return Response.json({ ok: false, error: String(e?.message || e) }, { status: 500 });
  }
}
