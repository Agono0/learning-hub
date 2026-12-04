import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  HUB_EVENT_NAMES,
  isKnownEvent,
  splitKnownUnknown,
  subscribesUnknown,
  validatesAtSubscriptionTime,
} from '../src/platform-webhook-catalog'

const eventsSource = readFileSync(new URL('../src/events.ts', import.meta.url), 'utf8')
const webhookSource = readFileSync(
  new URL('../../../apps/server/src/webhooks.ts', import.meta.url),
  'utf8',
)

/** HubEventMap keys a webhook cannot subscribe to today: bulk and history housekeeping, course staffing and the webhook system's own events. */
const NOT_SUBSCRIBABLE = [
  'cards.bulk.changed',
  'course.staffed',
  'course.unstaffed',
  'history.purged',
  'history.repaired',
  'webhook.delivery.replayed',
  'webhook.disabled',
  'webhook.enabled',
  'webhook.received',
  'webhook.secret.rotated',
]

describe('PLAT-1029 webhook event catalog validation', () => {
  it('acceptance 1: a typo is skipped while the valid name subscribes', () => {
    const { known, unknown } = splitKnownUnknown(['review.completed', 'review.completd'])
    expect(known).toEqual(['review.completed'])
    expect(unknown).toEqual(['review.completd'])
  })

  it('acceptance 2: an unknown name never creates a subscription', () => {
    expect(isKnownEvent('nope.event')).toBe(false)
    expect(subscribesUnknown()).toBe(false)
  })

  it('rule 2: validation happens at subscription time', () => {
    expect(validatesAtSubscriptionTime()).toBe(true)
  })

  it('rule 3: the catalog matches core HubEventMap and the server list exactly', () => {
    const coreKeys = [...eventsSource.matchAll(/^ {2}'([a-z.]+)':/gm)].map(([, key]) => key)
    expect(coreKeys.length).toBeGreaterThan(0)
    // The catalog is the subscribable subset of HubEventMap, not all of it: every name in it is a
    // real core event, and the events left out are named below so a new core event is a decision.
    expect(HUB_EVENT_NAMES.filter((name) => !coreKeys.includes(name))).toEqual([])
    expect(
      coreKeys.filter((key) => !(HUB_EVENT_NAMES as readonly string[]).includes(key!)).sort(),
    ).toEqual(NOT_SUBSCRIBABLE)

    const serverBlock = /const KNOWN_EVENTS = \[([\s\S]*?)\]/.exec(webhookSource)?.[1] ?? ''
    const serverNames = [...serverBlock.matchAll(/'([a-z.]+)'/g)].map(([, name]) => name)
    expect(serverNames.length).toBeGreaterThan(0)
    expect([...HUB_EVENT_NAMES].sort()).toEqual([...serverNames].sort())
  })
})
