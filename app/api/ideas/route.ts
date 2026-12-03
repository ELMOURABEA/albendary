import { neon } from '@neondatabase/serverless'

const categories = ['service', 'operations', 'digital', 'other'] as const

function getDatabase() {
  const databaseUrl = process.env.STORAGE_DATABASE_URL ?? process.env.DATABASE_URL
  return databaseUrl ? neon(databaseUrl) : null
}

export async function POST(request: Request) {
  const sql = getDatabase()
  if (!sql) {
    return Response.json({ ok: false, error: 'الخدمة غير متاحة حالياً.' }, { status: 503 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ ok: false, error: 'البيانات المرسلة غير صالحة.' }, { status: 400 })
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ ok: false, error: 'البيانات المرسلة غير صالحة.' }, { status: 400 })
  }

  const { title, description, category } = body as Record<string, unknown>
  const cleanTitle = typeof title === 'string' ? title.trim() : ''
  const cleanDescription = typeof description === 'string' ? description.trim() : ''

  if (cleanTitle.length < 5 || cleanTitle.length > 120) {
    return Response.json({ ok: false, error: 'اكتب عنواناً من 5 إلى 120 حرفاً.' }, { status: 400 })
  }

  if (cleanDescription.length < 10 || cleanDescription.length > 1200) {
    return Response.json({ ok: false, error: 'اكتب وصفاً من 10 إلى 1200 حرف.' }, { status: 400 })
  }

  if (typeof category !== 'string' || !categories.includes(category as (typeof categories)[number])) {
    return Response.json({ ok: false, error: 'اختر تصنيفاً صالحاً للفكرة.' }, { status: 400 })
  }

  try {
    const rows = await sql`
      INSERT INTO bendary_ideas (title, description, category)
      VALUES (${cleanTitle}, ${cleanDescription}, ${category})
      RETURNING id::text, title, description, category, status, created_at
    `
    const idea = rows[0]

    return Response.json({
      ok: true,
      idea: {
        id: idea.id,
        title: idea.title,
        description: idea.description,
        category: idea.category,
        status: idea.status,
        createdAt: new Date(idea.created_at).toISOString(),
      },
    }, { status: 201 })
  } catch {
    return Response.json({ ok: false, error: 'تعذر حفظ الفكرة. حاول مرة أخرى.' }, { status: 500 })
  }
}
