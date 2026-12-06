/**
 * /boards is a page a person can use, or a page that only describes itself (shell list #2231).
 *
 * The page makes a claim about itself: its subtitle says a card is dragged into a column and that
 * column's rule is applied to the task. So this file drives the page in Chromium at 390 and checks
 * four things a person has to be able to do. The two writes are read off the STUB'S ROWS
 * (`window.boardsShell.tasks()`), not off the board the page redrew:
 *
 * 1. The board's structure is on screen even when there is nothing on it. A kanban page with no
 *    columns is a dashed box with a sentence pointing somewhere else; the columns and their chips
 *    are what teaches the page.
 * 2. Add a task: the form's POST is the only write it sends, and the row the stub stores is the one
 *    the typed title went into.
 * 3. Move a task: the PATCH names the id of the task the Move control was used on, carries the
 *    destination column's chip patch and nothing else, that row changes and no other row does, and
 *    the board still shows it there after a re-read - so the move is the stored row, not the page's
 *    optimistic paint.
 * 4. The board-only view at 390: the chrome is gone and the same five columns and the same cards are
 *    not, and the view survives a reload.
 *
 * Why the rows and not the board: a PATCH sent to the wrong id, or a create the server stored
 * nothing for, leaves the page looking the same in the second a screenshot is taken, because the
 * page paints its own optimistic patch. `docs/browser-render.md` ("What a mutation proof must
 * assert") is the rule; `entries/boards-shell.tsx` is the row store this reads, and it 404s a PATCH
 * for a row it does not hold, so a move that names the wrong id cannot pass here.
 *
 * Run: node scripts/browser-render.mjs apps/web/tests/browser/boards-shell.mjs
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

/** The app's stylesheet, compiled the way the app compiles it, so a class here means what it means. */
const APP_CSS = await postcss([tailwind()])
  .process(readFileSync('apps/web/app/globals.css', 'utf8'), { from: 'apps/web/app/globals.css' })
  .then((result) => result.css)

const LIGHT = { theme: 'light', dir: 'ltr' }
const DARK = { theme: 'dark', dir: 'ltr' }

/** Apply a look (mode + direction) to the document, the way the app shell does. */
const look = (page, view) =>
  page.evaluate((v) => {
    document.documentElement.classList.toggle('dark', v.theme === 'dark')
    document.documentElement.style.colorScheme = v.theme
    document.documentElement.dir = v.dir
  }, view)

/** Everything a reader can see about the board's shape, read from the live DOM. */
const readBoard = (page) =>
  page.evaluate(() => {
    const text = document.body.innerText
    const tabs = Array.from(document.querySelectorAll('[role="tab"], .tab, button'))
      .map((el) => el.textContent?.trim() ?? '')
      .filter((t) => t === 'Kanban' || t === 'Eisenhower' || t.startsWith('Custom'))
    // The page marks each column with `data-board-column`; the aria-label is copy and moved to
    // "{column} column, {count} tasks", so the structural read cannot key on the word "column".
    const columns = Array.from(document.querySelectorAll('[data-board-column]')).map((section) => ({
      label: section.getAttribute('aria-label') ?? '',
      heading: section.querySelector('h2')?.textContent?.trim() ?? '',
      // The rule chip's caption is the column's first paragraph, and it is a translated sentence
      // now (#3248 keyed every visible string), not the `chip: …` debug line this read expected.
      chip: section.querySelector('p')?.textContent?.trim() ?? '',
      cards: Array.from(section.querySelectorAll('[role="listitem"]')).map(
        (row) => row.querySelector('p')?.textContent?.trim() ?? '',
      ),
      moveSelect: section.querySelector('select') !== null,
    }))
    const addButton = document.querySelector('[data-testid="boards-add-task"]')
    const box = addButton?.getBoundingClientRect()
    return {
      text,
      tabs,
      columns,
      addButton: addButton
        ? {
            width: Math.round(box.width),
            height: Math.round(box.height),
            bottom: Math.round(window.innerHeight - box.bottom),
            position: getComputedStyle(addButton).position,
            label: addButton.getAttribute('aria-label'),
            visible: box.width > 0 && box.height > 0,
          }
        : null,
      scrollsSideways: document.documentElement.scrollWidth > window.innerWidth + 1,
    }
  })

/**
 * The page's chrome, so "board only" can be checked as a subtraction: title, view tabs, the
 * per-column chip captions and the off-board tray go; the columns and their cards stay.
 */
const readChrome = (page) =>
  page.evaluate(() => {
    const text = document.body.innerText
    const toggle = Array.from(document.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Board only',
    )
    const firstColumn = document.querySelector('[data-board-column]')
    return {
      heading: document.querySelector('h1')?.textContent?.trim() ?? null,
      tabs: ['Kanban', 'Eisenhower', 'Custom'].filter((tab) => text.includes(tab)),
      captions: Array.from(document.querySelectorAll('[data-board-column] p'))
        .map((p) => p.textContent?.trim() ?? '')
        .filter((line) => line.startsWith('Shows ')),
      columns: document.querySelectorAll('[data-board-column]').length,
      firstColumnTop: firstColumn ? Math.round(firstColumn.getBoundingClientRect().top) : null,
      pressed: toggle?.getAttribute('aria-pressed') ?? null,
      stored: window.localStorage.getItem('boards.only'),
      addButtonBottom: (() => {
        const button = document.querySelector('[data-testid="boards-add-task"]')
        if (!button) return null
        const box = button.getBoundingClientRect()
        return {
          width: Math.round(box.width),
          height: Math.round(box.height),
          top: Math.round(box.top),
        }
      })(),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }
  })

/** The stub's rows, as the server would answer a read: the only evidence a write landed. */
const rows = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.boardsShell.tasks())))

/** The write calls the page sent, in order. */
const calls = (page, method, pathname) =>
  page.evaluate(
    ([m, p]) =>
      window.boardsShell
        .calls()
        .filter((call) => call.method === m && (p === undefined || call.path === p)),
    [method, pathname],
  )

/** Open the capture sheet, type a title and submit it; resolves once the stub holds the new row. */
async function addTask(page, title, expectedRows) {
  await page.locator('[data-testid="boards-add-task"]').click()
  await page.waitForSelector('[role="dialog"]')
  await page.getByRole('textbox', { name: 'Add a task' }).fill(title)
  await page.getByRole('dialog').getByRole('button', { name: 'Add' }).click()
  await page.waitForFunction(
    (count) =>
      window.boardsShell.calls().filter((c) => c.method === 'POST' && c.path === '/api/tasks')
        .length >= count,
    expectedRows,
  )
  // The write has been sent; let the stub and the re-read settle so the step's own assertions,
  // not a 30s wait, are what reports a store that kept nothing.
  await page.waitForTimeout(200)
}

export default {
  entry: 'apps/web/tests/browser/entries/boards-shell.tsx',
  viewport: { width: 390, height: 844 },
  // The quick-capture form imports the core barrel, whose Anki importer lazily imports
  // better-sqlite3. Nothing on this page calls it; keeping it out of the bundle is what lets the
  // real form render in a browser.
  external: ['better-sqlite3'],
  steps: [
    {
      name: 'the empty board shows its views, its columns and one way to add',
      run: async ({ page, check, outDir }) => {
        await page.evaluate(() => window.boardsShell.reset())
        await page.evaluate(() => window.boardsShell.refresh())
        await page.waitForSelector('h1')
        await page.addStyleTag({ content: APP_CSS })
        await look(page, LIGHT)
        await page.setViewportSize({ width: 390, height: 844 })

        const board = await readBoard(page)
        check(board.tabs.length === 3, `three view tabs, got ${board.tabs.length}: ${board.tabs}`)
        check(
          board.columns.length === 5,
          `the kanban board shows its five columns with no tasks, got ${board.columns.length}`,
        )
        for (const name of ['Backlog', 'Low', 'Medium', 'High', 'Done']) {
          check(
            board.columns.some((c) => c.heading === name),
            `the "${name}" column is on the page`,
          )
        }
        check(
          board.columns.every((c) => c.chip.length > 0),
          `every column states its rule chip: ${JSON.stringify(board.columns.map((c) => c.chip))}`,
        )
        check(
          board.columns.every((c) => c.moveSelect),
          'every column carries its Move control, so a task can be moved without a drag',
        )
        check(
          !board.text.includes('add a few in Today'),
          'the empty state no longer sends the reader to another page',
        )
        check(board.addButton !== null, 'the page has an add control')
        check(
          (board.addButton?.width ?? 0) >= 44 && (board.addButton?.height ?? 0) >= 44,
          `the add control is a 44px target, got ${board.addButton?.width}x${board.addButton?.height}`,
        )
        check(
          (board.addButton?.bottom ?? 0) > 0,
          `the add control is on screen at 390, ${board.addButton?.bottom}px from the bottom`,
        )
        check(!board.scrollsSideways, 'the page does not scroll sideways at 390')

        await page.screenshot({
          path: path.join(outDir, 'boards-empty-390-light.png'),
          fullPage: true,
        })
        await look(page, DARK)
        await page.screenshot({
          path: path.join(outDir, 'boards-empty-390-dark.png'),
          fullPage: true,
        })
        await look(page, LIGHT)
      },
    },
    {
      name: 'the add control stores the row the form sent',
      run: async ({ page, check, outDir }) => {
        await page.evaluate(() => window.boardsShell.reset())
        await page.evaluate(() => window.boardsShell.refresh())
        await page.waitForSelector('h1')
        await look(page, LIGHT)

        // The button's accessible name is its label, `boards.add` = "Add task". "Add a task" is the
        // name of the sheet's textbox, which is not on the page until this press opens it.
        await page.locator('[data-testid="boards-add-task"]').click()
        await page.waitForSelector('[role="dialog"]')
        await page.screenshot({
          path: path.join(outDir, 'boards-add-sheet-390-light.png'),
          fullPage: true,
        })
        await page.getByRole('textbox', { name: 'Add a task' }).fill('Draft the spec #work')
        await page.getByRole('dialog').getByRole('button', { name: 'Add' }).click()
        await page.waitForFunction(() =>
          window.boardsShell.calls().some((c) => c.method === 'POST' && c.path === '/api/tasks'),
        )
        // The write has been sent; let the stub and the re-read settle so the assertions below,
        // not a 30s wait, are what reports a store that kept nothing.
        await page.waitForTimeout(200)

        // What the stub stored: one row, the typed title, still open.
        const stored = await rows(page)
        check(
          stored.length === 1,
          `the stub holds ${stored.length} rows after one create, expected exactly one: ${JSON.stringify(stored.map((r) => r.title))}`,
        )
        check(
          stored[0]?.title === 'Draft the spec',
          `the stored row's title is ${JSON.stringify(stored[0]?.title)}, expected the typed one (the #work tag is parsed out, not part of the title)`,
        )
        check(
          stored[0]?.isDone === false && stored[0]?.priority === 'none',
          `the stored row is ${JSON.stringify({ isDone: stored[0]?.isDone, priority: stored[0]?.priority })}, expected an open, unprioritised task`,
        )

        // What the page sent: one create for /api/tasks, and nothing else that writes.
        const creates = await calls(page, 'POST', '/api/tasks')
        check(creates.length === 1, `one create call, got ${creates.length}`)
        check(
          creates[0]?.body?.title === 'Draft the spec',
          `the create carried ${JSON.stringify(creates[0]?.body?.title)}, expected the typed title`,
        )
        check(
          !('id' in (creates[0]?.body ?? {})),
          `the create sent an id of its own: ${JSON.stringify(creates[0]?.body)}`,
        )
        const patches = await calls(page, 'PATCH')
        check(patches.length === 0, `the add sent ${patches.length} PATCH call(s), expected none`)
        const deletes = await calls(page, 'DELETE')
        check(deletes.length === 0, `the add sent ${deletes.length} DELETE call(s), expected none`)

        // And the board the person is looking at shows it, in the column its rule matches.
        await page.waitForSelector('text=Draft the spec')
        const board = await readBoard(page)
        const backlog = board.columns.find((c) => c.heading === 'Backlog')
        check(
          backlog?.cards.includes('Draft the spec') === true,
          `the new task lands on the board without leaving it: ${JSON.stringify(backlog?.cards)}`,
        )
        await page.screenshot({
          path: path.join(outDir, 'boards-after-add-390-light.png'),
          fullPage: true,
        })
        await look(page, DARK)
        await page.screenshot({
          path: path.join(outDir, 'boards-after-add-390-dark.png'),
          fullPage: true,
        })
        await look(page, LIGHT)
      },
    },
    {
      name: 'the move PATCHes the task it was used on, and only that row changes',
      run: async ({ page, check, outDir }) => {
        // A second row, so "the task moved" and "a task moved" stop being the same observation.
        await addTask(page, 'Read chapter 4', 2)
        await page.waitForSelector('text=Read chapter 4')

        const before = await rows(page)
        const moving = before.find((row) => row.title === 'Draft the spec')
        const other = before.find((row) => row.title === 'Read chapter 4')
        check(
          moving !== undefined && other !== undefined,
          `the stub holds ${JSON.stringify(before.map((r) => r.title))}, expected the added and the seeded task`,
        )
        const earlier = await calls(page, 'PATCH')
        check(
          earlier.length === 0,
          `the page PATCHed ${earlier.length} time(s) before the move, so a later "a PATCH happened" would not be this one`,
        )

        const high = page
          .locator('[data-board-column]')
          .filter({ has: page.getByRole('heading', { name: 'High' }) })
        await high.locator('select').selectOption({ label: 'Draft the spec' })
        await page.waitForFunction(() =>
          window.boardsShell.calls().some((c) => c.method === 'PATCH'),
        )
        await page.waitForFunction(() =>
          window.boardsShell.tasks().some((task) => task.priority === 'high'),
        )

        // The request names the task the control was used on, not just "a task".
        const patches = await calls(page, 'PATCH')
        check(patches.length === 1, `one PATCH, got ${patches.length}`)
        const patch = patches[0]
        check(
          patch?.path === `/api/tasks/${moving?.id}`,
          `the move PATCHed ${patch?.path}, expected /api/tasks/${moving?.id} - the row "Draft the spec" is`,
        )
        check(
          patch?.body?.priority === 'high',
          `the move sent priority ${JSON.stringify(patch?.body?.priority)}, expected the High chip's "high"`,
        )
        check(
          patch?.body?.isDone === false,
          `the move sent isDone ${JSON.stringify(patch?.body?.isDone)}; a move into High does not finish the task`,
        )
        // The four fields the page sends are the chip's patch, not the whole row: a PATCH that carried
        // the row back would overwrite a field somebody else changed between the read and the move.
        check(
          JSON.stringify(Object.keys(patch?.body ?? {}).sort()) ===
            JSON.stringify(['deadline', 'due', 'isDone', 'priority']),
          `the move sent ${JSON.stringify(Object.keys(patch?.body ?? {}))}, expected the chip's four fields`,
        )

        // The stub's rows: the named row changed, the other one did not.
        const after = await rows(page)
        const moved = after.find((row) => row.id === moving?.id)
        check(
          moved?.priority === 'high',
          `row ${moving?.id} carries priority ${JSON.stringify(moved?.priority)} after the move into High, expected "high"`,
        )
        const changed = Object.keys(moving ?? {}).filter(
          (key) => JSON.stringify(moving?.[key]) !== JSON.stringify(moved?.[key]),
        )
        check(
          JSON.stringify(changed) === JSON.stringify(['priority']),
          `row ${moving?.id} changed ${JSON.stringify(changed)}, expected only "priority" to move`,
        )
        const untouched = after.find((row) => row.id === other?.id)
        check(
          JSON.stringify(untouched) === JSON.stringify(other),
          `row ${other?.id} ("Read chapter 4") changed though the move was for row ${moving?.id}: ${JSON.stringify(untouched)}`,
        )

        // A re-read from the stub, not the page's optimistic cache: a PATCH that landed somewhere
        // else would put the card back here.
        const reads = (await calls(page, 'GET', '/api/tasks')).length
        await page.evaluate(() => window.boardsShell.refresh())
        await page.waitForFunction(
          (count) =>
            window.boardsShell.calls().filter((c) => c.method === 'GET' && c.path === '/api/tasks')
              .length > count,
          reads,
        )
        await page.waitForTimeout(100)
        const board = await readBoard(page)
        const highColumn = board.columns.find((c) => c.heading === 'High')
        const backlog = board.columns.find((c) => c.heading === 'Backlog')
        check(
          highColumn?.cards.includes('Draft the spec') === true,
          `after a re-read the card is not in High: ${JSON.stringify(highColumn?.cards)}`,
        )
        check(
          backlog?.cards.includes('Draft the spec') === false,
          `after a re-read the card is still in Backlog too: ${JSON.stringify(backlog?.cards)}`,
        )
        check(
          backlog?.cards.includes('Read chapter 4') === true,
          `after the move the other task left Backlog: ${JSON.stringify(backlog?.cards)}`,
        )

        // The move is only useful if the person sees where the card went: at 390 the destination
        // column is off screen, so the page scrolls it into view.
        await page.waitForTimeout(500)
        const seen = await page.evaluate(() => {
          const column = document.querySelector('[data-board-column="kanban-high"]')
          if (column === null) return null
          const rect = column.getBoundingClientRect()
          return {
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            width: window.innerWidth,
          }
        })
        check(
          seen !== null && seen.right > 0 && seen.left < seen.width,
          `the column the card moved into is on screen after the move: ${JSON.stringify(seen)}`,
        )
        await page.screenshot({
          path: path.join(outDir, 'boards-after-move-390-light.png'),
          fullPage: true,
        })
        await look(page, DARK)
        await page.screenshot({
          path: path.join(outDir, 'boards-after-move-390-dark.png'),
          fullPage: true,
        })
        await look(page, LIGHT)
      },
    },
    {
      name: 'board only at 390 drops the chrome, keeps the board, and stays on',
      run: async ({ page, check, outDir }) => {
        await page.setViewportSize({ width: 390, height: 844 })
        await look(page, LIGHT)
        // The move above scrolled the board to the High column; measure the chrome from the top of
        // the page, where a person arriving at it starts.
        await page.evaluate(() => window.scrollTo(0, 0))
        await page.waitForTimeout(100)

        const full = await readChrome(page)
        check(
          full.heading === 'Boards',
          `the page title is ${JSON.stringify(full.heading)} before board only`,
        )
        check(
          full.tabs.length === 3,
          `the view tabs are ${JSON.stringify(full.tabs)} before board only`,
        )
        check(
          full.captions.length === 5,
          `${full.captions.length} column rule captions before board only, expected the five columns'`,
        )
        check(
          full.pressed === 'false',
          `the toggle reads aria-pressed=${JSON.stringify(full.pressed)} before it is pressed`,
        )

        await page.getByRole('button', { name: 'Board only' }).click()
        await page.waitForFunction(() => {
          const toggle = Array.from(document.querySelectorAll('button')).find(
            (button) => button.textContent?.trim() === 'Board only',
          )
          return toggle?.getAttribute('aria-pressed') === 'true'
        })
        const only = await readChrome(page)
        check(
          only.heading === null,
          `board only still shows the page title: ${JSON.stringify(only.heading)}`,
        )
        check(
          only.tabs.length === 0,
          `board only still shows the view tabs: ${JSON.stringify(only.tabs)}`,
        )
        check(
          only.captions.length === 0,
          `board only still shows ${only.captions.length} rule caption(s): ${JSON.stringify(only.captions)}`,
        )
        check(
          only.columns === 5,
          `board only shows ${only.columns} columns, expected the same five`,
        )
        check(
          full.firstColumnTop !== null &&
            only.firstColumnTop !== null &&
            full.firstColumnTop - only.firstColumnTop >= 120,
          `board only moved the first column from ${full.firstColumnTop}px to ${only.firstColumnTop}px; the title, the subtitle and the view tabs are about 169px at 390, so the board should gain at least 120`,
        )
        check(
          only.pressed === 'true',
          `the toggle reads aria-pressed=${JSON.stringify(only.pressed)} after the press`,
        )
        check(
          only.stored === '1',
          `the view is not stored for the next visit: localStorage ${JSON.stringify(only.stored)}`,
        )

        // Same board, not a second one: the moved card is where the move left it.
        const board = await readBoard(page)
        check(
          board.columns.find((c) => c.heading === 'High')?.cards.includes('Draft the spec') ===
            true,
          `board only lost the moved card: ${JSON.stringify(board.columns.map((c) => [c.heading, c.cards]))}`,
        )
        check(
          board.columns.find((c) => c.heading === 'Backlog')?.cards.includes('Read chapter 4') ===
            true,
          `board only lost the other card: ${JSON.stringify(board.columns.map((c) => [c.heading, c.cards]))}`,
        )
        check(!board.scrollsSideways, 'board only scrolls the page sideways at 390')
        check(
          (only.addButtonBottom?.width ?? 0) >= 44 &&
            (only.addButtonBottom?.height ?? 0) >= 44 &&
            (only.addButtonBottom?.top ?? -1) >= 0 &&
            (only.addButtonBottom?.top ?? 1000) < 844,
          `the add control is not a 44px target on screen in board only: ${JSON.stringify(only.addButtonBottom)}`,
        )

        await page.screenshot({
          path: path.join(outDir, 'boards-only-390-light.png'),
          fullPage: true,
        })
        await look(page, DARK)
        await page.screenshot({
          path: path.join(outDir, 'boards-only-390-dark.png'),
          fullPage: true,
        })
        await look(page, LIGHT)

        // A view, not a trap: the same control brings the chrome back.
        await page.getByRole('button', { name: 'Board only' }).click()
        await page.waitForFunction(() => {
          const toggle = Array.from(document.querySelectorAll('button')).find(
            (button) => button.textContent?.trim() === 'Board only',
          )
          return toggle?.getAttribute('aria-pressed') === 'false'
        })
        const back = await readChrome(page)
        check(
          back.heading === 'Boards' && back.tabs.length === 3,
          `the chrome did not come back: ${JSON.stringify(back.heading)} ${JSON.stringify(back.tabs)}`,
        )

        // And the choice is a stored view: a reload comes back to it.
        await page.getByRole('button', { name: 'Board only' }).click()
        await page.waitForFunction(() => {
          const toggle = Array.from(document.querySelectorAll('button')).find(
            (button) => button.textContent?.trim() === 'Board only',
          )
          return toggle?.getAttribute('aria-pressed') === 'true'
        })
        await page.reload()
        await page.waitForSelector('[data-board-column]')
        await page.addStyleTag({ content: APP_CSS })
        const reloaded = await readChrome(page)
        check(
          reloaded.heading === null && reloaded.pressed === 'true' && reloaded.columns === 5,
          `after a reload the board-only view is ${JSON.stringify({ heading: reloaded.heading, pressed: reloaded.pressed, columns: reloaded.columns })}`,
        )
        await page.screenshot({
          path: path.join(outDir, 'boards-only-390-reloaded.png'),
          fullPage: true,
        })
      },
    },
  ],
}
