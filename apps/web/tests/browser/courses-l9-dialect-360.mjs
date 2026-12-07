/**
 * The l9 courses surface in Egyptian Arabic at 360 and 390, for scripts/browser-render.mjs.
 *
 * Run: node scripts/browser-render.mjs apps/web/tests/browser/courses-l9-dialect-360.mjs
 *
 * The lane's Arabic is being converted group by group, so this frame answers one question: does the
 * surface read the lane's own Arabic, in the register it now uses, with nothing falling back to a
 * key or to English? It asserts the catalog is ready and the locale actually applied before it
 * shoots, because a frame labelled Arabic that reads English proves nothing.
 *
 * The sentences below are the converted ones from `l9.shared` and `l9.raid`. If one of them stops
 * appearing, either the conversion was reverted or the key was renamed, and both are worth a red.
 */
const CONVERTED = [
  // l9.shared
  'ابدأ الدورة دي',
  'اللي في الدورة',
  // the plural block: the zero branch, Egyptian
  'مفيش دروس',
  // l9.raid
  'انضم للغارة',
  'فاضل',
]

const WIDTHS = [360, 390]

export default {
  entry: 'apps/web/tests/browser/entries/courses-l9-sample.tsx',
  css: ['.artifacts/app.css'],
  viewport: { width: 360, height: 900 },
  steps: WIDTHS.map((width) => ({
    name: `courses l9 arabic ${width}`,
    run: async ({ page, check, outDir }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`${page.url().split('?')[0]}?locale=ar`, { waitUntil: 'load' })
      await page.waitForFunction(
        () => {
          const f = window.__frameCatalog
          return Boolean(f) && f.catalog !== 'pending'
        },
        null,
        { timeout: 15_000 },
      )
      const state = await page.evaluate(() => {
        const text = document.body.innerText
        return {
          lang: document.documentElement.lang,
          dir: document.documentElement.dir,
          computed: getComputedStyle(document.body).direction,
          catalog: window.__frameCatalog,
          text,
          rawKeys: (text.match(/l9\.[a-zA-Z]+\.[a-zA-Z.]+/g) || []).slice(0, 8),
        }
      })
      console.log(`[l9 ${width}] lang=${state.lang} dir=${state.dir} computed=${state.computed}`)
      console.log(`[l9 ${width}] catalog=${JSON.stringify(state.catalog)}`)
      console.log(`[l9 ${width}] text=${JSON.stringify(state.text)}`)

      check(state.lang === 'ar', `html lang is ${state.lang}, not ar`)
      check(state.dir === 'rtl', `html dir is ${state.dir}, not rtl`)
      check(state.computed === 'rtl', `body direction is ${state.computed}, not rtl`)
      check(state.catalog.catalog === 'ready', `catalog state is ${state.catalog.catalog}`)
      check(state.catalog.locale === 'ar', `catalog locale is ${state.catalog.locale}`)
      check(state.rawKeys.length === 0, `raw keys on screen: ${state.rawKeys.join(', ')}`)
      for (const sentence of CONVERTED) {
        check(
          state.text.includes(sentence),
          `converted sentence missing from the surface: ${sentence}`,
        )
      }
      // The English that would mean the lane's chunk never loaded.
      check(
        !/Start this course|Join the raid|What is in the course/i.test(state.text),
        'English reached the Arabic surface',
      )

      await page.screenshot({ path: `${outDir}/ar-${width}.png` })
    },
  })),
}
