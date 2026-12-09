'use server'

import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { orders, products, staffApprovals } from '@/lib/db/schema'
import { getStaffContext } from '@/lib/operations'

const ORDER_STATUSES = ['new', 'received', 'pharmacy_review', 'preparing', 'out_for_delivery', 'delivered', 'cancelled']
const STAFF_ROLES = ['مدير', 'صيدلي', 'توصيل', 'محاسب']

async function requireStaff() {
  const context = await getStaffContext()
  if (!context?.staff) throw new Error('Unauthorized')
  return context.staff
}

export async function updateOrderStatus(orderId: string, status: string) {
  const staff = await requireStaff()
  if (typeof orderId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId) || typeof status !== 'string' || !ORDER_STATUSES.includes(status)) {
    return { ok: false, message: 'بيانات الطلب غير صالحة.' }
  }
  if (!staff.isSuperControl && !['مدير', 'صيدلي', 'توصيل'].includes(staff.role)) {
    return { ok: false, message: 'ليس لديك صلاحية لتعديل الطلبات.' }
  }

  await db.update(orders).set({ status, updatedAt: new Date() }).where(eq(orders.id, orderId))
  revalidatePath('/operations')
  return { ok: true, message: 'تم تحديث حالة الطلب.' }
}

export async function updateProductInventory(input: { id: string; stock: number; price: number | null }) {
  const staff = await requireStaff()
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, message: 'بيانات المخزون غير صالحة.' }
  }
  if (!staff.isSuperControl && !['مدير', 'صيدلي'].includes(staff.role)) {
    return { ok: false, message: 'ليس لديك صلاحية لتعديل المخزون.' }
  }
  if (
    !input.id || input.id.length > 128 ||
    !Number.isInteger(input.stock) || input.stock < 0 || input.stock > 1_000_000 ||
    (input.price !== null && (!Number.isFinite(input.price) || input.price < 0 || input.price > 10_000_000))
  ) {
    return { ok: false, message: 'راجع السعر والكمية وأعد المحاولة.' }
  }

  await db.update(products)
    .set({ stock: input.stock, price: input.price, updatedAt: new Date() })
    .where(eq(products.id, input.id))
  revalidatePath('/operations')
  return { ok: true, message: 'تم حفظ بيانات المخزون.' }
}

export async function addStaffApproval(input: { email: string; role: string }) {
  const staff = await requireStaff()
  if (!staff.isSuperControl) return { ok: false, message: 'إدارة حسابات الفريق متاحة لمسؤول النظام فقط.' }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, message: 'بيانات الموظف غير صالحة.' }

  if (typeof input.email !== 'string' || typeof input.role !== 'string') return { ok: false, message: 'البريد أو الدور غير صالح.' }
  const email = input.email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !STAFF_ROLES.includes(input.role)) {
    return { ok: false, message: 'البريد أو الدور غير صالح.' }
  }

  await db.insert(staffApprovals)
    .values({ email, role: input.role, isSuperControl: false, isApproved: true, approvedBy: staff.email })
    .onConflictDoUpdate({
      target: staffApprovals.email,
      set: { role: input.role, isApproved: true, approvedBy: staff.email },
    })
  revalidatePath('/operations')
  return { ok: true, message: 'تم اعتماد الموظف. يجب عليه تأكيد بريده قبل الدخول.' }
}

export async function updateStaffApproval(input: { email: string; role: string; isApproved: boolean }) {
  const staff = await requireStaff()
  if (!staff.isSuperControl) return { ok: false, message: 'إدارة حسابات الفريق متاحة لمسؤول النظام فقط.' }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, message: 'بيانات الموظف غير صالحة.' }

  if (typeof input.email !== 'string' || typeof input.role !== 'string' || typeof input.isApproved !== 'boolean') {
    return { ok: false, message: 'البريد أو الدور غير صالح.' }
  }
  const email = input.email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !STAFF_ROLES.includes(input.role)) {
    return { ok: false, message: 'البريد أو الدور غير صالح.' }
  }
  if (email === staff.email) return { ok: false, message: 'لا يمكن تغيير اعتماد حسابك الحالي من هذه الجلسة.' }

  await db.update(staffApprovals)
    .set({ role: input.role, isApproved: input.isApproved, approvedBy: staff.email })
    .where(eq(staffApprovals.email, email))
  revalidatePath('/operations')
  return { ok: true, message: input.isApproved ? 'تم اعتماد الموظف.' : 'تم إيقاف اعتماد الموظف.' }
}

