import { isBlockId } from '../blocks/ids'
import { isPosition } from '../blocks/order'
import {
  validateCell,
  validatePropertyConfig,
  propertySpec,
  type PropertyConfigOptions,
} from './properties'
import {
  DATABASE_LIMITS,
  DatabaseError,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseState,
} from './types'
import { validateRuleConfig } from './rules'

export function dbAssert(condition: unknown, code: string, message: string): asserts condition {
  if (!condition) throw new DatabaseError(code, message)
}
export function databaseId(value: unknown): asserts value is string {
  dbAssert(isBlockId(value), 'invalid_id', 'Database entity ids must be ULIDs')
}
export function databaseTime(value: unknown): asserts value is number {
  dbAssert(
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0,
    'invalid_time',
    'Time must be a nonnegative safe integer',
  )
}
export function databaseName(value: unknown): asserts value is string {
  dbAssert(
    typeof value === 'string' && value.trim() && value.length <= 4096,
    'invalid_name',
    'Name must be nonempty text up to 4096 characters',
  )
}
export function uniqueIds(items: readonly { id: string }[]): void {
  const ids = new Set<string>()
  for (const item of items) {
    databaseId(item.id)
    dbAssert(!ids.has(item.id), 'duplicate_id', 'Duplicate entity id')
    ids.add(item.id)
  }
}
export function activeProperty(state: DatabaseState, id: string): DatabaseProperty {
  const p = state.properties.find((p) => p.id === id && p.deletedAt === null)
  dbAssert(p, 'property_not_found', 'Property is unavailable')
  return p
}
export function activeRow(state: DatabaseState, id: string): DatabaseRow {
  const row = state.rows.find((r) => r.id === id && r.deletedAt === null)
  dbAssert(row, 'row_not_found', 'Row is unavailable')
  return row
}
export function validateProperty(p: DatabaseProperty, options: PropertyConfigOptions = {}): void {
  databaseId(p.id)
  databaseName(p.name)
  dbAssert(isPosition(p.position), 'invalid_position', 'Invalid property position')
  if (p.deletedAt !== null) databaseTime(p.deletedAt)
  validatePropertyConfig(p.type, p.config, options)
  validateRuleConfig(p)
}
export function validateRow(row: DatabaseRow, properties: readonly DatabaseProperty[]): void {
  databaseId(row.id)
  databaseId(row.pageId)
  databaseTime(row.createdAt)
  databaseTime(row.updatedAt)
  dbAssert(row.updatedAt >= row.createdAt, 'invalid_time', 'Updated time precedes creation')
  if (row.deletedAt !== null) databaseTime(row.deletedAt)
  dbAssert(isPosition(row.position), 'invalid_position', 'Invalid row position')
  dbAssert(
    row.values && typeof row.values === 'object' && !Array.isArray(row.values),
    'invalid_values',
    'Row values must be an object',
  )
  const title = properties.find((p) => p.type === 'title' && p.deletedAt === null)
  dbAssert(title, 'missing_title', 'A database requires one active title property')
  validateCell(title, row.title)
  for (const [id, value] of Object.entries(row.values)) {
    const p = properties.find((p) => p.id === id)
    dbAssert(p, 'property_not_found', 'Cell references an unknown property')
    dbAssert(
      p.type !== 'title' && !propertySpec(p.type).computed,
      'computed_write',
      'Title and computed metadata cannot be stored as cells',
    )
    validateCell(p, value)
  }
}
export function monotonic(now: number, row: DatabaseRow): void {
  databaseTime(now)
  dbAssert(now >= row.updatedAt, 'stale_time', 'Operation time precedes row state')
}
