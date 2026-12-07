/**
 * The legacy redirects are configuration, so nothing else pins them: a rewrite of `next.config.ts`
 * can drop one and the only symptom is a 404 that nobody types. #2349 was exactly that - `/pages`
 * had no root page, no nav entry and no redirect, so the family's own index was unreachable while
 * its five children stayed live.
 */
import { describe, expect, it } from 'vitest'
import nextConfig from '../next.config'

describe('legacy route redirects', () => {
  it('sends /pages to the page workspace and leaves its children alone', async () => {
    const redirects = (await nextConfig.redirects?.()) ?? []
    expect(redirects.length).toBeGreaterThan(0)
    expect(redirects.find((rule) => rule.source === '/pages')).toMatchObject({
      destination: '/p',
      permanent: false,
    })
    // Only the bare path moves: a catch-all would take `/pages/canvas` and the rest with it.
    expect(redirects.some((rule) => rule.source.startsWith('/pages/'))).toBe(false)
  })
})
