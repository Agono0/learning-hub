/**
 * The collection form's draft → request body (spec 07 MKT-1400).
 *
 * The rules refuse fewer than `COLLECTION_MIN_ITEMS` or more than `COLLECTION_MAX_ITEMS`, a price and a
 * nested collection; this only turns what someone typed into the shape `POST /api/themes/collections`
 * takes. Theme ids come one per line, and a repeated id is one item, not two.
 */
export type OwnerKind = 'user' | 'team'

export interface CollectionBody {
  title: string
  ownerKind: OwnerKind
  items: { themeId: string }[]
}

export function parseThemeIds(text: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const line of text.split('\n')) {
    const id = line.trim()
    if (id.length === 0 || seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  return out
}

/** The body to send, or null when the form cannot be submitted yet. */
export function buildCollectionBody(input: {
  title: string
  ownerKind: OwnerKind
  themeIds: string
}): CollectionBody | null {
  const title = input.title.trim()
  const items = parseThemeIds(input.themeIds)
  if (title.length === 0 || items.length === 0) return null
  return { title, ownerKind: input.ownerKind, items: items.map((themeId) => ({ themeId })) }
}
