import { expect, test } from '@playwright/test'

const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

/**
 * Both sheets print from `/print` (PRINT-1, PRK-001, DSG-9500).
 *
 * The route serves a deck and a page, and this is the end-to-end version of that: a real workspace, a
 * real page and a real deck, opened at one address. What it asserts is the sheet rather than the
 * shell - the paper's own name, its address and its break rules - because a route that renders the
 * app's chrome around an empty sheet would pass any assertion about the page merely loading.
 */
test('a page and a deck both print from /print, as sheets', async ({ page }) => {
  test.setTimeout(180000)
  const post = (path: string, data: Record<string, unknown>) =>
    page.request.post(path, { headers: SAME_ORIGIN, data })

  const wsRes = await post('/api/workspaces', { action: 'create', name: 'Print sheets' })
  expect(wsRes.ok(), `workspace ${wsRes.status()}`).toBeTruthy()
  const ws = (await wsRes.json()) as { workspace?: { id: string }; id?: string }
  const workspaceId = ws.workspace?.id ?? ws.id!
  const scope = `?workspaceId=${encodeURIComponent(workspaceId)}`

  // A page whose body does not open with its own title, so the sheet prints the name above the first
  // block, with a short block, a heading and a block long enough that a break may fall inside it.
  const longBlock = Array.from({ length: 14 }, (_, i) =>
    `Line ${i + 1} of a block long enough that a sheet break may fall inside it. `.repeat(2),
  ).join('\n')
  const pageRes = await post(`/api/pages${scope}`, {
    title: 'Fractions',
    markdown: [
      'One half is written 1/2.',
      '',
      '## Comparing fractions',
      '',
      longBlock,
      '',
      '- first item',
      '- second item',
    ].join('\n'),
  })
  expect(pageRes.ok(), `page ${pageRes.status()}`).toBeTruthy()
  const pageBody = (await pageRes.json()) as { page?: { id: string }; id?: string }
  const pageId = pageBody.page?.id ?? pageBody.id!

  const deckRes = await post('/api/decks', { name: 'Print deck' })
  expect(deckRes.ok(), `deck ${deckRes.status()}`).toBeTruthy()
  const deckId = ((await deckRes.json()) as { deck: { id: number } }).deck.id
  for (const n of [1, 2, 3]) {
    const cardRes = await post('/api/cards', {
      deckId,
      type: 'basic',
      content: { basic: { front: `front ${n}`, back: `back ${n}` } },
    })
    expect(cardRes.ok(), `card ${cardRes.status()}`).toBeTruthy()
  }

  // The page sheet, from the same route a deck prints from.
  await page.goto(
    `/print?pageId=${encodeURIComponent(pageId)}&workspaceId=${encodeURIComponent(workspaceId)}`,
    {
      waitUntil: 'domcontentloaded',
    },
  )
  await expect(page.getByTestId('print-sheets')).toBeVisible({ timeout: 25000 })
  const sheet = page.locator('[data-testid="print-sheets"] > article').first()
  await expect(sheet.locator('[data-page-header-title]')).toHaveText('Fractions')
  // The address and the sheet numbers are the printed footer, not a screen element.
  const stylesheet = await page.evaluate(() =>
    Array.from(document.querySelectorAll('style'))
      .map((style) => style.textContent ?? '')
      .join('\n'),
  )
  expect(stylesheet).toContain('@page lhsheet-0')
  expect(stylesheet).toContain('counter(page)')
  expect(stylesheet).toContain('Fractions')

  await page.emulateMedia({ media: 'print' })
  // DSG-9501: a short block stays whole, a heading travels with the block under it, a long block may
  // break. Read from the printed page rather than from the class name.
  const breaks = await page.evaluate(() => {
    const style = (selector: string) => {
      const element = document.querySelector(selector)
      return element ? getComputedStyle(element) : null
    }
    return {
      keep: style('.lh-pb--keep')?.breakInside ?? null,
      heading: style('.lh-pb--head')?.breakAfter ?? null,
      flow: style('.lh-pb--flow')?.breakInside ?? null,
      direction: style('[data-testid="print-sheets"] > article')?.direction ?? null,
    }
  })
  expect(breaks.keep).toBe('avoid')
  expect(breaks.heading).toBe('avoid')
  expect(breaks.flow).toBe('auto')
  expect(breaks.direction).toBe('ltr')
  await page.screenshot({ path: 'test-results/shots/print-page-sheet.png', fullPage: true })

  // The deck sheet, from the same route.
  await page.goto(`/print?deckId=${deckId}`, { waitUntil: 'domcontentloaded' })
  await expect(page.getByText('front 1', { exact: false }).first()).toBeVisible({ timeout: 25000 })
  await page.emulateMedia({ media: 'print' })
  const deck = await page.evaluate(() => {
    const pages = Array.from(document.querySelectorAll('.lh-sheet-page'))
    return {
      pages: pages.length,
      heights: pages.map((element) => Math.round(element.getBoundingClientRect().height)),
      rowBreaks: Array.from(document.querySelectorAll('.lh-sheet-row')).map(
        (row) => getComputedStyle(row).breakInside,
      ),
      footer: pages[0]?.querySelector('.lh-sheet-foot')?.textContent ?? '',
    }
  })
  // Fixed-height sheets, rows that never split, and the page number at the foot (PRK-001, PLAT-253).
  expect(deck.pages).toBeGreaterThan(0)
  expect(new Set(deck.heights).size).toBe(1)
  expect(deck.rowBreaks.every((value) => value === 'avoid')).toBe(true)
  expect(deck.footer).toMatch(/^page 1 of \d+$/)
  await page.screenshot({ path: 'test-results/shots/print-deck-sheet.png', fullPage: true })
})
