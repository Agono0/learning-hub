/**
 * Records the one-clock scrubber in the real card, in the real shell: a press that selects a block,
 * a drag that moves it (and the list following the write), a keyboard run, and reduced motion.
 * Every frame is a frame Chrome painted (CDP screencast), assembled from its own timestamp.
 */
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const shell = 'file://' + process.env.HOME + '/lh/apps/web/render-preview/planner-card.html'
const out = '/downloads/planner'
fs.mkdirSync(out, { recursive: true })

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--force-color-profile=srgb', '--hide-scrollbars'],
})

const SIZE = 240
const R = SIZE / 2 - 22
const pointFor = (min) => {
  const rad = ((min / 1440) * 360 * Math.PI) / 180
  return { dx: Math.sin(rad) * R, dy: -Math.cos(rad) * R }
}

async function open({ still = false }) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: 'dark',
    reducedMotion: still ? 'reduce' : 'no-preference',
    permissions: ['notifications'],
  })
  const page = await context.newPage()
  await page.goto(shell + '?theme=atelier')
  await page.waitForSelector('[data-plan-clock]', { timeout: 20000 })
  await page.waitForTimeout(600)
  for (let i = 0; i < 6; i += 1) {
    const b = page.getByRole('button', { name: /^(Later|Not now|Dismiss)$/ })
    if (!(await b.count())) break
    await b.first().click().catch(() => {})
    await page.waitForTimeout(250)
  }
  return { context, page }
}

const listTimes = async (page) =>
  (await page.locator('[data-plan-clock] ~ ul li').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim())

async function record(name, { still = false, act }) {
  const { context, page } = await open({ still })
  const castDir = `/tmp/cast-${name}`
  fs.rmSync(castDir, { recursive: true, force: true })
  fs.mkdirSync(castDir, { recursive: true })
  const frames = []
  const cdp = await context.newCDPSession(page)
  cdp.on('Page.screencastFrame', async (f) => {
    frames.push({ data: f.data, ts: f.metadata.timestamp })
    try {
      await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId })
    } catch {
      /* late acks are not worth stopping for */
    }
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1280, maxHeight: 900, everyNthFrame: 1 })
  await page.waitForTimeout(200)

  const before = await listTimes(page)
  const dial = page.locator('[data-plan-clock] [data-one-clock]')
  const box = await dial.boundingBox()
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  await act({ page, cx, cy })
  await page.waitForTimeout(900)
  const after = await listTimes(page)
  await cdp.send('Page.stopScreencast')
  await page.screenshot({ path: path.join(out, `${name}-still.png`) })
  await context.close()

  frames.sort((a, b) => a.ts - b.ts)
  const kept = frames.filter((f, i, all) => i === 0 || f.ts > all[i - 1].ts)
  const list = []
  kept.forEach((f, i) => {
    const file = `f${String(i).padStart(5, '0')}.jpg`
    fs.writeFileSync(path.join(castDir, file), Buffer.from(f.data, 'base64'))
    const next = kept[i + 1]
    list.push(`file '${file}'`, `duration ${(next ? Math.max(next.ts - f.ts, 1 / 240) : 0.4).toFixed(5)}`)
  })
  list.push(`file 'f${String(kept.length - 1).padStart(5, '0')}.jpg'`)
  fs.writeFileSync(path.join(castDir, 'list.txt'), list.join('\n') + '\n')
  const gaps = kept.slice(1).map((f, i) => f.ts - kept[i].ts).sort((a, b) => a - b)
  return {
    name,
    frames: kept.length,
    seconds: Number((kept[kept.length - 1].ts - kept[0].ts).toFixed(2)),
    medianGapMs: Number((gaps[Math.floor(gaps.length / 2)] * 1000).toFixed(1)),
    before: before[0] ?? null,
    after: after[0] ?? null,
  }
}

const results = []

// The route still, at rest.
{
  const { context, page } = await open({})
  await page.waitForTimeout(400)
  await page.screenshot({ path: path.join(out, 'planner-card-rest.png') })
  await context.close()
}

results.push(
  await record('card-drag', {
    act: async ({ page, cx, cy }) => {
      // press once to select the 09:00 block, then press it again and drag
      const sel = pointFor(585)
      await page.mouse.move(cx + sel.dx, cy + sel.dy)
      await page.mouse.down()
      await page.mouse.up()
      await page.waitForTimeout(350)
      const from = pointFor(585)
      const to = pointFor(810)
      await page.mouse.move(cx + from.dx, cy + from.dy)
      await page.mouse.down()
      for (let i = 1; i <= 14; i += 1) {
        const t = i / 14
        await page.mouse.move(cx + from.dx + (to.dx - from.dx) * t, cy + from.dy + (to.dy - from.dy) * t)
        await page.waitForTimeout(35)
      }
      await page.mouse.up()
    },
  }),
)

results.push(
  await record('card-keyboard', {
    act: async ({ page, cx, cy }) => {
      const sel = pointFor(585)
      await page.mouse.move(cx + sel.dx, cy + sel.dy)
      await page.mouse.down()
      await page.mouse.up()
      await page.waitForTimeout(300)
      await page.locator('[data-one-clock]').focus()
      for (let i = 0; i < 6; i += 1) {
        await page.keyboard.press('ArrowRight')
        await page.waitForTimeout(180)
      }
    },
  }),
)

results.push(
  await record('card-reduced', {
    still: true,
    act: async ({ page, cx, cy }) => {
      const sel = pointFor(585)
      await page.mouse.move(cx + sel.dx, cy + sel.dy)
      await page.mouse.down()
      await page.mouse.up()
      await page.waitForTimeout(250)
      const from = pointFor(585)
      const to = pointFor(810)
      await page.mouse.move(cx + from.dx, cy + from.dy)
      await page.mouse.down()
      for (let i = 1; i <= 10; i += 1) {
        const t = i / 10
        await page.mouse.move(cx + from.dx + (to.dx - from.dx) * t, cy + from.dy + (to.dy - from.dy) * t)
        await page.waitForTimeout(35)
      }
      await page.mouse.up()
    },
  }),
)

await browser.close()
console.log(JSON.stringify(results, null, 1))
