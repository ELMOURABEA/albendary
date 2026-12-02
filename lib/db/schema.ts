import { boolean, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

export const staffApprovals = pgTable('staff_approvals', {
  id: uuid('id').primaryKey().notNull(),
  email: text('email').notNull(),
  role: text('role').notNull(),
  isSuperControl: boolean('is_super_control').notNull(),
  isApproved: boolean('is_approved').notNull(),
})

export const dataCollections = pgTable('data_collections', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  sourceQuery: text('source_query').notNull(),
  columns: jsonb('columns').$type<string[]>().notNull(),
  rows: jsonb('rows').$type<Record<string, unknown>[]>().notNull(),
  rowCount: integer('row_count').notNull(),
  createdBy: text('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
