/**
 * #1611 in a real browser: the task list scrolls from the keyboard once it has focus.
 *
 * happy-dom has no layout, so scrollHeight and scrollTop stay 0 there and no test in that
 * environment can measure a scroll. This measures it.
 */
export default {
  entry: 'apps/web/tests/browser/entries/windowed-list.tsx',
  viewport: { width: 1000, height: 600 },
  steps: [
    {
      name: 'the scrolling box takes focus and has somewhere to scroll',
      run: async ({ page, check }) => {
        const facts = await page.evaluate(() => {
          const list = document.querySelector('[role="list"]')
          list.focus()
          return {
            focused: document.activeElement === list,
            tabIndex: list.getAttribute('tabindex'),
            overflowY: getComputedStyle(list).overflowY,
            scrollHeight: list.scrollHeight,
            clientHeight: list.clientHeight,
            scrollTop: list.scrollTop,
          }
        })
        check(facts.focused, 'the list did not take focus')
        check(facts.tabIndex === '0', `tabindex is ${facts.tabIndex}, expected 0`)
        check(facts.overflowY === 'auto', `overflowY is ${facts.overflowY}, expected auto`)
        check(
          facts.scrollHeight > facts.clientHeight,
          `nothing to scroll: scrollHeight ${facts.scrollHeight} vs clientHeight ${facts.clientHeight}`,
        )
        check(facts.scrollTop === 0, `the list started at scrollTop ${facts.scrollTop}, expected 0`)
      },
    },
    {
      name: 'PageDown scrolls the list and focus stays on it',
      run: async ({ page, check }) => {
        await page.keyboard.press('PageDown')
        await page.waitForTimeout(400)
        const facts = await page.evaluate(() => {
          const list = document.querySelector('[role="list"]')
          return { scrollTop: list.scrollTop, focused: document.activeElement === list }
        })
        check(facts.scrollTop > 0, `scrollTop stayed at ${facts.scrollTop} after PageDown`)
        check(facts.focused, 'focus left the list after PageDown')
      },
    },
  ],
}
