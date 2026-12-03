import { and, asc, count, desc, eq, lt, ne } from 'drizzle-orm'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { deliveryBranches, messages, orders, products, staffApprovals } from '@/lib/db/schema'

export async function getStaffContext() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null

  const [staff] = await db
    .select({
      id: staffApprovals.id,
      email: staffApprovals.email,
      role: staffApprovals.role,
      isSuperControl: staffApprovals.isSuperControl,
      isApproved: staffApprovals.isApproved,
    })
    .from(staffApprovals)
    .where(and(eq(staffApprovals.email, session.user.email.toLowerCase()), eq(staffApprovals.isApproved, true)))
    .limit(1)

  return { user: session.user, staff: staff ?? null }
}

export type OperationsSnapshot = {
  counts: {
    products: number
    orders: number
    pendingOrders: number
    branches: number
    messages: number
    approvedStaff: number
    lowStock: number
  }
  products: Array<{
    id: string
    nameAr: string
    nameEn: string | null
    category: string | null
    barcode: string | null
    price: number | null
    stock: number
  }>
  orders: Array<{
    id: string
    orderNo: string
    customerName: string | null
    customerPhone: string
    customerAddress: string
    branchCode: string | null
    branchName: string | null
    itemsSummary: string | null
    total: number | null
    status: string
    createdAt: Date
  }>
  branches: Array<{ id: string; name: string; address: string; phone: string; status: string }>
  messages: Array<{ id: string; channel: string; sender: string; text: string; createdAt: Date }>
  staff: Array<{ id: string; email: string; role: string; isSuperControl: boolean; isApproved: boolean }>
}

export async function getOperationsSnapshot(orderId?: string): Promise<OperationsSnapshot> {
  const context = await getStaffContext()
  if (!context?.staff) throw new Error('Unauthorized')

  const [productCount, orderCount, pendingCount, branchCount, messageCount, staffCount, lowStockCount, productRows, orderRows, branchRows, messageRows, staffRows] = await Promise.all([
    db.select({ total: count() }).from(products),
    db.select({ total: count() }).from(orders),
    db.select({ total: count() }).from(orders).where(ne(orders.status, 'delivered')),
    db.select({ total: count() }).from(deliveryBranches).where(and(eq(deliveryBranches.status, 'active'), eq(deliveryBranches.isActive, true))),
    db.select({ total: count() }).from(messages),
    db.select({ total: count() }).from(staffApprovals).where(eq(staffApprovals.isApproved, true)),
    db.select({ total: count() }).from(products).where(lt(products.stock, 10)),
    db.select({ id: products.id, nameAr: products.nameAr, nameEn: products.nameEn, category: products.category, barcode: products.barcode, price: products.price, stock: products.stock })
      .from(products)
      .orderBy(asc(products.stock), desc(products.updatedAt))
      .limit(24),
    db.select({ id: orders.id, orderNo: orders.orderNo, customerName: orders.customerName, customerPhone: orders.customerPhone, customerAddress: orders.customerAddress, branchCode: orders.branchCode, branchName: orders.branchName, itemsSummary: orders.itemsSummary, total: orders.totalStaff, status: orders.status, createdAt: orders.createdAt })
      .from(orders)
      .where(orderId ? eq(orders.id, orderId) : undefined)
      .orderBy(desc(orders.createdAt))
      .limit(orderId ? 1 : 24),
    db.select({ id: deliveryBranches.id, name: deliveryBranches.nameAr, address: deliveryBranches.address, phone: deliveryBranches.phone, status: deliveryBranches.status })
      .from(deliveryBranches)
      .where(and(eq(deliveryBranches.status, 'active'), eq(deliveryBranches.isActive, true)))
      .orderBy(deliveryBranches.nameAr)
      .limit(24),
    db.select({ id: messages.id, channel: messages.channel, sender: messages.sender, text: messages.text, createdAt: messages.createdAt })
      .from(messages)
      .orderBy(desc(messages.createdAt))
      .limit(12),
    db.select({ id: staffApprovals.id, email: staffApprovals.email, role: staffApprovals.role, isSuperControl: staffApprovals.isSuperControl, isApproved: staffApprovals.isApproved })
      .from(staffApprovals)
      .orderBy(staffApprovals.email)
      .limit(100),
  ])

  return {
    counts: {
      products: productCount[0]?.total ?? 0,
      orders: orderCount[0]?.total ?? 0,
      pendingOrders: pendingCount[0]?.total ?? 0,
      branches: branchCount[0]?.total ?? 0,
      messages: messageCount[0]?.total ?? 0,
      approvedStaff: staffCount[0]?.total ?? 0,
      lowStock: lowStockCount[0]?.total ?? 0,
    },
    products: productRows,
    orders: orderRows,
    branches: branchRows,
    messages: messageRows,
    staff: staffRows,
  }
}
