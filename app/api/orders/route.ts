import { neon } from '@neondatabase/serverless'
import { randomUUID } from 'node:crypto'

export const runtime = 'nodejs'

const MAX_ITEMS = 30
const MAX_NAME_LENGTH = 80
const MAX_ADDRESS_LENGTH = 240
const MAX_PHONE_LENGTH = 20

type CheckoutBody = {
  customerName?: unknown
  customerPhone?: unknown
  customerAddress?: unknown
  paymentMethod?: unknown
  productIds?: unknown
}

type CatalogProduct = {
  id: string
  nameAr: string
  nameEn: string | null
  barcode: string | null
  price: number | string
  stock: number
}

function getDatabase() {
  const connectionString =
    process.env.STORAGE_DATABASE_URL_DATABASE_URL ||
    process.env.STORAGE_DATABASE_URL
  return connectionString ? neon(connectionString) : null
}

function normalizePhone(value: string) {
  const compact = value.replace(/[\s()-]/g, '')
  if (/^01[0125]\d{8}$/.test(compact)) return `+2${compact}`
  if (/^1[0125]\d{8}$/.test(compact)) return `+20${compact}`
  if (/^\+201[0125]\d{8}$/.test(compact)) return compact
  return null
}

export async function POST(request: Request) {
  const requestUrl = new URL(request.url)
  const origin = request.headers.get('origin')
  let sameOrigin = false
  try {
    sameOrigin = Boolean(origin && new URL(origin).origin === requestUrl.origin)
  } catch {
    sameOrigin = false
  }
  if (!sameOrigin) {
    return Response.json({ error: 'مصدر الطلب غير صالح.' }, { status: 403 })
  }

  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > 32_000) {
    return Response.json({ error: 'حجم الطلب أكبر من المسموح.' }, { status: 413 })
  }

  let body: CheckoutBody
  try {
    body = (await request.json()) as CheckoutBody
  } catch {
    return Response.json({ error: 'بيانات الطلب غير صالحة.' }, { status: 400 })
  }

  const customerName =
    typeof body.customerName === 'string' ? body.customerName.trim() : ''
  const rawPhone =
    typeof body.customerPhone === 'string' ? body.customerPhone.trim() : ''
  const customerAddress =
    typeof body.customerAddress === 'string' ? body.customerAddress.trim() : ''
  const paymentMethod = body.paymentMethod
  const rawProductIds = Array.isArray(body.productIds) ? body.productIds : []
  const productIds = [...new Set(rawProductIds.filter((id): id is string => typeof id === 'string'))]
  const customerPhone = normalizePhone(rawPhone)

  if (
    customerName.length < 2 ||
    customerName.length > MAX_NAME_LENGTH ||
    !customerPhone ||
    rawPhone.length > MAX_PHONE_LENGTH ||
    customerAddress.length < 6 ||
    customerAddress.length > MAX_ADDRESS_LENGTH ||
    !['cod', 'halan'].includes(String(paymentMethod)) ||
    productIds.length === 0 ||
    productIds.length !== rawProductIds.length ||
    productIds.length > MAX_ITEMS ||
    productIds.some((id) => id.length === 0 || id.length > 120)
  ) {
    return Response.json({ error: 'راجع الاسم ورقم الهاتف والعنوان والأصناف.' }, { status: 400 })
  }

  const sql = getDatabase()
  if (!sql) {
    return Response.json({ error: 'تعذر تسجيل الطلب الآن. حاول مرة أخرى لاحقاً.' }, { status: 503 })
  }

  try {
    const recentOrders = await sql`
      SELECT COUNT(*)::int AS count
      FROM public.orders
      WHERE customer_phone = ${customerPhone}
        AND created_at > now() - INTERVAL '10 minutes'
    `
    if (Number(recentOrders[0]?.count ?? 0) >= 5) {
      return Response.json(
        { error: 'تم الوصول إلى حد الطلبات المؤقت. حاول بعد قليل.' },
        { status: 429 },
      )
    }

    const products = (await sql`
      SELECT id, "nameAr", "nameEn", barcode, price, stock
      FROM public."STORAGE_DATABASE_TABLE"
      WHERE id = ANY(${productIds}::text[])
        AND "needsReview" IS FALSE
    `) as CatalogProduct[]

    if (products.length !== productIds.length) {
      return Response.json(
        { error: 'أحد الأصناف لم يعد متاحاً. حدّث السلة وحاول مرة أخرى.' },
        { status: 409 },
      )
    }

    const orderItems = products.map((product) => {
      const price = Number(product.price)
      if (!Number.isFinite(price) || price <= 0 || product.stock < 1) {
        throw new Error('PRODUCT_UNAVAILABLE')
      }
      return {
        name: product.nameAr || product.nameEn || 'صنف',
        barcode: product.barcode,
        priceCents: Math.round(price * 100),
      }
    })
    const totalCents = orderItems.reduce((sum, item) => sum + item.priceCents, 0)
    if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
      return Response.json({ error: 'تعذر حساب إجمالي الطلب.' }, { status: 400 })
    }

    const isHalan = paymentMethod === 'halan'
    const orderNo = `BEN-${randomUUID()}`
    const status = isHalan ? 'بانتظار تأكيد الصيدلي' : 'تجهيز'
    const orderNotes = {
      paymentMethod: isHalan ? 'halan_manual' : 'cash_on_delivery',
      paymentStatus: isHalan ? 'awaiting_pharmacy_confirmation' : 'cash_on_delivery',
      totalCents,
      currency: 'EGP',
    }
    const summary = orderItems
      .map((item) => `${item.name} × 1 — ${(item.priceCents / 100).toFixed(2)} EGP`)
      .join('، ')

    await sql`
      INSERT INTO public.orders (
        order_no, customer_name, customer_phone, customer_address,
        channel, status, items_summary, notes
      ) VALUES (
        ${orderNo}, ${customerName}, ${customerPhone}, ${customerAddress},
        'الموقع', ${status}, ${summary}, ${JSON.stringify(orderNotes)}
      )
    `

    return Response.json(
      {
        ok: true,
        orderNo,
        status,
        paymentMethod: isHalan ? 'halan_manual' : 'cash_on_delivery',
        totalCents,
      },
      { status: 201 },
    )
  } catch (error) {
    if (error instanceof Error && error.message === 'PRODUCT_UNAVAILABLE') {
      return Response.json({ error: 'أحد الأصناف غير متوفر أو لا يملك سعراً صالحاً.' }, { status: 409 })
    }
    return Response.json({ error: 'تعذر إرسال الطلب الآن. حاول مرة أخرى لاحقاً.' }, { status: 503 })
  }
}
