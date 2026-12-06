/**
 * The trash screen is reachable (#3848).
 *
 * `apps/web/app/pages/trash/page.tsx` rendered a real screen with no entry in `nav.ts`, so the only
 * way to it was to know the URL. The nav model is the single list every surface renders from, so one
 * entry puts it in the sidebar, the tablet rail and the phone "More" sheet at once.
 */
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import { NAV } from '../src/components/nav'

const items = NAV.flatMap((group) => group.items)
const en = createTranslator('en').t

describe('the nav model', () => {
  it('offers the page trash screen', () => {
    const entry = items.find((item) => item.href === '/pages/trash')
    expect(entry, 'no nav entry points at /pages/trash').toBeTruthy()
    expect(entry?.label).toBe(en('s6d.bulk.trash'))
  })

  it('keeps the entry in one place', () => {
    expect(items.filter((item) => item.href === '/pages/trash')).toHaveLength(1)
  })
})
