import { describe, expect, it } from 'vitest'
import {
  ALL_NAV_ITEMS,
  DEFAULT_COLLAPSED_GROUPS,
  NAV,
  PRIMARY_NAV_ITEMS,
  activeNavGroup,
  expandActiveGroup,
  isActive,
} from '../src/components/nav'
import { normalizeThemePreference } from '../src/components/ThemeSync'

describe('navigation model & theme helpers', () => {
  it('preserves all routes across the 4 canonical scaffolder groups', () => {
    // IA split (docs/ux-audit.md P1-2): the science studios live in their own
    // collapsed group so the Learn list stays scannable.
    expect(NAV.map((g) => g.group)).toEqual([
      'Learn',
      'Practice studios',
      'Explore',
      'Discipline',
      'Create & Analyze',
    ])
    // Self-consistency instead of a magic count: every new page PR has to
    // remember to bump the old hardcoded number (it drifted twice), so assert
    // the invariants that actually matter — uniqueness, icons, primary
    // budget — and pin the historical routes below.
    const hrefs = ALL_NAV_ITEMS.map((i) => i.href)
    expect(new Set(hrefs).size).toBe(hrefs.length)
    for (const item of ALL_NAV_ITEMS) {
      expect(item.href.startsWith('/')).toBe(true)
      expect(item.icon).toBeDefined() // lucide forwardRef components are objects
      expect(item.label.length).toBeGreaterThan(0)
    }
    expect(hrefs.length).toBeGreaterThanOrEqual(48)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/permissions')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/notifications')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/workload')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/generation')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/dual-coding')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/search')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/audio-commute')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/sleep-tmr')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/metacognition')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/self-explanation')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/interleaving')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/pretest')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/analogy')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/flexibility')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/equilibrium')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/interactivity')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/deliberate')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/skills')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/successive-relearning')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/apprenticeship')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/curiosity')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/srl')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/dual-process')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/representations')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/epistemic')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/causal')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/threshold')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/conceptual-change')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/spatial')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/zpd')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/productive-failure')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/peer-instruction')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/inquiry')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/reciprocal-teaching')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/argumentation')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/anchored')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/contrasting')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/collaborative')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/system-dynamics')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/model-inquiry')).toBe(true)
    expect(ALL_NAV_ITEMS.some((i) => i.href === '/prototype-exemplar')).toBe(true)
    expect(PRIMARY_NAV_ITEMS.map((i) => i.href)).toEqual(['/', '/review', '/courses', '/focus'])
    expect(DEFAULT_COLLAPSED_GROUPS).toEqual([
      'Practice studios',
      'Explore',
      'Discipline',
      'Create & Analyze',
    ])
  })

  it('matches active routes with trailing-slash tolerance', () => {
    expect(isActive('/', '/')).toBe(true)
    expect(isActive('/courses/sql-essentials/', '/courses')).toBe(true)
    expect(isActive('/courses', '/')).toBe(false)
  })

  it('normalizes theme preferences safely to dark, light, or system', () => {
    expect(normalizeThemePreference('light')).toBe('light')
    expect(normalizeThemePreference('system')).toBe('system')
    expect(normalizeThemePreference('dark')).toBe('dark')
    expect(normalizeThemePreference('unknown')).toBe('dark')
    expect(normalizeThemePreference(null)).toBe('dark')
  })
})

describe('a route a person can actually reach', () => {
  it('carries the members screen, the roles screen, the admin console and the settings admin', () => {
    // MXP-001 and 15.09: /workspace-members and /settings/admin had no nav entry and no link
    // anywhere, so the screens existed and nobody could get to them.
    for (const href of [
      '/workspace-members',
      '/workspace-roles',
      '/workspace-admin',
      '/settings/admin',
    ])
      expect(ALL_NAV_ITEMS.some((item) => item.href === href)).toBe(true)
  })

  it('expands the collapsed group that holds the active route, and only that one', () => {
    const collapsed = [...DEFAULT_COLLAPSED_GROUPS]
    expect(collapsed).toContain('Create & Analyze')
    const after = expandActiveGroup(collapsed, '/workspace-admin')
    expect(after).not.toContain('Create & Analyze')
    expect(after).toHaveLength(collapsed.length - 1)
    // A route in a group that is open by default leaves the state alone.
    expect(expandActiveGroup(collapsed, '/')).toEqual(collapsed)
    // And a collapsed group that holds the route does come open.
    expect(expandActiveGroup(collapsed, '/inbox')).not.toContain('Explore')
  })

  it('names the group that holds a route, and answers nothing for an unknown path', () => {
    expect(activeNavGroup('/settings/admin')?.group).toBe('Create & Analyze')
    expect(activeNavGroup('/nope')).toBeUndefined()
  })
})
