// node shoot-lesson.mjs [--out dir]
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > 0 ? process.argv[i + 1] : d
}
const out = arg('out', '/tmp/shots-lesson')
fs.mkdirSync(out, { recursive: true })
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
for (const lang of ['en', 'ar'])
  for (const t of ['light', 'dark'])
    for (const state of ['reader', 'saved']) {
      const p = await (
        await b.newContext({ viewport: { width: 390, height: 900 }, reducedMotion: 'reduce' })
      ).newPage()
      await p.addInitScript(
        (th) =>
          document.addEventListener('DOMContentLoaded', () =>
            document.documentElement.classList.toggle('dark', th === 'dark'),
          ),
        t,
      )
      await p.goto(
        'file://' +
          path.join(import.meta.dirname, 'lesson.html') +
          `?id=1&lang=${lang}&state=${state}`,
      )
      await p.waitForTimeout(1400)
      if (state === 'saved') {
        // Type the way a learner does and leave the field: the save is on blur.
        const field = p.locator('textarea').first()
        await field.fill(
          lang === 'ar'
            ? 'خمّنت في اختبار قصير قبل المذاكرة، وثبتت الإجابة.'
            : 'I guessed on a quiz before studying, and the answer stuck.',
        )
        await field.blur()
        await p.waitForTimeout(900)
        // What the page SENT and what the fixture server now holds, not only the word "saved": a
        // POST to the lesson's own path, as a reflect, carrying exactly the text that was typed.
        const typed =
          lang === 'ar'
            ? 'خمّنت في اختبار قصير قبل المذاكرة، وثبتت الإجابة.'
            : 'I guessed on a quiz before studying, and the answer stuck.'
        const posts = await p.evaluate(() =>
          window.lessonHarness.calls().filter((c) => c.method === 'POST'),
        )
        const held = await p.evaluate(() => window.lessonHarness.reflections())
        const problems = []
        // The page's own entry also types a line at 600ms, so there can be an earlier save; the last
        // one is the save of the text typed here.
        const last = posts.at(-1)
        if (!last) problems.push('no POST was sent')
        else {
          if (last.path !== '/api/curriculum/lessons/1') problems.push(`POST went to ${last.path}`)
          if (last.status !== 200) problems.push(`POST was refused with ${last.status}`)
          if (last.body?.action !== 'reflect') problems.push(`action was ${last.body?.action}`)
          if (last.body?.reflections?.[0] !== typed)
            problems.push('the POST did not carry the typed text')
        }
        if (!held || held[0] !== typed)
          problems.push(`the server holds ${JSON.stringify(held)}, not the typed text`)
        if (problems.length) {
          console.error(`lesson-${state}-${lang}-${t}: ${problems.join('; ')}`)
          process.exitCode = 1
        }
      }
      const f = path.join(out, `lesson-${state}-${lang}-${t}.png`)
      // Wait for the vendored faces before the pixels are taken (#8044): a shot that races
      // the font load is the right family at the wrong weight, which looks entirely right.
      await p.evaluate(() => document.fonts.ready)
      await p.screenshot({ path: f, fullPage: true })
      console.log(f)
      await p.close()
    }
await b.close()
