/**
 * Twenty-one screens that had no entry point at all.
 *
 * The audit band #3101-#3125 found screens that render but cannot be reached: no nav entry and no
 * in-app link anywhere in `apps/web`. Each of these routes was confirmed unreachable by a second
 * read at `5fb753b2` (see the issue comments), and two of the band (#3112 `/settings/devices`,
 * #3120 `/tags`) were already given entry points by #3599 and are not repeated here.
 *
 * The fix is one nav entry per route in the single navigation model, so every navigation surface
 * (desktop sidebar, tablet rail, phone tab bar and "More" sheet) renders it. This test holds the
 * entries in place and holds the translation seam with them: a later restyle that drops an entry,
 * or an entry that ships with an English label in the Arabic nav, fails here rather than leaving a
 * screen nobody can reach.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core'
import { ALL_NAV_ITEMS, navSlug } from '../src/components/nav'

/** The band's routes that still had no entry point when the nav entries were added. */
const ROUTES = [
  '/verify', // #3125
  '/triage', // #3124
  '/review-ahead', // #3105
  '/practice-studio', // #3104
  '/diagnostics/quality', // #3101
  '/diagnostics/reliability', // #3102
  '/nearby', // #3103
  '/settings/account', // #3108
  '/settings/browser', // #3109
  '/settings/compliance', // #3110
  '/settings/deletions', // #3111
  '/settings/direction', // #3113
  '/settings/platform-failures', // #3114
  '/settings/policy', // #3115
  '/settings/security', // #3116
  '/settings/shortcuts', // #3117
  '/settings/updates', // #3118
  '/settings/windows', // #3119
  '/terms', // #3121
  '/themes/collections', // #3122
  '/themes/harness', // #3123
] as const

const en = createTranslator('en')
const ar = createTranslator('ar')

describe('entry points for the audit band 3101-3125', () => {
  it('gives each route exactly one nav entry', () => {
    const missing: string[] = []
    const duplicated: string[] = []
    for (const href of ROUTES) {
      const matches = ALL_NAV_ITEMS.filter((item) => item.href === href)
      if (matches.length === 0) missing.push(href)
      if (matches.length > 1) duplicated.push(href)
    }
    expect(missing).toEqual([])
    expect(duplicated).toEqual([])
  })

  it('translates every entry in both locales', () => {
    const missing: string[] = []
    for (const href of ROUTES) {
      const key = `shell.nav.${navSlug(href)}`
      if (!en.has(key) || !ar.has(key)) missing.push(key)
    }
    expect(missing).toEqual([])
  })

  it('does not show an English label in the Arabic nav for any of them', () => {
    const untranslated: string[] = []
    for (const href of ROUTES) {
      const item = ALL_NAV_ITEMS.find((entry) => entry.href === href)
      if (!item) continue
      const arabic = ar.t(`shell.nav.${navSlug(href)}`)
      if (arabic === item.label) untranslated.push(href)
    }
    expect(untranslated).toEqual([])
  })
})
