import { createNeonAuth } from '@neon/auth/next/server'

const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET ?? process.env.BETTER_AUTH_SECRET

if (!cookieSecret || cookieSecret.length < 32) {
  throw new Error('A 32-character Neon Auth cookie secret is required')
}

export const auth = createNeonAuth({
  baseUrl:
    process.env.NEON_AUTH_BASE_URL ??
    'https://ep-bitter-bird-bbs5obe0.neonauth.c-15.us-east-1.aws.neon.tech/neondb/auth',
  cookies: {
    secret: cookieSecret,
    sessionDataTtl: 60,
  },
})
