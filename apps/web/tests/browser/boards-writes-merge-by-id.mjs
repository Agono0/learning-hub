/**
 * The /boards writes, asserted against the stub's rows rather than against the board it redrew (#3276).
 *
 * `boards-shell.mjs` already drives the two controls, but it reads the result off the page: the new
 * task is in the Backlog column, the moved card is in the High column. That cannot tell a write that
 * landed from a write the page only painted - a PATCH sent to the wrong id, or a create that returned
 * a row and stored nothing, leaves the page looking the same in the second the screenshot is taken.
 *
 * The entry holds rows (`window.boardsShell.tasks()`) and merges by id, so this asserts what
 * `docs/browser-render.md` asks for under "What a mutation proof must assert": the id that was
 * written is the row that moved, and the rows that were not touched did not move.
 *
 * Read only: nothing here mutates the page's source. What would make it fail: drop the `state.tasks =
 * [...state.tasks, task]` line in `entries/boards-shell.tsx` (a POST that answers 201 with the row it
 * built and stores nothing), or answer a PATCH with the patch instead of merging it into the row it
 * names, and a step below goes red at the same head.
 */
const snapshot = (page) =>
  page.evaluate(() => JSON.parse(JSON.stringify(window.boardsShell.tasks())))

export default {
  entry: 'apps/web/tests/browser/entries/boards-shell.tsx',
  viewport: { width: 390, height: 844 },
  // The quick-capture form imports the core barrel, whose Anki importer lazily imports
  // better-sqlite3. Nothing on this page calls it; keeping it out of the bundle is what lets the
  // real form render in a browser.
  external: ['better-sqlite3'],
  steps: [
    {
      name: 'the board starts from the two rows the stub holds',
      run: async ({ page, check }) => {
        await page.evaluate(() =>
          window.boardsShell.seed(['Fractions worksheet', 'Read chapter 4']),
        )
        await page.evaluate(() => window.boardsShell.refresh())
        await page.waitForSelector('h1')

        const rows = await snapshot(page)
        check(rows.length === 2, `the stub holds ${rows.length} rows, expected the two it seeded`)
        check(
          rows.map((row) => row.id).join(',') === '1,2',
          `the seeded rows are ${rows.map((row) => row.id).join(',')}, expected 1,2`,
        )
        const backlog = await page.evaluate(() => {
          const column = [...document.querySelectorAll('[data-board-column]')].find(
            (el) => el.querySelector('h2')?.textContent?.trim() === 'Backlog',
          )
          return column
            ? [...column.querySelectorAll('[role="listitem"]')].map(
                (row) => row.querySelector('p')?.textContent?.trim() ?? '',
              )
            : []
        })
        check(
          backlog.length === 2,
          `the Backlog column shows ${backlog.length} cards before any write, expected both rows`,
        )
      },
    },
    {
      name: 'adding a task appends the row it names, and leaves the others alone',
      run: async ({ page, check, waitFor }) => {
        const before = await snapshot(page)

        // The control's own handle, not its copy: the button's accessible name is its label,
        // `boards.add` = "Add task". "Add a task" is the name of the sheet's textbox below.
        await page.locator('[data-testid="boards-add-task"]').click()
        await page.waitForSelector('[role="dialog"]')
        await page.getByRole('textbox', { name: 'Add a task' }).fill('Draft the spec')
        await page.getByRole('dialog').getByRole('button', { name: 'Add' }).click()
        await waitFor(page, {
          read: () =>
            window.boardsShell.calls().filter((c) => c.method === 'POST' && c.path === '/api/tasks')
              .length,
          ok: (posts) => posts > 0,
          expected: 'the add to post one POST /api/tasks',
        })

        const after = await snapshot(page)
        check(
          after.length === before.length + 1,
          `the stub went from ${before.length} to ${after.length} rows, expected exactly one more`,
        )
        const created = after.find((row) => !before.some((old) => old.id === row.id))
        check(Boolean(created), 'the stub holds no row the create added')
        if (created) {
          check(
            created.title === 'Draft the spec',
            `the stored row's title is ${JSON.stringify(created.title)}, expected the typed one`,
          )
          check(
            created.isDone === false,
            `the stored row was written as ${created.isDone === true ? 'done' : 'not done'}, expected an open task`,
          )
          const post = await page.evaluate(() =>
            window.boardsShell.calls().find((c) => c.method === 'POST' && c.path === '/api/tasks'),
          )
          check(
            post?.body?.title === 'Draft the spec',
            `the create call carried ${JSON.stringify(post?.body?.title)}, expected the typed title`,
          )
        }
        for (const old of before) {
          const still = after.find((row) => row.id === old.id)
          check(
            Boolean(still) && JSON.stringify(still) === JSON.stringify(old),
            `row ${old.id} changed though the create was not for it: ${JSON.stringify(still)}`,
          )
        }
      },
    },
    {
      name: 'a move writes the destination column into the row it names, and no other row moves',
      run: async ({ page, check, waitFor }) => {
        const before = await snapshot(page)
        const moving = before.find((row) => row.title === 'Read chapter 4')
        check(Boolean(moving), 'the row to move is not in the stub')

        const high = page
          .locator('[data-board-column]')
          .filter({ has: page.getByRole('heading', { name: 'High' }) })
        await high.locator('select').selectOption({ label: 'Read chapter 4' })
        await waitFor(page, {
          read: () => window.boardsShell.calls().filter((c) => c.method === 'PATCH').length,
          ok: (patches) => patches > 0,
          expected: 'the move to post a PATCH for the row it moved',
        })

        const after = await snapshot(page)
        const moved = after.find((row) => row.id === moving?.id)
        check(
          moved?.priority === 'high',
          `row ${moving?.id} carries priority ${JSON.stringify(moved?.priority)} after the move into High, expected "high"`,
        )
        check(
          moved?.isDone === false,
          `row ${moving?.id} was written as done by a move into High, which does not set done`,
        )
        for (const old of before) {
          if (old.id === moving?.id) continue
          const still = after.find((row) => row.id === old.id)
          check(
            Boolean(still) && JSON.stringify(still) === JSON.stringify(old),
            `row ${old.id} changed though the move was not for it: ${JSON.stringify(still)}`,
          )
        }
        const patch = await page.evaluate(() =>
          window.boardsShell.calls().find((c) => c.method === 'PATCH'),
        )
        check(
          patch?.path === `/api/tasks/${moving?.id}`,
          `the move PATCHed ${patch?.path}, expected /api/tasks/${moving?.id}`,
        )
        check(
          patch?.body?.priority === 'high',
          `the move sent priority ${JSON.stringify(patch?.body?.priority)}, expected the High chip's "high"`,
        )
        // The four fields the page sends are the chip's patch, not the whole row: a PATCH that carried
        // the row back would overwrite a field somebody else changed between the read and the move.
        check(
          JSON.stringify(Object.keys(patch?.body ?? {}).sort()) ===
            JSON.stringify(['deadline', 'due', 'isDone', 'priority']),
          `the move sent ${JSON.stringify(Object.keys(patch?.body ?? {}))}, expected the chip's four fields`,
        )
      },
    },
  ],
}
