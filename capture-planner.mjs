/**
 * Records the Planner's one-clock scrubber: a drag, a keyboard run, and the same drag with reduced
 * motion. Every frame is a frame Chrome painted (CDP screencast), assembled from its own timestamp,
 * so the value in the readout and the lens are observed together rather than reconstructed.
 */
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const shell = 'file://' + process.env.HOME + '/lh/apps/web/render-preview/planner-dial.html'
const out = '/downloads/planner'
fs.mkdirSync(out, { recursive: true })

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--force-color-profile=srgb', '--hide-scrollbars'],
})

const SIZE = 320
const R = SIZE / 2 - 22

function pointFor(min) {
  const rad = ((min / 1440) * 360 * Math.PI) / 180
  return { dx: Math.sin(rad) * R, dy: -Math.cos(rad) * R }
}

async function record(name, { still = false, act }) {
  const context = await browser.newContext({
    viewport: { width: 900, height: 640 },
    deviceScaleFactor: 2,
    colorScheme: 'dark',
    reducedMotion: still ? 'reduce' : 'no-preference',
  })
  const page = await context.newPage()
  await page.goto(shell + '?theme=atelier&start=540')
  await page.waitForSelector('[data-one-clock]', { timeout: 20000 })
  await page.waitForTimeout(500)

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
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 92,
    maxWidth: 900,
    maxHeight: 640,
    everyNthFrame: 1,
  })
  await page.waitForTimeout(250)

  const readouts = []
  const read = async () => {
    const v = await page.getAttribute('[data-readout-value]', 'data-readout-value')
    const t = await page.getAttribute('[data-readout-tick]', 'data-readout-tick')
    readouts.push({ value: Number(v), tick: Number(t) })
  }
  await read()
  await act({ page, read })
  await page.waitForTimeout(700)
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
    readouts: readouts.map((r) => `${r.value}/${r.tick}`).join(' '),
  }
}

const box = async (page) => page.locator('[data-one-clock]').boundingBox()

const results = []

results.push(
  await record('drag', {
    act: async ({ page, read }) => {
      const b = await box(page)
      const cx = b.x + b.width / 2
      const cy = b.y + b.height / 2
      const from = pointFor(540)
      const to = pointFor(780)
      await page.mouse.move(cx + from.dx, cy + from.dy)
      await page.mouse.down()
      for (let i = 1; i <= 14; i += 1) {
        const t = i / 14
        await page.mouse.move(cx + from.dx + (to.dx - from.dx) * t, cy + from.dy + (to.dy - from.dy) * t)
        await page.waitForTimeout(35)
        if (i % 3 === 0) await read()
      }
      await page.mouse.up()
      await page.waitForTimeout(60)
      await read()
    },
  }),
)

results.push(
  await record('keyboard', {
    act: async ({ page, read }) => {
      await page.focus('[data-one-clock]')
      for (let i = 0; i < 6; i += 1) {
        await page.keyboard.press('ArrowRight')
        await page.waitForTimeout(160)
        await read()
      }
    },
  }),
)

results.push(
  await record('reduced', {
    still: true,
    act: async ({ page, read }) => {
      const b = await box(page)
      const cx = b.x + b.width / 2
      const cy = b.y + b.height / 2
      const from = pointFor(540)
      const to = pointFor(780)
      await page.mouse.move(cx + from.dx, cy + from.dy)
      await page.mouse.down()
      for (let i = 1; i <= 10; i += 1) {
        const t = i / 10
        await page.mouse.move(cx + from.dx + (to.dx - from.dx) * t, cy + from.dy + (to.dy - from.dy) * t)
        await page.waitForTimeout(35)
      }
      await page.mouse.up()
      await page.waitForTimeout(60)
      await read()
    },
  }),
)

await browser.close()
console.log(JSON.stringify(results, null, 1))
