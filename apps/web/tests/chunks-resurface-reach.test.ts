import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { ALL_NAV_ITEMS, NAV, navItemLabel } from '../src/components/nav'
import { routeTitleKey } from '../src/lib/route-titles'

const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'app')

/**
 * /chunks and /resurface had screens and no way in: nothing in the app linked to either.
 * These pin the way in. The route has to be an entry in the one navigation model (which the
 * sidebar, the tablet rail and the phone "More" sheet all render from), in the Learn group
 * with Reading, and it has to read as a name in both languages rather than as a path.
 */
describe('the chunks and resurface screens are reachable from the navigation', () => {
  const learn = NAV.find((g) => g.group === 'Learn')!

  for (const [href, key, en, ar] of [
    ['/chunks', 'shell.nav.chunks', 'Chunks', 'مقاطع القراءة'],
    ['/resurface', 'shell.nav.resurface', 'Resurface', 'إعادة الإظهار'],
  ] as const) {
    it(`${href} is a page, a Learn entry, and has a title in both languages`, () => {
      expect(existsSync(join(APP_DIR, href.slice(1), 'page.tsx'))).toBe(true)

      const entry = ALL_NAV_ITEMS.filter((i) => i.href === href)
      expect(entry).toHaveLength(1)
      expect(learn.items.some((i) => i.href === href)).toBe(true)

      expect(routeTitleKey(href)).toBe(key)
      expect(navItemLabel(entry[0]!, createTranslator('en').t)).toBe(en)
      // Arabic has its own word, not the English fallback.
      expect(navItemLabel(entry[0]!, createTranslator('ar').t)).toBe(ar)
    })
  }

  it('sits beside Reading, so the reader and its queue are found where reading is', () => {
    const hrefs = learn.items.map((i) => i.href)
    const reading = hrefs.indexOf('/reading')
    const chunks = hrefs.indexOf('/chunks')
    const resurface = hrefs.indexOf('/resurface')
    // Beside, not immediately after: an index assertion broke twice when a real screen was given
    // its entry point (#4077 added /bookmarks between them). What the screen needs is to be in the
    // same group, after Reading, with the queue behind the chunks.
    expect(reading).toBeGreaterThanOrEqual(0)
    expect(chunks).toBeGreaterThan(reading)
    expect(resurface).toBeGreaterThan(chunks)
    expect(chunks - reading).toBeLessThanOrEqual(3)
    expect(resurface - chunks).toBeLessThanOrEqual(3)
  })
})
