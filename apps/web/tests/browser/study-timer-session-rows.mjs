/**
 * The timer's writes, asserted against the stub's rows rather than against what the page drew.
 *
 * The stub answered every write with a canned body before this spec existed: start returned a fixed
 * `sess-new`, end returned a fixed `sess-open`, and no row was held anywhere. A proof driven against
 * that could only show the UI accepted a response, and two sessions were indistinguishable - the
 * exact failure `docs/browser-render.md` names under "What a mutation proof must assert".
 *
 * Here the assertions are: the row that was created is the row that ended, the row that was not
 * touched did not move, and a second session gets an id of its own.
 */
export default {
  entry: 'apps/web/tests/browser/entries/study-timer.tsx',
  viewport: { width: 390, height: 900 },
  // The same stand-ins the render-preview build uses: the page imports next/link and next/navigation,
  // and server-only modules stay external so they fail at import time rather than being inlined.
  alias: {
    'next/link': 'apps/web/render-preview/stub-link.tsx',
    'next/navigation': 'apps/web/render-preview/stub-navigation.ts',
    // The page's transport reads process.env at module scope; the stub transport keeps that out of a
    // browser bundle and still goes through window.fetch, which is where the row store lives.
    '@/lib/transport': 'apps/web/render-preview/stub-transport.ts',
  },
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  steps: [
    {
      name: 'starting a session appends a row that a later read returns',
      run: async ({ page, check }) => {
        const seeded = await page.evaluate(() =>
          window.__timer.sessions().map((s) => ({ id: s.id, endedAt: s.endedAt })),
        )
        check(seeded.length === 1, `expected one seeded row, saw ${seeded.length}`)
        check(seeded[0]?.id === 'sess-done', `seeded row is ${seeded[0]?.id}, expected sess-done`)

        await page.getByRole('button', { name: 'Start session' }).click()

        const created = await page.evaluate(async () => {
          const end = Date.now() + 5000
          while (Date.now() < end) {
            const fresh = window.__timer.sessions().find((s) => s.id !== 'sess-done')
            if (fresh) return { id: fresh.id, endedAt: fresh.endedAt }
            await new Promise((r) => setTimeout(r, 100))
          }
          return null
        })
        check(!!created, 'no new row appeared in the stub after Start session')
        check(created?.endedAt === null, `the new row already has endedAt ${created?.endedAt}`)
        check(created?.id !== 'sess-done', 'the new row reused the seeded id')

        const post = await page.evaluate(
          () =>
            window.__timer
              .calls()
              .filter((c) => c.method === 'POST' && c.path === '/api/study-sessions').length,
        )
        check(post === 1, `expected one create call, saw ${post}`)
      },
    },
    {
      name: 'ending a session closes that row and leaves the other one alone',
      run: async ({ page, check }) => {
        const createdId = await page.evaluate(
          () => window.__timer.sessions().find((s) => s.id !== 'sess-done')?.id ?? null,
        )
        check(!!createdId, 'no created row to end')

        await page.getByRole('button', { name: /end session/i }).click()

        const after = await page.evaluate(async (wanted) => {
          const end = Date.now() + 5000
          while (Date.now() < end) {
            const row = window.__timer.sessions().find((s) => s.id === wanted)
            if (row?.endedAt) return { row, all: window.__timer.sessions() }
            await new Promise((r) => setTimeout(r, 100))
          }
          return { row: null, all: window.__timer.sessions() }
        }, createdId)

        check(!!after.row?.endedAt, `row ${createdId} never got an endedAt`)
        check(
          typeof after.row?.minutes === 'number' && after.row.minutes > 0,
          `row ${createdId} has minutes ${after.row?.minutes}`,
        )

        const seededAfter = after.all.find((s) => s.id === 'sess-done')
        check(!!seededAfter, 'the seeded row disappeared')
        check(seededAfter?.minutes === 25, `the seeded row changed: ${JSON.stringify(seededAfter)}`)

        const endCall = await page.evaluate((wanted) => {
          const call = window.__timer
            .calls()
            .find((c) => c.path === `/api/study-sessions/${wanted}/end`)
          return call ? `${call.method} ${call.path}` : null
        }, createdId)
        check(
          endCall === `POST /api/study-sessions/${createdId}/end`,
          `the end call was ${endCall}, expected it to name ${createdId}`,
        )
      },
    },
    {
      name: 'a second session gets an id of its own',
      run: async ({ page, check }) => {
        const firstId = await page.evaluate(
          () =>
            window.__timer
              .sessions()
              .filter((s) => s.id !== 'sess-done')
              .map((s) => s.id)[0] ?? null,
        )
        await page.getByRole('button', { name: 'Start session' }).click()
        const ids = await page.evaluate(async () => {
          const end = Date.now() + 5000
          while (Date.now() < end) {
            const fresh = window.__timer.sessions().filter((s) => s.id !== 'sess-done')
            if (fresh.length >= 2) return fresh.map((s) => s.id)
            await new Promise((r) => setTimeout(r, 100))
          }
          return window.__timer
            .sessions()
            .filter((s) => s.id !== 'sess-done')
            .map((s) => s.id)
        })
        check(ids.length >= 2, `expected two created rows, saw ${ids.length}: ${ids.join(', ')}`)
        check(
          new Set(ids).size === ids.length,
          `two sessions share an id: ${ids.join(', ')} - canned ids cannot tell them apart`,
        )
        check(ids[0] === firstId, `the first session id changed from ${firstId} to ${ids[0]}`)
      },
    },
  ],
}
