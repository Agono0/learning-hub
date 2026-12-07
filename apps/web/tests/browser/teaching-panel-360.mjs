/**
 * Render proof for the course teaching panel: the save still works, and what it sends no longer
 * carries the adaptation's presentation half.
 *
 * The change is in the request, so the request is the evidence: each step asserts the POST body has
 * no `presentation` key, still names the action and the values typed, and that the panel then lists
 * the resolved values it answered with. A frame alone would pass on a build that still sent it.
 *
 * Run: node scripts/app-css.mjs
 *      node scripts/browser-render.mjs apps/web/tests/browser/teaching-panel-360.mjs
 */
const WIDTHS = [360, 390]

const WORDS = {
  en: {
    title: 'How this course teaches',
    resolved: 'What your next session will do',
    sessionLimit: 'Cards per session',
    save: /^Save$/,
    saved: /^Saved$/,
    applyProfile: /apply this to my sessions/i,
  },
  ar: {
    title: 'كيف يعلّم هذا المساق',
    resolved: 'ما ستفعله جلستك القادمة',
    sessionLimit: 'بطاقات في الجلسة',
    save: /^حفظ$/,
    saved: /^تم الحفظ$/,
    applyProfile: /تطبيق هذا على جلساتي/,
  },
}

export default {
  entry: 'apps/web/tests/browser/entries/teaching-panel.tsx',
  css: ['.artifacts/app.css'],
  external: ['better-sqlite3'],
  viewport: { width: 360, height: 900 },
  steps: ['ar', 'en'].flatMap((locale) =>
    WIDTHS.map((width) => ({
      name: `teaching panel, save and resolved values, ${locale} ${width}`,
      run: async ({ page, check, outDir }) => {
        const words = WORDS[locale]
        const origin = new URL(page.url()).origin
        await page.setViewportSize({ width, height: 900 })
        await page.goto(`${origin}/?locale=${locale}`)

        const catalog = await page.waitForFunction(
          () => {
            const state = window.__frameCatalog?.catalog
            return state === 'pending' ? false : state
          },
          undefined,
          { timeout: 15000 },
        )
        check(
          (await catalog.jsonValue()) === 'ready',
          `the ${locale} catalog chunk did not load, so the frame is not the app's state`,
        )

        await page.getByText(words.title, { exact: false }).first().waitFor({ timeout: 15000 })
        await page.waitForTimeout(300)

        check(
          (await page.getByText(words.title, { exact: false }).count()) >= 1,
          `the ${locale} title is not on the panel`,
        )
        check(
          (await page.getByText(words.resolved, { exact: false }).count()) >= 1,
          'the resolved-values section is missing',
        )
        check(
          (await page.getByText(words.sessionLimit, { exact: false }).count()) >= 1,
          'the session-limit field is missing',
        )

        const before = await page.evaluate(() => ({
          lang: document.documentElement.lang,
          dir: document.documentElement.dir,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          text: document.body.innerText.slice(0, 600),
        }))
        check(before.lang === locale, `the document language is ${before.lang}`)
        check(before.dir === (locale === 'ar' ? 'rtl' : 'ltr'), `the document dir is ${before.dir}`)
        check(before.overflow <= 1, `the panel scrolls ${before.overflow}px sideways at ${width}`)
        if (locale === 'ar') {
          check(
            /[\u0600-\u06FF]/.test(before.text),
            'the Arabic panel has no Arabic on it, so the frame is not the Arabic screen',
          )
        }

        await page.locator('input[type="number"]').first().fill('30')
        await page.getByRole('button', { name: words.save }).first().click()
        await page.getByText(words.saved, { exact: false }).first().waitFor({ timeout: 10000 })

        const bodies = await page.evaluate(() => window.__teachingBodies ?? [])
        const save = bodies[0] ?? {}
        console.log(
          `[teach] ${locale} ${width}: save keys ${JSON.stringify(Object.keys(save))} ` +
            `teaching=${JSON.stringify(save.teaching)}`,
        )
        check(save.action === 'adaptation', `the save sent action ${JSON.stringify(save.action)}`)
        check(
          !('presentation' in save),
          `the save still carries a presentation half: ${JSON.stringify(save.presentation)}`,
        )
        check(
          save.teaching?.sessionLimit === 30,
          `the save sent sessionLimit ${JSON.stringify(save.teaching?.sessionLimit)}`,
        )

        const afterSave = await page.evaluate(() => document.body.innerText)
        check(afterSave.includes(words.resolved), 'the resolved values are gone after the save')
        check(/30/.test(afterSave), 'the saved session limit is not listed after the save')
        await page.screenshot({ path: `${outDir}/saved-${locale}-${width}.png`, fullPage: true })

        await page.getByRole('button', { name: words.applyProfile }).first().click()
        await page.waitForTimeout(500)
        const afterProfile = await page.evaluate(() => window.__teachingBodies ?? [])
        const profile = afterProfile[1] ?? {}
        console.log(`[teach] ${locale} ${width}: profile body ${JSON.stringify(profile)}`)
        check(afterProfile.length >= 2, 'applying a profile sent no request')
        check(
          !('presentation' in profile),
          `applying a profile still carries a presentation half: ${JSON.stringify(profile.presentation)}`,
        )
        check(profile.profile === 'attention-and-initiation', `applying a profile sent ${JSON.stringify(profile.profile)}`)
      },
    })),
  ),
}
