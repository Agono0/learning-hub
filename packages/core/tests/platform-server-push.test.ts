import { describe, expect, it } from 'vitest'
import {
  buildPushPayload,
  deliverPush,
  DEFAULT_VAPID_SUBJECT,
  endpointLogPrefix,
  ENDPOINT_LOG_PREFIX,
  isPushConfigured,
  shouldPruneSubscription,
  summarizePush,
  UNCONFIGURED_RESULT,
  vapidSubject,
} from '../src/platform-server/push'

describe('VAPID configuration (PLAT-1772)', () => {
  it('needs both halves of the pair', () => {
    expect(isPushConfigured({ VAPID_PUBLIC_KEY: 'pub', VAPID_PRIVATE_KEY: 'priv' })).toBe(true)
    expect(isPushConfigured({ VAPID_PUBLIC_KEY: 'pub' })).toBe(false)
    expect(isPushConfigured({ VAPID_PRIVATE_KEY: 'priv' })).toBe(false)
    expect(isPushConfigured({})).toBe(false)
  })

  it('defaults the subject rather than failing on a missing one', () => {
    expect(vapidSubject({})).toBe(DEFAULT_VAPID_SUBJECT)
    expect(vapidSubject({ VAPID_SUBJECT: '   ' })).toBe(DEFAULT_VAPID_SUBJECT)
    expect(vapidSubject({ VAPID_SUBJECT: 'mailto:me@example.test' })).toBe('mailto:me@example.test')
  })
})

describe('subscription pruning (PLAT-1772)', () => {
  it('prunes only the two statuses that mean the endpoint is gone', () => {
    expect(shouldPruneSubscription(404)).toBe(true)
    expect(shouldPruneSubscription(410)).toBe(true)
    for (const status of [400, 401, 403, 429, 500, 503, undefined]) {
      expect(shouldPruneSubscription(status)).toBe(false)
    }
  })

  it('keeps a transient failure, because deleting a working subscription is worse than retrying', () => {
    expect(shouldPruneSubscription(500)).toBe(false)
  })
})

describe('log lines and payloads (PLAT-1772)', () => {
  it('shows only a prefix of an endpoint, which is a capability URL', () => {
    const endpoint = 'https://push.example.test/send/' + 'a'.repeat(120)
    const shown = endpointLogPrefix(endpoint)
    expect(shown.length).toBe(ENDPOINT_LOG_PREFIX + 1)
    expect(shown.endsWith('…')).toBe(true)
    expect(shown).not.toContain('a'.repeat(80))
  })

  it('sends the known keys and omits absent optional ones rather than sending undefined', () => {
    expect(buildPushPayload({ title: 't', body: 'b' })).toEqual({ title: 't', body: 'b' })
    expect(buildPushPayload({ title: 't', body: 'b', url: '/weekly', tag: 'lh-digest' })).toEqual({
      title: 't',
      body: 'b',
      url: '/weekly',
      tag: 'lh-digest',
    })
  })

  it('reports sent and pruned counts, and ignores transient failures', () => {
    expect(summarizePush(['sent', 'pruned', 'failed', 'sent'])).toEqual({ sent: 2, pruned: 1 })
    expect(summarizePush([])).toEqual({ sent: 0, pruned: 0 })
  })

  it('reports nothing sent when push was never configured', () => {
    expect(UNCONFIGURED_RESULT).toEqual({ sent: 0, pruned: 0 })
  })
})

describe('one delivery loop for every host', () => {
  it('sends to every subscription and reports what landed', async () => {
    const sent: string[] = []
    const result = await deliverPush({
      subscriptions: [
        { endpoint: 'https://push.example/a' },
        { endpoint: 'https://push.example/b' },
      ],
      payload: { title: 't', body: 'b' },
      send: async (subscription, body) => {
        sent.push(`${subscription.endpoint} ${body}`)
      },
      prune: () => {},
    })
    expect(result).toEqual({ sent: 2, pruned: 0 })
    expect(sent[0]).toBe('https://push.example/a {"title":"t","body":"b"}')
  })

  it('prunes a gone endpoint, keeps a transient failure, and never throws', async () => {
    const pruned: string[] = []
    const result = await deliverPush({
      subscriptions: [
        { endpoint: 'https://push.example/gone' },
        { endpoint: 'https://push.example/flaky' },
        { endpoint: 'https://push.example/live' },
      ],
      payload: { title: 't', body: 'b' },
      send: async (subscription) => {
        if (subscription.endpoint.endsWith('/gone'))
          throw Object.assign(new Error('gone'), { statusCode: 410 })
        if (subscription.endpoint.endsWith('/flaky'))
          throw Object.assign(new Error('busy'), { statusCode: 503 })
      },
      prune: (endpoint) => {
        pruned.push(endpoint)
      },
      log: () => {},
    })
    expect(result).toEqual({ sent: 1, pruned: 1 })
    expect(pruned).toEqual(['https://push.example/gone'])
  })

  it('omits an absent url and tag rather than sending them as undefined', async () => {
    let body = ''
    await deliverPush({
      subscriptions: [{ endpoint: 'https://push.example/a' }],
      payload: { title: 't', body: 'b' },
      send: async (_subscription, sent) => {
        body = sent
      },
      prune: () => {},
    })
    expect(body).not.toContain('undefined')
  })
})
