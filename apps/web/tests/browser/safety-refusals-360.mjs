/**
 * Render proof for /backup/safety: each of the four refusal sentences, in Arabic and English, at
 * 360, with the app's real compiled stylesheet.
 *
 * What it proves: which sentence the screen paints for a code (not the API's English), that it is in
 * the reader's language, and that it fits a phone without wrapping into a wall or pushing the copy's
 * buttons out of the viewport. What it does not: whether the live route answers these codes in
 * production, and the spacing between elements, which is the app's stylesheet, not this harness.
 *
 * Run: node scripts/app-css.mjs
 *      node scripts/browser-render.mjs apps/web/tests/browser/safety-refusals-360.mjs
 */

const SENTENCES = {
  restore_needs_undo: {
    en: 'Type UNDO in the box to confirm. Nothing was replaced.',
    ar: 'اكتب UNDO في الحقل للتأكيد. لم يُستبدل شيء.',
  },
  unknown_safety_copy: {
    en: 'That is not one of the copies kept here. Reload the page to see the list.',
    ar: 'هذه ليست إحدى النسخ المحفوظة هنا. أعد تحميل الصفحة لترى القائمة.',
  },
  safety_copy_gone: {
    en: 'That copy is no longer here. Reload the page to see what is left.',
    ar: 'هذه النسخة لم تعد هنا. أعد تحميل الصفحة لترى ما تبقّى.',
  },
  safety_refused: {
    en: 'The copy was not put back. Your current data is unchanged.',
    ar: 'لم تُعَد النسخة. بياناتك الحالية كما هي.',
  },
}

const WORDS = {
  en: {
    title: 'Safety copies',
    putBack: 'Put this copy back',
    confirmGo: 'Replace with this copy',
    cancel: 'Cancel',
    apiSentence: 'the sentence the API used to paint',
  },
  ar: {
    title: 'النسخ الاحتياطية الآمنة',
    putBack: 'أعد هذه النسخة',
    confirmGo: 'استبدل بهذه النسخة',
    cancel: 'إلغاء',
    apiSentence: 'the sentence the API used to paint',
  },
}

const CODES = Object.keys(SENTENCES)

export default {
  entry: 'apps/web/tests/browser/entries/safety-page.tsx',
  css: ['.artifacts/app.css'],
  // The page reaches @learning-hub/db through a barrel; the entry never calls into it.
  external: ['better-sqlite3'],
  // The entrance animation is a dynamic import Next resolves; the harness has no Next.
  alias: { 'next/dynamic': 'apps/web/tests/browser/entries/next-dynamic-stub.tsx' },
  viewport: { width: 360, height: 800 },
  steps: ['ar', 'en'].flatMap((locale) =>
    CODES.map((code) => ({
      name: `refusal ${code} ${locale} 360`,
      run: async ({ page, check }) => {
        const origin = new URL(page.url()).origin
        await page.setViewportSize({ width: 360, height: 800 })
        await page.goto(`${origin}/?locale=${locale}&code=${code}`)

        // The catalog chunk is in memory before anything is pressed: without it the write-failure
        // toast beside the refusal says its English sentence, and the frame would be of a broken
        // harness rather than of the screen.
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

        // The language actually applied: the screen's own title in that language, before anything
        // else is measured. A frame labelled Arabic that reads English proves nothing.
        const heading = page.getByRole('heading', { name: WORDS[locale].title, level: 1 })
        await heading.waitFor({ state: 'visible', timeout: 15000 })
        check((await heading.count()) === 1, `the ${locale} title is not on the page`)

        // Open the confirm box, type the word, submit: the POST refuses with the frame's code.
        await page.getByTestId('safety-copy').first().waitFor({ state: 'visible', timeout: 15000 })
        await page.getByRole('button', { name: WORDS[locale].putBack }).first().click()
        await page.locator('input[dir="ltr"]').first().fill('UNDO')
        await page.getByRole('button', { name: WORDS[locale].confirmGo }).first().click()

        const status = page.getByRole('status')
        await status.waitFor({ state: 'visible', timeout: 15000 })
        const painted = (await status.textContent())?.trim() ?? ''
        check(
          painted === SENTENCES[code][locale],
          `the screen painted ${JSON.stringify(painted)} for ${code} ${locale}`,
        )
        check(
          !painted.includes(WORDS[locale].apiSentence),
          'the screen painted the API sentence instead of its own',
        )

        // Close the confirm box: the frame is the refusal state, not a form mid-edit.
        await page.getByRole('button', { name: WORDS[locale].cancel }).first().click()
        await page.waitForTimeout(150)

        const m = await page.evaluate(() => {
          const p = document.querySelector('[role="status"]')
          const section = document.querySelector('section[aria-labelledby="safety-title"]')
          const box = p.getBoundingClientRect()
          const cs = getComputedStyle(p)
          const lineHeight = parseFloat(cs.lineHeight)
          const inner = box.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
          const button = document.querySelector('[data-testid="safety-copy"] button')
          const rect = button.getBoundingClientRect()
          return {
            lines: lineHeight ? Math.round((inner / lineHeight) * 10) / 10 : null,
            height: Math.round(box.height),
            inner: Math.round(inner),
            width: Math.round(box.width),
            direction: getComputedStyle(p).direction,
            sectionDir: section.getAttribute('dir'),
            clipped: p.scrollHeight - p.clientHeight,
            overflow: document.documentElement.scrollWidth - window.innerWidth,
            htmlDir: document.documentElement.dir,
            htmlLang: document.documentElement.lang,
            button: {
              left: Math.round(rect.left),
              right: Math.round(rect.right),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            },
          }
        })

        check(
          m.sectionDir === (locale === 'ar' ? 'rtl' : 'ltr'),
          `the panel dir is ${m.sectionDir}`,
        )
        check(
          m.direction === (locale === 'ar' ? 'rtl' : 'ltr'),
          `the sentence's direction is ${m.direction}`,
        )
        check(m.clipped <= 1, `the sentence is clipped by ${m.clipped}px`)
        check(m.htmlLang === locale, `the document lang is ${m.htmlLang}`)
        check(m.htmlDir === (locale === 'ar' ? 'rtl' : 'ltr'), `the document dir is ${m.htmlDir}`)
        check(m.overflow <= 1, `the page scrolls ${m.overflow}px sideways at 360`)
        check(
          m.button.left >= 0 && m.button.right <= 360,
          `the copy's button runs ${m.button.left}..${m.button.right} outside 360`,
        )
        check(m.button.height >= 24, `the copy's button is ${m.button.height}px tall`)

        // Reported, not asserted: how many lines the sentence takes at this width is the judgement
        // the frame exists for.
        console.log(
          `[safety] ${code} ${locale}: ${m.lines} line(s) (${m.inner}px of text, ${m.height}px box), ` +
            `${m.width}px wide, sentence dir ${m.direction}, html ${m.htmlLang}/${m.htmlDir}, ` +
            `button ${m.button.left}..${m.button.right}`,
        )
      },
    })),
  ),
}
