import { describe, expect, it } from 'vitest'
import {
  MANIFEST_SHORTCUTS,
  checkManifest,
  themeContrast,
  withAccessibleInstall,
  type WebAppManifest,
} from '../src/platform/manifest'
import { contrastRatio } from '../src/platform/offline-page'

const shipped: WebAppManifest = {
  name: 'Learning HUB',
  short_name: 'Learning HUB',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  background_color: '#0a0a0b',
  theme_color: '#4f46e5',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
  ],
}

describe('web app manifest', () => {
  it('flags the members the shipped manifest is missing', () => {
    const codes = checkManifest(shipped).map((f) => f.code)
    expect(codes).toContain('manifest_missing:lang')
    expect(codes).toContain('manifest_missing:dir')
    expect(codes).toContain('manifest_shortcuts_count')
  })

  it('passes once language, direction and shortcuts are added', () => {
    expect(checkManifest(withAccessibleInstall(shipped))).toEqual([])
  })

  it('keeps the existing standalone setup and icons', () => {
    const next = withAccessibleInstall(shipped)
    expect(next.display).toBe('standalone')
    expect(next.icons).toEqual(shipped.icons)
    expect(next.lang).toBe('en')
    expect(next.dir).toBe('ltr')
  })

  it('offers two shortcuts, both inside the app scope', () => {
    const next = withAccessibleInstall(shipped)
    expect(next.shortcuts).toHaveLength(2)
    expect(next.shortcuts?.map((s) => s.url)).toEqual(MANIFEST_SHORTCUTS.map((s) => s.url))
    expect(next.shortcuts?.every((s) => s.url.startsWith(next.scope))).toBe(true)
  })

  it('flags a shortcut that leaves the scope', () => {
    const next = withAccessibleInstall({
      ...shipped,
      shortcuts: [
        { name: 'New capture', url: '/capture/new' },
        { name: 'Store', url: 'https://example.com/app' },
      ],
    })
    expect(checkManifest(next).map((f) => f.code)).toContain('manifest_shortcut_scope:Store')
  })

  it('flags a manifest without a maskable icon or with a store link', () => {
    const next = withAccessibleInstall({
      ...shipped,
      icons: [{ src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }],
      related_applications: [{ platform: 'play', id: 'com.example' }],
    })
    const codes = checkManifest(next).map((f) => f.code)
    expect(codes).toContain('manifest_icon_missing:192x192')
    expect(codes).toContain('manifest_icon_not_maskable')
    expect(codes).toContain('manifest_related_applications')
  })

  it('reports the theme colour contrast for both system themes', () => {
    const { light, dark } = themeContrast('#4f46e5', '#ffffff', '#0a0a0b', contrastRatio)
    expect(light).toBeGreaterThan(1)
    expect(dark).toBeGreaterThan(1)
    expect(light).toBeCloseTo(contrastRatio('#ffffff', '#4f46e5'), 5)
  })
})
