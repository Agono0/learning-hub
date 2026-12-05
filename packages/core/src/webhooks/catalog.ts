/**
 * What the webhook catalog never carries (WNX-001, spec 14.114).
 *
 * The catalog boundary, stated once so every future event proposal has its
 * test already written. A webhook endpoint is a URL the platform cannot vet:
 * it may be logged, forwarded, or run by a third party. Financial and identity
 * events deserve channels with a named reader, so they travel by the audit log
 * and by email to their stated contacts, and never to a URL.
 *
 * The exclusion is a catalog property, not a filtering option. There is no
 * plan tier, admin flag or support action that adds these names, and this
 * module deliberately offers no parameter that would: a switch on this
 * boundary is the boundary, gone.
 */
import { CATALOG_EVENTS, EXCLUDED_EVENT_PREFIXES, isExcludedEvent } from '../automations/triggers'
import { WebhookError, subscribableEvents } from './endpoints'

/**
 * Which side of the line an event name falls on. `form` is a form or site
 * event, `content` is a learning, page or automation event, and `excluded` is
 * never offered to a webhook at all.
 */
export type WebhookEventClass = 'form' | 'content' | 'excluded'

/**
 * The class of every event the catalog carries today (WNX-002 rule 1: the
 * declaration sits with the event, not in a document that will be forgotten).
 * A name absent from this map classifies as `excluded`, because the default on
 * a privacy boundary is closed.
 *
 * A form-side event that touches money indirectly (a response carrying a
 * calculated total) stays here with its ordinary class: the event is the
 * response and the total is form data the owner already owns. The line is
 * platform billing and member identity, not arithmetic in a form.
 */
export const WEBHOOK_EVENT_CLASSES: Readonly<Record<string, WebhookEventClass>> = {
  'review.completed': 'content',
  'review.batch.completed': 'content',
  'streak.updated': 'content',
  'streak.broken': 'content',
  'card.created': 'content',
  'focus.completed': 'content',
  'quest.completed': 'content',
  'goal.completed': 'content',
  'habit.checked': 'content',
  'achievement.unlocked': 'content',
}

/** The prefixes that never reach a webhook: money, who-you-are, and the audit
 * trail. Re-stated here as the catalog's own name for the boundary, so a
 * reader of this module does not have to know where the trigger module keeps
 * them. */
export const NEVER_WEBHOOK_PREFIXES = EXCLUDED_EVENT_PREFIXES

/** The catalog key for the one-line note the catalog page shows (rule 3): an
 * integrator hunting for `invoice.paid` should read the no from us, not infer
 * it from absence. */
export const WEBHOOK_EXCLUSION_NOTE_KEY = 'l7.hooks.catalog.exclusion'

/** Which side of the line one event name falls on. An unknown name is
 * `excluded`: a new event is not webhook-safe until its entry says it is. */
export function classifyWebhookEvent(name: string): WebhookEventClass {
  if (isExcludedEvent(name)) return 'excluded'
  return WEBHOOK_EVENT_CLASSES[name] ?? 'excluded'
}

/** The catalog as the page shows it: name and class, never an excluded name. */
export function webhookCatalog(): { name: string; class: WebhookEventClass }[] {
  return subscribableEvents()
    .map((name) => ({ name, class: classifyWebhookEvent(name) }))
    .filter((entry) => entry.class !== 'excluded')
}

/**
 * Refuse a subscription list that names anything on the far side of the line.
 * `validateSubscription` already refuses these at save time; this is the same
 * check stated at the catalog, so a future caller that builds a list by hand
 * (an import, a copy of an endpoint) cannot slip one through.
 */
export function assertWebhookCatalogBoundary(events: readonly string[]): void {
  for (const name of events) {
    if (classifyWebhookEvent(name) === 'excluded')
      throw new WebhookError('event_excluded', `${name} is never sent to webhooks`)
  }
}

/** True when every name the platform's own catalog offers to webhooks is webhook-safe.
 * The webhook system's own events (WEBHOOK_SELF_EVENTS, endpoints.ts) are left out of the offer on
 * purpose. That is a scope decision, not a belief that they are uninteresting: the better
 * long-term shape is "subscribable, but never to itself", since `webhook.disabled` delivered to a
 * different endpoint is useful and only self-delivery is a loop.
 * The boundary test calls this, so a future catalog addition that lands on the
 * far side fails loudly rather than quietly. */
export function catalogIsWebhookSafe(): boolean {
  return subscribableEvents().every((name) => classifyWebhookEvent(name) !== 'excluded')
}
