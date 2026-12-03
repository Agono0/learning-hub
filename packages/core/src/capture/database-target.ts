/**
 * Clipping into a database row (spec 17.01, CLP-003).
 *
 * A clip into a database writes the source URL to a URL property, fills the clip date and the
 * site name, and remembers which property it used. The URL property is found by name match first
 * and by type second (rule 1). Clipping the same URL into the same database twice offers three
 * choices: open the row, add another, or update the existing one (rule 2). A required property
 * with no default blocks the clip and names the property (rule 3). A clip from a local file has
 * no URL and leaves the property empty rather than writing a file path (rule 5).
 *
 * Pure: the handler passes the database's property list and the existing row, and gets a plan.
 */

export type PropertyType =
  'text' | 'url' | 'date' | 'number' | 'select' | 'multi-select' | 'person' | 'checkbox'

export interface DatabaseProperty {
  id: string
  name: string
  type: PropertyType
  required: boolean
  hasDefault: boolean
}

export type ClipSource = 'web' | 'file'

export type DuplicateChoice = 'open' | 'add' | 'update'

export interface DatabaseClipInput {
  properties: readonly DatabaseProperty[]
  /** The property this database was last clipped into, when it is remembered. */
  rememberedUrlPropertyId?: string | null
  source: ClipSource
  url: string | null
  /** The row already holding this URL in this database, when there is one. */
  existingRowId: string | null
}

export interface DatabaseClipPlan {
  urlPropertyId: string | null
  /** CLP-003 rule 2: set only when the same URL is already in this database. */
  duplicate: { choices: readonly DuplicateChoice[] } | null
  /** CLP-003 rule 3: the required property with no default that blocks the clip. */
  blockedBy: { propertyId: string; name: string } | null
  /** CLP-003 rule 5: what goes in the URL property, null for a local file. */
  urlValue: string | null
}

/** Names a URL property is usually given, in match order (rule 1). */
export const URL_PROPERTY_NAMES = ['url', 'source', 'link', 'source url', 'web address']

/**
 * CLP-003 rule 1: a name match wins over a type match, and a remembered property wins over both
 * when it still exists on the database.
 */
export function findUrlProperty(
  properties: readonly DatabaseProperty[],
  rememberedId?: string | null,
): DatabaseProperty | null {
  if (rememberedId) {
    const remembered = properties.find((p) => p.id === rememberedId)
    if (remembered) return remembered
  }
  const lowered = properties.map((p) => ({ p, name: p.name.trim().toLowerCase() }))
  for (const wanted of URL_PROPERTY_NAMES) {
    const hit = lowered.find((entry) => entry.name === wanted)
    if (hit) return hit.p
  }
  return properties.find((p) => p.type === 'url') ?? null
}

/** CLP-003 rule 2: the three choices, always the same three, in the same order. */
export const DUPLICATE_CHOICES: readonly DuplicateChoice[] = ['open', 'add', 'update']

/** CLP-003 rule 3: the first required property with no default and nothing filled. */
export function blockingProperty(
  properties: readonly DatabaseProperty[],
): { propertyId: string; name: string } | null {
  const blocking = properties.find((p) => p.required && !p.hasDefault)
  return blocking ? { propertyId: blocking.id, name: blocking.name } : null
}

/** CLP-003 rule 5: a local file clip leaves the URL property empty. */
export function urlValueFor(source: ClipSource, url: string | null): string | null {
  if (source === 'file') return null
  const trimmed = (url ?? '').trim()
  return trimmed === '' ? null : trimmed
}

export function databaseClipPlan(input: DatabaseClipInput): DatabaseClipPlan {
  const urlProperty = findUrlProperty(input.properties, input.rememberedUrlPropertyId)
  return {
    urlPropertyId: urlProperty?.id ?? null,
    duplicate: input.existingRowId === null ? null : { choices: DUPLICATE_CHOICES },
    blockedBy: blockingProperty(input.properties),
    urlValue: urlValueFor(input.source, input.url),
  }
}

/** CLP-003 rule 4: the clip date is a date property, written in the user's calendar setting. */
export function clipDateProperty(properties: readonly DatabaseProperty[]): DatabaseProperty | null {
  return properties.find((p) => p.type === 'date' && /clip|saved|capture/i.test(p.name)) ?? null
}
