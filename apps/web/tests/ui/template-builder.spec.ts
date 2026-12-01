/**
 * The template builder in a real browser (VTB-200 to VTB-260): the editor opens a starter,
 * draws the shipped widgets, inserts one from the panel, binds a prop to a data source and
 * shows the sample profile's value, and copies and pastes a node. Each pass captures a
 * desktop and a 390px screenshot in English and Arabic, light and dark, into ui-screenshots/,
 * which CI uploads with the other UI screenshots.
 */
import { test, expect, type Page } from '@playwright/test'
import { LOOKS, applyLook, prepare, shotPath } from './studios-shots-helpers'

/** Open the builder with the review dashboard starter and wait for the canvas. */
async function openEditor(page: Page) {
  await page.goto('/templates')
  // The starter list only appears after "New template", so that step comes first.
  const picker = page.getByTestId('starter-picker')
  if (!(await picker.isVisible().catch(() => false))) {
    await page
      .getByRole('button', { name: /New template|قالب جديد/i })
      .first()
      .click()
  }
  await expect(picker).toBeVisible()
  await picker.getByRole('button', { name: /Review dashboard|لوحة المراجعة/i }).click()
  await expect(page.getByTestId('template-canvas')).toBeVisible()
}

/** The canvas' own text, so assertions do not match the inspector panel by accident. */
const canvas = (page: Page) => page.getByTestId('template-canvas')

for (const look of LOOKS) {
  const name = `${look.theme}${look.rtl ? ' rtl' : ''}`

  test(`template editor: starter, widgets and an insert (${name})`, async ({ page }) => {
    await prepare(page, look)
    await page.setViewportSize({ width: 1440, height: 900 })
    await openEditor(page)
    await applyLook(page, look)

    // The starter's own widgets are drawn on the canvas.
    await expect(canvas(page)).toContainText(/Start review|ابدأ المراجعة/i)
    await expect(canvas(page)).toContainText(/Ten calm minutes|عشر دقائق/i)

    // Insert a study widget from the panel: it lands on the canvas.
    await page
      .getByRole('button', { name: /^Card preview$|معاينة البطاقة/i })
      .first()
      .click()
    await expect(canvas(page)).toContainText(/spaced repetition|التباعد/i)

    await page.screenshot({ path: shotPath('template-editor', 'desktop', look), fullPage: true })
  })

  test(`template editor: bind a prop and switch the sample profile (${name})`, async ({ page }) => {
    await prepare(page, look)
    await page.setViewportSize({ width: 1440, height: 900 })
    await openEditor(page)
    await applyLook(page, look)

    // Select the notes text in the tree, then bind its text prop to the streak source.
    await page
      .getByRole('treeitem', { name: /Text|نص/i })
      .first()
      .click()
    const bindRow = page.getByTestId('binding-row').first()
    await expect(bindRow).toBeVisible()
    // Select by the source id, so the same step works in English and Arabic.
    await bindRow.getByRole('combobox').selectOption('streak.current')

    // The sample profile supplies the value the learner would see.
    await page.getByTestId('sample-profile').selectOption('new')
    await expect(canvas(page)).toContainText('3')
    await page.getByTestId('sample-profile').selectOption('heavy')
    await expect(canvas(page)).toContainText('120')

    await page.screenshot({ path: shotPath('template-editor', 'bound', look), fullPage: true })
  })

  test(`template editor on a phone: panes, tree and canvas (${name})`, async ({ page }) => {
    await prepare(page, look)
    await page.setViewportSize({ width: 390, height: 844 })
    await openEditor(page)
    await applyLook(page, look)

    // The phone layout keeps every pane reachable through the tabs.
    await expect(page.getByRole('tab', { name: /Preview|المعاينة/i })).toBeVisible()
    await expect(canvas(page)).toBeVisible()

    // Touch targets: the tree rows are at least 44px tall. The tree lives in the
    // Structure pane on a phone, so open that pane to measure a real row.
    await page.getByRole('tab', { name: /Structure|البنية/i }).click()
    const box = await page.getByRole('treeitem').first().boundingBox()
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    await page.getByRole('tab', { name: /Preview|المعاينة/i }).click()
    await expect(canvas(page)).toBeVisible()
    // The canvas stays inside the 390px viewport instead of widening the page.
    const canvasBox = await canvas(page).boundingBox()
    expect((canvasBox?.x ?? 0) + (canvasBox?.width ?? 0)).toBeLessThanOrEqual(390)

    await page.screenshot({ path: shotPath('template-editor', 'phone', look), fullPage: true })
  })

  test(`template editor: width presets, zoom and preview mode (${name})`, async ({ page }) => {
    await prepare(page, look)
    await page.setViewportSize({ width: 1440, height: 900 })
    await openEditor(page)
    await applyLook(page, look)

    // The desktop preset widens the canvas to the desktop breakpoint width. The
    // frame is capped by its column, so the width is read from the style, not the box.
    await page.getByRole('tab', { name: /Desktop|سطح المكتب/i }).click()
    await expect(canvas(page)).toHaveAttribute('style', /width:\s*1280px/)

    // Zoom is view state: it changes the frame, not the draft.
    await page.getByTestId('template-canvas-zoom').selectOption('150')
    await expect(canvas(page)).toHaveAttribute('style', /zoom:\s*150%/)

    // Preview mode swaps the editing chrome for the page the learner sees.
    const toggle = page.getByRole('button', { name: /Preview mode|وضع المعاينة/i })
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await toggle.click()
    await expect(canvas(page)).toHaveAttribute('data-preview', 'on')
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(canvas(page)).toContainText(/Ten calm minutes|عشر دقائق/i)

    await page.screenshot({ path: shotPath('template-editor', 'preview', look), fullPage: true })

    await toggle.click()
    await expect(canvas(page)).toHaveAttribute('data-preview', 'off')
  })

  test(`template editor: style sources, token creation and effective style (${name})`, async ({
    page,
  }) => {
    await prepare(page, look)
    await page.setViewportSize({ width: 1440, height: 900 })
    await openEditor(page)
    await applyLook(page, look)

    // Select the notes text and give it its own size, which creates a local layer.
    await page
      .getByRole('treeitem', { name: /Text|نص/i })
      .first()
      .click()
    const sources = page.getByTestId('style-sources')
    await expect(sources).toBeVisible()
    // An unset colour shows an empty checkerboard swatch, never a black one.
    await expect(page.getByTestId('color-unset').first()).toBeVisible()
    const size = page.getByLabel(/Text size|حجم النص/i).first()
    // A value past the top of the range is pulled back, and the field says so.
    await size.fill('999')
    await expect(
      page.getByText(/Kept inside the allowed range|تم ضبطه داخل النطاق المسموح/i),
    ).toBeVisible()
    await size.fill('22')
    await expect(sources).toContainText(/editing here|التعديل هنا/i)

    // Turn that layer into a named token: the source chip takes the name and the
    // node stops being the place edits land.
    await page.getByLabel(/Token name|اسم الرمز/i).fill('Body')
    await page.getByRole('button', { name: /Make token|إنشاء رمز/i }).click()
    await expect(sources).toContainText('Body')
    // The token layer is the layer edits go to now, and the field reads as set there.
    await expect(sources).toContainText(/editing here|التعديل هنا/i)
    await expect(page.getByTestId('style-source').first()).toHaveAttribute('aria-pressed', 'true')
    await expect(canvas(page)).toContainText(/Ten calm minutes|عشر دقائق/i)

    // Length fields take a unit, and a field can point at a token instead of a value.
    await expect(page.getByTestId('style-unit').first()).toBeVisible()
    await page.getByTestId('style-token').first().selectOption('Body')
    await expect(page.getByTestId('style-section')).toContainText(/Token: Body|الرمز: Body/i)
    await page.screenshot({
      path: shotPath('template-editor', 'style-token', look),
      fullPage: true,
    })

    // The effective style names the layer that won each property.
    await page.getByRole('button', { name: /Show effective style|إظهار التنسيق الفعلي/i }).click()
    await expect(page.getByTestId('effective-row').first()).toBeVisible()
    await expect(page.getByTestId('effective-style')).toContainText(/Body|set by|مضبوط/i)

    await page.screenshot({
      path: shotPath('template-editor', 'style-sources', look),
      fullPage: true,
    })
  })

  test(`template editor: navigator search (${name})`, async ({ page }) => {
    await prepare(page, look)
    await page.setViewportSize({ width: 1440, height: 900 })
    await openEditor(page)
    await applyLook(page, look)

    const rows = page.getByRole('treeitem')
    const all = await rows.count()
    // A kind name narrows the tree and keeps the match visible.
    await page.getByTestId('nav-search').fill('callout')
    await expect(rows.filter({ hasText: /Callout|تنبيه/i }).first()).toBeVisible()
    expect(await rows.count()).toBeLessThan(all)

    // A text match comes back with its ancestors, so it is still inside its tree.
    await page.getByTestId('nav-search').fill('calm minutes')
    await expect(rows).toHaveCount(2)

    // No match says so instead of showing an empty tree.
    await page.getByTestId('nav-search').fill('zzzz')
    await expect(
      page.getByText(/Nothing on this page matches|لا يوجد في هذه الصفحة/i),
    ).toBeVisible()

    // Escape clears the search and the whole tree returns.
    await page.getByTestId('nav-search').press('Escape')
    await expect(rows).toHaveCount(all)

    await page.screenshot({ path: shotPath('template-editor', 'search', look), fullPage: true })
  })

  test(`template editor: rename a row from the keyboard (${name})`, async ({ page }) => {
    await prepare(page, look)
    await page.setViewportSize({ width: 1440, height: 900 })
    await openEditor(page)
    await applyLook(page, look)

    await page
      .getByRole('treeitem', { name: /Text|نص/i })
      .first()
      .click()
    // Enter opens the row's own input; the new name lands when Enter closes it.
    await page.keyboard.press('Enter')
    const input = page.getByLabel(/Rename this row|إعادة تسمية هذا الصف/i)
    await expect(input).toBeVisible()
    await input.fill('Notes')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('treeitem', { name: 'Notes' })).toBeVisible()

    // Escape leaves the old name alone. The input is gone once the name is
    // committed, so the row is focused again before the second Enter.
    await page.getByRole('treeitem', { name: 'Notes' }).click()
    await page.keyboard.press('Enter')
    await page.getByLabel(/Rename this row|إعادة تسمية هذا الصف/i).fill('Discarded')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('treeitem', { name: 'Notes' })).toBeVisible()
    await expect(page.getByRole('treeitem', { name: 'Discarded' })).toHaveCount(0)

    await page.screenshot({ path: shotPath('template-editor', 'rename', look), fullPage: true })
  })

  test(`template editor: input widgets are read only until preview mode (${name})`, async ({
    page,
  }) => {
    await prepare(page, look)
    await page.setViewportSize({ width: 1440, height: 900 })
    await openEditor(page)
    await applyLook(page, look)

    await page.getByRole('button', { name: /^Note field$|^حقل ملاحظات$/ }).click()
    await page.getByRole('button', { name: /^Confidence rating$|^تقييم الثقة$/ }).click()
    // Input widgets are not creator locked: their navigator rows carry no Locked marker.
    await expect(page.getByRole('treeitem', { name: /Note field|حقل ملاحظات/ })).not.toContainText(
      /Locked|مقفل/,
    )
    await expect(canvas(page).getByRole('textbox')).toBeDisabled()
    await expect(canvas(page).getByTestId('input-preview-only').first()).toBeVisible()

    // Preview mode turns them on: type a note and pick a rating.
    await page.getByRole('button', { name: /Preview mode|وضع المعاينة/i }).click()
    const note = canvas(page).getByRole('textbox')
    await expect(note).toBeEnabled()
    await note.fill('Spacing beats cramming')
    await expect(note).toHaveValue('Spacing beats cramming')
    const stars = canvas(page).getByRole('radio')
    await stars.nth(3).click()
    await expect(stars.nth(3)).toHaveAttribute('aria-checked', 'true')
    await expect(stars.nth(0)).toHaveAttribute('aria-checked', 'false')

    await page.screenshot({ path: shotPath('template-editor', 'inputs', look), fullPage: true })
  })

  test(`template editor: copy and paste a node (${name})`, async ({ page }) => {
    await prepare(page, look)
    await page.setViewportSize({ width: 1440, height: 900 })
    await openEditor(page)
    await applyLook(page, look)

    const rows = page.getByRole('treeitem')
    const before = await rows.count()
    await rows
      .filter({ hasText: /Text|نص/i })
      .first()
      .click()
    await page.keyboard.press('ControlOrMeta+c')
    await page.keyboard.press('ControlOrMeta+v')
    await expect(rows).toHaveCount(before + 1)
  })
}
