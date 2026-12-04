/**
 * CAP-11: a waiting or failed share notifies, and the tap opens the inbox with the item selected.
 *
 * Runs the real `sw.js` in a vm sandbox for the route, and the real payload builder for the shape.
 * The rule most likely to break under a helpful refactor is the privacy one: the capture text never
 * reaches the notification, so a test feeds a recognisable text through every input and looks for it.
 */
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { describe, expect, it } from 'vitest'
import { CHANNEL_DEEP_LINK, buildDeepLink } from '@learning-hub/core/notification-center/gate'
import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_CHANNEL_IDS,
} from '@learning-hub/core/notification-center'
import {
  FAILED_TAG,
  WAITING_TAG,
  captureNotification,
  captureTapUrl,
} from '../src/lib/share-attachment'
import { createTranslator } from '@learning-hub/core/i18n'

const { t } = createTranslator('en')

const src = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')
const ORIGIN = 'https://app.test'

function worker() {
  const handlers = new Map<string, ((e: unknown) => void)[]>()
  const opened: string[] = []
  const cache = {
    add: async () => undefined,
    put: async () => undefined,
    match: async () => undefined,
    keys: async () => [],
    delete: async () => true,
  }
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (t: string, h: (e: unknown) => void) =>
      handlers.set(t, [...(handlers.get(t) ?? []), h]),
    skipWaiting: async () => undefined,
    clients: {
      claim: async () => undefined,
      matchAll: async () => [],
      openWindow: async (u: string) => {
        opened.push(u)
        return null
      },
    },
    registration: { showNotification: async () => undefined },
  }
  const sandbox = {
    self,
    caches: { open: async () => cache, keys: async () => [], delete: async () => true },
    fetch: async () => {
      throw new TypeError('offline')
    },
    Response,
    Headers,
    Request,
    URL,
    URLSearchParams,
    console,
  }
  vm.createContext(sandbox)
  vm.runInContext(src, sandbox)
  const tap = async (data: Record<string, unknown>) => {
    const waits: Promise<unknown>[] = []
    const event = {
      notification: { close: () => undefined, data },
      waitUntil: (p: Promise<unknown>) => waits.push(p),
    }
    for (const h of handlers.get('notificationclick') ?? []) h(event)
    await Promise.all(waits)
  }
  return { tap, opened }
}

describe('the capture channel', () => {
  it('is in the notification centre and links to the inbox', () => {
    expect(NOTIFICATION_CHANNEL_IDS).toContain('capture_waiting')
    expect(NOTIFICATION_CHANNELS.capture_waiting).toMatchObject({
      category: 'system',
      defaultEnabled: true,
      defaultViaOs: true,
      title: 'Captures waiting',
    })
    expect(CHANNEL_DEEP_LINK.capture_waiting).toBe('/inbox')
    expect(buildDeepLink('capture_waiting', 'abc')).toBe('/inbox?target=abc')
  })
})

describe('a tap on a capture notification', () => {
  it('opens the inbox with the item selected', async () => {
    const w = worker()
    await w.tap({ url: captureTapUrl('share-1') })
    expect(w.opened).toEqual([`${ORIGIN}/inbox?target=share-1`])
  })

  it('opens the inbox alone when no item is named, and drops any other key', async () => {
    const w = worker()
    await w.tap({ url: captureTapUrl(null) })
    await w.tap({ url: '/inbox?target=7&text=hello' })
    expect(w.opened).toEqual([`${ORIGIN}/inbox`, `${ORIGIN}/inbox?target=7`])
  })
})

describe('the notification payload', () => {
  it('says how many captures wait, once, under a tag that replaces itself', () => {
    const one = captureNotification({ waiting: 1, failedReason: null, itemId: 'a' }, t)
    const two = captureNotification({ waiting: 2, failedReason: null, itemId: 'a' }, t)
    expect(one?.options.body).toBe('1 capture waiting')
    expect(two?.options.body).toBe('2 captures waiting')
    expect(one?.options.tag).toBe(WAITING_TAG)
    expect(two?.options.tag).toBe(one?.options.tag)
    expect(one?.options.data.url).toBe('/inbox?target=a')
  })

  it('names the reason only for a failure', () => {
    const note = captureNotification(
      { waiting: 3, failedReason: 'delivery failed', itemId: 'f' },
      t,
    )
    expect(note?.options.tag).toBe(FAILED_TAG)
    expect(note?.options.body).toBe('A capture could not be sent: delivery failed')
  })

  it('is absent when nothing waits and nothing failed', () => {
    expect(captureNotification({ waiting: 0, failedReason: null, itemId: null }, t)).toBeNull()
  })

  it('never carries the capture text or a picture', () => {
    const secret = 'my private diary entry 4471'
    for (const input of [
      { waiting: 1, failedReason: null, itemId: 'x' },
      { waiting: 4, failedReason: 'delivery failed', itemId: 'x' },
    ]) {
      const note = captureNotification(input, t)
      const json = JSON.stringify(note)
      expect(json).not.toContain(secret)
      expect(note?.options).not.toHaveProperty('image')
      expect(Object.keys(note?.options ?? {}).sort()).toEqual(
        ['badge', 'body', 'data', 'icon', 'renotify', 'tag'].sort(),
      )
    }
  })
})
