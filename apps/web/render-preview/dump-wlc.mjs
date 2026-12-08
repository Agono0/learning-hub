import { chromium } from 'playwright'
import path from 'node:path'
const browser = await chromium.launch({ executablePath: process.env.BROWSER_RENDER_CHROME || '/usr/bin/google-chrome' })
const page = await browser.newPage({ viewport: { width: 360, height: 720 }, deviceScaleFactor: 2 })
await page.goto('file://' + path.resolve('render-preview/wlc-ar.html') + '?lang=ar&theme=light&state=fresh', { waitUntil: 'load' })
await page.waitForTimeout(1500)
const text = await page.evaluate(() => document.body.innerText)
for (const probe of ['اختار ملف', 'اختيار ملف', 'شارك للتطبيق', 'المشاركة إلى التطبيق', 'الصق رابط', 'لصق رابط', 'ارجع للقراءة', 'العودة إلى القراءة']) {
  console.log(probe, text.includes(probe))
}
await browser.close()
