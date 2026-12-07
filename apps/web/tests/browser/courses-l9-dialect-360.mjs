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
 * Three things beside the register are pinned here, because the rest of the lane will bake them in:
 * a stored language code is shown as the language's name, content text carries its own direction,
 * and every number on the panel goes through the one number formatter, so the numerals preference
 * moves all of them together.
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

const ASCII_DIGITS = /[0-9]/
const ARABIC_DIGITS = /[\u0660-\u0669]/

const STEPS = [
  { name: 'courses l9 arabic 360', width: 360, query: 'locale=ar', numerals: 'latn' },
  { name: 'courses l9 arabic 390', width: 390, query: 'locale=ar', numerals: 'latn' },
  {
    name: 'courses l9 arabic 360 arabic-indic numerals',
    width: 360,
    query: 'locale=ar&numerals=arab',
    numerals: 'arab',
  },
]

export default {
  entry: 'apps/web/tests/browser/entries/courses-l9-sample.tsx',
  css: ['.artifacts/app.css'],
  viewport: { width: 360, height: 900 },
  steps: STEPS.map((step) => ({
    name: step.name,
    run: async ({ page, check, outDir }) => {
      await page.setViewportSize({ width: step.width, height: 900 })
      await page.goto(`${page.url().split('?')[0]}?${step.query}`, { waitUntil: 'load' })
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
        const paragraphs = Array.from(document.querySelectorAll('p'))
        const description = paragraphs.find((p) =>
          (p.textContent ?? '').startsWith('What you can see'),
        )
        return {
          lang: document.documentElement.lang,
          dir: document.documentElement.dir,
          computed: getComputedStyle(document.body).direction,
          catalog: window.__frameCatalog,
          text,
          rawKeys: (text.match(/l9\.[a-zA-Z]+\.[a-zA-Z.]+/g) || []).slice(0, 8),
          descriptionDir: description?.getAttribute('dir') ?? null,
          descriptionText: description?.textContent ?? null,
          titleDir: document.querySelector('h1')?.getAttribute('dir') ?? null,
        }
      })
      console.log(`[l9 ${step.width} ${step.numerals}] lang=${state.lang} dir=${state.dir}`)
      console.log(`[l9 ${step.width} ${step.numerals}] catalog=${JSON.stringify(state.catalog)}`)
      console.log(`[l9 ${step.width} ${step.numerals}] text=${JSON.stringify(state.text)}`)

      check(state.lang === 'ar', `html lang is ${state.lang}, not ar`)
      check(state.dir === 'rtl', `html dir is ${state.dir}, not rtl`)
      check(state.computed === 'rtl', `body direction is ${state.computed}, not rtl`)
      check(state.catalog.catalog === 'ready', `catalog state is ${state.catalog.catalog}`)
      check(state.catalog.locale === 'ar', `catalog locale is ${state.catalog.locale}`)
      check(state.rawKeys.length === 0, `raw keys on screen: ${state.rawKeys.join(', ')}`)
      for (const sentence of CONVERTED) {
        check(state.text.includes(sentence), `converted sentence missing: ${sentence}`)
      }

      // A stored code is a data value: the reader gets the language's name, in Arabic.
      check(
        state.text.includes('العربية'),
        'the language chip does not name the language in Arabic',
      )
      check(!/·\s*AR\s*·/.test(state.text), 'the language chip still prints the raw code AR')

      // Content text carries its own direction, so English course text keeps its own full stop.
      check(state.titleDir === 'auto', `the course title has dir=${state.titleDir}, not auto`)
      check(
        state.descriptionDir === 'auto',
        `the description has dir=${state.descriptionDir}, not auto`,
      )
      check(
        (state.descriptionText ?? '').trim().endsWith('.'),
        `the description does not end with its own full stop: ${JSON.stringify(state.descriptionText)}`,
      )

      // One number formatter: the preference moves every number on the panel together.
      if (step.numerals === 'arab') {
        const ascii = state.text.match(/[0-9]+/g) ?? []
        check(
          ascii.length === 0,
          `Latin digits survived the arabic-indic preference: ${ascii.join(', ')}`,
        )
        check(ARABIC_DIGITS.test(state.text), 'no Arabic-Indic digits on the panel')
      } else {
        const arabic = state.text.match(/[\u0660-\u0669]+/g) ?? []
        check(
          arabic.length === 0,
          `Arabic-Indic digits appeared with the default numerals: ${arabic.join(', ')}`,
        )
        check(ASCII_DIGITS.test(state.text), 'no digits at all on the panel')
      }

      await page.screenshot({ path: `${outDir}/ar-${step.width}-${step.numerals}.png` })
    },
  })),
}
