/**
 * Offline capture and later enrichment (spec 17.02, QCP-009).
 *
 * An item captured offline is marked pending and shows the raw URL or file name (rule 1). The
 * enrichment runs once and updates the item in place without changing its id (rule 2). A failure
 * keeps the raw item and retries at most twice (rule 3). A person's edit during enrichment wins
 * over the enriched value (rule 4), and the body text the person typed is never changed (rule 5).
 *
 * Pure: the worker passes the item and the fetched facts in, the next item comes out.
 */

export type EnrichmentState = 'none' | 'pending' | 'done' | 'failed'

/** QCP-009 rule 3: the retries allowed after the first failure. */
export const ENRICH_MAX_RETRIES = 2

export interface InboxItemFacts {
  id: string
  kind: 'text' | 'link' | 'image' | 'voice' | 'file'
  /** What the person typed or attached. */
  body: string
  /** What the person sees while enrichment is pending. */
  rawValue: string
  enrichment: EnrichmentState
  attempts: number
  /** Set when the person edited the item after capture. */
  editedAt: number | null
}

export interface EnrichedFacts {
  title: string | null
  summary: string | null
  thumbnailRef: string | null
}

export type EnrichDecision =
  | { kind: 'run'; attempt: number }
  | { kind: 'skip'; reason: 'not-pending' | 'exhausted' }
  | { kind: 'done'; item: InboxItemFacts }
  | { kind: 'failed'; item: InboxItemFacts }

/** QCP-009 rules 1 and 3: run once, retry at most twice, then stop. */
export function nextEnrichment(item: InboxItemFacts): EnrichDecision {
  if (item.enrichment === 'done' || item.enrichment === 'none')
    return { kind: 'skip', reason: 'not-pending' }
  if (item.attempts > ENRICH_MAX_RETRIES) return { kind: 'skip', reason: 'exhausted' }
  return { kind: 'run', attempt: item.attempts + 1 }
}

/**
 * QCP-009 rules 2, 4 and 5: the id never changes, the body is never touched, and a person's edit
 * after the capture beats the fetched title.
 */
export function applyEnrichment(
  item: InboxItemFacts,
  facts: EnrichedFacts,
  now: number,
): InboxItemFacts {
  const edited = item.editedAt !== null && item.editedAt <= now
  return {
    ...item,
    id: item.id,
    body: item.body,
    rawValue: edited ? item.rawValue : (facts.title ?? facts.summary ?? item.rawValue),
    enrichment: 'done',
    attempts: item.attempts + 1,
  }
}

/** QCP-009 rule 3: a failure keeps the raw item and counts the attempt. */
export function afterEnrichmentFailure(item: InboxItemFacts): InboxItemFacts {
  return {
    ...item,
    enrichment: item.attempts + 1 > ENRICH_MAX_RETRIES ? 'failed' : 'pending',
    attempts: item.attempts + 1,
  }
}

/** QCP-009 rule 1: the pending line names the raw value. */
export function pendingLine(item: InboxItemFacts): { template: string; rawValue: string } {
  return { template: 'capture.enrich.pending', rawValue: item.rawValue }
}
