/**
 * A wrong-answer report sent from the panel is a row the fixture holds, pending, and the report that
 * was already held is untouched (#3276).
 *
 * The entry is the render-preview fixture: `authoring-report-entry.tsx` holds `held` (one accepted,
 * unseen report at load), its `itemReport.send` POST pushes a pending report carrying the item id
 * and the answer, and its GET answers the accepted-and-unseen rows as outcomes. So this asserts the
 * fixture's row: the report that was sent is stored as pending with what was typed, the report that
 * was held at load did not move, and the next read does not answer the new one as an outcome before
 * anything has reviewed it.
 *
 * Read only: this spec has not been run by us. What would make it fail: delete the `held.push(...)`
 * line in `authoring-report-entry.tsx` and the POST still answers 200 with a report while the store
 * gains nothing, so every check here goes red at the same head.
 */
const aliases = {
  'next/link': 'apps/web/render-preview/stub-link.tsx',
  'next/navigation': 'apps/web/render-preview/stub-navigation.ts',
  '@/lib/transport': 'apps/web/render-preview/stub-transport.ts',
}

const ANSWER = 'B is correct, not C.'

export default {
  entry: 'apps/web/render-preview/authoring-report-entry.tsx',
  viewport: { width: 900, height: 900 },
  alias: aliases,
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  steps: [
    {
      name: 'sending a report stores it as pending and leaves the held report alone',
      run: async ({ page, check }) => {
        await page
          .getByText('Thank you. We checked this item and corrected its marked answer.')
          .waitFor()
        const before = await page.evaluate(() =>
          window.authoringReportHarness.reports().map((report) => ({
            id: report.id,
            itemId: report.itemId,
            state: report.state,
            seen: report.seen,
            answer: report.answer,
          })),
        )
        await page.getByLabel('The answer you think is right').fill(ANSWER)
        await page.getByRole('button', { name: 'Send the report' }).click()
        await page.getByText('Report sent.', { exact: false }).waitFor()
        const after = await page.evaluate(() =>
          window.authoringReportHarness.reports().map((report) => ({
            id: report.id,
            itemId: report.itemId,
            state: report.state,
            seen: report.seen,
            answer: report.answer,
          })),
        )
        const sent = after.find((report) => report.id !== 'report-1')
        check(Boolean(sent), 'the fixture stored no report for the send')
        check(
          after.length === before.length + 1,
          `the fixture went from ${before.length} to ${after.length} reports, expected exactly one more`,
        )
        if (sent) {
          check(
            sent.state === 'pending',
            `the stored report is "${sent.state}", expected pending: nothing has reviewed it`,
          )
          check(
            sent.itemId === 'bank-item-9' && sent.answer === ANSWER,
            `the stored report carries ${JSON.stringify(sent)}, not the item and the answer that were sent`,
          )
        }
        // The report the fixture already held did not move. "Unchanged" is measured against what it
        // read before the send, not against the fixture's load state: the panel marks every outcome
        // it has read as seen on mount (ReportWrongAnswer.tsx:79-86, "each outcome is told once"),
        // so `seen` is already true by the time anything is typed, and asserting `seen === false`
        // here failed on the panel doing the right thing.
        const heldBefore = before.find((report) => report.id === 'report-1')
        const held = after.find((report) => report.id === 'report-1')
        check(
          Boolean(held) && held.state === 'accepted',
          `report-1 reads ${JSON.stringify(held)} after the send, expected it still accepted`,
        )
        check(
          JSON.stringify(held) === JSON.stringify(heldBefore),
          `report-1 reads ${JSON.stringify(held)} after the send, expected it unchanged: ${JSON.stringify(heldBefore)}`,
        )
        // And the next read does not hand the new report back as an outcome.
        const read = await page.evaluate(async () => {
          const res = await fetch('/api/course-authoring')
          return res.json()
        })
        const answered = (read.outcomes ?? []).some(
          (outcome) => outcome.report?.id === (sent ? sent.id : ''),
        )
        check(
          !answered,
          'the next read answers the new report as an outcome though nothing has reviewed it',
        )
      },
    },
  ],
}
