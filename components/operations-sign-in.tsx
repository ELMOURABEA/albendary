'use client'

import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'

export function OperationsSignIn({ initialOrderId }: { initialOrderId?: string }) {
  const router = useRouter()
  const returnPath = initialOrderId ? `/operations?order=${encodeURIComponent(initialOrderId)}` : '/operations'
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) {
      event.preventDefault()
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)

    try {
      if (mode === 'sign-up') {
        const result = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          callbackURL: returnPath,
        })

        if (result.error) {
          setError('تعذر إكمال العملية. راجع بياناتك أو تواصل مع مسؤول النظام.')
        } else {
          setNotice('إذا كان بريدك ضمن قائمة الفريق المعتمدة، ستصلك رسالة لتأكيده قبل الدخول.')
          setPassword('')
        }
      } else {
        const result = await authClient.signIn.email({
          email: email.trim().toLowerCase(),
          password,
          callbackURL: returnPath,
        })

        if (result.error) {
          setError('تعذر تسجيل الدخول. تأكد من كلمة المرور وتأكيد البريد، أو تواصل مع مسؤول النظام.')
        } else {
          router.replace(returnPath)
          router.refresh()
        }
      }
    } catch {
      setError('تعذر إكمال العملية الآن. حاول مرة أخرى لاحقًا.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center bg-[#0b1220] px-4 py-10 text-slate-100">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-[#101a2b] p-5 shadow-2xl shadow-black/30 sm:p-8">
        <a href="/" className="text-xs font-bold text-slate-400 transition hover:text-white">← العودة لمتجر البنداري</a>
        <div className="mt-7 flex size-12 items-center justify-center rounded-2xl bg-[#b52239]">
          <span className="text-lg font-black text-white">ب</span>
        </div>
        <p className="mt-5 text-xs font-bold text-[#efaab5]">بوابة فريق العمل</p>
        <h1 className="mt-1 text-2xl font-black">{mode === 'sign-in' ? 'تسجيل الدخول الآمن' : 'إنشاء حساب فريق'}</h1>
        <p className="mt-2 text-sm leading-7 text-slate-400">
          الدخول متاح للبريد المعتمد فقط، مع تأكيد البريد الإلكتروني لحماية بيانات التشغيل.
        </p>

        <form onSubmit={handleSubmit} onKeyDownCapture={handleKeyDown} className="mt-6 space-y-4">
          {mode === 'sign-up' && (
            <div className="space-y-2">
              <label htmlFor="staff-name" className="text-xs font-bold text-slate-300">الاسم</label>
              <input id="staff-name" value={name} onChange={(event) => setName(event.target.value)} required autoComplete="name" className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-3 text-sm text-white outline-none focus:border-[#d35a6c] focus:ring-2 focus:ring-[#b52239]/30" />
            </div>
          )}
          <div className="space-y-2">
            <label htmlFor="staff-email" className="text-xs font-bold text-slate-300">البريد الإلكتروني المعتمد</label>
            <input id="staff-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" dir="ltr" className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-3 text-left text-sm text-white outline-none focus:border-[#d35a6c] focus:ring-2 focus:ring-[#b52239]/30" />
          </div>
          <div className="space-y-2">
            <label htmlFor="staff-password" className="text-xs font-bold text-slate-300">كلمة المرور</label>
            <input id="staff-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'} className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-3 text-left text-sm text-white outline-none focus:border-[#d35a6c] focus:ring-2 focus:ring-[#b52239]/30" />
          </div>
          {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/10 px-3 py-2.5 text-xs leading-6 text-red-200">{error}</p>}
          {notice && <p role="status" className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-3 py-2.5 text-xs leading-6 text-emerald-200">{notice}</p>}
          <button type="submit" disabled={loading} className="w-full rounded-xl bg-[#b52239] px-4 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#9c1e32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f2b1bc] disabled:cursor-wait disabled:opacity-60">
            {loading ? 'جارٍ التحقق...' : mode === 'sign-in' ? 'دخول إلى العمليات' : 'إرسال رابط التحقق'}
          </button>
        </form>

        <div className="mt-5 border-t border-white/10 pt-4 text-center text-xs text-slate-400">
          {mode === 'sign-in' ? 'أول مرة تستخدم البوابة؟' : 'لديك حساب بالفعل؟'}{' '}
          <button type="button" onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setError(''); setNotice('') }} className="font-bold text-[#efaab5] underline-offset-4 hover:underline">
            {mode === 'sign-in' ? 'إنشاء حساب فريق' : 'تسجيل الدخول'}
          </button>
        </div>
      </section>
    </main>
  )
}
