/**
 * A reflection the lesson page sends is the reflection the next read answers with (#3276).
 *
 * The entry is the render-preview fixture: `lesson-entry.tsx` holds `savedReflections`, its POST
 * stores only a `reflect` that carries an array of strings, and its GET answers `progress` with what
 * was saved. So this asserts the fixture's row: nothing is held before the save, the typed answer is
 * what the store holds after it, and a later read of the lesson carries it.
 *
 * Read only: this spec has not been run by us. What would make it fail: delete the
 * `savedReflections = sent.reflections` line in `lesson-entry.tsx` and the POST still answers 200
 * while the store stays null, so the store check and the read-back both go red at the same head.
 */
const aliases = {
  'next/link': 'apps/web/render-preview/stub-link.tsx',
  'next/navigation': 'apps/web/render-preview/stub-navigation.ts',
  '@/lib/transport': 'apps/web/render-preview/stub-transport.ts',
}

const ANSWER = 'I guessed the answer on a quiz before studying and it stuck.'

export default {
  entry: 'apps/web/render-preview/lesson-entry.tsx',
  viewport: { width: 900, height: 900 },
  alias: aliases,
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  steps: [
    {
      name: 'the reflection field starts empty and the fixture holds nothing',
      run: async ({ page, check }) => {
        // The reader lives at `/courses/lesson?id=<lesson>` and `useIdParam` reads that query
        // (apps/web/src/lib/use-id-param.ts). The harness serves every page at `/`, so without the
        // query the page is the "No lesson selected" empty state and there is no field to type in:
        // the first run of this spec failed on `locator('textarea')` timing out, not on a save.
        await page.evaluate(() => window.history.replaceState(null, '', '/?id=1'))
        await page.reload()
        const field = page.locator('textarea').first()
        await field.waitFor()
        const held = await page.evaluate(() => window.lessonHarness.reflections())
        check(
          held === null,
          `the fixture already held reflections before any save: ${JSON.stringify(held)}`,
        )
      },
    },
    {
      name: 'typing an answer and leaving the field stores it, and the next read carries it',
      run: async ({ page, check }) => {
        const field = page.locator('textarea').first()
        await field.fill(ANSWER)
        await field.blur()
        // The save is a POST on blur; wait for the store rather than for a frame.
        await page.waitForFunction(
          () =>
            Array.isArray(window.lessonHarness.reflections()) &&
            window.lessonHarness.reflections().length > 0,
        )
        const held = await page.evaluate(() =>
          JSON.parse(JSON.stringify(window.lessonHarness.reflections())),
        )
        check(
          Array.isArray(held) && held.length === 1 && held[0] === ANSWER,
          `the fixture holds ${JSON.stringify(held)}, expected the one typed answer`,
        )
        const read = await page.evaluate(async () => {
          const res = await fetch('/api/curriculum/lessons/1')
          return res.json()
        })
        const readBack = read.progress?.reflections
        check(
          JSON.stringify(readBack) === JSON.stringify(held),
          `the next read answered reflections ${JSON.stringify(readBack)}, the store holds ${JSON.stringify(held)}`,
        )
      },
    },
  ],
}
