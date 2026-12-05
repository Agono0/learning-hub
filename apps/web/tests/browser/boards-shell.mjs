/**
 * /boards is a page a person can use, or a page that only describes itself (shell list #2231).
 *
 * The claim this file checks, at 390 in both modes, is the one the page makes about itself: its
 * subtitle says a card is dragged into a column and that column's rule chip is applied to the task.
 * So three things have to be true on the page a person actually gets:
 *
 * 1. The board's structure is on screen even when there is nothing on it. A kanban page with no
 *    columns is a dashed box with a sentence pointing somewhere else; the columns and their chips
 *    are what teaches the page.
 * 2. There is a way to add a task from here, and it creates one (the same quick-capture form Today
 *    uses, not a second creation path).
 * 3. A card can be moved between columns, and the move sends the destination column's chip patch.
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
    const columns = Array.from(document.querySelectorAll('section[aria-label*="column"]')).map(
      (section) => ({
        label: section.getAttribute('aria-label') ?? '',
        heading: section.querySelector('h2')?.textContent?.trim() ?? '',
        chip: Array.from(section.querySelectorAll('p'))
          .map((p) => p.textContent?.trim() ?? '')
          .find((p) => p.startsWith('chip:')) ?? '',
        cards: Array.from(section.querySelectorAll('[role="listitem"]')).map(
          (row) => row.querySelector('p')?.textContent?.trim() ?? '',
        ),
        moveSelect: section.querySelector('select') !== null,
      }),
    )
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
          board.addButton?.position === 'fixed',
          `the add control floats over the board on a phone, position ${board.addButton?.position}`,
        )
        check(
          (board.addButton?.width ?? 0) >= 44 && (board.addButton?.height ?? 0) >= 44,
          `the add control is a 44px target, got ${board.addButton?.width}x${board.addButton?.height}`,
        )
        check(
          (board.addButton?.bottom ?? 0) >= 60,
          `the add control clears the phone's bottom nav, ${board.addButton?.bottom}px from the bottom`,
        )
        check(!board.scrollsSideways, 'the page does not scroll sideways at 390')

        await page.screenshot({ path: path.join(outDir, 'boards-empty-390-light.png'), fullPage: true })
        await look(page, DARK)
        await page.screenshot({ path: path.join(outDir, 'boards-empty-390-dark.png'), fullPage: true })
        await look(page, LIGHT)
      },
    },
    {
      name: 'the add control creates a task on the board itself',
      run: async ({ page, check, outDir }) => {
        await page.getByRole('button', { name: 'Add a task' }).click()
        await page.waitForSelector('[role="dialog"]')
        await page.screenshot({ path: path.join(outDir, 'boards-add-sheet-390-light.png'), fullPage: true })

        await page.getByRole('textbox', { name: 'Add a task' }).fill('Draft the spec #work')
        await page.getByRole('dialog').getByRole('button', { name: 'Add' }).click()
        await page.waitForFunction(() =>
          window.boardsShell.calls().some((c) => c.method === 'POST' && c.path === '/api/tasks'),
        )

        const created = await page.evaluate(() =>
          window.boardsShell.calls().filter((c) => c.method === 'POST' && c.path === '/api/tasks'),
        )
        check(created.length === 1, `one create call, got ${created.length}`)
        const unknown = await page.evaluate(() =>
          window.boardsShell.calls().filter((c) => c.path.startsWith('/api/') && !['/api/tasks', '/api/tasks-tags', '/api/tasks-projects'].includes(c.path)),
        )
        check(unknown.length === 0, `calls the stub does not answer: ${JSON.stringify(unknown)}`)
        const server = await page.evaluate(() => window.boardsShell.tasks())
        check(
          server.length === 1 && server[0]?.title === 'Draft the spec',
          `the stub server holds exactly the one task that was created: ${JSON.stringify(server.map((t) => t.title))}`,
        )
        check(
          created[0]?.body?.title === 'Draft the spec',
          `the task is created with the typed title and the parsed fields, body ${JSON.stringify(created[0]?.body)}`,
        )

        await page.waitForSelector('text=Draft the spec')
        const board = await readBoard(page)
        const backlog = board.columns.find((c) => c.heading === 'Backlog')
        check(
          backlog?.cards.includes('Draft the spec') === true,
          `the new task lands on the board without leaving it: ${JSON.stringify(backlog?.cards)}`,
        )
        await page.screenshot({ path: path.join(outDir, 'boards-after-add-390-light.png'), fullPage: true })
        await look(page, DARK)
        await page.screenshot({ path: path.join(outDir, 'boards-after-add-390-dark.png'), fullPage: true })
        await look(page, LIGHT)
      },
    },
    {
      name: 'a card moves between columns and the column rule is applied',
      run: async ({ page, check, outDir }) => {
        const high = page.locator('section[aria-label*="column"]').filter({ has: page.getByRole('heading', { name: 'High' }) })
        await high.locator('select').selectOption({ label: 'Draft the spec' })
        await page.waitForFunction(() =>
          window.boardsShell.calls().some((c) => c.method === 'PATCH'),
        )
        const patches = await page.evaluate(() =>
          window.boardsShell.calls().filter((c) => c.method === 'PATCH'),
        )
        const moved = await page.evaluate(() => window.boardsShell.tasks()[0])
        check(patches.length === 1, `one move request, got ${patches.length}`)
        const patched = patches[0]
        // What was sent, exactly: a PATCH to this task's own path, not another task's, with the High
        // chip's patch, and a status the stub answered with success.
        check(
          patched?.path === `/api/tasks/${moved?.id}`,
          `the move went to this task's path, got ${patched?.path} for task ${moved?.id}`,
        )
        check(
          patched?.body?.priority === 'high',
          `dropping into High applies the High chip: ${JSON.stringify(patched?.body)}`,
        )
        check(
          moved?.priority === 'high' && moved?.title === 'Draft the spec',
          `the stub server now holds the task with priority high: ${JSON.stringify(moved)}`,
        )
        const board = await readBoard(page)
        const highColumn = board.columns.find((c) => c.heading === 'High')
        check(
          highColumn?.cards.includes('Draft the spec') === true,
          `the card now sits in High: ${JSON.stringify(highColumn?.cards)}`,
        )
        // The move is only useful if the person sees where the card went: at 390 the destination
        // column is off screen, so the page scrolls it into view.
        await page.waitForTimeout(500)
        const seen = await page.evaluate(() => {
          const column = document.querySelector('[data-board-column="kanban-high"]')
          if (column === null) return null
          const rect = column.getBoundingClientRect()
          return { left: Math.round(rect.left), right: Math.round(rect.right), width: window.innerWidth }
        })
        check(
          seen !== null && seen.right > 0 && seen.left < seen.width,
          `the column the card moved into is on screen after the move: ${JSON.stringify(seen)}`,
        )
        await page.screenshot({ path: path.join(outDir, 'boards-after-move-390-light.png'), fullPage: true })
        await look(page, DARK)
        await page.screenshot({ path: path.join(outDir, 'boards-after-move-390-dark.png'), fullPage: true })
        await look(page, LIGHT)
      },
    },
  ],
}
