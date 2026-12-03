'use client'

import Image from 'next/image'
import {
  ArrowLeft,
  ArrowUpLeft,
  BadgeCheck,
  Clock3,
  ChevronDown,
  Headset,
  HeartPulse,
  MapPin,
  Gift,
  Search,
  ShieldCheck,
  ShoppingBag,
  Stethoscope,
  Truck,
  UploadCloud,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'

type StorefrontHomeProps = {
  search: string
  setSearch: (value: string) => void
  onOpenPrescription: () => void
  onOpenChat: (message?: string) => void
  onOpenBranches: () => void
  onOpenOperations: () => void
  onBrowseOffers: () => void
}

const highlights = [
  { value: '46', suffix: 'سنة', label: 'من الرعاية والثقة', icon: HeartPulse },
  { value: '24/7', suffix: '', label: 'صيدلي قريب منك', icon: Stethoscope },
  { value: '12', suffix: 'فرع', label: 'في خدمتك', icon: MapPin },
]

const quickServices = [
  {
    title: 'اطلب بروشتتك',
    description: 'ارفع الوصفة وسنساعدك في تجهيزها',
    icon: UploadCloud,
    action: 'prescription' as const,
    tone: 'rose',
  },
  {
    title: 'اسأل صيدلي',
    description: 'استشارة صيدلانية على مدار الساعة',
    icon: Headset,
    action: 'chat' as const,
    tone: 'emerald',
  },
  {
    title: 'اكتشف العروض',
    description: 'اختيارات مميزة وعروض متجددة',
    icon: Gift,
    action: 'offers' as const,
    tone: 'amber',
  },
  {
    title: 'اعرف أقرب فرع',
    description: 'فروعنا وخدمة التوصيل حولك',
    icon: MapPin,
    action: 'branches' as const,
    tone: 'blue',
  },
]

const popularSearches = ['بانادول', 'فيتامينات', 'العناية بالبشرة', 'مستلزمات الأطفال']
const faqItems = [
  { question: 'كم يستغرق توصيل الطلب؟', answer: 'عادةً من 30 إلى 45 دقيقة بحسب موقعك وتوافر الأصناف، ويؤكد لك الفرع الوقت المتوقع عند مراجعة الطلب.' },
  { question: 'هل يمكنني طلب دواء بروشتة؟', answer: 'نعم، أرسل صورة واضحة للروشتة، وسيراجعها الصيدلي ويؤكد توافر الأدوية قبل تجهيز الطلب.' },
  { question: 'كيف أختار الفرع الأقرب؟', answer: 'افتح صفحة الفروع لمراجعة العناوين وأرقام الاتصال، ثم اختر الفرع المناسب عند إتمام طلبك.' },
  { question: 'كيف أتحقق من تغطية التأمين؟', answer: 'تختلف التغطية حسب الخطة؛ تواصل مع الفرع أو الصيدلي للتأكد من تفاصيل وثيقتك قبل الطلب.' },
]
const insurancePartners = ['Allianz Care', 'AXA Egypt', 'MetLife', 'NextCare Egypt', 'Misr Insurance', 'Bupa Global', 'GIG Egypt', 'MedNet Egypt', 'Prime Health TPA', 'Al Wataniya TPA', 'UNICARE Egypt', 'GlobeMed Egypt']

const promoSlides = [
  { brand: 'COCO', title: 'عرض COCO للعناية بالفم', description: 'معجون COCO White Paste وBlack Paste ضمن العرض الظاهر في الصورة.', image: '/bendary-assets/5ff10bc75054d151-img-u7531593695661291740-1.jpg' },
  { brand: 'Garnier', title: 'عروض Garnier للعناية بالبشرة', description: 'اكتشف منتجات Garnier المعروضة بسعر 270 جنيهًا للمنتج.', image: '/bendary-assets/b082e443a04ea8ae-img-u7531593695661291740-6.jpg' },
  { brand: 'Telofill', title: 'عرض Telofill للعناية بالبشرة', description: 'اشترِ منتجًا واحصل على الآخر ضمن العرض الترويجي المعروض.', image: '/bendary-assets/4af70ef1f361b647-img-u7531593695661291740-5.jpg' },
  { brand: 'Root to End', title: 'عرض Root to End', description: 'اشترِ منتجًا واحصل على آخر مجانًا ضمن العرض.', image: '/bendary-assets/db3bfa44eba12e79-img-u7531593695661291740-10.jpg' },
  { brand: 'Capixy', title: 'عرض Capixy للعناية بالشعر', description: 'اشترِ منتجين واحصل على الثالث مجانًا.', image: '/bendary-assets/14846272779edddc-img-u7531593695661291740-7.jpg' },
  { brand: 'Narji', title: 'عرض Narji للعناية بالشعر', description: 'اشترِ منتجًا واحصل على خصم 50٪ على الثاني.', image: '/bendary-assets/c038fe6ca9f2f23a-img-u7531593695661291740-8.jpg' },
  { brand: 'Seropipe', title: 'عرض Seropipe للشعر', description: 'منتجات Seropipe Hair Spray ضمن العرض الترويجي.', image: '/bendary-assets/509f4f33f27bb6f8-img-u7531593695661291740-2.jpg' },
  { brand: 'Vacation', title: 'عرض Vacation للحماية من الشمس', description: 'اختيارات Vacation للحماية من الشمس ضمن عرض 1+1.', image: '/bendary-assets/f4fea1d6cb10d61e-img-u7531593695661291740-3.jpg' },
  { brand: 'Pirlome', title: 'عرض Pirlome للعناية', description: 'اشترِ اثنين من منتجات Skin, Hair & Nails واحصل على الثالث مجانًا.', image: '/bendary-assets/d60a96abbec482a7-img-u7531593695661291740-4.jpg' },
  { brand: 'Soralone', title: 'عرض Soralone', description: 'خصم 30٪ على المنتج الظاهر في الإعلان.', image: '/bendary-assets/4110844d18b42d99-img-u7531593695661291740-9.jpg' },
]

export function StorefrontHome({
  search,
  setSearch,
  onOpenPrescription,
  onOpenChat,
  onOpenBranches,
  onOpenOperations,
  onBrowseOffers,
}: StorefrontHomeProps) {
  const [activePromo, setActivePromo] = useState(0)
  const promo = promoSlides[activePromo]

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setActivePromo((current) => (current + 1) % promoSlides.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [])

  const scrollToCatalog = () => {
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    scrollToCatalog()
  }

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) {
      event.preventDefault()
    }
  }

  const runServiceAction = (action: (typeof quickServices)[number]['action']) => {
    if (action === 'prescription') onOpenPrescription()
    if (action === 'chat') onOpenChat()
    if (action === 'offers') onBrowseOffers()
    if (action === 'branches') onOpenBranches()
  }

  return (
    <div className="bg-[#fbf8f4]">
      <section className="relative isolate overflow-hidden px-4 pb-10 pt-5 sm:px-6 sm:pb-14 sm:pt-8 lg:pb-16 lg:pt-10">
        <div className="pointer-events-none absolute -right-36 -top-40 -z-10 size-[28rem] rounded-full bg-[#f7e6df] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-44 left-0 -z-10 size-[24rem] rounded-full bg-[#f0eadb] blur-3xl" />
        <div className="mx-auto grid w-full max-w-7xl min-w-0 items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="order-1 min-w-0 w-full max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#ead6ce] bg-white/80 px-3.5 py-2 text-xs font-bold text-[#8c2635] shadow-sm sm:text-sm">
              <BadgeCheck className="size-4 shrink-0 text-[#b82d40]" aria-hidden="true" />
              <span>صيدليات البنداري · رعاية من القلب منذ 1980</span>
            </div>
            <h1 className="max-w-2xl text-balance text-4xl font-black leading-[1.25] tracking-tight text-[#22232a] sm:text-5xl lg:text-6xl">
              صحتك تستحق
              <span className="mt-1 block text-[#b52239]">رعاية أقرب لقلبك</span>
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-sm leading-8 text-[#66646a] sm:text-base sm:leading-8">
              من الدواء الموثوق إلى نصيحة الصيدلي والتوصيل لباب البيت؛ كل احتياجات أسرتك الصحية في مكان واحد، بخبرة تمتد لأكثر من أربعة عقود.
            </p>

            <form onSubmit={submitSearch} className="mt-7 flex items-center gap-2 rounded-2xl border border-[#e8e2dd] bg-white p-2 shadow-[0_18px_55px_-35px_rgba(74,32,36,0.45)] focus-within:border-[#c74d5c]">
              <Search className="mx-2 size-5 shrink-0 text-[#b52239]" aria-hidden="true" />
              <label className="sr-only" htmlFor="homepage-medicine-search">ابحث عن دواء أو منتج</label>
              <input
                id="homepage-medicine-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="ابحث عن دواء، فيتامين أو منتج عناية..."
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-[#28262b] placeholder:text-[#aaa3a0] focus:outline-none sm:text-base"
              />
              <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#b52239] px-4 py-3 text-sm font-extrabold text-white transition hover:bg-[#941c31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b52239] focus-visible:ring-offset-2 sm:px-5">
                <span>ابحث</span>
                <ArrowLeft className="size-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#79747a]">
              <span className="font-bold">الأكثر بحثًا:</span>
              {popularSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setSearch(term)
                    scrollToCatalog()
                  }}
                  className="rounded-full border border-[#e8e2dd] bg-white/70 px-3 py-1.5 font-semibold text-[#625d62] transition hover:border-[#c74d5c] hover:text-[#a22035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b52239]"
                >
                  {term}
                </button>
              ))}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button onClick={onOpenPrescription} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#b52239] px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#b52239]/15 transition hover:-translate-y-0.5 hover:bg-[#941c31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b52239] focus-visible:ring-offset-2">
                <UploadCloud className="size-4" aria-hidden="true" />
                اطلب بروشتة فورية
              </button>
              <button onClick={onBrowseOffers} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#ded7d2] bg-white px-5 py-3.5 text-sm font-extrabold text-[#353138] transition hover:border-[#b52239] hover:text-[#a22035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b52239]">
                <ShoppingBag className="size-4" aria-hidden="true" />
                اكتشف عروضنا
              </button>
            </div>

            <div className="mt-8 grid max-w-xl grid-cols-3 divide-x divide-x-reverse divide-[#e5dcd6] rounded-2xl border border-[#e9e1db] bg-white/75 px-2 py-4 shadow-sm sm:px-4">
              {highlights.map(({ value, suffix, label, icon: Icon }) => (
                <div key={label} className="px-2 text-center sm:px-4">
                  <Icon className="mx-auto mb-1 size-4 text-[#b52239]" aria-hidden="true" />
                  <div className="text-lg font-black leading-tight text-[#28262b] sm:text-2xl">
                    {value} <span className="text-xs font-bold text-[#b52239] sm:text-sm">{suffix}</span>
                  </div>
                  <p className="mt-1 text-[10px] font-semibold leading-4 text-[#79747a] sm:text-xs">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="order-2 relative mx-auto w-full max-w-[34rem] lg:order-2">
            <div className="absolute -inset-3 -rotate-2 rounded-[2rem] bg-[#eed9d2] sm:-inset-4 sm:rounded-[2.5rem]" />
            <div className="relative aspect-[1.16/1] overflow-hidden rounded-[1.6rem] bg-[#19171a] shadow-2xl shadow-[#692d34]/15 sm:rounded-[2rem]" aria-roledescription="carousel" aria-label="العروض الترويجية">
              <Image
                key={promo.image}
                src={promo.image}
                alt={`صورة ترويجية لعرض ${promo.brand}`}
                fill
                priority={activePromo === 0}
                sizes="(max-width: 1024px) 100vw, 48vw"
                className="object-cover transition-opacity duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#171317]/95 via-[#171317]/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
                <span className="inline-flex rounded-full bg-[#b52239] px-3 py-1 text-xs font-extrabold">{promo.brand} · عرض مميز</span>
                <h2 className="mt-3 text-balance text-xl font-black sm:text-3xl">{promo.title}</h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-white/85">{promo.description}</p>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <button type="button" onClick={onBrowseOffers} className="rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-[#29252a] transition hover:bg-[#f7e7e4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">اكتشف العرض</button>
                  <div className="flex items-center gap-2" aria-label={`العرض ${activePromo + 1} من ${promoSlides.length}`}>
                    {promoSlides.map((slide, index) => (
                      <button key={slide.brand} type="button" aria-label={`عرض ${slide.brand}`} aria-current={index === activePromo} onClick={() => setActivePromo(index)} className={`size-2.5 rounded-full transition ${index === activePromo ? 'w-7 bg-white' : 'bg-white/55 hover:bg-white'}`} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="ml-auto mt-3 flex w-fit items-center gap-2.5 rounded-2xl border border-[#eee8e3] bg-white px-3 py-2.5 shadow-xl sm:gap-3 sm:px-4 sm:py-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-[#edf6f0] text-[#31805b] sm:size-10"><Truck className="size-5" aria-hidden="true" /></span>
              <span><span className="block text-xs font-extrabold text-[#28262b] sm:text-sm">توصيل على مدار الساعة</span><span className="block text-[10px] font-semibold text-[#78747a] sm:text-xs">اطلب من أقرب فرع</span></span>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="خدمات صيدليات البنداري" className="relative z-10 mx-auto -mt-1 max-w-7xl px-4 pb-8 sm:px-6 sm:pb-12">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {quickServices.map(({ title, description, icon: Icon, action, tone }) => {
            const toneStyles = {
              rose: 'bg-[#fff0f0] text-[#b52239]',
              emerald: 'bg-[#eaf6ef] text-[#28744c]',
              amber: 'bg-[#fff5e5] text-[#9a6609]',
              blue: 'bg-[#edf3fb] text-[#3e6796]',
            }[tone]

            return (
              <button
                key={title}
                type="button"
                onClick={() => runServiceAction(action)}
                className="group flex min-h-28 items-start gap-3 rounded-2xl border border-[#ebe4de] bg-white p-3.5 text-right shadow-[0_12px_35px_-26px_rgba(51,29,25,0.35)] transition hover:-translate-y-1 hover:border-[#d9b8b0] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b52239] sm:items-center sm:p-4"
              >
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${toneStyles} transition group-hover:scale-105 sm:size-12`}>
                  <Icon className="size-5 sm:size-6" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-extrabold text-[#302d32] sm:text-sm">{title}</span>
                  <span className="mt-1 block text-[10px] leading-5 text-[#817a7d] sm:text-xs">{description}</span>
                </span>
                <ArrowUpLeft className="mr-auto hidden size-4 shrink-0 text-[#b52239] transition group-hover:-translate-x-1 sm:block" aria-hidden="true" />
              </button>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="insurance-heading" className="px-4 pb-9 sm:px-6 sm:pb-14">
        <div className="mx-auto max-w-7xl rounded-3xl border border-[#e9e1db] bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold text-[#b52239]">شبكة التأمين الطبي</p>
              <h2 id="insurance-heading" className="mt-1 text-balance text-xl font-black text-[#25242b] sm:text-2xl">شركات التأمين والجهات الطبية</h2>
              <p className="mt-2 text-sm leading-6 text-[#79747a]">تحقق من التغطية المتاحة لخطتك لدى أقرب فرع قبل طلب الخدمة.</p>
            </div>
            <button type="button" onClick={() => onOpenChat('أرغب في التأكد من تغطية شركة التأمين الطبي الخاصة بي لدى أقرب فرع.')} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#b52239] px-4 py-3 text-xs font-extrabold text-white transition hover:bg-[#941c31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b52239] focus-visible:ring-offset-2">
              <ShieldCheck className="size-4" aria-hidden="true" />تحقق من التغطية
            </button>
          </div>
          <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {insurancePartners.map((partner) => (
              <li key={partner} className="flex min-h-14 items-center justify-center rounded-xl border border-[#eee8e3] bg-[#fbfaf9] px-3 py-2 text-center text-xs font-extrabold text-[#454149] sm:text-sm">{partner}</li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-label="الفروع وآراء العملاء" className="px-4 pb-9 sm:px-6 sm:pb-14">
        <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-2">
          <article className="flex flex-col justify-between gap-5 rounded-3xl border border-[#e9e1db] bg-white p-5 shadow-sm sm:p-7">
            <div><span className="flex size-11 items-center justify-center rounded-2xl bg-[#edf3fb] text-[#3e6796]"><MapPin className="size-5" aria-hidden="true" /></span><h2 className="mt-4 text-xl font-black text-[#25242b]">فروع قريبة منك</h2><p className="mt-2 text-sm leading-6 text-[#79747a]">اعرف العنوان وأرقام التواصل وساعات العمل، واختر الفرع الأنسب لطلبك.</p></div>
            <button type="button" onClick={onOpenBranches} className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#e8e2dd] px-4 py-3 text-sm font-extrabold text-[#363239] transition hover:border-[#b52239] hover:text-[#a22035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b52239]"><MapPin className="size-4" aria-hidden="true" />استكشف الفروع</button>
          </article>
          <article className="flex flex-col justify-between gap-5 rounded-3xl border border-[#e9e1db] bg-white p-5 shadow-sm sm:p-7">
            <div><span className="flex size-11 items-center justify-center rounded-2xl bg-[#fff5e5] text-[#9a6609]"><Headset className="size-5" aria-hidden="true" /></span><h2 className="mt-4 text-xl font-black text-[#25242b]">رأيك يهمنا</h2><p className="mt-2 text-sm leading-6 text-[#79747a]">شاركنا تجربتك أو ملاحظاتك عن الخدمة، وسيتابع فريقنا رسالتك.</p></div>
            <button type="button" onClick={() => onOpenChat('أرغب في مشاركة رأيي أو ملاحظاتي عن تجربة الخدمة.')} className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#e8e2dd] px-4 py-3 text-sm font-extrabold text-[#363239] transition hover:border-[#b52239] hover:text-[#a22035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b52239]"><Headset className="size-4" aria-hidden="true" />أرسل ملاحظاتك</button>
          </article>
        </div>
      </section>

      <section className="px-4 pb-9 sm:px-6 sm:pb-14">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 overflow-hidden rounded-[1.75rem] bg-[#25242b] p-5 text-white shadow-xl sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-8 lg:p-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-[#f4d9a5] sm:text-xs">
              <Clock3 className="size-3.5" aria-hidden="true" />
              رعاية متكاملة، من أول سؤال لحد باب بيتك
            </span>
            <h2 className="mt-4 text-balance text-xl font-black leading-relaxed sm:text-3xl">
              صيدلية واحدة تجمع لك الدواء، الاستشارة، التأمين وخدمة الفروع
            </h2>
            <p className="mt-2 text-xs leading-6 text-white/65 sm:text-sm sm:leading-7">
              اختار الخدمة المناسبة ليك، وفريقنا يساعدك في كل خطوة — باهتمام وخبرة البنداري اللي تعرفها.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:max-w-sm sm:justify-end">
            <button onClick={() => onOpenChat('أريد الاستفسار عن التغطية والتأمين الطبي المتاح في فروعكم.')} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-extrabold text-[#28262b] transition hover:bg-[#f5eae4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:text-sm">
              <ShieldCheck className="size-4 text-[#b52239]" aria-hidden="true" />
              استفسر عن التأمين
            </button>
            <button onClick={onOpenOperations} className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:text-sm">
              <Stethoscope className="size-4 text-[#a9d8ba]" aria-hidden="true" />
              بوابة فريق العمل
            </button>
          </div>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="px-4 pb-12 sm:px-6 sm:pb-16">
        <div className="mx-auto max-w-5xl">
          <p className="text-center text-xs font-bold text-[#b52239]">إجابات قبل ما تطلب</p>
          <h2 id="faq-heading" className="mt-2 text-center text-balance text-2xl font-black text-[#25242b] sm:text-3xl">الأسئلة الشائعة</h2>
          <div className="mt-6 space-y-3">
            {faqItems.map(({ question, answer }) => (
              <details key={question} className="group rounded-2xl border border-[#e9e1db] bg-white px-4 py-3 shadow-sm open:border-[#d7b7b0] sm:px-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-extrabold text-[#302d32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b52239] sm:text-base">
                  <span>{question}</span>
                  <ChevronDown className="size-4 shrink-0 text-[#b52239] transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="pt-3 text-sm leading-7 text-[#79747a]">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
