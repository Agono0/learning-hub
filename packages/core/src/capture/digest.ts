/**
 * Inbox digest and zero state (spec 17.02, QCP-011).
 *
 * The digest shows counts by kind and the age of the oldest item (rule 1). Items older than fourteen
 * days are grouped under older and are never deleted automatically (rule 2). The zero state offers
 * capture as the one primary action and the clipper install as a secondary link (rule 3), the digest
 * is a summary line rather than a chart (rule 4), and a screen reader reads it as one sentence
 * (rule 5).
 *
 * Pure: the items go in, the counts, the grouping and the sentence come out.
 */

import type { InboxItem } from './triage'

/** QCP-011 rule 2: the age after which items group under older. */
export const OLDER_THAN_DAYS = 14

const DAY_MS = 24 * 60 * 60 * 1000

export interface InboxDigest {
  total: number
  byKind: Readonly<Record<InboxItem['kind'], number>>
  /** The age of the oldest untriaged item in days, zero when the inbox is empty. */
  oldestDays: number
  olderCount: number
}

export function inboxDigest(items: readonly InboxItem[], now: number): InboxDigest {
  const untriaged = items.filter((item) => item.state === 'new')
  const byKind: Record<InboxItem['kind'], number> = {
    text: 0,
    link: 0,
    image: 0,
    voice: 0,
    file: 0,
  }
  let oldestDays = 0
  let olderCount = 0
  for (const item of untriaged) {
    byKind[item.kind] += 1
    const days = Math.floor((now - item.createdAt) / DAY_MS)
    if (days > oldestDays) oldestDays = days
    if (days > OLDER_THAN_DAYS) olderCount += 1
  }
  return { total: untriaged.length, byKind, oldestDays, olderCount }
}

/** QCP-011 rule 2: nothing in the digest deletes anything, whatever its age. */
export function autoDeletes(): false {
  return false
}

/** QCP-011 rules 3 and 4: the zero state has one primary action and one link. */
export function zeroState(): {
  primary: 'capture'
  secondary: 'clipper-install'
  isChart: false
} {
  return { primary: 'capture', secondary: 'clipper-install', isChart: false }
}

/** QCP-011 rule 5: the digest reads as one sentence, so it is one template with counts. */
export function digestSentence(digest: InboxDigest): {
  template: 'capture.digest.sentence'
  values: { total: number; oldestDays: number; olderCount: number }
} {
  return {
    template: 'capture.digest.sentence',
    values: { total: digest.total, oldestDays: digest.oldestDays, olderCount: digest.olderCount },
  }
}
