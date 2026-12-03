import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const connectionString = process.env.DATABASE_URL ?? process.env.STORAGE_DATABASE_URL

if (!connectionString) {
  throw new Error('A Neon database connection is required.')
}

export const pool = new Pool({ connectionString })
export const db = drizzle(pool, { schema })
