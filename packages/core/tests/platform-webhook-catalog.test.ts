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
    expect([...HUB_EVENT_NAMES].sort()).toEqual([...coreKeys].sort())

    const serverBlock = /const KNOWN_EVENTS = \[([\s\S]*?)\]/.exec(webhookSource)?.[1] ?? ''
    const serverNames = [...serverBlock.matchAll(/'([a-z.]+)'/g)].map(([, name]) => name)
    expect(serverNames.length).toBeGreaterThan(0)
    expect([...HUB_EVENT_NAMES].sort()).toEqual([...serverNames].sort())
  })
})
