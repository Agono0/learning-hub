import { describe, expect, it } from 'vitest'
import { hostMatches } from '@learning-hub/core/embeds/hosts'
import nextConfig, { securityHeaders } from '../next.config'

/** The catch-all rule's headers as a key -> value map. */
async function catchAll(): Promise<Record<string, string>> {
  const rules = (await nextConfig.headers?.()) ?? []
  const all = rules.find((r) => r.source === '/:path*')
  expect(all, 'catch-all header rule').toBeDefined()
  return Object.fromEntries(all!.headers.map((h) => [h.key, h.value]))
}

describe('web target security headers', () => {
  it('sets anti-sniffing, anti-framing and referrer headers on every route', async () => {
    const map = await catchAll()
    expect(map['X-Content-Type-Options']).toBe('nosniff')
    expect(map['X-Frame-Options']).toBe('DENY')
    expect(map['Referrer-Policy']).toBeTruthy()
    expect(securityHeaders.length).toBeGreaterThanOrEqual(4)
  })

  it('emits the whole frame-src, origin by origin', async () => {
    // The exact string, not a contains-check: a contains-check passes while the one origin that
    // matters is missing, which is how a frame-src ships broken. Any provider added to
    // EMBED_PROVIDERS shows up here, and removing one is a deliberate edit to this line.
    const map = await catchAll()
    expect(map['Content-Security-Policy']).toBe(
      "frame-ancestors 'none'; frame-src 'self' https://youtube.com https://*.youtube.com https://youtu.be https://youtube-nocookie.com https://*.youtube-nocookie.com https://vimeo.com https://*.vimeo.com https://soundcloud.com https://*.soundcloud.com https://openstreetmap.org https://*.openstreetmap.org https://figma.com https://*.figma.com https://codepen.io https://*.codepen.io https://drive.google.com https://open.spotify.com",
    )
  })

  it('allows the ambient scene background origin', async () => {
    // components/ambient/SceneBackground.tsx frames
    // https://www.youtube-nocookie.com/embed/<id>. That is the only frame the app renders itself,
    // and it is the one a frame-src built from a provider list without nocookie would block,
    // silently, into a still image. The wildcard is what admits the `www.` host; the bare entry
    // alone does not, which is why both are on the provider.
    const map = await catchAll()
    expect(map['Content-Security-Policy']).toContain('https://*.youtube-nocookie.com')
    expect(hostMatches('*.youtube-nocookie.com', 'www.youtube-nocookie.com')).toBe(true)
    expect(hostMatches('youtube-nocookie.com', 'www.youtube-nocookie.com')).toBe(false)
  })

  it('never caches API responses and hides the framework banner', async () => {
    const rules = (await nextConfig.headers?.()) ?? []
    const api = rules.find((r) => r.source === '/api/:path*')
    expect(api?.headers).toContainEqual({ key: 'Cache-Control', value: 'no-store' })
    expect(nextConfig.poweredByHeader).toBe(false)
  })
})
