import { redirect } from 'next/navigation'
import { OperationsSignIn } from '@/components/operations-sign-in'
import { getStaffContext } from '@/lib/operations'

export default async function OperationsSignInPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams
  const initialOrderId = typeof order === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(order) ? order : undefined
  const context = await getStaffContext()
  if (context?.staff) redirect(initialOrderId ? `/operations?order=${encodeURIComponent(initialOrderId)}` : '/operations')
  return <OperationsSignIn initialOrderId={initialOrderId} />
}
