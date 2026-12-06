/**
 * `POST /api/cards` appends the card it was sent, and the next read carries it (#3276).
 *
 * The entry is the render-preview fixture, mounted as it is: `cards-entry.tsx` holds the twelve
 * cards every read answers from, computes the new id, and exposes the rows on
 * `window.cardsHarness.cards()`. So this asserts the fixture's row, not the page's picture: the card
 * that was typed is in the list with the computed id, the row nobody touched did not move, and a
 * later `/api/cards/browser` read answers with the new card in it.
 *
 * Read only: this spec has not been run by us. What would make it fail: delete the `cards.unshift`
 * block in `cards-entry.tsx` (the POST answering `{ ok: true, card: { id, deckId } }` without
 * storing anything, which is what it used to do) and every check below goes red at the same head.
 */
const aliases = {
  'next/link': 'apps/web/render-preview/stub-link.tsx',
  'next/navigation': 'apps/web/render-preview/stub-navigation.ts',
  '@/lib/transport': 'apps/web/render-preview/stub-transport.ts',
}

const FRONT = 'What does the Golgi apparatus package?'

export default {
  entry: 'apps/web/render-preview/cards-entry.tsx',
  viewport: { width: 900, height: 900 },
  alias: aliases,
  external: ['node:*', 'fs', 'path', 'url', 'better-sqlite3'],
  steps: [
    {
      name: 'the deck filter brings the list up',
      run: async ({ page, check }) => {
        // The browser reads nothing until a filter is set (CBR-002 rule 4), so the deck filter is
        // the first control a person touches.
        await page.locator('select').first().selectOption({ label: 'Biology' })
        await page.getByText('What does the mitochondrion make?').first().waitFor()
        const rows = await page.evaluate(() => window.cardsHarness.cards().length)
        check(rows === 12, `the fixture holds ${rows} cards, expected the twelve it seeds`)
      },
    },
    {
      name: 'adding a card stores it under the computed id and the next read carries it',
      run: async ({ page, check }) => {
        const before = await page.evaluate(() =>
          window.cardsHarness.cards().map((card) => ({
            id: card.id,
            preview: card.preview,
            deckId: card.deckId,
          })),
        )
        await page.getByRole('button', { name: 'Add a card' }).first().click()
        const sheet = page.getByRole('dialog')
        await sheet.waitFor()
        await page.getByPlaceholder('The question or prompt').fill(FRONT)
        await page.getByPlaceholder('The answer').fill('Proteins, into vesicles.')
        await sheet.getByRole('button', { name: 'Add card', exact: true }).click()
        await page.getByText('Card added.').first().waitFor()

        const after = await page.evaluate(() =>
          window.cardsHarness.cards().map((card) => ({
            id: card.id,
            preview: card.preview,
            deckId: card.deckId,
          })),
        )
        const made = after.find((card) => card.preview === FRONT)
        check(Boolean(made), 'the fixture holds no card with the typed front after the save')
        check(
          after.length === before.length + 1,
          `the fixture went from ${before.length} to ${after.length} cards, expected exactly one more`,
        )
        if (made) {
          const highest = Math.max(...before.map((card) => card.id))
          check(
            made.id === highest + 1,
            `the stored card's id is ${made.id}, expected the computed ${highest + 1}`,
          )
          check(made.deckId === 1, `the stored card is in deck ${made.deckId}, expected 1`)
        }
        // The row the save was not for did not move.
        const first = before[0]
        const still = after.find((card) => card.id === first.id)
        check(
          Boolean(still) && still.preview === first.preview,
          `card ${first.id} changed though the save was not for it`,
        )
        // And the next read answers with the new card, not only the response that made it.
        const read = await page.evaluate(async () => {
          const res = await fetch('/api/cards/browser?deck=1')
          return res.json()
        })
        const readBack = (read.cards ?? []).some((card) => card.preview === FRONT)
        check(readBack, 'the next /api/cards/browser read does not carry the new card')
      },
    },
  ],
}
