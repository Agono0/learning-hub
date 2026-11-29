import { validateView } from './views'
import { isBlockId } from '../blocks/ids'
import { isPosition } from '../blocks/order'
import { validateCell, validatePropertyConfig, propertySpec } from './properties'
import {
  DATABASE_LIMITS,
  DatabaseError,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseState,
} from './types'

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
export function validateProperty(p: DatabaseProperty): void {
  databaseId(p.id)
  databaseName(p.name)
  dbAssert(isPosition(p.position), 'invalid_position', 'Invalid property position')
  if (p.deletedAt !== null) databaseTime(p.deletedAt)
  validatePropertyConfig(p.type, p.config)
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
/** Storage adapters validate a complete loaded state once at their trust boundary. */
export function validateDatabase(state: DatabaseState): void {
  databaseId(state.id)
  databaseId(state.workspaceId)
  databaseId(state.pageId)
  databaseName(state.title)
  dbAssert(
    Array.isArray(state.properties) && Array.isArray(state.rows) && Array.isArray(state.views),
    'invalid_state',
    'Database collections must be arrays',
  )
  uniqueIds(state.properties)
  uniqueIds(state.rows)
  uniqueIds(state.views)
  dbAssert(
    new Set(state.rows.map((r) => r.pageId)).size === state.rows.length,
    'duplicate_page',
    'Each row must reference a distinct page',
  )
  dbAssert(
    state.properties.filter((p) => p.deletedAt === null).length <= DATABASE_LIMITS.properties,
    'property_limit',
    'Property limit reached',
  )
  dbAssert(
    state.rows.filter((r) => r.deletedAt === null).length <= DATABASE_LIMITS.rows,
    'row_limit',
    'Row limit reached',
  )
  dbAssert(
    state.views.length > 0 && state.views.length <= DATABASE_LIMITS.views,
    'view_limit',
    'A database needs between 1 and 50 views',
  )
  state.properties.forEach(validateProperty)
  dbAssert(
    state.properties.filter((p) => p.type === 'title' && p.deletedAt === null).length === 1,
    'title_invariant',
    'Exactly one active title property is required',
  )
  state.rows.forEach((r) => validateRow(r, state.properties))
  state.views.forEach((v) => validateView(state, v))
  dbAssert(
    state.views.some((v) => v.id === state.defaultViewId),
    'default_view',
    'Default view is unavailable',
  )
}
export function monotonic(now: number, row: DatabaseRow): void {
  databaseTime(now)
  dbAssert(now >= row.updatedAt, 'stale_time', 'Operation time precedes row state')
}
