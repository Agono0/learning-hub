/**
 * The related pages panel (spec 04.36 PGS-470 to PGS-475). Pure: the repo gathers candidates from
 * links, tags, the tree and pinned relations, and these helpers decide the order, the one-row-per-page
 * rule, the reason of each row, the caps and the counts. Nothing here reads page text, so a reason
 * can never carry any (PGS-471 rule 7).
 */

/** The fixed section order (PGS-470 rule 1, PGS-473 rule 3: pinned first). */
export const RELATED_SECTIONS = [
  'pinned',
  'linked-from',
  'links-to',
  'same-tags',
  'same-parent',
] as const
export type RelatedSection = (typeof RELATED_SECTIONS)[number]

/** Rows shown per section before Show all (PGS-470 rule 5). */
export const RELATED_SECTION_LIMIT = 8
/** Pinned relations one page can hold (PGS-473 rule 4). */
export const MAX_PINNED_RELATIONS = 30
/** Candidates read per signal before scoring (PGS-475 rule 7). */
export const RELATED_CANDIDATE_CAP = 200
/** The most tags a reason names before it says how many more (PGS-471 rule 2). */
export const MAX_REASON_TAGS = 2

/** The reason catalog (PGS-471 rule 1). Every key has an English and an Arabic message. */
export const RELATED_REASON_KEYS = [
  'related.reason.pinned',
  'related.reason.pinned-one-way',
  'related.reason.links-to-this',
  'related.reason.linked-from-this',
  'related.reason.tags',
  'related.reason.tags-more',
  'related.reason.same-parent',
  'related.reason.no-access',
] as const
export type RelatedReasonKey = (typeof RELATED_REASON_KEYS)[number]

export interface RelatedReason {
  key: RelatedReasonKey
  /** Variables for the message: tag names and a count, never page text. */
  vars?: Record<string, string | number>
}

/** What the repo knows about one other page before the merge. */
export interface RelatedCandidate {
  pageId: string
  title: string
  icon: string | null
  section: RelatedSection
  /** Tag labels for the same-tags section, already sorted. */
  tags?: string[]
  /** Pinned in one direction only, so the row says so. */
  oneWay?: boolean
  /** The viewer cannot read the page. Only a pinned row survives this, as a generic row. */
  unreadable?: boolean
}

export interface RelatedRow {
  pageId: string
  /** Empty for an unreadable row, which never carries the title. */
  title: string
  icon: string | null
  section: RelatedSection
  reason: RelatedReason
  noAccess: boolean
}

export interface RelatedSectionView {
  section: RelatedSection
  /** Every row of the section; the panel shows the first {@link RELATED_SECTION_LIMIT} and a Show all action. */
  rows: RelatedRow[]
  /** Rows the section holds, readable ones only, so the count never leaks (PGS-474 rule 1). */
  total: number
  /** Pages the section dropped because an earlier section already shows them (PGS-470 rule 3). */
  duplicates: number
}

export interface RelatedPanelView {
  sections: RelatedSectionView[]
  /** Pages shown once across all sections. */
  pageCount: number
  /** True when no section has a row, so the panel shows its one sentence. */
  empty: boolean
}

/** The reason of one candidate, from the catalog (PGS-471 rules 1 and 2). */
export function relatedReason(candidate: RelatedCandidate): RelatedReason {
  if (candidate.unreadable) return { key: 'related.reason.no-access' }
  switch (candidate.section) {
    case 'pinned':
      return { key: candidate.oneWay ? 'related.reason.pinned-one-way' : 'related.reason.pinned' }
    case 'linked-from':
      return { key: 'related.reason.links-to-this' }
    case 'links-to':
      return { key: 'related.reason.linked-from-this' }
    case 'same-tags': {
      const tags = candidate.tags ?? []
      const named = tags.slice(0, MAX_REASON_TAGS)
      const rest = tags.length - named.length
      if (rest > 0) {
        return {
          key: 'related.reason.tags-more',
          vars: { tags: named.join(', '), count: rest },
        }
      }
      return { key: 'related.reason.tags', vars: { tags: named.join(', ') } }
    }
    case 'same-parent':
      return { key: 'related.reason.same-parent' }
  }
}

/** The ordered pair key a hidden relation is remembered under (PGS-471 rule 5). */
export function hiddenPairKey(pageId: string, otherId: string): string {
  return `${pageId}\u0000${otherId}`
}

/**
 * Builds the panel: pins first, then the fixed sections. A page appears once, in the first section
 * that holds it, and the later sections count the duplicates. A hidden pair is dropped everywhere.
 * An unreadable page is dropped from the counts and shown only as a generic pinned row (PGS-474
 * rules 1 and 2).
 */
export function buildRelatedPanel(input: {
  pageId: string
  candidates: RelatedCandidate[]
  hidden?: ReadonlySet<string>
}): RelatedPanelView {
  const hidden = input.hidden ?? new Set<string>()
  const shown = new Set<string>([input.pageId])
  const sections: RelatedSectionView[] = []
  for (const section of RELATED_SECTIONS) {
    const rows: RelatedRow[] = []
    let duplicates = 0
    const seenHere = new Set<string>()
    for (const candidate of input.candidates) {
      if (candidate.section !== section) continue
      if (candidate.pageId === input.pageId || seenHere.has(candidate.pageId)) continue
      seenHere.add(candidate.pageId)
      if (hidden.has(candidate.pageId)) continue
      if (candidate.unreadable && section !== 'pinned') continue
      if (shown.has(candidate.pageId)) {
        if (!candidate.unreadable) duplicates += 1
        continue
      }
      rows.push({
        pageId: candidate.pageId,
        title: candidate.unreadable ? '' : candidate.title,
        icon: candidate.unreadable ? null : candidate.icon,
        section,
        reason: relatedReason(candidate),
        noAccess: candidate.unreadable === true,
      })
    }
    // Only pages that are readable count, so the number never hints at a page the viewer cannot open.
    const readable = rows.filter((r) => !r.noAccess)
    for (const row of rows) shown.add(row.pageId)
    sections.push({
      section,
      rows,
      total: readable.length,
      duplicates,
    })
  }
  const visible = sections.filter((s) => s.rows.length > 0)
  return {
    sections: visible,
    pageCount: shown.size - 1,
    empty: visible.length === 0,
  }
}

/** A section shows a Show all action only when it holds more than the cap (PGS-470 rule 5). */
export function relatedSectionHasMore(view: RelatedSectionView, limit = RELATED_SECTION_LIMIT) {
  return view.total > limit
}
