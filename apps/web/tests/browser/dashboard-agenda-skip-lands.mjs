/**
 * The dashboard's agenda skip, asserted against the agenda the stub answers from (#3274).
 *
 * `dashboard-entry.tsx`'s `/api/dashboard/agenda-skip` route used to answer `{ ok: true }` and change
 * nothing, so a proof could show the press reached the API and not that any row moved. The route now
 * holds the skipped row and puts it back on DELETE, and `window.__dashboard.agenda()` reads the same
 * list `/api/dashboard` answers from - so this asserts the row left and came back, in the place it
 * left from, rather than that a request was sent.
 *
 * Read only: nothing here mutates the page's source. What would make it fail: answer the POST without
 * splicing the row out of the agenda (the old `{ ok: true }`), or answer the DELETE without putting it
 * back at the index it was taken from.
 */
const QUERY = '?system=grid&agenda=focus-first'

const agenda = (page) =>
  page.evaluate(() => JSON.parse(JSON.stringify(window.__dashboard.agenda())))

const skipCalls = (page) =>
  page.evaluate(() =>
    JSON.parse(
      JSON.stringify(
        window.__dashboard
          .calls()
          .filter((call) => call.path === '/api/dashboard/agenda-skip'),
      ),
    ),
  )

export default {
  entry: 'apps/web/render-preview/dashboard-entry.tsx',
  viewport: { width: 390, height: 900 },
  // The page reaches the core barrel, whose Anki importer lazily imports better-sqlite3 and whose
  // modules read `fs`/`path` at module scope. None of that runs on the home screen.
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  steps: [
    {
      name: 'the card offers the skip on the row that can be skipped',
      run: async ({ page, check }) => {
        // `?agenda=focus-first` puts the focus block next up: a due-cards or exam row is never
        // skippable, so the control only exists for this one.
        await page.goto(`${page.url().split('?')[0]}${QUERY}`)
        await page.getByRole('button', { name: 'Not today' }).first().waitFor({ timeout: 20_000 })

        const rows = await agenda(page)
        check(rows.length === 2, `the agenda holds ${rows.length} rows, expected the two it seeds`)
        check(rows[0]?.kind === 'focus', `the first row is ${rows[0]?.kind}, expected focus`)
        check(rows[1]?.kind === 'review', `the second row is ${rows[1]?.kind}, expected review`)
      },
    },
    {
      name: 'skipping takes that row out of the agenda and leaves the other one where it was',
      run: async ({ page, check }) => {
        await page.getByRole('button', { name: 'Not today' }).first().click()
        await page.waitForFunction(() => window.__dashboard.agenda().length === 1, null, {
          timeout: 15_000,
        })

        const rows = await agenda(page)
        check(rows.length === 1, `the agenda holds ${rows.length} rows after the skip, expected one`)
        check(
          rows[0]?.kind === 'review',
          `the row left in the agenda is ${rows[0]?.kind}, expected the review row`,
        )
        const post = (await skipCalls(page)).find((call) => call.method === 'POST')
        check(Boolean(post), 'the page did not POST /api/dashboard/agenda-skip')
        check(
          post?.body?.kind === 'focus',
          `the skip named ${JSON.stringify(post?.body?.kind)}, expected focus`,
        )
        check(
          post?.status === 200,
          `the skip answered ${post?.status}, expected 200 - a refused skip must not look hidden`,
        )
      },
    },
    {
      name: 'undo puts the row back where it came from',
      run: async ({ page, check }) => {
        await page.getByRole('button', { name: 'Undo', exact: true }).first().click()
        await page.waitForFunction(() => window.__dashboard.agenda().length === 2, null, {
          timeout: 15_000,
        })

        const rows = await agenda(page)
        check(rows.length === 2, `the agenda holds ${rows.length} rows after undo, expected two`)
        check(
          rows[0]?.kind === 'focus' && rows[1]?.kind === 'review',
          `the restored order is ${rows.map((row) => row.kind).join(', ')}, expected focus, review - it was skipped from the front`,
        )
        const del = (await skipCalls(page)).find((call) => call.method === 'DELETE')
        check(Boolean(del), 'the page did not DELETE /api/dashboard/agenda-skip')
        check(
          del?.body?.kind === 'focus',
          `the undo named ${JSON.stringify(del?.body?.kind)}, expected focus`,
        )
      },
    },
  ],
}
