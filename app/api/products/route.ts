import { neon } from '@neondatabase/serverless'

const MAX_LIMIT = 200

export async function GET(request: Request) {
  const databaseUrl = process.env.DATABASE_URL ?? process.env.STORAGE_DATABASE_URL

  if (!databaseUrl) {
    return Response.json(
      { ok: false, error: 'Database is not configured' },
      { status: 500 },
    )
  }

  const { searchParams } = new URL(request.url)
  const query = (searchParams.get('q') ?? '').trim().slice(0, 120)
  const requestedLimit = Number(searchParams.get('limit') ?? 24)
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.trunc(requestedLimit), 1), MAX_LIMIT)
    : 24
  const requestedPage = Number(searchParams.get('page') ?? 1)
  const page = Number.isFinite(requestedPage) ? Math.max(Math.trunc(requestedPage), 1) : 1
  const offset = (page - 1) * limit

  try {
    const sql = neon(databaseUrl)
    const q = `%${query}%`

    const products = await sql`
      SELECT "id", "nameAr", "nameEn", "activeIngredient", "barcode",
             "category", "stock"
      FROM "Product"
      WHERE ${query} = ''
        OR "nameAr" ILIKE ${q}
        OR "nameEn" ILIKE ${q}
        OR "activeIngredient" ILIKE ${q}
        OR "category" ILIKE ${q}
        OR "barcode" ILIKE ${q}
      ORDER BY "nameAr" ASC
      LIMIT ${limit} OFFSET ${offset}
    `

    const totalRes = await sql`
      SELECT COUNT(*)::int AS c FROM "Product"
      WHERE ${query} = ''
        OR "nameAr" ILIKE ${q}
        OR "nameEn" ILIKE ${q}
        OR "activeIngredient" ILIKE ${q}
        OR "category" ILIKE ${q}
        OR "barcode" ILIKE ${q}
    `
    const total = totalRes[0].c

    return Response.json({ ok: true, count: products.length, total, page, limit, hasMore: offset + products.length < total, products })
  } catch {
    return Response.json(
      { ok: false, error: 'Unable to load products' },
      { status: 500 },
    )
  }
}
