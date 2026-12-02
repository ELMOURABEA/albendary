'use client'

import { useState, type FormEvent } from 'react'
import { authClient } from '@/lib/auth/client'
import type { StaffIdentity } from '@/lib/staff'
import { DatabaseControlCenter } from '@/components/database-control-center'

export function StaffAccessPanel({
  initialStaff,
  onStaffChange,
}: {
  initialStaff: StaffIdentity | null
  onStaffChange: (staff: StaffIdentity | null) => void
}) {
  const [staff, setStaff] = useState(initialStaff)
  const [mode, setMode] = useState<'sign-in' | 'sign-up' | 'verify'>('sign-in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function refreshStaffSession() {
    const response = await fetch('/api/control-center/session', { cache: 'no-store' })
    const result = await response.json()
    if (!response.ok || !result.staff) {
      await authClient.signOut().catch(() => undefined)
      throw new Error('تعذر التحقق من صلاحية هذا الحساب. تواصل مع الإدارة.')
    }
    setStaff(result.staff)
    onStaffChange(result.staff)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')
    setNotice('')

    try {
      const normalizedEmail = email.trim().toLowerCase()
      if (mode === 'sign-in') {
        await authClient.signIn.email({ email: normalizedEmail, password })
        await refreshStaffSession()
      } else if (mode === 'sign-up') {
        await authClient.signUp.email({ email: normalizedEmail, name: name.trim(), password })
        setMode('verify')
        setNotice('أرسلنا رمز تحقق إلى بريدك. أدخله لإكمال تفعيل حساب الموظف.')
      } else {
        await authClient.emailOtp.verifyEmail({ email: normalizedEmail, otp: otp.trim() })
        const response = await fetch('/api/control-center/session', { cache: 'no-store' })
        if (!response.ok) {
          await authClient.signIn.email({ email: normalizedEmail, password })
        }
        await refreshStaffSession()
      }
    } catch {
      setError('تعذر إكمال العملية. تأكد من بياناتك وأن البريد معتمد، ثم حاول مرة أخرى.')
    } finally {
      setPending(false)
    }
  }

  async function handleSignOut() {
    setPending(true)
    setError('')
    try {
      await authClient.signOut()
      setStaff(null)
      onStaffChange(null)
      setPassword('')
      setOtp('')
    } catch {
      setError('تعذر تسجيل الخروج الآن. حاول مرة أخرى.')
    } finally {
      setPending(false)
    }
  }

  if (!staff) {
    return (
      <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8" aria-labelledby="staff-access-title">
        <div className="mb-6 flex items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800" aria-hidden="true">
            <span className="text-xl">ب</span>
          </div>
          <div>
            <h2 id="staff-access-title" className="text-xl font-black text-slate-900">دخول الموظفين</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">الوصول متاح للحسابات المعتمدة فقط، مع تحقق إلزامي من البريد الإلكتروني.</p>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1" role="group" aria-label="طريقة الدخول">
          <button type="button" onClick={() => { setMode('sign-in'); setError(''); setNotice('') }} aria-pressed={mode === 'sign-in'} className={`rounded-lg px-3 py-2 text-sm font-bold transition ${mode === 'sign-in' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}>
            تسجيل الدخول
          </button>
          <button type="button" onClick={() => { setMode('sign-up'); setError(''); setNotice('') }} aria-pressed={mode === 'sign-up'} className={`rounded-lg px-3 py-2 text-sm font-bold transition ${mode === 'sign-up' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}>
            إنشاء حساب موظف
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mode === 'sign-up' && (
            <label className="flex flex-col gap-1.5 text-sm font-bold text-slate-700" htmlFor="staff-name">
              الاسم الكامل
              <input id="staff-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required maxLength={100} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-teal-700" />
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-bold text-slate-700" htmlFor="staff-email">
            بريد العمل
            <input id="staff-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={320} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-teal-700" />
          </label>
          {mode === 'verify' && (
            <label className="flex flex-col gap-1.5 text-sm font-bold text-slate-700" htmlFor="staff-otp">
              رمز التحقق
              <input id="staff-otp" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(event) => setOtp(event.target.value)} required maxLength={12} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-mono font-normal tracking-[0.3em] outline-none focus:border-teal-700" />
            </label>
          )}
          {mode !== 'verify' && (
            <label className="flex flex-col gap-1.5 text-sm font-bold text-slate-700" htmlFor="staff-password">
              كلمة المرور
              <input id="staff-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'} required minLength={8} maxLength={128} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-teal-700" />
            </label>
          )}

          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
          {notice && <p role="status" className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-900">{notice}</p>}

          <button type="submit" disabled={pending} className="mt-1 rounded-xl bg-[#C8102E] px-4 py-3 font-bold text-white transition hover:bg-[#a80d27] disabled:cursor-not-allowed disabled:opacity-60">
            {pending ? 'جارٍ التحقق…' : mode === 'sign-in' ? 'دخول آمن' : mode === 'sign-up' ? 'إنشاء الحساب وإرسال الرمز' : 'تأكيد البريد والدخول'}
          </button>
        </form>

        <p className="mt-5 text-xs leading-5 text-slate-500">إنشاء الحساب يمر عبر قائمة الموظفين المعتمدة، ولا يمنح الوصول قبل تأكيد البريد.</p>
      </section>
    )
  }

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-teal-100 bg-teal-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-teal-800">جلسة موظف موثقة</p>
          <p className="mt-1 break-all font-bold text-slate-900">{staff.email}</p>
          <p className="text-sm text-slate-600">{staff.isSuperControl ? 'Super Control' : staff.role}</p>
        </div>
        <button type="button" onClick={handleSignOut} disabled={pending} className="rounded-xl border border-teal-200 bg-white px-4 py-2 text-sm font-bold text-teal-900 hover:bg-teal-100 disabled:opacity-60">
          {pending ? 'جارٍ الخروج…' : 'تسجيل الخروج'}
        </button>
      </div>
      {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      <DatabaseControlCenter staff={staff} />
    </div>
  )
}
