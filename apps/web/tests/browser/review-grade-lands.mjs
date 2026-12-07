/**
 * The review grade, asserted against the card rows the stub holds (#3276).
 *
 * The entry used to answer every `POST /api/review` from a canned body built over a static `cards`
 * array: grading card 11 and grading card 12 produced the same store, and a later read returned the
 * card as it was before the grade. A shot of the next card cannot tell any of that apart.
 *
 * So this reads `window.__review.cards()`: the row the grade named is the row that moved (its reps
 * went up and its due moved with the rating), the card that was not graded is byte-identical, the
 * request named the card it meant, and the next read carries the graded row. Undo puts it back.
 *
 * Read only: nothing here mutates the page's source. What would make it fail: answer the grade from a
 * copy of the row instead of merging into the store, or merge into the first row rather than the one
 * the request names, and a step below goes red at the same head.
 */
const QUERY = '?state=card'

const rows = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__review.cards())))

/** The two rows as the session found them, so the undo step can say it went back to that state. */
let seeded = null

const reviewCalls = (page) =>
  page.evaluate(() =>
    JSON.parse(
      JSON.stringify(window.__review.calls().filter((call) => call.path.startsWith('/api/review'))),
    ),
  )

export default {
  entry: 'apps/web/render-preview/review-entry.tsx',
  viewport: { width: 390, height: 900 },
  alias: {
    'next/link': 'apps/web/render-preview/stub-link.tsx',
    'next/navigation': 'apps/web/render-preview/stub-navigation.ts',
    '@/lib/transport': 'apps/web/render-preview/stub-transport.ts',
  },
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  steps: [
    {
      name: 'the session starts from the rows the stub holds',
      run: async ({ page, check }) => {
        // The entry reads `?state=card` off the location; the harness serves the same page for any
        // query string, so the spec sets the state the way a device would.
        await page.goto(`${page.url().split('?')[0]}${QUERY}`)
        await page.getByRole('button', { name: 'Reveal' }).first().waitFor({ timeout: 20_000 })

        const held = await rows(page)
        check(held.length === 3, `the stub holds ${held.length} cards, expected the three it seeds`)
        const first = held.find((card) => card.id === 11)
        check(first?.reps === 22, `card 11 starts at ${first?.reps} reps, expected the seeded 22`)
        const second = held.find((card) => card.id === 12)
        check(second?.reps === 24, `card 12 starts at ${second?.reps} reps, expected the seeded 24`)
        seeded = { card11: first, card12: second }
      },
    },
    {
      name: 'grading a card moves that row, and the next read carries it',
      run: async ({ page, check, waitFor }) => {
        const before = await rows(page)
        const graded = before.find((card) => card.id === 11)
        const other = before.find((card) => card.id === 12)

        await page.getByRole('button', { name: 'Reveal' }).first().click()
        await page.getByRole('button', { name: /^Good/ }).first().click()
        await waitFor(page, {
          read: () => window.__review.cards().find((card) => card.id === 11)?.reps ?? 0,
          ok: (reps) => reps === (graded?.reps ?? 0) + 1,
          expected: `card 11 at ${(graded?.reps ?? 0) + 1} reps after the grade`,
        })

        const after = await rows(page)
        const moved = after.find((card) => card.id === 11)
        check(
          moved?.reps === (graded?.reps ?? 0) + 1,
          `card 11 went from ${graded?.reps} to ${moved?.reps} reps, expected one more`,
        )
        check(
          moved?.due !== graded?.due,
          `card 11's due is still ${JSON.stringify(moved?.due)} - a Good grade schedules it forward`,
        )
        const untouched = after.find((card) => card.id === 12)
        check(
          JSON.stringify(untouched) === JSON.stringify(other),
          `card 12 changed though the grade was not for it: ${JSON.stringify(untouched)}`,
        )

        const post = (await reviewCalls(page)).find((call) => call.method === 'POST')
        check(
          post?.path === '/api/review',
          `the grade posted to ${post?.path}, expected /api/review`,
        )
        check(
          post?.body?.cardId === 11,
          `the grade named card ${JSON.stringify(post?.body?.cardId)}, expected 11`,
        )
        check(post?.body?.grade === 3, `the grade sent rating ${post?.body?.grade}, expected 3`)

        // And the session read answers from the rows, not from the array it started with.
        const read = await page.evaluate(async () => {
          const res = await fetch('/api/review?deck=1&limit=20&mode=due')
          return res.json()
        })
        const readBack = (read.cards ?? []).find((card) => card.id === 11)
        check(
          readBack?.reps === (graded?.reps ?? 0) + 1,
          `the next read answers card 11 at ${readBack?.reps} reps, expected the graded ${(graded?.reps ?? 0) + 1}`,
        )
      },
    },
    {
      name: 'undo puts the row back where it was',
      run: async ({ page, check, waitFor }) => {
        check(seeded !== null, 'the first step did not record the rows the session started from')
        const before = await rows(page)
        const graded = seeded?.card11
        const other = before.find((card) => card.id === 12)

        await page.getByRole('button', { name: /^Undo/ }).first().click()
        await waitFor(page, {
          read: () => window.__review.cards().find((card) => card.id === 11)?.reps ?? 0,
          ok: (reps) => seeded === null || reps === seeded.card11.reps,
          expected: `card 11 back at the ${seeded?.card11?.reps} reps it had before the grade`,
        })

        const after = await rows(page)
        const restored = after.find((card) => card.id === 11)
        check(
          restored?.reps === graded?.reps,
          `undo left card 11 at ${restored?.reps} reps, expected the ${graded?.reps} it had before the grade`,
        )
        check(
          restored?.due === graded?.due,
          `undo left card 11 due ${JSON.stringify(restored?.due)}, expected ${JSON.stringify(graded?.due)}`,
        )
        const untouched = after.find((card) => card.id === 12)
        check(
          JSON.stringify(untouched) === JSON.stringify(other),
          `card 12 changed though the undo was not for it: ${JSON.stringify(untouched)}`,
        )
        const undo = (await reviewCalls(page)).find((call) => call.path === '/api/review/undo')
        check(Boolean(undo), 'the page did not call /api/review/undo')
        check(
          undo?.body?.cardId === 11,
          `the undo named card ${JSON.stringify(undo?.body?.cardId)}, expected 11`,
        )
      },
    },
  ],
}
