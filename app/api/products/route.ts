import { neon } from '@neondatabase/serverless'

const MAX_LIMIT = 200
const MAX_PAGE = 100_000

export async function GET(request: Request) {
  const databaseUrl =
    process.env.STORAGE_DATABASE_URL_DATABASE_URL ||
    process.env.STORAGE_DATABASE_URL
  const databaseUrl = process.env.DATABASE_URL ?? process.env.STORAGE_DATABASE_URL

  if (!databaseUrl) {
    return Response.json(
      { ok: false, error: 'Catalog is unavailable' },
      { status: 503 },
    )
  }

  const { searchParams } = new URL(request.url)
  const query = (searchParams.get('q') ?? '').trim().slice(0, 120)
  const category = (searchParams.get('category') ?? '').trim().slice(0, 160)
  const requestedLimit = Number(searchParams.get('limit') ?? 24)
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.trunc(requestedLimit), 1), MAX_LIMIT)
    : 24
  const requestedPage = Number(searchParams.get('page') ?? 1)
  const page = Number.isFinite(requestedPage)
    ? Math.min(Math.max(Math.trunc(requestedPage), 1), MAX_PAGE)
    : 1
  const offset = (page - 1) * limit
  const searchPattern = `%${query}%`

  try {
    const sql = neon(databaseUrl)
    const [products, totals, categories] = await Promise.all([
      sql`
        SELECT id, "nameAr", "nameEn", "activeIngredient", barcode, price,
               category, pack, (stock > 0) AS "inStock"
        FROM public."STORAGE_DATABASE_TABLE"
        WHERE "needsReview" IS FALSE
          AND (${query} = ''
            OR COALESCE("nameAr", '') ILIKE ${searchPattern}
            OR COALESCE("nameEn", '') ILIKE ${searchPattern}
            OR COALESCE("activeIngredient", '') ILIKE ${searchPattern}
            OR COALESCE(category, '') ILIKE ${searchPattern}
            OR COALESCE(barcode, '') ILIKE ${searchPattern})
          AND (${category} = '' OR category = ${category})
        ORDER BY "nameAr" ASC, id ASC
        LIMIT ${limit} OFFSET ${offset}
      `,
      sql`
        SELECT COUNT(*)::int AS count,
               COUNT(*) FILTER (WHERE stock > 0)::int AS in_stock
        FROM public."STORAGE_DATABASE_TABLE"
        WHERE "needsReview" IS FALSE
          AND (${query} = ''
            OR COALESCE("nameAr", '') ILIKE ${searchPattern}
            OR COALESCE("nameEn", '') ILIKE ${searchPattern}
            OR COALESCE("activeIngredient", '') ILIKE ${searchPattern}
            OR COALESCE(category, '') ILIKE ${searchPattern}
            OR COALESCE(barcode, '') ILIKE ${searchPattern})
          AND (${category} = '' OR category = ${category})
      `,
      sql`
        SELECT DISTINCT category
        FROM public."STORAGE_DATABASE_TABLE"
        WHERE "needsReview" IS FALSE
          AND category IS NOT NULL
          AND BTRIM(category) <> ''
        ORDER BY category ASC
      `,
    ])
    const total = Number(totals[0]?.count ?? 0)

    return Response.json({
      ok: true,
      count: products.length,
      total,
      inStockTotal: Number(totals[0]?.in_stock ?? 0),
      page,
      limit,
      hasMore: offset + products.length < total,
      categories: categories.map((row) => row.category as string),
      products,
    })
  } catch {
    return Response.json(
      { ok: false, error: 'Catalog is temporarily unavailable' },
      { status: 503 },
    )
  }
}
