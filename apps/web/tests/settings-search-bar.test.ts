/** Settings search on /settings (SET-002): registry index, matching, and the jump. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { buildSettingsSearchIndex } from '@learning-hub/core/i18n/settings-search'
import { searchSettings } from '@learning-hub/core'
import {
  SettingsSearchBar,
  jumpToSetting,
  scrollBehaviorFor,
  targetElement,
} from '../src/components/settings/SettingsSearchBar'

const INDEX = buildSettingsSearchIndex(SETTINGS_REGISTRY.values())
const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

/** A document stub: only the lookups the jump makes. */
function fakeDoc(ids: string[]) {
  const calls: { scroll: unknown[]; focused: string[] } = { scroll: [], focused: [] }
  const make = (id: string) => ({
    id,
    classList: { add: vi.fn(), remove: vi.fn() },
    scrollIntoView: (opts: unknown) => calls.scroll.push({ id, opts }),
    focus: () => calls.focused.push(id),
  })
  const els = new Map(ids.map((id) => [id, make(id)]))
  const doc = { getElementById: (id: string) => els.get(id) ?? null } as unknown as Document
  return { doc, calls, els }
}

describe('the index comes from the registry, not the page', () => {
  it('finds a setting by its English label', () => {
    const hits = searchSettings(INDEX, 'desired retention')
    expect(hits.length).toBeGreaterThan(0)
  })

  it('matches an Arabic query typed without diacritics', () => {
    expect(searchSettings(INDEX, 'الاشعارات').length).toBeGreaterThan(0)
  })

  it('returns nothing for a query that matches no label', () => {
    expect(searchSettings(INDEX, 'zzz-not-a-setting')).toEqual([])
  })
})

describe('the jump lands on the setting', () => {
  it('prefers the row over the section anchor', () => {
    const { doc } = fakeDoc(['study.new-cards-per-day', 'settings-study-defaults'])
    const el = targetElement(
      doc,
      { id: 'study.new-cards-per-day', section: 'study' },
      {
        study: 'settings-study-defaults',
      },
    )
    expect(el?.id).toBe('study.new-cards-per-day')
  })

  it('falls back to the page anchor when the row is not mounted', () => {
    const { doc } = fakeDoc(['settings-study-defaults'])
    const el = targetElement(
      doc,
      { id: 'study.desired-retention', section: 'study' },
      {
        study: 'settings-study-defaults',
      },
    )
    expect(el?.id).toBe('settings-study-defaults')
  })

  it('scrolls smoothly and focuses the row when motion is allowed', () => {
    const { doc, calls } = fakeDoc(['study.new-cards-per-day'])
    expect(jumpToSetting(doc, { id: 'study.new-cards-per-day', section: 'study' }, false)).toBe(
      true,
    )
    expect(calls.scroll[0]).toEqual({
      id: 'study.new-cards-per-day',
      opts: { behavior: 'smooth', block: 'center' },
    })
    expect(calls.focused).toEqual(['study.new-cards-per-day'])
  })

  it('jumps instantly and adds no highlight animation under reduced motion', () => {
    const { doc, calls, els } = fakeDoc(['study.new-cards-per-day'])
    expect(jumpToSetting(doc, { id: 'study.new-cards-per-day', section: 'study' }, true)).toBe(true)
    expect(calls.scroll[0]).toEqual({
      id: 'study.new-cards-per-day',
      opts: { behavior: 'auto', block: 'center' },
    })
    expect(els.get('study.new-cards-per-day')!.classList.add).not.toHaveBeenCalled()
  })

  it('reports a target that is nowhere on the page instead of doing nothing', () => {
    const { doc } = fakeDoc([])
    expect(jumpToSetting(doc, { id: 'gone', section: 'study' }, false)).toBe(false)
  })

  it('names the two behaviors', () => {
    expect(scrollBehaviorFor(true)).toBe('auto')
    expect(scrollBehaviorFor(false)).toBe('smooth')
  })
})

describe('the bar renders', () => {
  it('renders an accessible combobox with its own label and placeholder', () => {
    const out = html(React.createElement(SettingsSearchBar, {}))
    expect(out).toContain('role="combobox"')
    expect(out).toContain('aria-label="Find a setting"')
    expect(out).toContain('placeholder="Find a setting by name"')
    expect(out).toContain('aria-controls="settings-search-list"')
  })
})
