'use client'

import {
  Button,
  Column,
  Form,
  Grid,
  InlineNotification,
  Layer,
  Select,
  SelectItem,
  Stack,
  Tag,
  TextArea,
  TextInput,
  Tile,
} from '@carbon/react'
import { useMemo, useState } from 'react'

type Idea = {
  id: string
  title: string
  description: string
  category: string
  status: string
  createdAt: string
}

type IdeasBoardProps = {
  initialIdeas: Idea[]
  loadError?: string
}

const categoryLabels: Record<string, string> = {
  service: 'تجربة العملاء',
  operations: 'العمليات والفروع',
  digital: 'الخدمات الرقمية',
  other: 'أفكار أخرى',
}

const statusLabels: Record<string, string> = {
  new: 'فكرة جديدة',
  reviewing: 'قيد المراجعة',
  planned: 'قيد التخطيط',
  done: 'تم التنفيذ',
}

export default function IdeasBoard({ initialIdeas, loadError }: IdeasBoardProps) {
  const [ideas, setIdeas] = useState(initialIdeas)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('service')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(null)

  const filteredIdeas = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('ar')
    return ideas.filter((idea) => {
      const matchesCategory = categoryFilter === 'all' || idea.category === categoryFilter
      const matchesSearch = !query || `${idea.title} ${idea.description}`.toLocaleLowerCase('ar').includes(query)
      return matchesCategory && matchesSearch
    })
  }, [categoryFilter, ideas, search])

  async function submitIdea(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback(null)
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, category }),
      })
      const result = await response.json()

      if (!response.ok || !result.ok) {
        setFeedback({ kind: 'error', message: result.error ?? 'تعذر حفظ الفكرة.' })
        return
      }

      setIdeas((current) => [result.idea as Idea, ...current])
      setTitle('')
      setDescription('')
      setCategory('service')
      setFeedback({ kind: 'success', message: 'وصلتنا فكرتك، شكراً لمشاركتها.' })
    } catch {
      setFeedback({ kind: 'error', message: 'تعذر الاتصال بالخدمة. حاول مرة أخرى.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Grid className="ideas-content">
      <Column sm={4} md={8} lg={6}>
        <Tile className="ideas-form-tile">
          <Layer>
            <Stack gap={6}>
              <div>
                <p className="ideas-eyebrow">شاركنا رأيك</p>
                <h2 className="ideas-form-title">كل فكرة ممكن تفرق</h2>
                <p className="ideas-muted">اكتب اقتراحك باختصار. المشاركات هنا بدون اسم.</p>
              </div>

              {loadError && (
                <InlineNotification
                  kind="error"
                  title="تعذر تحميل الأفكار"
                  subtitle={loadError}
                  hideCloseButton
                />
              )}

              {feedback && (
                <InlineNotification
                  kind={feedback.kind}
                  title={feedback.kind === 'success' ? 'تم الإرسال' : 'لم يتم الإرسال'}
                  subtitle={feedback.message}
                  hideCloseButton
                />
              )}

              <Form aria-label="إرسال فكرة جديدة" onSubmit={submitIdea}>
                <Stack gap={6}>
                  <TextInput
                    id="idea-title"
                    labelText="عنوان الفكرة"
                    placeholder="مثال: تسهيل استلام الطلب من الفرع"
                    value={title}
                    onChange={(event) => setTitle(event.currentTarget.value)}
                    maxLength={120}
                    required
                  />
                  <TextArea
                    id="idea-description"
                    labelText="التفاصيل"
                    placeholder="اشرح الفكرة باختصار: ما المشكلة؟ وكيف تساعد؟"
                    value={description}
                    onChange={(event) => setDescription(event.currentTarget.value)}
                    maxLength={1200}
                    rows={5}
                    required
                  />
                  <Select
                    id="idea-category"
                    labelText="التصنيف"
                    value={category}
                    onChange={(event) => setCategory(event.currentTarget.value)}
                  >
                    <SelectItem value="service" text="تجربة العملاء" />
                    <SelectItem value="operations" text="العمليات والفروع" />
                    <SelectItem value="digital" text="الخدمات الرقمية" />
                    <SelectItem value="other" text="أفكار أخرى" />
                  </Select>
                  <Button type="submit" disabled={isSubmitting} className="ideas-submit">
                    {isSubmitting ? 'جارٍ الإرسال…' : 'أرسل فكرتك'}
                  </Button>
                </Stack>
              </Form>
            </Stack>
          </Layer>
        </Tile>
      </Column>

      <Column sm={4} md={8} lg={10}>
        <section className="ideas-list" aria-labelledby="ideas-list-title">
          <div className="ideas-list-heading">
            <div>
              <p className="ideas-eyebrow">معاً للأفضل</p>
              <h2 id="ideas-list-title" className="ideas-list-title">أفكار المجتمع</h2>
              <p className="ideas-muted">أحدث الأفكار والاقتراحات التي شاركها زوار البنداري.</p>
            </div>
            <Tag type="blue">{ideas.length} فكرة</Tag>
          </div>

          <div className="ideas-filters">
            <TextInput
              id="idea-search"
              labelText="ابحث في الأفكار"
              placeholder="ابحث بعنوان أو تفاصيل الفكرة"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
            />
            <Select
              id="idea-filter-category"
              labelText="تصفية حسب التصنيف"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.currentTarget.value)}
            >
              <SelectItem value="all" text="كل التصنيفات" />
              <SelectItem value="service" text="تجربة العملاء" />
              <SelectItem value="operations" text="العمليات والفروع" />
              <SelectItem value="digital" text="الخدمات الرقمية" />
              <SelectItem value="other" text="أفكار أخرى" />
            </Select>
          </div>

          {filteredIdeas.length > 0 ? (
            <div className="ideas-cards" aria-live="polite">
              {filteredIdeas.map((idea) => (
                <Tile key={idea.id} className="idea-card">
                  <div className="idea-card-meta">
                    <Tag type="cool-gray">{categoryLabels[idea.category] ?? categoryLabels.other}</Tag>
                    <Tag type={idea.status === 'done' ? 'green' : 'blue'}>
                      {statusLabels[idea.status] ?? statusLabels.new}
                    </Tag>
                  </div>
                  <h3 className="idea-card-title">{idea.title}</h3>
                  <p className="idea-card-description">{idea.description}</p>
                  <time className="idea-card-date" dateTime={idea.createdAt}>
                    {new Date(idea.createdAt).toLocaleDateString('ar-EG', { dateStyle: 'medium' })}
                  </time>
                </Tile>
              ))}
            </div>
          ) : (
            <div className="ideas-empty" role="status">
              <h3>{ideas.length ? 'مفيش أفكار مطابقة للبحث' : 'كن أول من يشارك فكرة'}</h3>
              <p>{ideas.length ? 'جرّب كلمات أو تصنيفاً مختلفاً.' : 'اقتراحك الأول ممكن يكون بداية تغيير مهم.'}</p>
            </div>
          )}
          <p className="ideas-list-note">نعرض أحدث 100 فكرة. تُراجع الاقتراحات قبل اعتمادها.</p>
        </section>
      </Column>
    </Grid>
  )
}
