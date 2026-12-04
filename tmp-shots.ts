import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { initDb } from '@learning-hub/db'

async function main() {
  const out = process.argv[2] ?? '/tmp/shots'
  const only = process.argv[3] ?? ''
  mkdirSync(out, { recursive: true })
  const db = await initDb({ path: process.env.LEARNING_HUB_DB! })
  const session = process.env.SESSION_TOKEN!
  const r = { token: session }
  const token = process.env.SHARE_TOKEN!
  const routes: [string, string][] = [
    ['study-plan/share', 'plan-share'],
    ['tasks/import', 'task-import'],
    [`shared/plan/${token}?tz=0`, 'shared-plan'],
  ].filter(([route]) => only === '' || route.startsWith(only)) as [string, string][]

  const browser = await chromium.launch()
  try {
    for (const [label, width, height] of [['360', 360, 800], ['1280', 1280, 800]] as const) {
      for (const theme of ['dark', 'light']) {
        const context = await browser.newContext({ viewport: { width, height } })
        await context.addCookies([
          { name: 'lh_session', value: r.token, url: 'http://localhost:3000' },
        ])
        await context.addInitScript((value) => {
          localStorage.setItem('lh-theme', value)
          localStorage.setItem('lh-onboarding-dismissed', '1')
        }, theme)
        const page = await context.newPage()
        for (const [route, name] of routes) {
          const started = Date.now()
          await page.goto(`http://localhost:3000/${route}`, { waitUntil: 'load', timeout: 90_000 })
          await page.waitForTimeout(2500)
          if (name === 'task-import') {
            const csv = 'title,due date,minutes\nRead chapter 4,2027-01-20,45\nProblem set 3,2027-01-22,60\n,2027-03-01,10'
            await page.fill('#import-csv', csv)
            await page.click('button:has-text("Preview")')
            await page.waitForTimeout(2500)
          }
          await page.screenshot({ path: `${out}/${theme}-${label}-${name}.png`, fullPage: true })
          console.log(`ok ${theme}-${label}-${name} ${Date.now() - started}ms`)
        }
        await context.close()
      }
    }
  } finally {
    await browser.close()
  }
}
void main()
