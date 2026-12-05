/**
 * The notice the settings page shows on a host that cannot place a home-screen widget. Android is
 * the only host with an editor; every other host gets one notice in plain words, in both locales,
 * and no editor. These tests pin that split and the copy the notice is built from.
 */
import { describe, expect, it } from 'vitest'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/wgt-home-widgets.ar'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/wgt-home-widgets'
import { widgetSupportNotice } from '../src/platform/widget-support'
import type { HomeWidgetPlatform } from '../src/platform/widgets'

const ARABIC = /[؀-ۿ]/
const TECHNICAL = /MSIX|NSIS|Xcode|Windows App SDK|\bMac\b|AppWidgetProvider|RemoteViews/

describe('widgetSupportNotice', () => {
  it('gives Android no notice, so the editor is the only thing it sees', () => {
    expect(widgetSupportNotice('android')).toBeNull()
  })

  it.each<HomeWidgetPlatform>(['ios', 'windows', 'web'])(
    'gives %s a notice and never an editor',
    (platform) => {
      const notice = widgetSupportNotice(platform)
      expect(notice).not.toBeNull()
      expect(notice?.platform).toBe(platform)
    },
  )

  it('names a different reason for each host', () => {
    const bodies = (['ios', 'windows', 'web'] as const).map((p) => widgetSupportNotice(p)?.bodyKey)
    expect(new Set(bodies).size).toBe(3)
  })

  it('always points the member to the Android app as what works', () => {
    for (const platform of ['ios', 'windows', 'web'] as const) {
      const notice = widgetSupportNotice(platform)
      expect(notice?.nextKey).toBe('widgets.unsupported.next')
      expect(notice?.worksKey).toBe('widgets.unsupported.works')
    }
  })
})

describe('widget support copy', () => {
  const keys = [
    'widgets.unsupported.title',
    'widgets.unsupported.windows',
    'widgets.unsupported.ios',
    'widgets.unsupported.web',
    'widgets.unsupported.next',
    'widgets.unsupported.works',
  ] as const

  it.each(keys)('has %s in English and Arabic, and no empty text', (key) => {
    expect(en[key]?.trim().length ?? 0).toBeGreaterThan(0)
    expect(ar[key]?.trim().length ?? 0).toBeGreaterThan(0)
  })

  it('writes the English copy in English and the Arabic copy in Arabic', () => {
    for (const key of keys) {
      expect(ARABIC.test(en[key] ?? ''), `${key} English has Arabic letters`).toBe(false)
      expect(ARABIC.test(ar[key] ?? ''), `${key} Arabic has no Arabic letters`).toBe(true)
    }
  })

  it('keeps build and packaging terms out of the member-facing copy', () => {
    for (const key of keys) {
      expect(TECHNICAL.test(en[key] ?? ''), `${key} English`).toBe(false)
      expect(TECHNICAL.test(ar[key] ?? ''), `${key} Arabic`).toBe(false)
    }
  })

  it('states plainly what does not work on each host', () => {
    expect(en['widgets.unsupported.ios']).toMatch(/not in this version/)
    expect(en['widgets.unsupported.windows']).toMatch(/not available on Windows yet/)
    expect(en['widgets.unsupported.web']).toMatch(/only work in the Learning HUB Android app/)
  })
})
