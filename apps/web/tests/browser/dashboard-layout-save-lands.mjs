/**
 * The dashboard's layout save, asserted against the documents the stub holds (#3276).
 *
 * The home screen's write is a layout document posted to `/api/layouts`. Until now nothing in the
 * suite read it back: a shot shows the dashboard in its new arrangement, which is the same picture
 * whether the save landed on the row it named, on another dashboard, or nowhere at all. The entry
 * holds the saved documents in a `LAYOUTS` map, so this asserts what `docs/browser-render.md` asks
 * for under "What a mutation proof must assert": the id the write named is the row that changed, and
 * a row it did not name is byte-identical afterwards.
 *
 * Read only: nothing here mutates the page's source. What would make it fail: key the POST on
 * anything but the document's own id, skip the merge into `LAYOUTS`, or let a save with a stale
 * `expectedUpdatedAt` through - each of those turns a step below red at the same head.
 */
const QUERY = '?system=grid&edit=1'

/** The saved documents, deep-copied out of the page so a later assertion cannot alias the store. */
const saved = (page) =>
  page.evaluate(() => JSON.parse(JSON.stringify(window.__dashboard.layouts())))

const layoutsCalls = (page) =>
  page.evaluate(() =>
    JSON.parse(
      JSON.stringify(
        window.__dashboard.calls().filter((call) => call.path.startsWith('/api/layouts')),
      ),
    ),
  )

const hiddenCount = (row) => (row?.doc?.items ?? []).filter((item) => item.hidden === true).length

export default {
  entry: 'apps/web/render-preview/dashboard-entry.tsx',
  viewport: { width: 390, height: 900 },
  // The page reaches the core barrel, whose Anki importer lazily imports better-sqlite3 and whose
  // modules read `fs`/`path` at module scope. None of that runs on the home screen; keeping it out
  // of the browser bundle is what lets the real page render.
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  steps: [
    {
      name: 'the editor opens on a device that has saved nothing yet',
      run: async ({ page, check }) => {
        // The entry reads `?system=grid&edit=1` off the location, and the harness serves the same
        // page for any query string, so the spec sets the two flags the way a device would.
        await page.goto(`${page.url().split('?')[0]}${QUERY}`)
        await page.locator('[role="toolbar"]').waitFor({ timeout: 20_000 })

        const rows = await saved(page)
        check(
          rows.length === 0,
          `the harness starts with ${rows.length} saved dashboards, expected none`,
        )
        const removers = await page.getByRole('button', { name: /^Remove / }).count()
        check(
          removers > 1,
          `the editor offers ${removers} widget removals, expected the grid's widgets`,
        )
      },
    },
    {
      name: 'saving a hidden widget creates the row the document names',
      run: async ({ page, check, waitFor }) => {
        const removing = await page
          .getByRole('button', { name: /^Remove / })
          .first()
          .getAttribute('aria-label')
        await page
          .getByRole('button', { name: /^Remove / })
          .first()
          .click()
        await page.getByRole('button', { name: 'Save', exact: true }).click()
        await waitFor(page, {
          read: () => window.__dashboard.layouts().length,
          ok: (rows) => rows === 1,
          expected: 'one saved dashboard row after the first save',
        })

        const rows = await saved(page)
        check(rows.length === 1, `the save left ${rows.length} saved dashboards, expected one`)
        const row = rows[0]
        check(
          row?.id === 'dashboard-default',
          `the save wrote the row ${JSON.stringify(row?.id)}, expected the document's own id`,
        )
        check(
          hiddenCount(row) === 1,
          `the stored document holds ${hiddenCount(row)} hidden widgets, expected the one that was removed`,
        )
        const items = row?.doc?.items ?? []
        const others = items.filter((item) => item.hidden === true)
        check(
          items.length > 1 && others.length === 1,
          `the stored document holds ${items.length} items, ${others.length} of them hidden`,
        )

        const post = (await layoutsCalls(page)).find((call) => call.method === 'POST')
        check(
          post?.body?.doc?.id === 'dashboard-default',
          `the save posted the document ${JSON.stringify(post?.body?.doc?.id)}, expected dashboard-default`,
        )
        check(
          post?.body?.action === 'create',
          `the first save on an empty device sent action ${JSON.stringify(post?.body?.action)}, expected create`,
        )
        check(
          post?.body?.doc?.items?.filter((item) => item.hidden === true).length === 1,
          `the posted document hides ${post?.body?.doc?.items?.filter((item) => item.hidden === true).length} widgets, expected one - ${removing}`,
        )
      },
    },
    {
      name: 'the next save lands on the same row, and a dashboard it did not name does not move',
      run: async ({ page, check, waitFor }) => {
        // A second saved dashboard, so "the row the write was not for" is a row that exists rather
        // than a row that could not have been touched. Seeded through the same API a device uses.
        await page.evaluate(async () => {
          await fetch('/api/layouts', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              action: 'create',
              doc: { id: 'dashboard-other', name: 'Other', items: [] },
            }),
          })
        })
        const before = await saved(page)
        const target = before.find((row) => row.id === 'dashboard-default')
        const other = before.find((row) => row.id === 'dashboard-other')
        check(
          Boolean(target) && Boolean(other),
          'the harness does not hold both rows before the save',
        )

        await page.getByRole('button', { name: 'Edit layout' }).click()
        await page.locator('[role="toolbar"]').waitFor({ timeout: 20_000 })
        await page
          .getByRole('button', { name: /^Remove / })
          .first()
          .click()
        await page.getByRole('button', { name: 'Save', exact: true }).click()
        await waitFor(page, {
          read: () =>
            window.__dashboard
              .layouts()
              .find((row) => row.id === 'dashboard-default')
              ?.doc?.items?.filter((item) => item.hidden === true).length ?? 0,
          ok: (hidden) => hidden === 2,
          expected: 'two hidden items on the saved dashboard-default row after the second save',
        })

        const after = await saved(page)
        const movedRow = after.find((row) => row.id === 'dashboard-default')
        check(
          hiddenCount(movedRow) === 2,
          `the saved document holds ${hiddenCount(movedRow)} hidden widgets, expected the two that were removed`,
        )
        check(
          movedRow?.updatedAt !== target?.updatedAt,
          `the row's updatedAt is still ${JSON.stringify(movedRow?.updatedAt)} - the write did not stamp it`,
        )
        const still = after.find((row) => row.id === 'dashboard-other')
        check(
          JSON.stringify(still) === JSON.stringify(other),
          `the dashboard the save did not name changed: ${JSON.stringify(still)}`,
        )
        check(
          after.length === 2,
          `the save left ${after.length} rows, expected the two it started with`,
        )

        const posts = (await layoutsCalls(page)).filter((call) => call.method === 'POST')
        const save = posts[posts.length - 1]
        check(
          save?.body?.action === 'save',
          `the second save sent action ${JSON.stringify(save?.body?.action)}, expected save`,
        )
        check(
          save?.body?.id === 'dashboard-default',
          `the second save named ${JSON.stringify(save?.body?.id)}, expected dashboard-default`,
        )
        check(
          save?.body?.expectedUpdatedAt === target?.updatedAt,
          `the save quoted updatedAt ${JSON.stringify(save?.body?.expectedUpdatedAt)}, expected the row's own ${JSON.stringify(target?.updatedAt)}`,
        )
      },
    },
  ],
}
