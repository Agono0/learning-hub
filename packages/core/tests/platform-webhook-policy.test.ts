import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  blocksCaller,
  emitsOnFailure,
  isDeliverableUrl,
  isRedirect,
  originOf,
  WEBHOOK_TIMEOUT_MS,
} from '../src/platform-webhook-policy'

const webhookSource = readFileSync(
  new URL('../../../apps/server/src/webhooks.ts', import.meta.url),
  'utf8',
)

describe('PLAT-1028 outbound webhook delivery policy', () => {
  it('acceptance 1: the timeout is 3 seconds and matches the shipped module', () => {
    expect(WEBHOOK_TIMEOUT_MS).toBe(3000)
    // The server imports the timeout from this module: one copy.
    expect(webhookSource).not.toContain('const WEBHOOK_TIMEOUT_MS')
    expect(webhookSource).toContain("from '@learning-hub/core/platform-webhook-policy/index'")
  })

  it('acceptance 2: a redirect is not delivery', () => {
    expect(isRedirect(302)).toBe(true)
    expect(isRedirect(301)).toBe(true)
    expect(isRedirect(200)).toBe(false)
    // Any 3xx counts as non-delivery in the shipped module, 304 included: never followed.
    expect(isRedirect(304)).toBe(true)
    expect(webhookSource).toContain("redirect: 'manual'")
  })

  it('rule 3: logs name the origin only, never the path or query', () => {
    expect(originOf('https://hooks.example.com/secret-token?key=abc')).toBe(
      'https://hooks.example.com',
    )
    expect(originOf('not a url')).toBe('invalid-url')
    expect(originOf('mailto:x@example.com')).toBe('invalid-url')
  })

  it('rule 4: a malformed entry is not deliverable, so it is reported rather than used', () => {
    expect(isDeliverableUrl('https://hooks.example.com/x')).toBe(true)
    expect(isDeliverableUrl('ftp://hooks.example.com/x')).toBe(false)
    expect(isDeliverableUrl('nonsense')).toBe(false)
  })

  it('acceptance 3: the engine never waits on a webhook and failures emit nothing', () => {
    expect(blocksCaller()).toBe(false)
    expect(emitsOnFailure()).toBe(false)
  })
})
