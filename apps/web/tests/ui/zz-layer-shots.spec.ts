import { test } from '@playwright/test'

const prefix = process.env.SHOT_PREFIX ?? 'after'

test('real screens for the layer change', async ({ page }) => {
  const shot = async (name: string) => {
    await page.waitForTimeout(800)
    await page.screenshot({ path: `/downloads/${prefix}-${name}.png`, fullPage: true })
  }

  await page.goto('/backup')
  await page.waitForTimeout(1500)
  await shot('backup')

  await page.goto('/tasks')
  await page.waitForTimeout(1500)
  await shot('tasks')

})
