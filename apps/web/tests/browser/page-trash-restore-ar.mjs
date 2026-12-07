/**
 * The trash view's policy restore (#3811), photographed in Arabic: the same three states, with the document set to `dir="rtl"` and the locale stored as `ar`. The sentence about decks, cards and notes is the server's English string, so what it looks like here is what a person reading Arabic actually sees.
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
      name: 'the trash with a workspace open (Arabic)',
      run: async ({ page, check }) => {
        await page.evaluate(() => window.trashHarness.locale('ar'))
        await page.getByText('Biology notes').first().waitFor()
        const dir = await page.evaluate(() => document.documentElement.dir)
        check(dir === 'rtl', `the document direction is ${dir}, expected rtl`)
        // The catalog chunk, not just the direction: the page's own words are Arabic.
        check(
          await page.getByText('سلة المحذوفات').first().isVisible(),
          'the page title is not Arabic: the catalog chunk did not load',
        )
        const restore = page.getByRole('button', { name: 'استرجاع' }).first()
        check(await restore.isVisible(), 'the Arabic restore control is not visible')
      },
    },
    {
      name: 'a restore that brings some back and leaves some behind (Arabic)',
      run: async ({ page, check }) => {
        await page.evaluate(() => window.trashHarness.restore('partial'))
        await page.getByRole('button', { name: 'استرجاع' }).first().click()
        await page.getByText('ما عاد من المحذوف').first().waitFor()
        check(
          await page.getByText(/استُعيدت/).first().isVisible(),
          'the counts are not Arabic',
        )
        check(
          await page.getByText(/حُذفت قبل أكثر من/).first().isVisible(),
          'a page that stayed gone does not name its reason in Arabic',
        )
        check(
          await page.getByText(/لا تُستعاد المجموعات والبطاقات والملاحظات/).first().isVisible(),
          'the not-covered sentence is not Arabic',
        )
      },
    },
    {
      name: 'a restore where every page requested was refused (Arabic)',
      run: async ({ page, check }) => {
        await page.evaluate(() => window.trashHarness.restore('refused'))
        await page.getByRole('button', { name: 'استرجاع' }).first().click()
        await page.getByText('لم تُستعد صفحة').first().waitFor()
        check(
          await page.getByText('لم تُستعد صفحة').first().isVisible(),
          'a refused restore does not say plainly that nothing came back',
        )
      },
    },
  ],
}
