/**
 * Metadata editing (spec 18/24 CIT-002).
 *
 * Every metadata field carries where it came from: the file, a detection, or the reader. The reader's value always
 * wins, a detected value is labeled as detected rather than shown as fact, and a field can be reset to what the file
 * said. Fields are plain text with limits, and a field the reader emptied stays empty, because an absence someone
 * chose is not something to refill on the next import.
 */

export type MetaSource = 'file' | 'detected' | 'user'

export interface MetaValue {
  value: string | null
  source: MetaSource
}

export type MetaField = 'title' | 'author' | 'year'

export interface DocMetaRecord {
  title: MetaValue
  author: MetaValue
  year: MetaValue
}

export const META_LIMITS: Record<MetaField, number> = { title: 300, author: 200, year: 20 }

export function emptyMeta(): DocMetaRecord {
  return {
    title: { value: null, source: 'file' },
    author: { value: null, source: 'file' },
    year: { value: null, source: 'file' },
  }
}

/** The value shown: the reader's if they set one, otherwise what the file or the detection gave. */
export function effective(record: DocMetaRecord, field: MetaField): string | null {
  return record[field].value
}

export function normalizeMetaValue(field: MetaField, raw: string | null): string | null {
  if (raw === null) return null
  const flat = raw.replace(/\s+/g, ' ').trim()
  if (flat === '') return null
  return flat.slice(0, META_LIMITS[field])
}

/** A reader edit is recorded as theirs, including an emptied field. */
export function setField(
  record: DocMetaRecord,
  field: MetaField,
  raw: string | null,
): DocMetaRecord {
  return { ...record, [field]: { value: normalizeMetaValue(field, raw), source: 'user' } }
}

/** Back to what the file said, dropping the reader's value for that field. */
export function resetField(
  record: DocMetaRecord,
  field: MetaField,
  fromFile: MetaValue,
): DocMetaRecord {
  return {
    ...record,
    [field]: { value: normalizeMetaValue(field, fromFile.value), source: fromFile.source },
  }
}

/** An import never overwrites a field the reader set. */
export function onImport(
  record: DocMetaRecord,
  imported: Partial<Record<MetaField, MetaValue>>,
): DocMetaRecord {
  const next: DocMetaRecord = { ...record }
  for (const field of ['title', 'author', 'year'] as MetaField[]) {
    const value = imported[field]
    if (value === undefined) continue
    if (record[field].source === 'user') continue
    next[field] = { value: normalizeMetaValue(field, value.value), source: value.source }
  }
  return next
}

/** What the form shows beside a field, so a detected value is never presented as certain. */
export function sourceLabel(value: MetaValue): string | null {
  return value.source === 'detected' ? 'l6.meta.detected' : null
}
