/**
 * DBS-312: import mapping memory (pure rules).
 *
 * The last column-to-property mapping is remembered per database and per
 * source signature (the column names, in order). On the next import with the
 * same columns the mapping is recalled, but only if every property it points
 * at still exists, is not in the trash and still has the type it had when the
 * mapping was saved. Otherwise the result is "stale" with one difference per
 * broken column, and the caller falls back to the normal mapping step with
 * those columns highlighted. A stale mapping must never silently put data in
 * the wrong place, so it is never applied partly.
 */
import type { DatabaseState } from './types'

/** Remembered mappings kept per database; the oldest is dropped past this. */
export const MAPPING_MEMORY_LIMIT = 50

export interface RememberedColumn {
  /** The column name as written in the source header. */
  column: string
  /** Property it was mapped to, or null for "skip this column". */
  propertyId: string | null
  /** Property name and type at save time, to explain and to detect a change. */
  propertyName: string | null
  propertyType: string | null
}

export type MappingDifferenceReason = 'property_missing' | 'type_changed'
export interface MappingDifference {
  /** Index of the source column, so the UI can highlight it. */
  index: number
  column: string
  reason: MappingDifferenceReason
  propertyName: string | null
  expectedType: string | null
  actualType: string | null
}

export type MappingRecall =
  | { status: 'none' }
  | { status: 'applied'; mapping: (string | null)[] }
  | { status: 'stale'; differences: MappingDifference[] }

const normalize = (s: string) => s.trim().normalize('NFC').toLowerCase()

/** Same columns in the same order give the same signature; case and Unicode form are ignored. */
export function mappingSignature(header: string[]): string {
  return `delimited:${header.map(normalize).join('\u001f')}`
}

/** What to store after a committed import. Null when nothing was mapped. */
export function rememberColumns(
  state: DatabaseState,
  header: string[],
  mapping: (string | null)[],
): RememberedColumn[] | null {
  const columns = header.map((column, i): RememberedColumn => {
    const property = state.properties.find((p) => p.id === mapping[i] && p.deletedAt === null)
    return {
      column,
      propertyId: property?.id ?? null,
      propertyName: property?.name ?? null,
      propertyType: property?.type ?? null,
    }
  })
  return columns.some((c) => c.propertyId) ? columns : null
}

export function recallMapping(
  state: DatabaseState,
  header: string[],
  stored: RememberedColumn[] | null,
): MappingRecall {
  if (!stored || stored.length !== header.length) return { status: 'none' }
  const differences: MappingDifference[] = []
  const mapping: (string | null)[] = []
  stored.forEach((c, index) => {
    mapping.push(c.propertyId)
    if (!c.propertyId) return
    const property = state.properties.find((p) => p.id === c.propertyId && p.deletedAt === null)
    if (!property)
      differences.push({
        index,
        column: header[index],
        reason: 'property_missing',
        propertyName: c.propertyName,
        expectedType: c.propertyType,
        actualType: null,
      })
    else if (property.type !== c.propertyType)
      differences.push({
        index,
        column: header[index],
        reason: 'type_changed',
        propertyName: property.name,
        expectedType: c.propertyType,
        actualType: property.type,
      })
  })
  return differences.length ? { status: 'stale', differences } : { status: 'applied', mapping }
}
