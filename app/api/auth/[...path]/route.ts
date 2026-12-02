import { auth } from '@/lib/auth/server'
import { isApprovedStaffEmail } from '@/lib/staff'

export const runtime = 'nodejs'

const handlers = auth.handler()
type RouteContext = { params: Promise<{ path: string[] }> }

export const GET = handlers.GET
export const PUT = handlers.PUT
export const PATCH = handlers.PATCH
export const DELETE = handlers.DELETE

export async function POST(request: Request, context: RouteContext) {
  const { path } = await context.params

  if (path.join('/') === 'sign-up/email') {
    let email: unknown
    try {
      email = (await request.clone().json())?.email
    } catch {
      return Response.json({ message: 'Unable to complete registration.' }, { status: 400 })
    }

    try {
      if (!(await isApprovedStaffEmail(email))) {
        return Response.json({ message: 'Unable to complete registration.' }, { status: 403 })
      }
    } catch {
      return Response.json({ message: 'Registration is temporarily unavailable.' }, { status: 503 })
    }
  }

  return handlers.POST(request, context)
}
