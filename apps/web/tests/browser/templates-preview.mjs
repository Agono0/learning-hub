/**
 * Render proof for /templates' preview entry point (#2584).
 *
 * A draft is made the way a reader makes one, then opened twice: through the row's preview action,
 * and through the row's title. What is checked is the state a person sees - preview mode on for the
 * first, the editor's own chrome for the second - so the screenshots show the difference the entry
 * point is for rather than one frame that could have been either.
 *
 * Build the stylesheet first: `node scripts/app-css.mjs` writes `.artifacts/app.css`.
 */
export default {
  entry: 'apps/web/tests/browser/entries/templates-preview.tsx',
  alias: { 'next/navigation': 'apps/web/tests/browser/entries/next-navigation-stub.ts' },
  css: ['.artifacts/app.css'],
  viewport: { width: 900, height: 1100 },
  steps: [
    {
      name: 'a draft opens in preview from its row',
      run: async ({ page, check }) => {
        await page.getByRole('button', { name: 'New template' }).first().click()
        await page.getByRole('button', { name: /Blank page/ }).click()
        await page.getByRole('button', { name: 'All drafts' }).click()
        await page.getByRole('button', { name: 'Preview mode' }).click()

        const preview = page.locator('[data-preview="on"]')
        await preview.waitFor({ state: 'attached' })
        check((await preview.count()) > 0, 'the editor opened in preview mode')

        const toggle = page.getByRole('button', { name: 'Preview mode' })
        check(
          (await toggle.getAttribute('aria-pressed')) === 'true',
          'the preview toggle reads as pressed',
        )
      },
    },
    {
      name: 'the same draft opened by its title keeps the editor chrome',
      run: async ({ page, check }) => {
        await page.getByRole('button', { name: 'All drafts' }).click()
        await page.getByRole('button', { name: /Untitled template/ }).click()

        const editing = page.locator('[data-preview="off"]')
        await editing.waitFor({ state: 'attached' })
        check((await editing.count()) > 0, 'the title opens the editor, not preview mode')
      },
    },
  ],
}
