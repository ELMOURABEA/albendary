'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Activity, Database, Download, LockKeyhole, Play, Save, Search, ShieldCheck, Table2 } from 'lucide-react'
import type { CatalogTable, QueryResult } from '@/lib/control-center'
import type { StaffIdentity } from '@/lib/staff'

type CatalogResponse = {
  ok: true
  tables: CatalogTable[]
  summary: { tableCount: number; approximateRows: number }
}

type CollectionsResponse = {
  ok: true
  collections: Array<{
    id: string
    title: string
    rowCount: number
    createdBy: string
    createdAt: string
  }>
}

type StoredCollection = {
  id: string
  title: string
  sourceQuery: string
  columns: string[]
  rows: Record<string, unknown>[]
  rowCount: number
  createdBy: string
  createdAt: string
}

type FetchKey = string | [string, string]

async function jsonFetcher(key: FetchKey) {
  const url = Array.isArray(key) ? key[0] : key
  const response = await fetch(url, { cache: 'no-store' })
  const body = await response.json()
  if (!response.ok) throw new Error(body.error ?? 'تعذر تحميل البيانات.')
  return body
}

function formatCell(value: unknown) {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function quoteIdentifier(value: string) {
  return `"${value.replaceAll('"', '""')}"`
}

export function DatabaseControlCenter({ staff }: { staff: StaffIdentity }) {
  const [activeTab, setActiveTab] = useState<'query' | 'collections'>('query')
  const [query, setQuery] = useState('SELECT * FROM public."Product" LIMIT 50;')
  const [result, setResult] = useState<QueryResult | null>(null)
  const [lastQuery, setLastQuery] = useState('')
  const [title, setTitle] = useState('')
  const [selectedTable, setSelectedTable] = useState<string | null>(null)
  const [loadingQuery, setLoadingQuery] = useState(false)
  const [savingCollection, setSavingCollection] = useState(false)
  const [loadingCollection, setLoadingCollection] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const cacheKey = staff.userId
  const { data: catalogData, error: catalogError, isLoading: loadingCatalog } = useSWR<CatalogResponse>(
    ['/api/control-center/catalog', cacheKey],
    jsonFetcher,
    { revalidateOnFocus: false },
  )
  const { data: collectionsData, error: collectionsError, mutate: refreshCollections } = useSWR<CollectionsResponse>(
    ['/api/control-center/collections', cacheKey],
    jsonFetcher,
    { revalidateOnFocus: false },
  )

  const tables = catalogData?.tables ?? []
  const collections = collectionsData?.collections ?? []
  const sensitiveAccess = staff.isSuperControl

  async function runQuery() {
    setLoadingQuery(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/control-center/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'تعذر تنفيذ الاستعلام.')
      setResult(body.result)
      setLastQuery(query.trim())
      setActiveTab('query')
    } catch (caught) {
      setResult(null)
      setError(caught instanceof Error ? caught.message : 'تعذر تنفيذ الاستعلام.')
    } finally {
      setLoadingQuery(false)
    }
  }

  async function saveCollection() {
    setSavingCollection(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/control-center/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, query: lastQuery }),
      })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'تعذر حفظ المجموعة.')
      setTitle('')
      setNotice('تم حفظ لقطة النتائج في مجموعاتك.')
      await refreshCollections()
      setActiveTab('collections')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'تعذر حفظ المجموعة.')
    } finally {
      setSavingCollection(false)
    }
  }

  async function openCollection(id: string) {
    setLoadingCollection(id)
    setError('')
    setNotice('')
    try {
      const response = await fetch(`/api/control-center/collections/${id}`, { cache: 'no-store' })
      const body = await response.json()
      if (!response.ok) throw new Error(body.error ?? 'تعذر فتح المجموعة.')
      const collection = body.collection as StoredCollection
      setResult({ columns: collection.columns, rows: collection.rows, rowCount: collection.rowCount, truncated: false })
      setLastQuery(collection.sourceQuery)
      setQuery(collection.sourceQuery)
      setNotice(`تم فتح «${collection.title}».`)
      setActiveTab('query')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'تعذر فتح المجموعة.')
    } finally {
      setLoadingCollection(null)
    }
  }

  return (
    <section className="space-y-5" aria-labelledby="database-center-title">
      <div className="overflow-hidden rounded-3xl bg-slate-950 text-white shadow-lg">
        <div className="flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-teal-400/25 bg-teal-400/10 px-3 py-1 text-xs font-bold text-teal-200">
              <span className="size-2 rounded-full bg-emerald-400" aria-hidden="true" /> اتصال Neon نشط
            </div>
            <h2 id="database-center-title" className="text-2xl font-black tracking-tight sm:text-3xl">مركز البيانات والتحليل</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">استكشف مخطط قاعدة البيانات، نفّذ استعلامات قراءة فقط، واحفظ لقطات النتائج في مجموعاتك.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:min-w-72">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
              <p className="flex items-center gap-2 text-xs text-slate-300"><Database aria-hidden="true" className="size-4" /> الجداول المتاحة</p>
              <p className="mt-2 text-2xl font-black">{loadingCatalog ? '…' : catalogData?.summary.tableCount ?? '—'}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
              <p className="flex items-center gap-2 text-xs text-slate-300"><Activity aria-hidden="true" className="size-4" /> صفوف تقريبية</p>
              <p className="mt-2 text-2xl font-black">{loadingCatalog ? '…' : (catalogData?.summary.approximateRows ?? 0).toLocaleString('en-US')}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 border-t border-white/10 px-5 py-3 text-xs text-slate-300 sm:px-7">
          <ShieldCheck aria-hidden="true" className="size-4 text-teal-300" />
          <span>{sensitiveAccess ? 'صلاحية Super Control: جداول حساسة متاحة' : 'الجداول الحساسة محجوبة عن هذا الدور'}</span>
          <span className="mr-auto inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1"><LockKeyhole aria-hidden="true" className="size-3" /> قراءة فقط</span>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">{notice}</p>}
      {(catalogError || collectionsError) && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">تعذر تحميل بعض بيانات مركز التحكم. حدّث الصفحة وحاول مرة أخرى.</p>}

      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-slate-200 bg-white p-4" aria-label="جداول قاعدة البيانات">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-black text-slate-900">الجداول</h3>
            <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">{tables.length}</span>
          </div>
          <div className="flex max-h-80 flex-col gap-1 overflow-y-auto lg:max-h-[590px]">
            {loadingCatalog && <p className="p-3 text-sm text-slate-500">جارٍ تحميل المخطط…</p>}
            {tables.map((table) => (
              <button
                key={table.name}
                type="button"
                onClick={() => {
                  setSelectedTable(table.name)
                  setQuery(`SELECT * FROM public.${quoteIdentifier(table.name)} LIMIT 50;`)
                  setActiveTab('query')
                }}
                aria-pressed={selectedTable === table.name}
                className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-right transition ${selectedTable === table.name ? 'bg-teal-50 text-teal-950 ring-1 ring-teal-200' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                <span className="flex min-w-0 items-center gap-2"><Table2 aria-hidden="true" className="size-4 shrink-0 text-teal-700" /><span className="truncate font-mono text-xs">{table.name}</span></span>
                <span className="shrink-0 text-[11px] text-slate-400">{table.columns.length} أعمدة</span>
              </button>
            ))}
            {!loadingCatalog && tables.length === 0 && <p className="p-3 text-sm text-slate-500">لا توجد جداول متاحة لهذا الدور.</p>}
          </div>
          {selectedTable && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-bold text-slate-500">الأعمدة — {selectedTable}</p>
              <div className="flex flex-wrap gap-1.5">
                {tables.find((table) => table.name === selectedTable)?.columns.map((column) => (
                  <span key={column.name} title={`${column.type}${column.nullable ? ' · nullable' : ''}`} className="max-w-full truncate rounded-lg bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-600">{column.name}</span>
                ))}
              </div>
            </div>
          )}
        </aside>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="أدوات قاعدة البيانات">
            <button type="button" role="tab" aria-selected={activeTab === 'query'} onClick={() => setActiveTab('query')} className={`rounded-xl px-4 py-2 text-sm font-bold ${activeTab === 'query' ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
              مستكشف SQL
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'collections'} onClick={() => setActiveTab('collections')} className={`rounded-xl px-4 py-2 text-sm font-bold ${activeTab === 'collections' ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
              مجموعاتي <span className="mr-1 rounded-full bg-white/15 px-1.5 py-0.5 text-xs">{collections.length}</span>
            </button>
          </div>

          {activeTab === 'query' ? (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-white"><Search aria-hidden="true" className="size-4 text-teal-300" /> استعلام قراءة فقط</div>
                  <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">SELECT · حد أقصى 200 صف · مهلة 8 ثوانٍ</span>
                </div>
                <label htmlFor="sql-query" className="sr-only">اكتب استعلام SQL للقراءة فقط</label>
                <textarea
                  id="sql-query"
                  dir="ltr"
                  spellCheck={false}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  rows={7}
                  maxLength={5000}
                  className="min-h-40 w-full resize-y bg-slate-950 px-4 py-4 font-mono text-sm leading-6 text-teal-100 outline-none placeholder:text-slate-500 focus:ring-2 focus:ring-inset focus:ring-teal-500"
                  placeholder={'SELECT name_ar, stock FROM public.products LIMIT 50;'}
                />
                <div className="flex flex-col gap-3 border-t border-white/10 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-400">الكتابة محصورة في جداول دورك والدوال الآمنة.</p>
                  <button type="button" onClick={runQuery} disabled={loadingQuery || !query.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-400 px-4 py-2.5 text-sm font-black text-slate-950 transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-50">
                    <Play aria-hidden="true" className="size-4" />{loadingQuery ? 'جارٍ التنفيذ…' : 'تشغيل الاستعلام'}
                  </button>
                </div>
              </div>

              {result && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-black text-slate-900">النتائج</h3>
                      <p className="text-xs text-slate-500">{result.rowCount.toLocaleString('en-US')} صف{result.truncated ? ' — تم الاقتصار على أول 200 صف' : ''}</p>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input aria-label="اسم مجموعة البيانات" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="اسم المجموعة للحفظ" className="min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm sm:w-48" />
                      <button type="button" onClick={saveCollection} disabled={savingCollection || !lastQuery || !title.trim()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C8102E] px-3 py-2 text-sm font-bold text-white hover:bg-[#a80d27] disabled:cursor-not-allowed disabled:opacity-50">
                        <Save aria-hidden="true" className="size-4" />{savingCollection ? 'جارٍ الحفظ…' : 'حفظ مجموعة'}
                      </button>
                    </div>
                  </div>
                  {result.rows.length === 0 ? (
                    <p className="p-6 text-center text-sm text-slate-500">اكتمل الاستعلام دون صفوف مطابقة.</p>
                  ) : (
                    <div className="max-h-[480px] overflow-auto">
                      <table className="min-w-full border-collapse text-right text-sm">
                        <caption className="sr-only">نتائج استعلام قاعدة البيانات</caption>
                        <thead className="sticky top-0 bg-slate-50 text-xs text-slate-600">
                          <tr>{result.columns.map((column) => <th key={column} scope="col" className="whitespace-nowrap border-b border-slate-200 px-3 py-2.5 font-bold">{column}</th>)}</tr>
                        </thead>
                        <tbody>
                          {result.rows.map((row, index) => (
                            <tr key={index} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                              {result.columns.map((column) => <td key={column} className="max-w-64 truncate px-3 py-2.5 font-mono text-xs text-slate-700" title={formatCell(row[column])}>{formatCell(row[column])}</td>)}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <div className="mb-4 flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#C8102E]" aria-hidden="true"><Download className="size-5" /></div>
                <div><h3 className="font-black text-slate-900">مجموعات البيانات المحفوظة</h3><p className="text-sm text-slate-500">لقطات نتائج ثابتة؛ كل موظف يرى مجموعاته، وSuper Control يرى الجميع.</p></div>
              </div>
              {collections.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-10 text-center">
                  <p className="font-bold text-slate-700">لا توجد مجموعات محفوظة بعد</p>
                  <p className="mt-1 text-sm text-slate-500">شغّل استعلامًا ثم احفظ نتائجه لتجميعها هنا.</p>
                </div>
              ) : (
                <ul className="flex flex-col gap-2">
                  {collections.map((collection) => (
                    <li key={collection.id}>
                      <button type="button" onClick={() => openCollection(collection.id)} disabled={loadingCollection === collection.id} className="flex w-full flex-col gap-2 rounded-xl border border-slate-200 p-3 text-right transition hover:border-teal-300 hover:bg-teal-50/50 sm:flex-row sm:items-center sm:justify-between">
                        <span className="min-w-0"><span className="block truncate font-bold text-slate-900">{collection.title}</span><span className="mt-1 block text-xs text-slate-500">{new Date(collection.createdAt).toLocaleString('ar-EG')} {sensitiveAccess ? ` · ${collection.createdBy}` : ''}</span></span>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">{loadingCollection === collection.id ? 'جارٍ الفتح…' : `${collection.rowCount.toLocaleString('en-US')} صف`}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
