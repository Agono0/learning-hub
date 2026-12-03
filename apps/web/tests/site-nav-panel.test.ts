/** The site menu editor: helpers and server render of one row and of the empty panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  NavItemRow,
  SiteNavPanel,
  navErrorKey,
  navPayload,
  toDraft,
} from '../src/components/sites/SiteNavPanel'
import type { SiteView } from '../src/lib/sites-api'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const tr = createTranslator('en')
const t = tr.t

const row = {
  id: 'nav_1',
  parentId: null,
  kind: 'page' as const,
  target: 'about',
  label: 'About',
  position: 0,
}

describe('navErrorKey', () => {
  it('names each refusal the menu save can return', () => {
    expect(navErrorKey('nav_depth')).toBe('l7.nav.error.nav_depth')
    expect(navErrorKey('nav_cycle')).toBe('l7.nav.error.nav_cycle')
    expect(navErrorKey('invalid')).toBe('l7.nav.error.invalid')
  })

  it('falls back to the plain refusal for an unknown or missing code', () => {
    expect(navErrorKey('rate_limited')).toBe('l7.nav.error.invalid')
    expect(navErrorKey(undefined)).toBe('l7.nav.error.invalid')
  })
})

describe('toDraft and navPayload', () => {
  it('drops the language and keeps the stored id', () => {
    expect(toDraft({ ...row, language: 'ar' })).toEqual(row)
  })

  it('renumbers positions and blanks the id of a row added in the editor', () => {
    const items = [
      { ...row, id: 'new_0_1700', position: 5 },
      { ...row, id: 'nav_2', position: 9 },
    ]
    expect(navPayload(items)).toEqual([
      { ...row, id: '', position: 0 },
      { ...row, id: 'nav_2', position: 1 },
    ])
  })
})

describe('NavItemRow', () => {
  it('shows the label and the target of a page', () => {
    const out = html(
      React.createElement(NavItemRow, {
        t,
        item: row,
        index: 0,
        hidden: false,
        onPatch: () => {},
        onMove: () => {},
        onRemove: () => {},
      }),
    )
    expect(out).toContain('About')
    expect(out).toContain('about')
    expect(out).toContain(tr.t('l7.nav.up'))
    expect(out).toContain(tr.t('l7.nav.remove'))
    expect(out).not.toContain(tr.t('l7.nav.hidden'))
  })

  it('flags a row whose page is not published and hides the target of a group', () => {
    const out = html(
      React.createElement(NavItemRow, {
        t,
        item: { ...row, kind: 'group', target: null },
        index: 1,
        hidden: true,
        onPatch: () => {},
        onMove: () => {},
        onRemove: () => {},
      }),
    )
    expect(out).toContain(tr.t('l7.nav.hidden'))
    expect(out).not.toContain(tr.t('l7.nav.target'))
  })
})

describe('SiteNavPanel', () => {
  it('draws the four sections and the empty hints before anything loads', () => {
    const site = { id: 's1', indexable: false } as SiteView
    const out = html(React.createElement(SiteNavPanel, { t, site }))
    expect(out).toContain(tr.t('l7.nav.title'))
    expect(out).toContain(tr.t('l7.nav.empty'))
    expect(out).toContain(tr.t('l7.redirects.title'))
    expect(out).toContain(tr.t('l7.redirects.empty'))
    expect(out).toContain(tr.t('l7.notfound.hint'))
    expect(out).toContain(tr.t('l7.robots.off'))
  })
})
