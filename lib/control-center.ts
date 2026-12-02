import { astVisitor, parse } from 'pgsql-ast-parser'
import type { PoolClient, QueryResultRow } from 'pg'
import { pool } from '@/lib/db'

const MAX_QUERY_LENGTH = 5000
const MAX_RESULT_ROWS = 200
const MAX_RESULT_BYTES = 1_000_000
const sensitiveTables = new Set([
  'customers',
  'data_collections',
  'messages',
  'orders',
  'order_items',
  'staff_approvals',
  'staging_catalog',
  'whatsapp_numbers',
  'product_catalogue',
  'products',
  'message',
  'order',
])

const safeFunctions = new Set([
  'abs', 'array_agg', 'avg', 'bool_and', 'bool_or', 'btrim', 'cardinality',
  'ceil', 'ceiling', 'char_length', 'coalesce', 'concat', 'concat_ws',
  'count', 'current_date', 'current_time', 'current_timestamp', 'date_part',
  'date_trunc', 'extract', 'floor', 'greatest', 'json_agg', 'jsonb_agg',
  'jsonb_array_length', 'jsonb_typeof', 'least', 'length', 'lower', 'max',
  'min', 'nullif', 'now', 'percentile_cont', 'power', 'regexp_match',
  'regexp_replace', 'replace', 'round', 'split_part', 'stddev', 'stddev_pop',
  'string_agg', 'substring', 'sum', 'to_char', 'to_date', 'trim', 'upper',
  'variance',
])

export type CatalogColumn = {
  name: string
  type: string
  nullable: boolean
}

export type CatalogTable = {
  name: string
  columns: CatalogColumn[]
  approximateRows: number
  sensitive: boolean
}

export type QueryResult = {
  columns: string[]
  rows: Record<string, unknown>[]
  rowCount: number
  truncated: boolean
}

export class QueryPolicyError extends Error {}

export function isSensitiveTable(name: string) {
  return sensitiveTables.has(name.toLowerCase())
}

export async function getDatabaseCatalog(isSuperControl: boolean): Promise<CatalogTable[]> {
  const result = await pool.query<{
    name: string
    columns: CatalogColumn[]
    approximateRows: string | number
  }>(`
    SELECT
      c.table_name AS name,
      json_agg(
        json_build_object(
          'name', c.column_name,
          'type', c.data_type,
          'nullable', c.is_nullable = 'YES'
        ) ORDER BY c.ordinal_position
      ) AS columns,
      GREATEST(COALESCE(MAX(pc.reltuples), 0), 0)::bigint AS "approximateRows"
    FROM information_schema.tables AS t
    JOIN information_schema.columns AS c
      ON c.table_schema = t.table_schema AND c.table_name = t.table_name
    LEFT JOIN pg_class AS pc
      ON pc.relname = t.table_name AND pc.relnamespace = 'public'::regnamespace
    WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE'
    GROUP BY c.table_name
    ORDER BY c.table_name
  `)

  return result.rows
    .map((table) => ({
      ...table,
      approximateRows: Number(table.approximateRows) || 0,
      sensitive: isSensitiveTable(table.name),
    }))
    .filter((table) => isSuperControl || !table.sensitive)
}

function qualifiedName(value: unknown): { name: string; schema?: string } {
  if (typeof value === 'string') return { name: value }
  if (!value || typeof value !== 'object') return { name: '' }
  const nameValue = (value as { name?: unknown }).name
  const schemaValue = (value as { schema?: unknown }).schema
  const name = typeof nameValue === 'string' ? nameValue : ''
  const schema =
    typeof schemaValue === 'string'
      ? schemaValue
      : schemaValue && typeof schemaValue === 'object' &&
          typeof (schemaValue as { name?: unknown }).name === 'string'
        ? (schemaValue as { name: string }).name
        : undefined
  return { name, schema }
}

function collectCteNames(value: unknown, names = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const child of value) collectCteNames(child, names)
    return names
  }
  if (!value || typeof value !== 'object') return names

  const node = value as Record<string, unknown>
  if (node.type === 'with' || node.type === 'with recursive') {
    const bindings = Array.isArray(node.bind) ? node.bind : []
    for (const binding of bindings) {
      if (!binding || typeof binding !== 'object') continue
      const alias = (binding as { alias?: { name?: unknown } }).alias?.name
      if (typeof alias === 'string') names.add(alias)
    }
  }

  for (const child of Object.values(node)) collectCteNames(child, names)
  return names
}

function containsSelectInto(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(containsSelectInto)
  if (!value || typeof value !== 'object') return false
  const node = value as Record<string, unknown>
  if (Object.hasOwn(node, 'into') && node.into !== undefined && node.into !== null) return true
  return Object.values(node).some(containsSelectInto)
}

export function validateReadOnlyQuery(query: string, tables: CatalogTable[]) {
  const normalized = query.trim()
  if (!normalized || normalized.length > MAX_QUERY_LENGTH) {
    throw new QueryPolicyError('Enter a query under 5,000 characters.')
  }

  let statements
  try {
    statements = parse(normalized)
  } catch {
    throw new QueryPolicyError('The SQL syntax could not be parsed.')
  }

  if (statements.length !== 1) {
    throw new QueryPolicyError('Only one SQL statement is allowed.')
  }

  const statement = statements[0] as unknown as Record<string, unknown>
  if (!['select', 'with', 'with recursive', 'union', 'union all'].includes(String(statement.type))) {
    throw new QueryPolicyError('Only read-only SELECT queries are allowed.')
  }
  if (containsSelectInto(statement)) {
    throw new QueryPolicyError('SELECT INTO is not allowed.')
  }

  const cteNames = collectCteNames(statement)
  const allowedTables = new Set(tables.map((table) => table.name))
  let violation: string | null = null
  let hasParameter = false
  const visitor = astVisitor((map) => ({
    tableRef: (node: { name?: unknown }) => {
      const relation = qualifiedName(node.name)
      if (cteNames.has(relation.name)) {
        map.super().tableRef(node as never)
        return
      }
      if ((relation.schema && relation.schema !== 'public') || !allowedTables.has(relation.name)) {
        violation = 'This query references a table that is not available to your staff role.'
      }
      map.super().tableRef(node as never)
    },
    call: (node: { function?: unknown }) => {
      const fn = qualifiedName(node.function)
      if ((fn.schema && fn.schema !== 'pg_catalog') || !safeFunctions.has(fn.name.toLowerCase())) {
        violation = 'This query uses a function that is not available in the read-only console.'
      }
      map.super().call(node as never)
    },
    parameter: () => {
      hasParameter = true
    },
  }))

  try {
    visitor.statement(statements[0])
  } catch {
    throw new QueryPolicyError('This SQL syntax is not supported by the read-only console.')
  }

  if (violation) throw new QueryPolicyError(violation)
  if (hasParameter) throw new QueryPolicyError('SQL parameters are not accepted in this console.')

  return normalized.replace(/;\s*$/, '')
}

export async function executeReadOnlyQuery(
  query: string,
  isSuperControl: boolean,
): Promise<QueryResult> {
  const catalog = await getDatabaseCatalog(isSuperControl)
  const safeQuery = validateReadOnlyQuery(query, catalog)
  const client = await pool.connect()
  let transactionOpen = false

  try {
    await client.query('BEGIN TRANSACTION READ ONLY')
    transactionOpen = true
    await client.query("SET LOCAL statement_timeout = '8s'")
    await client.query('SET LOCAL search_path TO public')

    const result = await client.query({
      text: `SELECT * FROM (${safeQuery}) AS control_center_result LIMIT ${MAX_RESULT_ROWS + 1}`,
    })
    const rows = result.rows.slice(0, MAX_RESULT_ROWS) as QueryResultRow[]
    const columns = result.fields.map((field) => field.name)
    const serialized = JSON.stringify(rows)

    if (Buffer.byteLength(serialized, 'utf8') > MAX_RESULT_BYTES) {
      throw new QueryPolicyError('The result is too large to display. Select fewer columns or rows.')
    }

    return {
      columns,
      rows: rows as Record<string, unknown>[],
      rowCount: rows.length,
      truncated: result.rows.length > MAX_RESULT_ROWS,
    }
  } finally {
    if (transactionOpen) {
      await client.query('ROLLBACK').catch(() => undefined)
    }
    client.release()
  }
}
