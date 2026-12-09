import Link from 'next/link'
import { redirect } from 'next/navigation'
import { OperationsDashboard } from '@/components/operations-dashboard'
import { getOperationsSnapshot, getStaffContext } from '@/lib/operations'

export default async function OperationsPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams
  const initialOrderId = typeof order === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(order) ? order : undefined
  const context = await getStaffContext()
  if (!context?.user) redirect(initialOrderId ? `/operations/sign-in?order=${encodeURIComponent(initialOrderId)}` : '/operations/sign-in')

  if (!context.staff) {
    return (
      <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#0b1220] px-4 text-slate-100">
        <section className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#101a2b] p-7 text-center">
          <h1 className="text-xl font-black">الحساب غير معتمد لبوابة العمليات</h1>
          <p className="mt-3 text-sm leading-7 text-slate-400">تواصل مع مسؤول النظام لمراجعة صلاحية بريدك.</p>
          <p className="mt-2 text-xs text-slate-500">{context.user.email}</p>
          <Link href="/" className="mt-6 inline-flex rounded-xl bg-[#b52239] px-5 py-3 text-sm font-bold text-white">العودة للمتجر</Link>
        </section>
      </main>
    )
  }

  const snapshot = await getOperationsSnapshot(initialOrderId)
  return (
    <OperationsDashboard
      email={context.staff.email}
      role={context.staff.role}
      isSuperControl={context.staff.isSuperControl}
      snapshot={snapshot}
      initialOrderId={initialOrderId}
    />
  )
}
