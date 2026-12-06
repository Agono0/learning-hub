/**
 * The welcome list's markup, server-rendered in both locales.
 *
 * This is the cheap half of the render proof (the screenshots in
 * `tests/visual/first-run-checklist.mjs` are the expensive half): it pins that the panel says
 * something in English and Arabic, that Arabic comes out `dir="rtl"`, that a missing catalog key
 * never leaks a raw `firstRun.…` key into the page, and that the three hidden states render nothing
 * at all rather than an empty box.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { startHerePlan } from '@learning-hub/core/first-run/start-here'
import { StartHerePanel } from '@/components/FirstRunChecklist'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'

const midFlight = startHerePlan({ decks: 1, cards: 3, reviews: 0, focusSessions: 0, courses: 0 })

const render = (plan = midFlight, locale: string | null = 'en') =>
  stripIsolates(renderToStaticMarkup(createElement(StartHerePanel, { plan, locale })))

describe('StartHerePanel', () => {
  it('renders the list with the next step marked for assistive tech', () => {
    const html = render()
    expect(html).toContain('Start here')
    expect(html).toContain('1 of 5 done')
    expect(html).toContain('Add a deck')
    expect(html).toContain('Get 10 cards in')
    expect(html).toContain('aria-current="step"')
    expect(html).toContain('href="/review"')
  })

  it('links only the steps that are left', () => {
    const html = render()
    // Four pending steps → four links; the done deck step is text, not a link.
    expect(html.match(/<a /g)?.length).toBe(4)
    const firstRow = html.slice(html.indexOf('<li'), html.indexOf('</li>'))
    expect(firstRow).not.toContain('<a ')
  })

  it('carries the real counts into the card step', () => {
    expect(render()).toContain('3 of 10 cards')
  })

  it('renders Arabic right-to-left with its own words', () => {
    const html = render(midFlight, 'ar')
    expect(html).toContain('dir="rtl"')
    expect(html).toContain('ابدأ من هنا')
    expect(html).toContain('خطوة واحدة من 5')
  })

  it('counts the way Arabic counts, not by pasting numbers into a sentence', () => {
    const ar = render(midFlight, 'ar')
    // 3 of the 10 cards the step asks for: the noun agrees with the ten, so it is the few form.
    expect(ar).toContain('3 من 10 بطاقات')
    expect(ar).toContain('10 بطاقات')

    const fresh = startHerePlan({ decks: 0, cards: 0, reviews: 0, focusSessions: 0, courses: 0 })
    expect(render(fresh, 'ar')).toContain('لم تُنجز أي خطوة من 5')
  })

  it('writes the Arabic progress in each form, and leaves no placeholder behind', () => {
    const one = startHerePlan({ decks: 1, cards: 0, reviews: 0, focusSessions: 0, courses: 0 })
    const two = startHerePlan({ decks: 1, cards: 10, reviews: 0, focusSessions: 0, courses: 0 })
    const three = startHerePlan({ decks: 1, cards: 10, reviews: 1, focusSessions: 0, courses: 0 })
    expect(render(one, 'ar')).toContain('خطوة واحدة من 5')
    expect(render(two, 'ar')).toContain('خطوتان من 5')
    expect(render(three, 'ar')).toContain('3 خطوات من 5')
    // A done step drops its body, so the many form is checked on the template itself.
    const { t } = createTranslator('ar')
    expect(stripIsolates(t('firstRun.step.cards.body', { have: 11, target: 10 }))).toContain(
      '11 من 10 بطاقات',
    )
    expect(stripIsolates(t('firstRun.step.cards.body', { have: 1, target: 10 }))).toContain(
      '1 من 10 بطاقات',
    )
    for (const plan of [one, two, three]) {
      expect(render(plan, 'ar')).not.toMatch(/\{[a-zA-Z]/)
      expect(render(plan, 'en')).not.toMatch(/\{[a-zA-Z]/)
    }
  })

  it('keeps the Arabic in MSA, matching the catalog', () => {
    // The colloquial markers the Arabic sweep listed; product copy does not use them.
    const ar = render(midFlight, 'ar')
    for (const marker of ['مش', 'اللي', 'عايز', 'كده', 'خلاص', 'مفيش', 'عشان', 'كروت', 'كورس']) {
      expect(ar, marker).not.toContain(marker)
    }
  })

  it('never leaks a raw catalog key, in either locale', () => {
    for (const locale of ['en', 'ar']) {
      expect(render(midFlight, locale)).not.toMatch(/firstRun\./)
    }
  })

  it('renders nothing when the plan is hidden, for each reason', () => {
    const hidden = [
      startHerePlan(null),
      startHerePlan(
        { decks: 1, cards: 3, reviews: 0, focusSessions: 0, courses: 0 },
        { dismissed: true },
      ),
      startHerePlan({ decks: 1, cards: 30, reviews: 5, focusSessions: 2, courses: 1 }),
    ]
    for (const plan of hidden) {
      expect(plan.show).toBe(false)
      expect(render(plan)).toBe('')
    }
  })

  it('falls back to English rather than a blank panel when no locale is stored yet', () => {
    expect(render(midFlight, null)).toContain('Start here')
  })
})
