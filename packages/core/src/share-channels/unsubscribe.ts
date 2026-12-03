/**
 * @file unsubscribe.ts
 * @description Leaving a shared deck (spec 10.70, USB-001..003).
 *
 * Unsubscribing sounds harmless and is not: it decides what happens to cards the learner has been
 * studying. So the confirm names the deck, the counts and both outcomes, and the code keeps three
 * promises a reader cannot check by looking at the screen:
 *
 * 1. Review history is never touched. Whichever outcome is chosen, the learner's revlog rows stay.
 *    Their study record was always theirs; the publisher's deck never owned it.
 * 2. Removal is bounded by `sourceKey`, never by deck. A deck the learner extended with their own
 *    cards is partly theirs, and "remove the deck" is how someone loses their own work.
 * 3. The end is recorded, not erased: the subscription keeps a timestamp and the outcome, because
 *    "did I ever follow that deck, and what did I choose" is a real question with a cheap answer.
 *
 * And one predicate decides a subscription is over — `isSubscriptionEnded` — used by the sync path
 * and the fetch path alike. Two predicates that agree today are two that disagree later.
 *
 * Pure: persistence lives in packages/db.
 */
import { createTranslator } from '../i18n'

/**
 * How long "remove" can be undone (USB-002 rule 4, DKC-005 rule 7's window). The removal keeps the
 * rows aside for exactly this long and then forgets them, so the window is a property of the data,
 * not a promise the screen makes.
 */
export const UNSUBSCRIBE_UNDO_SECONDS = 30

/** What happens to the cards already imported when a learner unsubscribes. */
export const UNSUBSCRIBE_OUTCOMES = ['keep', 'remove'] as const
export type UnsubscribeOutcome = (typeof UNSUBSCRIBE_OUTCOMES)[number]

/** The columns the end of a subscription is recorded in (USB-001 rule 4). */
export interface SubscriptionEndState {
  endedAt: string | null
  endOutcome: UnsubscribeOutcome | null
}

export interface SubscriptionLike extends Partial<SubscriptionEndState> {
  channelId: string
}

/**
 * Is this subscription over? The single answer, used by every path that would otherwise fetch,
 * check for updates or write to the channel. An unsubscribe that keeps polling is a subscription
 * with worse UX, and a second predicate is how that happens.
 */
export function isSubscriptionEnded(sub: SubscriptionLike | null | undefined): boolean {
  return typeof sub?.endedAt === 'string' && sub.endedAt !== ''
}

/** Should this subscription be synced or fetched at all? The inverse, named for its call sites. */
export function shouldSyncSubscription(sub: SubscriptionLike | null | undefined): boolean {
  return !isSubscriptionEnded(sub)
}

/**
 * Record the end. Idempotent: ending an ended subscription keeps the original time and outcome, so
 * a retried request cannot rewrite when the learner acted or what they chose.
 */
export function endSubscription(
  sub: SubscriptionLike,
  outcome: UnsubscribeOutcome,
  now: string = new Date().toISOString(),
): SubscriptionEndState {
  if (isSubscriptionEnded(sub)) {
    return { endedAt: sub.endedAt ?? null, endOutcome: sub.endOutcome ?? null }
  }
  return { endedAt: now, endOutcome: outcome }
}

/**
 * Is the undo window still open for a subscription that ended at `endedAt`? The server asks this
 * before restoring anything, so a client cannot hold the window open by not looking at it.
 */
export function undoWindowOpen(
  endedAt: string | null | undefined,
  now: string = new Date().toISOString(),
  seconds: number = UNSUBSCRIBE_UNDO_SECONDS,
): boolean {
  if (typeof endedAt !== 'string' || endedAt === '') return false
  const ended = Date.parse(endedAt)
  const at = Date.parse(now)
  if (Number.isNaN(ended) || Number.isNaN(at)) return false
  return at - ended <= seconds * 1000
}

/** The undo's own words: the button, and both of its outcomes. */
export function undoWords(
  restored: boolean,
  seconds: number = UNSUBSCRIBE_UNDO_SECONDS,
  locale = 'en',
): string {
  const t = createTranslator(locale)
  if (restored) return t.t('l11b.unsub.undone')
  return t.t('l11b.unsub.undoClosed', { seconds })
}

/** Everything the confirm must state before the learner acts (USB-001 rule 1). */
export interface UnsubscribeFacts {
  deckName: string
  /** Cards this subscription imported, i.e. the cards "remove" would take. */
  cardCount: number
  /** The learner's reviews of those cards. Shown because it is what they fear losing. */
  reviewCount: number
}

export interface UnsubscribeConfirm {
  title: string
  intro: string
  historyNote: string
  keepLabel: string
  keepNote: string
  removeLabel: string
  removeNote: string
  confirmLabel: string
  cancelLabel: string
}

/** The confirm's own words, with the counts in the reader's locale. */
export function unsubscribeConfirm(facts: UnsubscribeFacts, locale = 'en'): UnsubscribeConfirm {
  const t = createTranslator(locale)
  return {
    title: t.t('l11b.unsub.title'),
    intro: t.t('l11b.unsub.intro', {
      deck: facts.deckName,
      cards: facts.cardCount,
      reviews: facts.reviewCount,
    }),
    historyNote: t.t('l11b.unsub.historyNote'),
    keepLabel: t.t('l11b.unsub.keep.label'),
    keepNote: t.t('l11b.unsub.keep.note'),
    removeLabel: t.t('l11b.unsub.remove.label'),
    removeNote: t.t('l11b.unsub.remove.note'),
    confirmLabel: t.t('l11b.unsub.confirm'),
    cancelLabel: t.t('l11b.unsub.cancel'),
  }
}

/** The deck's own state line once the subscription has ended, in the learner's words. */
export function endedStateLine(outcome: UnsubscribeOutcome | null, locale = 'en'): string {
  const t = createTranslator(locale)
  if (outcome === 'remove') return t.t('l11b.unsub.endedRemove')
  if (outcome === 'keep') return t.t('l11b.unsub.endedKeep')
  return t.t('l11b.unsub.done')
}

/**
 * A kept card's provenance, in the past tense (USB-002 rule 2): provenance stays true after the
 * link ends, so a card that came from a share keeps saying so.
 */
export function keptCardProvenance(source: string, followedUntil: string, locale = 'en'): string {
  const t = createTranslator(locale)
  return t.t('l11b.unsub.provenance', { source, date: followedUntil.slice(0, 10) })
}

/** The sourceKey prefix every card imported from a channel carries (CRD-001 rule 4). */
export function channelSourcePrefix(channelId: string): string {
  return `channel:${channelId}/`
}

/** Did this card come from that channel? The boundary removal is allowed to cross. */
export function belongsToChannel(sourceKey: string | null | undefined, channelId: string): boolean {
  return typeof sourceKey === 'string' && sourceKey.startsWith(channelSourcePrefix(channelId))
}

/**
 * Which cards "remove" would take: exactly those whose sourceKey belongs to this channel, never a
 * card the learner made in the same deck (USB-002 rule 3). Returns ids so the caller can hand them
 * to the deletion path with its undo window.
 */
export function cardsToRemove<T extends { id: number; sourceKey?: string | null }>(
  cards: readonly T[],
  channelId: string,
): number[] {
  return cards.filter((card) => belongsToChannel(card.sourceKey, channelId)).map((card) => card.id)
}

/** What the publisher may ever know about leavers (USB-003 rule 4): counts, never a person. */
export interface LeaverReach {
  endedCount: number
  keptCount: number
  removedCount: number
}

/**
 * The publisher's side of an unsubscribe: counts. There is no field here for who left, and no
 * function in this module could produce one — that is the privacy property, not a promise.
 */
export function leaverReach(
  rows: readonly { endedAt: string | null; endOutcome: UnsubscribeOutcome | null }[],
): LeaverReach {
  const ended = rows.filter((row) => typeof row.endedAt === 'string' && row.endedAt !== '')
  return {
    endedCount: ended.length,
    keptCount: ended.filter((row) => row.endOutcome === 'keep').length,
    removedCount: ended.filter((row) => row.endOutcome === 'remove').length,
  }
}
