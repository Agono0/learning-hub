import { validateRollup } from './rollup'
import { validateView } from './views'
import {
  databaseId,
  databaseName,
  dbAssert,
  uniqueIds,
  validateProperty,
  validateRow,
} from './validation'
import { DATABASE_LIMITS, type DatabaseState } from './types'

// validateDatabase lives in its own module because it needs validateView: keeping it in
// validation.ts made validation -> views -> filters -> validation a runtime import cycle.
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
  // Loading tolerates an aggregation this build does not know: a stored config must not
  // throw on read. Write paths call validateProperty without this option and still refuse it.
  state.properties.forEach((p) => validateProperty(p, { tolerateUnknownAggregation: true }))
  // A rollup is checked against the database that holds it: it needs a relation property it can
  // read, and a target property for anything but a plain count (DBS-021).
  state.properties
    .filter((p) => p.type === 'rollup' && p.deletedAt === null)
    .forEach((p) => validateRollup(state, p))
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
