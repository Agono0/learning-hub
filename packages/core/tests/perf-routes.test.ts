/**
 * Route classification (spec 16.40, SPD-003). Two properties matter more than any single example:
 * a prefix matches on a path boundary (`/review` is not `/reviewers`), and every prefix in the table
 * classifies to the class that owns it — a table where a prefix classifies to a different class would
 * budget a route at a number nobody chose.
 */
import { describe, expect, it } from 'vitest'
import { BUDGET_TABLE, budgetFor } from '../src/perf/budgets'
import { classifyRoute, isApiPath, normalizeRoute } from '../src/perf/routes'

describe('normalizeRoute', () => {
  it('drops the query, the hash and a trailing slash', () => {
    expect(normalizeRoute('/review?x=1')).toBe('/review')
    expect(normalizeRoute('/review/#top')).toBe('/review')
    expect(normalizeRoute('/review/')).toBe('/review')
    expect(normalizeRoute('review')).toBe('/review')
  })

  it('keeps the root as one slash', () => {
    expect(normalizeRoute('/')).toBe('/')
    expect(normalizeRoute('')).toBe('/')
  })
})

describe('classifyRoute', () => {
  it('classifies a study route and its children', () => {
    expect(classifyRoute('/review').surface).toBe('study')
    expect(classifyRoute('/review/session').surface).toBe('study')
    expect(classifyRoute('/decks/12').surface).toBe('study')
  })

  it('does not match a prefix in the middle of a segment', () => {
    // The bug a naive startsWith ships: /reviewers is not /review.
    expect(classifyRoute('/reviewers').surface).toBe(BUDGET_TABLE.defaultClass)
    expect(classifyRoute('/reviewers').isDefault).toBe(true)
    expect(classifyRoute('/settingsomething').surface).toBe(BUDGET_TABLE.defaultClass)
  })

  it('takes the longest matching prefix when two could match', () => {
    // /shared is a reader surface; /shared/join is the join page a recipient lands on from a link.
    expect(classifyRoute('/shared').surface).toBe('reader')
    expect(classifyRoute('/shared/join').surface).toBe('auth')
    expect(classifyRoute('/shared/join').matchedPrefix).toBe('/shared/join')
  })

  it('falls back to the default class with a reason a screen can show', () => {
    const result = classifyRoute('/some-new-page')
    expect(result.isDefault).toBe(true)
    expect(result.matchedPrefix).toBeNull()
    expect(result.budget.initialJsKb).toBe(budgetFor(BUDGET_TABLE.defaultClass).initialJsKb)
  })

  it('classifies every prefix in the table to the class that owns it', () => {
    for (const entry of BUDGET_TABLE.classes) {
      for (const prefix of entry.prefixes) {
        const result = classifyRoute(prefix)
        expect(result.surface, `${prefix} should be ${entry.id}`).toBe(entry.id)
        expect(result.matchedPrefix).toBe(prefix)
      }
    }
  })

  it('classifies a prefix with a trailing slash the same as without', () => {
    for (const entry of BUDGET_TABLE.classes) {
      for (const prefix of entry.prefixes.slice(0, 5)) {
        expect(classifyRoute(`${prefix}/`).surface).toBe(entry.id)
      }
    }
  })
})

describe('isApiPath', () => {
  it('knows a route handler is not a page', () => {
    expect(isApiPath('/api/perf/budgets')).toBe(true)
    expect(isApiPath('/api')).toBe(true)
    expect(isApiPath('/apiary')).toBe(false)
    expect(isApiPath('/review')).toBe(false)
  })
})
