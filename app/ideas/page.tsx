import { neon } from '@neondatabase/serverless'
import Link from 'next/link'
import { Grid, Column } from '@carbon/react'
import IdeasBoard from '@/components/ideas-board'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'صندوق الأفكار | صيدليات البنداري',
  description: 'شارك أفكارك واقتراحاتك لتحسين تجربة صيدليات البنداري.',
}

type IdeaRow = {
  id: string
  title: string
  description: string
  category: string
  status: string
  created_at: string | Date
}

async function getIdeas() {
  const databaseUrl = process.env.STORAGE_DATABASE_URL ?? process.env.DATABASE_URL
  if (!databaseUrl) return { ideas: [], error: 'الخدمة غير متاحة حالياً.' }

  try {
    const sql = neon(databaseUrl)
    const rows = await sql`
      SELECT id::text, title, description, category, status, created_at
      FROM bendary_ideas
      ORDER BY created_at DESC
      LIMIT 100
    ` as IdeaRow[]

    return {
      ideas: rows.map((idea) => ({
        id: idea.id,
        title: idea.title,
        description: idea.description,
        category: idea.category,
        status: idea.status,
        createdAt: new Date(idea.created_at).toISOString(),
      })),
      error: undefined,
    }
  } catch {
    return { ideas: [], error: 'تعذر تحميل الأفكار حالياً. حاول تحديث الصفحة.' }
  }
}

export default async function IdeasPage() {
  const { ideas, error } = await getIdeas()

  return (
    <main className="ideas-page" dir="rtl">
      <header className="ideas-topbar">
        <Grid>
          <Column sm={4} md={8} lg={16}>
            <Link href="/" className="ideas-brand" aria-label="العودة إلى صيدليات البنداري">
              <span className="ideas-brand-mark" aria-hidden="true">ب</span>
              <span>صيدليات البنداري</span>
            </Link>
            <Link href="/" className="ideas-store-link">العودة للمتجر</Link>
          </Column>
        </Grid>
      </header>

      <section className="ideas-hero">
        <Grid>
          <Column sm={4} md={8} lg={12}>
            <p className="ideas-eyebrow">مساحة مفتوحة للاقتراحات</p>
            <h1 className="ideas-hero-title">فكرتك تخلي الرعاية أحسن</h1>
            <p className="ideas-hero-copy">
              شاركنا اقتراحاً لتحسين الخدمة أو تجربة الفروع. كل الأفكار تُراجع، والاقتراحات المناسبة تتحول لخطوات واضحة.
            </p>
          </Column>
        </Grid>
      </section>

      <IdeasBoard initialIdeas={ideas} loadError={error} />

      <footer className="ideas-footer">
        <Grid>
          <Column sm={4} md={8} lg={16}>
            <p>صيدليات البنداري · رعاية من القلب</p>
          </Column>
        </Grid>
      </footer>
    </main>
  )
}
