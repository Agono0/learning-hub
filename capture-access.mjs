/**
 * Records /access opening, from the compositor, at whatever rate it actually paints.
 *
 * Playwright's own recorder captures at 25fps and interpolating up to 60 invents frames nobody saw.
 * This drives a CDP screencast instead: every frame here is a frame Chrome painted, with its own
 * timestamp, and the clip is assembled from those timestamps. Nothing is interpolated.
 *
 * Also writes stills from the same run, so the pictures and the clip are the same page, same theme,
 * same state.
 */
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const shell = 'file://' + process.env.HOME + '/lh/apps/web/render-preview/access-shell.html'
const out = '/downloads/access'
const castDir = '/tmp/cast'
fs.rmSync(castDir, { recursive: true, force: true })
fs.mkdirSync(castDir, { recursive: true })
fs.mkdirSync(out, { recursive: true })

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--force-color-profile=srgb', '--hide-scrollbars'],
})

async function openPage(theme) {
  const context = await browser.newContext({
    permissions: ['notifications'],
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: theme === 'dark' ? 'dark' : 'light',
  })
  const page = await context.newPage()
  await page.addInitScript((t) => {
    window.localStorage.setItem('lh-theme', t)
  }, theme)
  // The shell asks for notification permission on load and the prompt covers the page top.
  // Answer it once per context on a throwaway page so the shots show the page.
  const warm = await context.newPage()
  await warm.addInitScript((t) => {
    window.localStorage.setItem('lh-theme', t)
  }, theme)
  await warm.goto(shell + '?theme=atelier&select=1')
  await warm.waitForSelector('article', { timeout: 20000 }).catch(() => {})
  for (let i = 0; i < 8; i += 1) {
    const b = warm.getByRole('button', { name: /^(Later|Not now|Dismiss)$/ })
    if (!(await b.count())) break
    await b.first().click().catch(() => {})
    await warm.waitForTimeout(300)
  }
  await warm.close()
  return { context, page }
}

// ---- stills, from a quiet page (no recording overhead) --------------------------------------
for (const theme of ['dark', 'light']) {
  const { context, page } = await openPage(theme)
  await page.goto(shell + `?theme=atelier&select=1`)
  await page.waitForSelector('article', { timeout: 20000 })
  await page.waitForTimeout(1600)
  await page.screenshot({ path: path.join(out, `access-open-1280-${theme}.png`) })
  const rows = page.locator('article')
  if ((await rows.count()) > 1) {
    await rows.nth(1).getByRole('button').click()
    await page.waitForTimeout(1500)
    await page.screenshot({ path: path.join(out, `access-selected-1280-${theme}.png`) })
  }
  if (theme === 'dark') {
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }))
    await page.waitForTimeout(1800)
    await page.screenshot({ path: path.join(out, 'access-below-1280-dark.png') })
  }
  await context.close()
}

// reduced motion: the page has to be complete on its first painted frame
{
  const { context, page } = await openPage('dark')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(shell + '?theme=atelier&select=1')
  await page.waitForSelector('article', { timeout: 20000 })
  await page.screenshot({ path: path.join(out, 'access-reduced-1280-dark.png') })
  await context.close()
}

// ---- the clip: a CDP screencast of the page opening ------------------------------------------
const { context, page } = await openPage('dark')
const cdp = await context.newCDPSession(page)
const frames = []
cdp.on('Page.screencastFrame', async (f) => {
  frames.push({ data: f.data, ts: f.metadata.timestamp })
  try {
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId })
  } catch {
    /* a frame acked after the cast stopped is not an error worth stopping for */
  }
})

// The cast starts before the navigation, because the thing worth recording is the arrival itself:
// starting it after `waitForSelector` records a page that has already finished opening.
await cdp.send('Page.startScreencast', {
  format: 'jpeg',
  quality: 92,
  maxWidth: 1280,
  maxHeight: 900,
  everyNthFrame: 1,
})
await page.goto(shell + '?theme=atelier&select=1', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('article', { timeout: 20000 })
await page.waitForTimeout(1500)

const rows = page.locator('article')
if ((await rows.count()) > 1) {
  await rows.nth(1).getByRole('button').click()
  await page.waitForTimeout(1500)
}
await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }))
await page.waitForTimeout(1900)

await cdp.send('Page.stopScreencast')
await context.close()
await browser.close()

frames.sort((a, b) => a.ts - b.ts)
// The bundle is 11MB and the first frames are the blank document while it loads. Those are the
// harness's cost, not the page's, so the clip starts at the first frame with the page in it.
const firstPaint = frames.findIndex((f) => f.data.length > 24000)
const kept = frames
  .slice(firstPaint === -1 ? 0 : firstPaint)
  .filter((f, i, all) => i === 0 || f.ts > all[i - 1].ts)
const gaps = kept.slice(1).map((f, i) => f.ts - kept[i].ts)
gaps.sort((a, b) => a - b)
const list = []
kept.forEach((f, i) => {
  const name = `f${String(i).padStart(5, '0')}.jpg`
  fs.writeFileSync(path.join(castDir, name), Buffer.from(f.data, 'base64'))
  const next = kept[i + 1]
  const dur = next ? Math.max(next.ts - f.ts, 1 / 240) : 0.5
  list.push(`file '${name}'`, `duration ${dur.toFixed(5)}`)
})
// ffmpeg wants the last frame repeated for its own duration to be honoured
list.push(`file 'f${String(kept.length - 1).padStart(5, '0')}.jpg'`)
fs.writeFileSync(path.join(castDir, 'list.txt'), list.join('\n') + '\n')

const total = kept.length > 1 ? kept[kept.length - 1].ts - kept[0].ts : 0
console.log(
  JSON.stringify({
    frames: kept.length,
    seconds: Number(total.toFixed(3)),
    fps: Number((kept.length / total).toFixed(1)),
    medianGapMs: Number((gaps[Math.floor(gaps.length / 2)] * 1000).toFixed(1)),
    slowestGapMs: Number((gaps[gaps.length - 1] * 1000).toFixed(1)),
    stills: fs.readdirSync(out).filter((f) => f.endsWith('.png')),
  }),
)
