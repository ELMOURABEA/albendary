import { neon } from '@neondatabase/serverless'

const DEFAULT_PRODUCT_IMAGE_URL =
  process.env.DEFAULT_PRODUCT_IMAGE_URL?.trim() || '/placeholder.svg'

export async function GET(
  _request: Request,
  context: { params: Promise<{ sku: string }> },
) {
  const { sku } = await context.params
  const cleanSku = sku.trim()

  if (!cleanSku || cleanSku.length > 160) {
    return Response.json({ error: 'A valid SKU is required' }, { status: 400 })
  }

  const databaseUrl = process.env.DATABASE_URL ?? process.env.STORAGE_DATABASE_URL

  if (!databaseUrl) {
    return Response.json({ error: 'Database is not configured' }, { status: 500 })
  }

  try {
    const sql = neon(databaseUrl)
    const rows = await sql`
      SELECT
        sku,
        product_name_en AS name_en,
        product_name_ar AS name_ar,
        category,
        price_egp,
        unit,
        barcode,
        image_filename,
        watermark_text,
        image_status,
        image_url
      FROM public.bendary_product_images
      WHERE TRIM(sku) = ${cleanSku}
      LIMIT 1
    `

    const product = rows[0]

    if (!product) {
      return Response.json({ error: 'Product not found', sku: cleanSku }, { status: 404 })
    }

    const storedImageUrl =
      typeof product.image_url === 'string' ? product.image_url.trim() : ''

    return Response.json(
      {
        ...product,
        image_url: storedImageUrl || DEFAULT_PRODUCT_IMAGE_URL,
        is_watermarked_ready: product.image_status === 'watermarked_ready',
      },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch {
    return Response.json({ error: 'Unable to load product image' }, { status: 500 })
  }
}
