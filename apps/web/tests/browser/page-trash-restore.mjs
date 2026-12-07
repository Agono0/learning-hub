/**
 * The trash view's policy restore (#3811), photographed in English.
 *
 * A control that has only ever been rendered without a workspace has not been rendered: the restore
 * button is disabled until a workspace is open, and the answer it shows - which pages came back,
 * which stayed, and why - only exists after a workspace answers. So the entry mounts the real
 * `PageTrash` with `pages-active-workspace` set and answers the two API paths from fixtures, and
 * this spec shoots the three states a person can meet: the view as it opens, a restore that brought
 * some pages back and left others behind, and a restore where every page was refused.
 *
 * The sentence about decks, cards and notes is the server's (`contentRestoreStatement`), shown as it
 * arrives: full length, not shortened to fit.
 */
const aliases = {
  'next/link': 'apps/web/render-preview/stub-link.tsx',
  'next/navigation': 'apps/web/render-preview/stub-navigation.ts',
  '@/lib/transport': 'apps/web/render-preview/stub-transport.ts',
}

const NOT_COVERED = 'Decks, cards and notes are not restored'

export default {
  entry: 'apps/web/tests/browser/entries/page-trash-restore.tsx',
  viewport: { width: 1100, height: 900 },
  // The app's own stylesheet: without it the row's flex classes do nothing and the frame proves
  // nothing about layout. Built by `node apps/web/render-preview/build-css.mjs`.
  css: ['apps/web/render-preview/panel.css'],
  alias: aliases,
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  steps: [
    {
      name: 'the trash with a workspace open, restore beside empty trash',
      run: async ({ page, check }) => {
        await page.getByText('Biology notes').first().waitFor()
        const restore = page.getByRole('button', { name: 'Restore' }).first()
        check(await restore.isVisible(), 'the restore control is not visible with a workspace open')
        check(await restore.isEnabled(), 'the restore control is disabled with a workspace open')
        check(
          await page.getByText('Old syllabus').first().isVisible(),
          'the trash list did not render its rows',
        )
      },
    },
    {
      name: 'a restore that brings some back and leaves some behind',
      run: async ({ page, check }) => {
        await page.evaluate(() => window.trashHarness.restore('partial'))
        await page.getByRole('button', { name: 'Restore' }).first().click()
        await page.getByText(NOT_COVERED).first().waitFor()
        check(
          await page.getByText('2 pages restored, 3 pages left in the trash').first().isVisible(),
          'the counts do not say what came back and what did not',
        )
        check(
          await page.getByText(/deleted more than 30 days ago/).first().isVisible(),
          'a page that stayed gone does not name its reason',
        )
      },
    },
    {
      name: 'a restore where every page requested was refused',
      run: async ({ page, check }) => {
        await page.evaluate(() => window.trashHarness.restore('refused'))
        await page.getByRole('button', { name: 'Restore' }).first().click()
        await page.getByText('0 pages restored, 3 pages left in the trash').first().waitFor()
        check(
          await page.getByText('0 pages restored, 3 pages left in the trash').first().isVisible(),
          'a refused restore does not say plainly that nothing came back',
        )
      },
    },
  ],
}
