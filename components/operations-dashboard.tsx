'use client'

import { useEffect, useState, useTransition, type FormEvent, type KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'
import { QRCodeSVG } from 'qrcode.react'
import {
  Activity,
  Boxes,
  Check,
  Clock3,
  LogOut,
  MapPin,
  MessageSquareText,
  PackageCheck,
  Printer,
  RefreshCw,
  X,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import type { OperationsSnapshot } from '@/lib/operations'
import { addStaffApproval, updateOrderStatus, updateProductInventory, updateStaffApproval } from '@/app/actions/operations'

type OpsTab = 'overview' | 'orders' | 'inventory' | 'messages' | 'team'

const tabs: Array<{ id: OpsTab; label: string; icon: typeof Activity }> = [
  { id: 'overview', label: 'نظرة عامة', icon: Activity },
  { id: 'orders', label: 'الطلبات', icon: PackageCheck },
  { id: 'inventory', label: 'المخزون', icon: Boxes },
  { id: 'messages', label: 'رسائل العملاء', icon: MessageSquareText },
  { id: 'team', label: 'فريق العمل', icon: Users },
]

const statuses = [
  { value: 'new', label: 'طلب جديد' },
  { value: 'received', label: 'تم الاستلام' },
  { value: 'pharmacy_review', label: 'مراجعة الصيدلي' },
  { value: 'preparing', label: 'قيد التجهيز' },
  { value: 'out_for_delivery', label: 'مع المندوب' },
  { value: 'delivered', label: 'تم التوصيل' },
  { value: 'cancelled', label: 'ملغي' },
]

const roles = ['مدير', 'صيدلي', 'توصيل', 'محاسب']
const formatMoney = (value: number | null) => value == null ? '—' : `${value.toLocaleString('ar-EG')} ج.م`
const formatDate = (value: Date) => new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))

function preventImeSubmit(event: KeyboardEvent<HTMLFormElement>) {
  if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) {
    event.preventDefault()
  }
}

export function OperationsDashboard({
  email,
  role,
  isSuperControl,
  snapshot,
  initialOrderId,
}: {
  email: string
  role: string
  isSuperControl: boolean
  snapshot: OperationsSnapshot
  initialOrderId?: string
}) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<OpsTab>('overview')
  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(initialOrderId ?? null)
  const receiptOrder = snapshot.orders.find((order) => order.id === receiptOrderId) ?? null
  const receiptUrl = receiptOrder && typeof window !== 'undefined'
    ? `${window.location.origin}/operations?order=${encodeURIComponent(receiptOrder.id)}`
    : ''

  useEffect(() => {
    if (initialOrderId && snapshot.orders.some((order) => order.id === initialOrderId)) {
      setReceiptOrderId(initialOrderId)
      setActiveTab('orders')
    }
  }, [initialOrderId, snapshot.orders])
  const [feedback, setFeedback] = useState('')
  const [staffEmail, setStaffEmail] = useState('')
  const [staffRole, setStaffRole] = useState('صيدلي')
  const [isPending, startTransition] = useTransition()

  const refreshWithMessage = (message: string) => {
    setFeedback(message)
    router.refresh()
  }

  const handleOrderStatus = (id: string, status: string) => {
    startTransition(async () => {
      const result = await updateOrderStatus(id, status)
      refreshWithMessage(result.message)
    })
  }

  const handleInventorySave = (event: FormEvent<HTMLFormElement>, id: string) => {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const rawPrice = String(values.get('price') ?? '').trim()
    const result = updateProductInventory({
      id,
      stock: Number(values.get('stock')),
      price: rawPrice === '' ? null : Number(rawPrice),
    })
    startTransition(async () => {
      const response = await result
      refreshWithMessage(response.message)
    })
  }

  const handleAddStaff = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    startTransition(async () => {
      const result = await addStaffApproval({ email: staffEmail, role: staffRole })
      refreshWithMessage(result.message)
      if (result.ok) setStaffEmail('')
    })
  }

  const handleStaffApproval = (memberEmail: string, memberRole: string, isApproved: boolean) => {
    startTransition(async () => {
      const result = await updateStaffApproval({ email: memberEmail, role: memberRole, isApproved })
      refreshWithMessage(result.message)
    })
  }

  const handleSignOut = async () => {
    await authClient.signOut()
    router.replace('/operations/sign-in')
    router.refresh()
  }

  const metricCards = [
    { label: 'إجمالي المنتجات', value: snapshot.counts.products, icon: Boxes, color: 'text-sky-300 bg-sky-400/10' },
    { label: 'الطلبات', value: snapshot.counts.orders, icon: PackageCheck, color: 'text-amber-300 bg-amber-400/10' },
    { label: 'طلبات قيد المتابعة', value: snapshot.counts.pendingOrders, icon: Clock3, color: 'text-violet-300 bg-violet-400/10' },
    { label: 'الفروع النشطة', value: snapshot.counts.branches, icon: MapPin, color: 'text-emerald-300 bg-emerald-400/10' },
  ]

  return (
    <main dir="rtl" className="min-h-screen bg-[#0b1220] text-slate-100">
      <header className="border-b border-white/10 bg-[#101a2b]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-[#b52239] shadow-lg shadow-red-950/30">
              <ShieldCheck className="size-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-black sm:text-lg">مركز عمليات صيدليات البنداري</h1>
              <p className="mt-0.5 text-xs text-slate-400">المنصة الموحدة للفروع والمخزون وخدمة العملاء</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-200">
              <span className="size-2 rounded-full bg-emerald-400" />
              {email} · {isSuperControl ? 'Super Control' : role}
            </span>
            <a href="/" className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-300 transition hover:bg-white/5 hover:text-white">
              العودة للمتجر
            </a>
            <button onClick={handleSignOut} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-300 transition hover:border-red-400/30 hover:bg-red-400/10 hover:text-white">
              <LogOut className="size-4" aria-hidden="true" />
              خروج آمن
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-7 lg:py-7">
        <aside className="rounded-2xl border border-white/10 bg-[#101a2b] p-2 lg:sticky lg:top-5 lg:h-fit lg:p-3">
          <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">إدارة الصيدليات</p>
          <nav aria-label="أقسام مركز العمليات" className="flex gap-1 overflow-x-auto lg:flex-col">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={activeTab === id ? 'page' : undefined}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-right text-xs font-bold transition lg:w-full ${activeTab === id ? 'bg-[#b52239] text-white shadow-lg shadow-red-950/20' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>
          <div className="mt-4 hidden rounded-xl border border-white/10 bg-[#0b1220] p-3 lg:block">
            <p className="text-xs font-bold text-white">تنبيهات التشغيل</p>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400"><span>مخزون منخفض</span><span className="font-black text-amber-300">{snapshot.counts.lowStock}</span></div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-400"><span>رسائل العملاء</span><span className="font-black text-sky-300">{snapshot.counts.messages}</span></div>
          </div>
        </aside>

        <section className="min-w-0 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold text-[#e2a3ad]">لوحة التحكم المركزية</p>
              <h2 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">{tabs.find((tab) => tab.id === activeTab)?.label}</h2>
            </div>
            <button onClick={() => router.refresh()} className="inline-flex items-center gap-2 self-start rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-400 transition hover:bg-white/5 hover:text-white sm:self-auto">
              <RefreshCw className="size-3.5" aria-hidden="true" />
              تحديث البيانات
            </button>
          </div>

          {feedback && <p role="status" className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">{feedback}</p>}

          {receiptOrder && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 print:static print:block print:bg-white print:p-0">
              <section id="receipt-print-content" role="dialog" aria-modal="true" aria-labelledby="receipt-title" className="my-auto w-full max-w-lg overflow-hidden rounded-3xl bg-white text-slate-900 shadow-2xl">
                <div className="receipt-no-print flex items-center justify-between gap-3 bg-[#171717] px-5 py-4 text-white">
                  <div><h3 id="receipt-title" className="font-black">إيصال الطلب ورمز التوصيل</h3><p className="mt-1 text-xs text-white/65">امسح الرمز لفتح الطلب بعد تسجيل الدخول</p></div>
                  <button type="button" onClick={() => setReceiptOrderId(null)} aria-label="إغلاق الإيصال" className="rounded-full p-2 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><X className="size-5" /></button>
                </div>
                <div className="space-y-5 p-6">
                  <div className="text-center">
                    <p className="text-sm font-extrabold text-[#b52239]">صيدليات البنداري</p>
                    <p className="mt-1 text-xs text-slate-500">إيصال تجهيز وتوصيل الطلب</p>
                  </div>
                  <div className="space-y-3 border-y border-dashed border-slate-300 py-4 text-sm">
                    <div className="flex justify-between gap-4"><span className="text-slate-500">رقم الطلب</span><b dir="ltr">{receiptOrder.orderNo}</b></div>
                    <div className="flex justify-between gap-4"><span className="text-slate-500">اسم العميل</span><b>{receiptOrder.customerName || 'عميل'}</b></div>
                    <div className="flex justify-between gap-4"><span className="text-slate-500">هاتف العميل</span><b dir="ltr">{receiptOrder.customerPhone}</b></div>
                    <div className="flex justify-between gap-4"><span className="text-slate-500">عنوان التوصيل</span><b className="max-w-[65%] text-left">{receiptOrder.customerAddress}</b></div>
                    <div className="flex justify-between gap-4"><span className="text-slate-500">الفرع</span><b>{receiptOrder.branchName || receiptOrder.branchCode || 'يُحدد من الفرع'}</b></div>
                    <div className="flex justify-between gap-4"><span className="text-slate-500">الأصناف</span><b className="max-w-[65%] text-left">{receiptOrder.itemsSummary || 'تُراجع بواسطة الصيدلي'}</b></div>
                    <div className="flex justify-between gap-4"><span className="text-slate-500">الحالة</span><b>{statuses.find((item) => item.value === receiptOrder.status)?.label ?? receiptOrder.status}</b></div>
                    <div className="flex justify-between gap-4 border-t border-slate-100 pt-3"><span className="font-bold">الإجمالي</span><b>{formatMoney(receiptOrder.total)}</b></div>
                  </div>
                  <div className="flex flex-col items-center gap-3 rounded-2xl bg-slate-50 p-5 text-center">
                    {receiptUrl && <QRCodeSVG value={receiptUrl} size={176} level="M" marginSize={2} title={`رمز الطلب ${receiptOrder.id}`} />}
                    <p className="text-xs leading-6 text-slate-500">لا يحتوي الرمز على بيانات العميل؛ يفتح سجل الطلب داخل بوابة الفريق بعد تسجيل الدخول.</p>
                  </div>
                  <button type="button" onClick={() => window.print()} className="receipt-no-print inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#b52239] px-4 py-3 text-sm font-bold text-white hover:bg-[#9c1e32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b52239]"><Printer className="size-4" aria-hidden="true" />طباعة الإيصال</button>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
                {metricCards.map(({ label, value, icon: Icon, color }) => (
                  <article key={label} className="rounded-2xl border border-white/10 bg-[#101a2b] p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <span className={`flex size-10 items-center justify-center rounded-xl ${color}`}><Icon className="size-5" aria-hidden="true" /></span>
                      <span className="text-2xl font-black tabular-nums text-white sm:text-3xl">{value.toLocaleString('ar-EG')}</span>
                    </div>
                    <p className="mt-4 text-xs font-semibold text-slate-400">{label}</p>
                  </article>
                ))}
              </div>

              <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
                <section className="rounded-2xl border border-white/10 bg-[#101a2b] p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div><h3 className="font-black">أحدث الطلبات</h3><p className="mt-1 text-xs text-slate-500">آخر الطلبات المسجلة في النظام</p></div>
                    <button onClick={() => setActiveTab('orders')} className="text-xs font-bold text-[#f1b0bb] hover:text-white">كل الطلبات</button>
                  </div>
                  <div className="space-y-2">
                    {snapshot.orders.slice(0, 6).map((order) => (
                      <div key={order.id} className="flex flex-col gap-2 rounded-xl border border-white/5 bg-[#0b1220] p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0"><p className="truncate text-sm font-bold">{order.customerName || 'عميل'} <span className="font-mono text-[10px] text-slate-500">· {order.orderNo}</span></p><p className="mt-1 truncate text-[11px] text-slate-500">{order.customerPhone} · {order.customerAddress}</p><p className="mt-1 truncate text-[11px] text-slate-400">{order.itemsSummary || 'الأصناف قيد المراجعة'}</p></div>
                        <div className="flex items-center justify-between gap-3 sm:justify-end"><span className="text-xs font-bold text-slate-300">{formatMoney(order.total)}</span><span className="rounded-full bg-amber-400/10 px-2.5 py-1 text-[10px] font-bold text-amber-200">{statuses.find((item) => item.value === order.status)?.label ?? order.status}</span></div>
                      </div>
                    ))}
                    {snapshot.orders.length === 0 && <p className="rounded-xl bg-[#0b1220] p-5 text-center text-sm text-slate-500">لا توجد طلبات مسجلة بعد.</p>}
                  </div>
                </section>

                <section className="rounded-2xl border border-white/10 bg-[#101a2b] p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between gap-3"><div><h3 className="font-black">تنبيه المخزون</h3><p className="mt-1 text-xs text-slate-500">الأصناف الأقل من 10 وحدات</p></div><span className="rounded-full bg-amber-400/10 px-3 py-1 text-xs font-black text-amber-200">{snapshot.counts.lowStock}</span></div>
                  <div className="space-y-2">
                    {snapshot.products.filter((product) => product.stock < 10).slice(0, 7).map((product) => (
                      <div key={product.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#0b1220] px-3 py-2.5">
                        <span className="min-w-0 truncate text-xs font-semibold text-slate-300">{product.nameAr}</span><span className="shrink-0 rounded-lg bg-red-400/10 px-2 py-1 text-[10px] font-black text-red-200">{product.stock} متبقي</span>
                      </div>
                    ))}
                    {snapshot.products.every((product) => product.stock >= 10) && <p className="rounded-xl bg-[#0b1220] p-5 text-center text-sm text-slate-500">لا توجد تنبيهات في الأصناف المعروضة.</p>}
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101a2b]">
              <div className="border-b border-white/10 px-4 py-4 sm:px-5"><h3 className="font-black">إدارة الطلبات</h3><p className="mt-1 text-xs text-slate-500">تحديث حالة الطلب ينعكس مباشرة في قاعدة البيانات.</p></div>
              <div className="divide-y divide-white/5">
                {snapshot.orders.map((order) => (
                  <article key={order.id} className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-center sm:px-5">
                    <div className="min-w-0"><p className="truncate text-sm font-bold">{order.customerName || 'عميل'} <span className="font-mono text-[10px] text-slate-500">· {order.orderNo}</span></p><p className="mt-1 truncate text-xs text-slate-500">{order.customerPhone} · {formatDate(order.createdAt)}</p><p className="mt-1 truncate text-xs text-slate-400">{order.customerAddress} · {order.itemsSummary || 'الأصناف قيد المراجعة'}</p></div>
                    <span className="text-sm font-bold text-slate-300">{formatMoney(order.total)}</span>
                    <button type="button" onClick={() => setReceiptOrderId(order.id)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-300 transition hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d35a6c]"><Printer className="size-4" aria-hidden="true" />إيصال + QR</button>
                    <label className="sr-only" htmlFor={`order-${order.id}`}>حالة الطلب</label>
                    <select id={`order-${order.id}`} value={order.status} disabled={isPending} onChange={(event) => handleOrderStatus(order.id, event.target.value)} className="min-w-40 rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2 text-xs font-bold text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d35a6c]">
                      {!statuses.some((item) => item.value === order.status) && <option value={order.status}>{order.status}</option>}
                      {statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </article>
                ))}
                {snapshot.orders.length === 0 && <p className="p-8 text-center text-sm text-slate-500">لا توجد طلبات لإدارتها.</p>}
              </div>
            </section>
          )}

          {activeTab === 'inventory' && (
            <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101a2b]">
              <div className="border-b border-white/10 px-4 py-4 sm:px-5"><h3 className="font-black">إدارة المنتجات والمخزون</h3><p className="mt-1 text-xs text-slate-500">يعرض أحدث 24 صنفًا؛ الأسعار والكميات تُحفظ في سجل المنتجات.</p></div>
              <div className="divide-y divide-white/5">
                {snapshot.products.map((product) => (
                  <form key={product.id} onSubmit={(event) => handleInventorySave(event, product.id)} onKeyDownCapture={preventImeSubmit} className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_5rem_7rem_auto] sm:items-center sm:px-5">
                    <div className="min-w-0"><p className="truncate text-sm font-bold">{product.nameAr}</p><p className="mt-1 truncate text-[11px] text-slate-500">{product.nameEn || product.category || product.barcode || 'صنف دوائي'}</p></div>
                    <label className="flex items-center gap-2 text-[11px] text-slate-500"><span>الكمية</span><input name="stock" type="number" min="0" max="1000000" defaultValue={product.stock} className="w-full rounded-lg border border-white/10 bg-[#0b1220] px-2 py-2 text-center text-xs font-bold text-white" /></label>
                    <label className="flex items-center gap-2 text-[11px] text-slate-500"><span>السعر</span><input name="price" type="number" min="0" max="10000000" step="0.01" defaultValue={product.price ?? ''} className="w-full rounded-lg border border-white/10 bg-[#0b1220] px-2 py-2 text-center text-xs font-bold text-white" /></label>
                    <button disabled={isPending} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#b52239] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#9c1e32] disabled:opacity-50"><Check className="size-4" aria-hidden="true" />حفظ</button>
                  </form>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'messages' && (
            <section className="rounded-2xl border border-white/10 bg-[#101a2b] p-4 sm:p-5">
              <div className="mb-4"><h3 className="font-black">رسائل العملاء</h3><p className="mt-1 text-xs text-slate-500">آخر الرسائل المسجلة عبر قنوات التواصل.</p></div>
              <div className="space-y-3">
                {snapshot.messages.map((message) => (
                  <article key={message.id} className="rounded-xl border border-white/5 bg-[#0b1220] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-bold">{message.sender}</p><span className="rounded-full bg-sky-400/10 px-2.5 py-1 text-[10px] font-bold text-sky-200">{message.channel}</span></div>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-300">{message.text}</p>
                    <p className="mt-2 text-[10px] text-slate-500">{formatDate(message.createdAt)}</p>
                  </article>
                ))}
                {snapshot.messages.length === 0 && <p className="rounded-xl bg-[#0b1220] p-6 text-center text-sm text-slate-500">لا توجد رسائل واردة.</p>}
              </div>
            </section>
          )}

          {activeTab === 'team' && (
            <section className="space-y-4 rounded-2xl border border-white/10 bg-[#101a2b] p-4 sm:p-5">
              <div><h3 className="font-black">صلاحيات فريق العمل</h3><p className="mt-1 text-xs text-slate-500">الحسابات المسموح بها تُدار من قاعدة البيانات وتحتاج بريدًا موثقًا للدخول.</p></div>
              {isSuperControl && (
                <form onSubmit={handleAddStaff} onKeyDownCapture={preventImeSubmit} className="grid gap-2 rounded-xl border border-white/10 bg-[#0b1220] p-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
                  <label className="sr-only" htmlFor="new-staff-email">البريد الإلكتروني للموظف الجديد</label>
                  <input id="new-staff-email" type="email" value={staffEmail} onChange={(event) => setStaffEmail(event.target.value)} placeholder="البريد الإلكتروني للموظف" required className="min-w-0 rounded-lg border border-white/10 bg-[#101a2b] px-3 py-2 text-sm text-white placeholder:text-slate-500" />
                  <label className="sr-only" htmlFor="new-staff-role">دور الموظف</label>
                  <select id="new-staff-role" value={staffRole} onChange={(event) => setStaffRole(event.target.value)} className="rounded-lg border border-white/10 bg-[#101a2b] px-3 py-2 text-sm text-white">{roles.map((item) => <option key={item} value={item}>{item}</option>)}</select>
                  <button disabled={isPending} className="rounded-lg bg-[#b52239] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">اعتماد موظف</button>
                </form>
              )}
              <div className="divide-y divide-white/5 overflow-hidden rounded-xl border border-white/10">
                {snapshot.staff.map((member) => (
                  <div key={member.id} className="flex flex-col gap-3 bg-[#0b1220] px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                    <div className="min-w-0"><p className="truncate text-sm font-semibold">{member.email}</p><p className="mt-1 text-[10px] text-slate-500">{member.isSuperControl ? 'مسؤول النظام' : member.role}</p></div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${member.isApproved ? 'bg-emerald-400/10 text-emerald-200' : 'bg-red-400/10 text-red-200'}`}>{member.isApproved ? 'معتمد' : 'موقوف'}</span>
                      {isSuperControl && member.email !== email && <button disabled={isPending} onClick={() => handleStaffApproval(member.email, member.role, !member.isApproved)} className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px] font-bold text-slate-300 hover:bg-white/5 disabled:opacity-50">{member.isApproved ? 'إيقاف' : 'إعادة اعتماد'}</button>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </section>
      </div>
    </main>
  )
}
