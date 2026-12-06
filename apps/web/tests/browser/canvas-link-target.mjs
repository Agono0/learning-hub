/**
 * /canvas: the link gesture is a real control, in the state a reader starts in and in the state
 * while a connection is being drawn.
 *
 * The page audit (#2888) took the pointer-only drag away from a reader without a mouse. The link
 * gesture had the same shape: every other note answered a click and nothing else, and the fix is
 * not a role borrowed for the duration of the gesture but a real button on the note, reachable with
 * Tab and activated by Enter or Space the way any button is.
 *
 * What this file checks, at 360 and at 1280, on the page a person actually gets:
 *
 * 1. Before a connection starts, a note is a group with its own name, holds its textarea, and
 *    carries no link control at all.
 * 2. While a connection is being drawn, every other note carries a button named after the note it
 *    connects to, it sits inside the note's own box, it is a real button element, and it is
 *    focusable.
 * 3. Pressing Enter on that button draws the edge, which the panel then reports.
 *
 * Run: BROWSER_RENDER_CHROME=/usr/bin/google-chrome node scripts/browser-render.mjs apps/web/tests/browser/canvas-link-target.mjs
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

/** The app's stylesheet, compiled the way the app compiles it, so a class here means what it means. */
const APP_CSS = await postcss([tailwind()])
  .process(readFileSync('apps/web/app/globals.css', 'utf8'), { from: 'apps/web/app/globals.css' })
  .then((result) => result.css)

/** Everything the page shows about one note and its controls, read from the live DOM. */
const readNode = (page, label) =>
  page.evaluate((needle) => {
    const groups = Array.from(document.querySelectorAll('[role="group"]'))
    const node = groups.find((g) => (g.getAttribute('aria-label') ?? '').includes(needle))
    if (!node) return null
    const box = node.getBoundingClientRect()
    const buttons = Array.from(node.querySelectorAll('button')).map((b) => {
      const r = b.getBoundingClientRect()
      return {
        name: b.getAttribute('aria-label') ?? b.textContent?.trim() ?? '',
        tag: b.tagName,
        type: b.getAttribute('type'),
        visible: r.width > 0 && r.height > 0,
        width: Math.round(r.width),
        height: Math.round(r.height),
        insideNode:
          r.left >= box.left - 1 &&
          r.right <= box.right + 1 &&
          r.top >= box.top - 1 &&
          r.bottom <= box.bottom + 1,
        tabIndex: b.tabIndex,
      }
    })
    const board = node.closest('.overflow-clip, .overflow-hidden')
    const panel = document.querySelector('.panel')
    const boardBox = board ? board.getBoundingClientRect() : null
    const panelBox = panel ? panel.getBoundingClientRect() : null
    const inside = (inner, outer) =>
      inner !== null &&
      outer !== null &&
      inner.left >= outer.left - 1 &&
      inner.right <= outer.right + 1 &&
      inner.top >= outer.top - 1 &&
      inner.bottom <= outer.bottom + 1
    return {
      label: node.getAttribute('aria-label') ?? '',
      width: Math.round(box.width),
      height: Math.round(box.height),
      left: Math.round(box.left),
      top: Math.round(box.top),
      boardTop: boardBox !== null ? Math.round(boardBox.top) : null,
      // Where the note sits inside the board, which is the number a page reflow above the board
      // does not move and a canvas that scrolls itself does.
      offsetTop: boardBox !== null ? Math.round(box.top - boardBox.top) : null,
      textarea: node.querySelector('textarea') !== null,
      buttons,
      fitsViewport: box.right <= window.innerWidth + 1,
      insideBoard: inside(box, boardBox),
      panelFound: panelBox !== null,
      boardPanelOverlap:
        boardBox !== null && panelBox !== null
          ? Math.max(0, Math.round(Math.min(boardBox.bottom, panelBox.bottom) - Math.max(boardBox.top, panelBox.top)))
          : null,
    }
  }, label)

const edgePanel = (page) => page.evaluate(() => document.body.textContent ?? '')

export default {
  entry: 'apps/web/tests/browser/entries/canvas-link-target.tsx',
  viewport: { width: 1280, height: 1000 },
  steps: [
    {
      name: 'a note carries no link control until a connection starts',
      run: async ({ page, check, outDir }) => {
        await page.waitForSelector('select')
        // The page opens with no canvas, so the reader's first act is picking one from the dropdown.
        await page.selectOption('select', '1')
        await page.waitForSelector('[role="group"]')
        await page.addStyleTag({ content: APP_CSS })

        for (const width of [360, 1280]) {
          await page.setViewportSize({ width, height: width === 360 ? 900 : 1000 })
          const note = await readNode(page, 'seed note')
          check(note !== null, `the seed note is on the page at ${width}`)
          check(
            note.label.startsWith('Canvas item:'),
            `the note keeps its own name at ${width}, got "${note.label}"`,
          )
          check(note.textarea, `the note still holds its textarea at ${width}`)
          check(
            note.buttons.every((b) => !b.name.startsWith('Connect to note')),
            `no link control before a connection starts at ${width}: ${JSON.stringify(note.buttons)}`,
          )
          check(
            note.fitsViewport,
            `the note's own box sits inside the viewport at ${width}: ${note.width}px wide`,
          )
          check(note.insideBoard, `the note sits inside the board at ${width}`)
          check(note.panelFound, `the edges panel is on the page at ${width}`)
          check(
            note.boardPanelOverlap === 0,
            `the board and the edges panel share no space at ${width}, ${note.boardPanelOverlap}px of overlap`,
          )
          await page.screenshot({ path: path.join(outDir, `canvas-normal-${width}.png`) })
        }
      },
    },
    {
      name: 'the other note offers a real, reachable button while a connection is being drawn',
      run: async ({ page, check, outDir }) => {
        await page.getByRole('button', { name: 'Connect two items' }).click()
        await page.waitForSelector('button:has-text("Connect to note")')

        for (const width of [360, 1280]) {
          await page.setViewportSize({ width, height: width === 360 ? 900 : 1000 })
          const note = await readNode(page, 'second note')
          check(note !== null, `the second note is on the page at ${width}`)
          const control = note.buttons.find((b) => b.name === 'Connect to note second note')
          check(control !== undefined, `the note names its target at ${width}: ${JSON.stringify(note.buttons)}`)
          check(control.tag === 'BUTTON', `the control is a button element at ${width}, got ${control.tag}`)
          check(control.type === 'button', `the control is type=button at ${width}, got ${control.type}`)
          check(control.visible, `the control is on screen at ${width}, ${control.width}x${control.height}`)
          check(
            control.height >= 24,
            `the control is a real target, not a hairline, at ${width}: ${control.height}px tall`,
          )
          check(
            control.insideNode,
            `the control sits inside the note's own box at ${width}: note ${note.width}x${note.height}`,
          )
          check(control.tabIndex >= 0, `the control is in the tab order at ${width}, tabIndex ${control.tabIndex}`)
          check(note.insideBoard, `the note sits inside the board while armed at ${width}`)
          check(
            note.boardPanelOverlap === 0,
            `the board and the edges panel share no space while armed at ${width}, ${note.boardPanelOverlap}px`,
          )
          check(
            note.textarea,
            `the note can still be edited while a connection is drawn at ${width}`,
          )
          await page.screenshot({ path: path.join(outDir, `canvas-armed-${width}.png`) })
        }
      },
    },
    {
      name: 'pressing Enter on the control draws the edge',
      run: async ({ page, check, outDir }) => {
        await page.setViewportSize({ width: 1280, height: 1000 })
        // Focusing and activating a control inside the board must not move the board's content: the
        // clipping box is not a scroll container, so a focused note cannot slide the canvas.
        const before = await readNode(page, 'seed note')
        check(before !== null, 'the seed note is on the page before the keys')
        // The first activation picks the note the connection starts from, the second draws it, so
        // both halves of the gesture are driven from the keyboard here.
        const source = page.getByRole('button', { name: 'Connect to note seed note' })
        await source.focus()
        const focusedSource = await page.evaluate(() => {
          const el = document.activeElement
          if (!el) return ''
          return el.getAttribute('aria-label') ?? el.textContent?.trim() ?? ''
        })
        check(
          focusedSource === 'Connect to note seed note',
          `focus lands on the source control, got "${focusedSource}"`,
        )
        await page.keyboard.press('Enter')
        await page.waitForTimeout(120)

        const target = page.getByRole('button', { name: 'Connect to note second note' })
        await target.focus()
        const focused = await page.evaluate(() => {
          const el = document.activeElement
          if (!el) return ''
          return el.getAttribute('aria-label') ?? el.textContent?.trim() ?? ''
        })
        check(focused === 'Connect to note second note', `focus lands on the target control, got "${focused}"`)
        await page.keyboard.press('Enter')
        await page.waitForTimeout(120)

        const text = await edgePanel(page)
        check(/Edges \(1\)/.test(text), `the panel reports one edge: ${text.replace(/\n+/g, ' | ').slice(0, 400)}`)
        check(
          text.includes('seed note \u2192 second note'),
          'the edge reads from the seed note to the second note',
        )
        const after = await readNode(page, 'seed note')
        check(
          after !== null && after.offsetTop === before.offsetTop,
          `the note did not move inside the board when its control took the focus: ${before.offsetTop} to ${after?.offsetTop}`,
        )
        check(after.insideBoard, 'the note still sits inside the board after the keys')
        await page.screenshot({ path: path.join(outDir, 'canvas-linked-1280.png') })
      },
    },
  ],
}
