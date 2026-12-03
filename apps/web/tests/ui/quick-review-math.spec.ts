import { expect, test, type APIRequestContext } from '@playwright/test'

/**
 * The Today quick-review tile shows a card front in a plain-text field, so a formula reaches it as
 * the stored string `$x^2$`. The tile now renders both faces through MathText; this is the browser
 * half of that promise, and the half a source contract cannot make: a real card, on the real tile,
 * typeset by the real KaTeX.
 *
 * Runs against the isolated server and seeded fixture DB the other ui specs use
 * (tests/ui/setup/with-test-server.mjs), with the real handlers and no network mocks.
 */

// Owner-session writes must look same-origin; the API request context sends neither Origin nor
// Sec-Fetch-Site, and guarded routes refuse a session write that is not same-origin.
const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const FORMULA_FRONT = 'What is $x^2$?'

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    window.localStorage.setItem('lh-onboarding-dismissed', '1')
  })
})

/** A deck holding one very overdue card whose front is a formula, so the tile reaches it first. */
async function seedFormulaCard(request: APIRequestContext): Promise<void> {
  const deckRes = await request.post('/api/decks', {
    headers: SAME_ORIGIN,
    data: { name: `Math Tile ${Date.now()}`, description: 'Playwright maths spec', emoji: '🧮' },
  })
  expect(deckRes.ok(), `deck create: ${deckRes.status()} ${await deckRes.text()}`).toBeTruthy()
  const deck = (await deckRes.json()) as { deck: { id: number } }

  const cardRes = await request.post('/api/cards', {
    headers: SAME_ORIGIN,
    data: {
      deckId: deck.deck.id,
      type: 'basic',
      content: { basic: { front: FORMULA_FRONT, back: 'It is $x \\cdot x$.' } },
      // Far enough back that no other spec's leftovers sort ahead of it.
      due: new Date('1970-01-02T00:00:00Z').toISOString(),
    },
  })
  expect(cardRes.ok(), `card create: ${cardRes.status()} ${await cardRes.text()}`).toBeTruthy()
}

test('the Today tile typesets a formula on the card front', async ({ page, request }) => {
  await seedFormulaCard(request)
  await page.goto('/')

  const widget = page.getByTestId('quick-review-widget')
  const reveal = widget.getByRole('button', { name: /Try recall, then reveal/ })
  await expect(reveal).toBeVisible({ timeout: 60_000 })

  // The tile shows the three most due cards. Grade past anything ahead of the formula card rather
  // than assuming it is first - other specs share this database.
  for (let i = 0; i < 5; i++) {
    if ((await widget.getByText('What is', { exact: false }).count()) > 0) break
    await reveal.click()
    await widget.getByRole('button', { name: /Missed/ }).click()
    await expect(widget.getByRole('button', { name: /Try recall, then reveal/ })).toBeVisible()
  }

  // The card's own words are on screen, the stored source is not, and KaTeX produced the formula.
  await expect(widget).toContainText('What is')
  await expect(widget).not.toContainText('$x^2$')
  await expect(widget.locator('.katex').first()).toBeVisible()
})
