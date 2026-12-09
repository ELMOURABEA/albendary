'use server'

import { and, eq, inArray } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { deliveryBranches, orderItems, orders, products } from '@/lib/db/schema'

type OrderInput = {
  customerName: string
  customerPhone: string
  customerAddress: string
  branchCode: string
  items: Array<{ productId: string; quantity: number }>
}

export async function createStorefrontOrder(input: OrderInput) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false as const, message: 'بيانات الطلب غير صالحة.' }
  }

  const customerName = typeof input.customerName === 'string' ? input.customerName.trim() : ''
  const customerPhone = typeof input.customerPhone === 'string' ? input.customerPhone.replace(/[^\d+]/g, '').slice(0, 16) : ''
  const customerAddress = typeof input.customerAddress === 'string' ? input.customerAddress.trim() : ''
  const branchCode = typeof input.branchCode === 'string' ? input.branchCode.trim() : ''
  if (customerName.length < 2 || customerName.length > 120 || !/^\+?[0-9]{7,15}$/.test(customerPhone) || customerAddress.length < 5 || customerAddress.length > 500 || !/^BEN-\d{2}$/.test(branchCode)) {
    return { ok: false as const, message: 'راجع الاسم ورقم الهاتف والعنوان.' }
  }
  if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > 50) {
    return { ok: false as const, message: 'السلة فارغة أو تحتوي على أصناف أكثر من المسموح.' }
  }

  const quantities = new Map<string, number>()
  for (const item of input.items) {
    if (!item || typeof item.productId !== 'string' || item.productId.length > 128 || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
      return { ok: false as const, message: 'راجع الأصناف والكميات في الطلب.' }
    }
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity)
  }
  if ([...quantities.values()].some((quantity) => quantity > 20)) {
    return { ok: false as const, message: 'الحد الأقصى 20 وحدة من الصنف الواحد.' }
  }

  try {
    const productIds = [...quantities.keys()]
    const catalogProducts = await db
      .select({ id: products.id, name: products.nameAr, barcode: products.barcode, price: products.price })
      .from(products)
      .where(inArray(products.id, productIds))

    if (catalogProducts.length !== productIds.length) {
      return { ok: false as const, message: 'تعذر مطابقة أحد الأصناف في الكتالوج. حدّث الصفحة وحاول مرة أخرى.' }
    }
    const [branch] = await db.select({ code: deliveryBranches.code, nameAr: deliveryBranches.nameAr })
      .from(deliveryBranches)
      .where(and(eq(deliveryBranches.code, branchCode), eq(deliveryBranches.status, 'active'), eq(deliveryBranches.isActive, true)))
      .limit(1)
    if (!branch) return { ok: false as const, message: 'الفرع المحدد غير متاح حاليًا. اختر فرعًا آخر.' }

    const productMap = new Map(catalogProducts.map((product) => [product.id, product]))
    const lines = productIds.map((productId) => {
      const product = productMap.get(productId)!
      return { product, quantity: quantities.get(productId)! }
    })
    const itemSummary = lines.map(({ product, quantity }) => `${product.name} × ${quantity}`).join('، ')
    const total = lines.every(({ product }) => product.price !== null)
      ? lines.reduce((sum, { product, quantity }) => sum + (product.price ?? 0) * quantity, 0)
      : null
    const orderNo = `BND-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`

    const savedOrder = await db.transaction(async (transaction) => {
      const [order] = await transaction.insert(orders).values({
        orderNo,
        customerName,
        customerPhone,
        customerAddress,
        branchCode: branch.code,
        branchName: branch.nameAr,
        channel: 'الموقع',
        status: 'new',
        itemsSummary: itemSummary,
        totalStaff: total,
      }).returning({ id: orders.id, orderNo: orders.orderNo })

      await transaction.insert(orderItems).values(lines.map(({ product, quantity }) => ({
        orderId: order.id,
        productName: product.name,
        barcode: product.barcode,
        quantity,
        priceStaff: product.price,
      })))

      return order
    })

    revalidatePath('/operations')
    return {
      ok: true as const,
      orderId: savedOrder.id,
      orderNo: savedOrder.orderNo,
      customerName,
      customerPhone,
      customerAddress,
      branchName: branch.nameAr,
      itemsSummary: itemSummary,
      total,
    }
  } catch {
    return { ok: false as const, message: 'تعذر تسجيل الطلب الآن. حاول مرة أخرى أو تواصل مع أقرب فرع.' }
  }
}
