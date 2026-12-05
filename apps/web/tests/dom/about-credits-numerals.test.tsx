/**
 * The about page's counts follow the reader's numeral choice (#2938).
 *
 * The page audit found `count` was `formatNumber(n, locale)` and nothing more. `formatNumber`
 * with no preference always renders Latin digits (`resolveNumberingSystem` returns 'arab' only
 * when the preference is 'arab'), so a reader who chose Arabic-Indic digits saw this page's
 * counts come out in the other system while the focus and planner cards honoured the choice.
 *
 * Rendered to a string rather than mounted: the component is presentational, so its markup is
 * the whole contract here.
 */
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { AboutCredits, type CreditsData } from '@/components/settings/AboutCredits'

const data: CreditsData = { assets: [], notices: [], noticesEntryCount: 0 }

// The page's own translator is handed in, so the test hands in one that keeps the key and the
// number it was given - which is what the count line paints.
const t = (key: string, params?: Record<string, string | number>) =>
  params === undefined ? key : `${key} ${String(params.count)}`

describe('about page numerals', () => {
  it('renders Arabic-Indic digits when the reader chose them', () => {
    const html = renderToStaticMarkup(<AboutCredits data={data} locale="ar" numerals="arab" t={t} />)
    // U+0660 ARABIC-INDIC DIGIT ZERO, which is the count of an empty asset list.
    expect(html).toContain('\u0660')
  })

  it('renders Latin digits when the preference is auto, even on an Arabic page', () => {
    const html = renderToStaticMarkup(<AboutCredits data={data} locale="ar" numerals="auto" t={t} />)
    expect(html).toContain('about.assets.count 0')
    expect(html).not.toContain('\u0660')
  })

  it('uses the settings page header, so the page has the icon and subtitle its siblings have', () => {
    const html = renderToStaticMarkup(<AboutCredits data={data} locale="en" t={t} />)
    expect(html).toContain('about.intro')
    expect(html).not.toContain('<h1 class="text-xl font-semibold">')
  })
})
