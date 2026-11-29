import { neon } from '@neondatabase/serverless'

const MAX_LIMIT = 200

export async function GET(request: Request) {
  const databaseUrl = process.env.DATABASE_URL

  if (!databaseUrl) {
    return Response.json(
      { ok: false, error: 'Database is not configured' },
      { status: 500 },
    )
  }

  const { searchParams } = new URL(request.url)
  const query = (searchParams.get('q') ?? '').trim().slice(0, 120)
  const requestedLimit = Number(searchParams.get('limit') ?? 50)
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.trunc(requestedLimit), 1), MAX_LIMIT)
    : 50

  try {
    const sql = neon(databaseUrl)
    const products = query
      ? await sql`
          SELECT "id", "nameAr", "nameEn", "activeIngredient", "barcode",
                 "category", "pack", "price", "stock"
          FROM "Product"
          WHERE "nameAr" ILIKE ${`%${query}%`}
             OR "nameEn" ILIKE ${`%${query}%`}
             OR "activeIngredient" ILIKE ${`%${query}%`}
             OR "barcode" = ${query}
          ORDER BY "nameAr" ASC
          LIMIT ${limit}
        `
      : await sql`
          SELECT "id", "nameAr", "nameEn", "activeIngredient", "barcode",
                 "category", "pack", "price", "stock"
          FROM "Product"
          ORDER BY "nameAr" ASC
          LIMIT ${limit}
        `

    return Response.json({ ok: true, count: products.length, products })
  } catch {
    return Response.json(
      { ok: false, error: 'Unable to load products' },
      { status: 500 },
    )
  }
}
