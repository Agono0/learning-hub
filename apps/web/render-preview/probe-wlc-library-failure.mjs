import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
const page = await browser.newPage({ viewport: { width: 360, height: 900 }, deviceScaleFactor: 2 })
await page.goto('file://' + path.resolve('render-preview/wlc-ar-library-failed.html') + '?state=fresh', { waitUntil: 'load' })
await page.waitForSelector('[data-testid="localized-load-failure"]', { timeout: 15000 })
await page.waitForTimeout(400)
const box = await page.$('[data-testid="localized-load-failure"]')
const text = (await box.innerText()).replace(/\n/g, ' | ')
const button = await box.$('button')
console.log('sentence:', text)
console.log('retry label:', button ? await button.innerText() : '(no button)')
console.log('has arabic:', /[\u0621-\u064A]/.test(text), '| has latin words:', /[A-Za-z]{3,}/.test(text))
const btnText = button ? await button.innerText() : ''
console.log('retry has arabic:', /[\u0621-\u064A]/.test(btnText), '| retry has latin words:', /[A-Za-z]{3,}/.test(btnText))
await box.scrollIntoViewIfNeeded()
await page.screenshot({ path: '/downloads/wlc-ar-360-library-failed.png' })
await browser.close()
