import App from '@/components/bendary-app'
import { getStaffIdentity } from '@/lib/staff'

export default async function Page() {
  let initialStaff: Awaited<ReturnType<typeof getStaffIdentity>> = null
  try {
    initialStaff = await getStaffIdentity()
  } catch {
    initialStaff = null
  }

  return <App initialStaff={initialStaff} />
}
