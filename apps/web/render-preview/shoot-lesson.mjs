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
        'file://' + path.join(import.meta.dirname, 'lesson.html') + `?id=1&lang=${lang}&state=${state}`,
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
      }
      const f = path.join(out, `lesson-${state}-${lang}-${t}.png`)
      await p.screenshot({ path: f, fullPage: true })
      console.log(f)
      await p.close()
    }
await b.close()
