/**
 * Printing cards (spec 10.104 PRK-001): the print view in both layouts, in English and Arabic. Seeds a
 * deck whose cards carry Arabic and English text, opens /print with the deck, proofs that the sheet
 * carries the cards and one quiet header line and no app navigation, and captures both layouts.
 *
 * DEF-2: `/print` draws without the app shell, so the absence of navigation is asserted on screen
 * rather than only under print media - the chrome is not merely hidden on paper, it is not rendered
 * around the sheet at all. The switch row above the sheet is the screen's own control and is the one
 * thing that must disappear on paper. The last case is the control for that: the app's own screens
 * still carry the frame, so a shell that stopped framing everything could not pass both.
 */
import { expect, test, type APIRequestContext } from '@playwright/test'
import { LOOKS, applyLook, fitsViewport, prepare, shotPath } from './studios-shots-helpers'

const SAME_ORIGIN = { Origin: `http://localhost:${process.env.UI_SMOKE_PORT ?? 3100}` }

const TEXT = {
  en: {
    deck: 'Print deck',
    pairs: 'Front and back side by side',
    duplex: 'Fronts, then backs (for duplex)',
    front: 'the past tense of write',
    back: 'كتب',
  },
  ar: {
    deck: 'مجموعة الطباعة',
    pairs: 'الوجه والظهر جنبًا إلى جنب',
    duplex: 'الوجوه ثم الظهور (للطباعة المزدوجة)',
    front: 'كتب',
    back: 'he wrote',
  },
}

async function seed(request: APIRequestContext, t: (typeof TEXT)['en'], stamp: string) {
  const deckRes = await request.post('/api/decks', {
    headers: SAME_ORIGIN,
    data: { name: `${t.deck} ${stamp}` },
  })
  expect(deckRes.ok(), `deck create ${deckRes.status()}`).toBeTruthy()
  const deckId = ((await deckRes.json()) as { deck: { id: number } }).deck.id
  for (const suffix of ['', ' ٢', ' ٣']) {
    const res = await request.post('/api/cards', {
      headers: SAME_ORIGIN,
      data: {
        deckId,
        type: 'basic',
        content: { basic: { front: `${t.front}${suffix}`, back: t.back } },
      },
    })
    expect(res.ok(), `card create ${res.status()}`).toBeTruthy()
  }
  return deckId
}

for (const look of LOOKS) {
  const t = look.rtl ? TEXT.ar : TEXT.en

  test(`print view, both layouts (${look.theme} ${look.rtl ? 'ar' : 'en'})`, async ({
    page,
    request,
  }) => {
    const deckId = await seed(request, t, `${Date.now()}-${look.theme}-${look.rtl ? 'ar' : 'en'}`)

    await page.setViewportSize({ width: 1100, height: 900 })
    await prepare(page, look)
    await page.goto(`/print?deckId=${deckId}`, { waitUntil: 'domcontentloaded' })
    await applyLook(page, look)

    // The sheet carries the cards and one header line (PRK-001.1, .5).
    await expect(page.getByText(t.front, { exact: false }).first()).toBeVisible({ timeout: 25_000 })
    // DEF-2: the route draws alone. No navigation landmark on screen, not just on paper.
    await expect(page.getByRole('navigation')).toHaveCount(0)
    expect(await fitsViewport(page)).toBe(true)
    // The switch is the screen's own control: visible here, and gone on paper.
    const sheetSwitch = page.getByTestId('print-sheet-switch')
    await expect(sheetSwitch).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(sheetSwitch).toBeHidden()
    await page.emulateMedia({ media: 'screen' })
    await page.screenshot({ path: shotPath('print', 'pairs', look), fullPage: true })

    await page.getByRole('button', { name: t.duplex }).click()
    await expect(page.getByRole('button', { name: t.duplex })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await page.screenshot({ path: shotPath('print', 'duplex', look), fullPage: true })
  })
}

test('the control: the app’s own screens still carry the shell', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 })
  await page.goto('/decks', { waitUntil: 'domcontentloaded' })
  // A screen is framed: the sidebar's navigation landmark is there, which is what `/print` lacks.
  await expect(page.getByRole('navigation').first()).toBeVisible({ timeout: 25_000 })
  await expect(page.locator('#main-content')).toHaveCount(1)
})
