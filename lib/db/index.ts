import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const connectionString = process.env.DATABASE_URL ?? process.env.STORAGE_DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL or STORAGE_DATABASE_URL must be configured')
}

type DatabaseGlobal = typeof globalThis & { bendaryDatabasePool?: Pool }
const globalForDatabase = globalThis as DatabaseGlobal

export const pool = globalForDatabase.bendaryDatabasePool ?? new Pool({
  connectionString,
  max: 5,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
})

if (process.env.NODE_ENV !== 'production') {
  globalForDatabase.bendaryDatabasePool = pool
}

export const db = drizzle(pool, { schema })
