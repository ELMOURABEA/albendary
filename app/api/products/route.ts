import { neon } from '@neondatabase/serverless'

const MAX_LIMIT = 200
const MAX_PAGE = 100_000

export const PHARMACY_CATEGORIES = [
  'All Products',
  'Antacids & Heartburn',
  'Anti-Flatulents & Digestive',
  'Pain Relief & Analgesics',
  'Fever & Cold Relief',
  'Cough & Throat Care',
  'Allergy & Sinus',
  'Antibiotics & Antivirals',
  'Antifungals & Antiparasitics',
  'Diabetes Care',
  'Blood Pressure & Heart Care',
  'Cholesterol & Circulation',
  'Vitamins & Multivitamins',
  'Minerals, Iron & Calcium',
  'Omega-3 & Fatty Acids',
  'Immunity & Probiotics',
  'Weight Management & Herbal Tea',
  'Eye & Ear Care',
  'Nasal Sprays & Rinses',
  'Wound Care & First Aid',
  'Antiseptics & Disinfectants',
  'Orthopedic & Supports',
  'Medical Devices & Monitors',
  'Nebulizers & Respiratory Devices',
  'Thermometers & Pulse Oximeters',
  'Blood Glucose & Strips',
  'Beauty & Cosmetics',
  'Skin Care & Cleansers',
  'Moisturizers & Body Lotions',
  'Serums & Targeted Treatments',
  'Acne & Oily Skin Care',
  'Anti-Aging & Whitening Care',
  'Sun Care & Tanning',
  'Lip Care & Balms',
  'Hand & Foot Care',
  'Micellar Water & Makeup Removers',
  'Face Masks & Exfoliators',
  'Hair Care & Shampoos',
  'Conditioners & Hair Masks',
  'Hair Oils, Serums & Leave-Ins',
  'Anti-Hair Loss & Scalp Care',
  'Hair Styling, Wax & Gel',
  'Hair Dyes & Henna',
  'Hair Brushes, Combs & Tools',
  'Electric Hair & Grooming Appliances',
  'Bath & Shower Gels',
  'Soaps & Hand Wash',
  'Body Splash, Mist & Fragrances',
  'Deodorants & Roll-Ons',
  'Shaving & Hair Removal',
  'Razors & Blades',
  'Oral Care & Toothpaste',
  'Toothbrushes & Mouthwash',
  'Denture Care',
  'Feminine Care & Intimate Wash',
  'Sanitary Pads & Panty Liners',
  'Sexual Wellness & Family Planning',
  'Baby Milk & Nutrition',
  'Baby Diapers & Swim Diapers',
  'Baby Wipes & Rash Care',
  'Baby Bath, Oil & Powder',
  'Baby Bottles, Teats & Pacifiers',
  'Breast Pumps & Feeding Accessories',
  'Adult Diapers & Underpads',
  'Home & Insect Repellents',
] as const

function normalizeCategory(raw: string | null | undefined): string {
  const cleaned = (raw ?? '').replace(/^All\s*\/\s*/i, '').trim()
  if (!cleaned) return 'Beauty & Cosmetics'

  const map: Record<string, string> = {
    Antacid: 'Antacids & Heartburn',
    'Antacid & Anti-Flatulantai': 'Anti-Flatulents & Digestive',
    'Beauty & Cosmetics': 'Beauty & Cosmetics',
  }

  return map[cleaned] ?? cleaned
}

export async function GET(request: Request) {
  const databaseUrl =
    process.env.STORAGE_DATABASE_URL_DATABASE_URL ||
    process.env.STORAGE_DATABASE_URL

  if (!databaseUrl) {
    return Response.json(
      { ok: false, error: 'Catalog is unavailable' },
      { status: 503 },
    )
  }

  const { searchParams } = new URL(request.url)
  const query = (searchParams.get('q') ?? '').trim().slice(0, 120)
  const rawCategory = (searchParams.get('category') ?? '').trim().slice(0, 160)
  const category =
    rawCategory === '' || rawCategory === 'All Products' ? '' : rawCategory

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
    const [products, totals, dbCategories] = await Promise.all([
      sql`
        SELECT
          id,
          sku,
          "nameAr",
          "nameEn",
          "activeIngredient",
          barcode,
          price,
          cost,
          category,
          pack,
          (stock > 0) AS "inStock"
        FROM public."STORAGE_DATABASE_TABLE"
        WHERE "needsReview" IS FALSE
          AND (${query} = ''
            OR COALESCE("nameAr", '') ILIKE ${searchPattern}
            OR COALESCE("nameEn", '') ILIKE ${searchPattern}
            OR COALESCE(sku, '') ILIKE ${searchPattern}
            OR COALESCE("activeIngredient", '') ILIKE ${searchPattern}
            OR COALESCE(category, '') ILIKE ${searchPattern}
            OR COALESCE(barcode, '') ILIKE ${searchPattern})
          AND (${category} = '' OR category = ${category})
        ORDER BY COALESCE("nameAr", "nameEn") ASC, id ASC
        LIMIT ${limit} OFFSET ${offset}
      `,
      sql`
        SELECT
          COUNT(*)::int AS count,
          COUNT(*) FILTER (WHERE stock > 0)::int AS in_stock
        FROM public."STORAGE_DATABASE_TABLE"
        WHERE "needsReview" IS FALSE
          AND (${query} = ''
            OR COALESCE("nameAr", '') ILIKE ${searchPattern}
            OR COALESCE("nameEn", '') ILIKE ${searchPattern}
            OR COALESCE(sku, '') ILIKE ${searchPattern}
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
    const mergedCategories = Array.from(
      new Set<string>([
        ...PHARMACY_CATEGORIES,
        ...dbCategories.map((row) => normalizeCategory(row.category as string)),
      ]),
    ).slice(0, 70)

    const origin = new URL(request.url).origin

    return Response.json({
      ok: true,
      count: products.length,
      total,
      inStockTotal: Number(totals[0]?.in_stock ?? 0),
      page,
      limit,
      hasMore: offset + products.length < total,
      categories: mergedCategories,
      meta: {
        currency: 'EGP',
        catalogFeedUrl: `${origin}/api/meta/feed`,
        webhookUrl: `${origin}/api/meta/webhook`,
      },
      products,
    })
  } catch {
    return Response.json(
      { ok: false, error: 'Catalog is temporarily unavailable' },
      { status: 503 },
    )
  }
}
