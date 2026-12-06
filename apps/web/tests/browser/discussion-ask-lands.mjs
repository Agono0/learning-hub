/**
 * A question posted from the discussion panel is a row the next read answers with (#3276).
 *
 * The entry is the render-preview fixture: `discussion-entry.tsx` holds `rows`, its POST for `ask`
 * unshifts a question the viewer owns, and its GET answers `{ ...payload, questions: rows }`. So this
 * asserts the fixture's row: the question that was typed is in the list as the viewer's own, the
 * question nobody touched kept its body and its answers, and a later read carries the new one.
 *
 * Read only: this spec has not been run by us. What would make it fail: drop the `rows.unshift(q)`
 * line in `discussion-entry.tsx` and the POST still answers 200 with the question while the store
 * gains nothing, so the store check and the read-back both go red at the same head.
 */
const aliases = {
  'next/link': 'apps/web/render-preview/stub-link.tsx',
  'next/navigation': 'apps/web/render-preview/stub-navigation.ts',
  '@/lib/transport': 'apps/web/render-preview/stub-transport.ts',
}

const ASK = 'Does the pretest effect work for maths?'

export default {
  entry: 'apps/web/render-preview/discussion-entry.tsx',
  viewport: { width: 900, height: 900 },
  alias: aliases,
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  steps: [
    {
      name: 'posting a question stores it as the viewer\'s own',
      run: async ({ page, check }) => {
        const panel = page.locator('[data-testid="lesson-discussion"]')
        await panel.waitFor()
        const before = await page.evaluate(() =>
          window.discussionHarness.questions().map((question) => ({
            id: question.id,
            body: question.body,
            answers: (question.answers ?? []).length,
          })),
        )
        await panel.getByLabel('Your question').fill(ASK)
        await panel.getByRole('button', { name: 'Post the question' }).click()
        await page.waitForFunction(
          (text) => window.discussionHarness.questions().some((q) => q.body === text),
          ASK,
        )
        const after = await page.evaluate(() =>
          window.discussionHarness.questions().map((question) => ({
            id: question.id,
            body: question.body,
            mine: question.mine,
            answers: (question.answers ?? []).length,
          })),
        )
        const made = after.find((question) => question.body === ASK)
        check(Boolean(made), 'the fixture holds no question with the typed body after the post')
        check(
          after.length === before.length + 1,
          `the fixture went from ${before.length} to ${after.length} questions, expected exactly one more`,
        )
        if (made) {
          check(made.mine === true, 'the stored question is not marked as the viewer\'s own')
          check(
            !before.some((question) => question.id === made.id),
            `the stored question reused the id ${made.id}, which the fixture already held`,
          )
        }
        // The question nobody touched kept its body and its answers.
        const first = before[0]
        const still = after.find((question) => question.id === first.id)
        check(
          Boolean(still) && still.body === first.body && still.answers === first.answers,
          `question ${first.id} changed though the post was not for it`,
        )
        // And the next read answers with it, not only the response that made it.
        const read = await page.evaluate(async () => {
          const res = await fetch('/api/curriculum/discussion?lessonId=41')
          return res.json()
        })
        const readBack = (read.questions ?? []).some((question) => question.body === ASK)
        check(readBack, 'the next discussion read does not carry the question that was posted')
      },
    },
  ],
}
