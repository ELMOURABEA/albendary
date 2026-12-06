import { betterAuth } from 'better-auth'
import { APIError } from 'better-auth/api'
import { and, eq } from 'drizzle-orm'
import { db, pool } from '@/lib/db'
import { staffApprovals } from '@/lib/db/schema'

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export const auth = betterAuth({
  database: pool,
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.V0_RUNTIME_URL),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: true,
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      const apiKey = process.env.MESSENGING_RESEND_API_KEY ?? process.env.MESSAGING_RESEND_API_KEY ?? process.env.RESEND_API_KEY
      const emailDomain = process.env.MESSENGING_RESEND_EMAIL_DOMAIN ?? process.env.MESSAGING_RESEND_EMAIL_DOMAIN ?? process.env.RESEND_EMAIL_DOMAIN

      if (!apiKey || !emailDomain) {
        throw new Error('Staff email verification is not configured.')
      }

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `صيدليات البنداري <noreply@${emailDomain}>`,
          to: [user.email],
          subject: 'تأكيد بريد بوابة عمليات صيدليات البنداري',
          html: `<div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.8"><h2>تأكيد بريد فريق البنداري</h2><p>استخدم الرابط التالي لتأكيد بريدك والدخول إلى بوابة العمليات:</p><p><a href="${escapeHtml(url)}">تأكيد البريد والدخول</a></p></div>`,
        }),
      })

      if (!response.ok) {
        console.error('[ops-auth] Verification email provider returned status', response.status)
        throw new Error('Unable to send staff verification email.')
      }
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (newUser) => {
          const [approvedStaff] = await db
            .select({ id: staffApprovals.id })
            .from(staffApprovals)
            .where(and(eq(staffApprovals.email, newUser.email.toLowerCase()), eq(staffApprovals.isApproved, true)))
            .limit(1)

          if (!approvedStaff) {
            throw new APIError('FORBIDDEN', {
              message: 'Unable to create this staff account.',
            })
          }

          return { data: { ...newUser, email: newUser.email.toLowerCase() } }
        },
      },
    },
  },
  trustedOrigins: [
    ...(process.env.NODE_ENV === 'development'
      ? [
          'http://localhost:3000',
          ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
          ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
          ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
          ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
})
