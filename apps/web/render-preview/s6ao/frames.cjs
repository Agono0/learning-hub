// The first-frame probe: the shell must not paint its chrome in the default locale before the
// stored one is read. Records every frame from document start, so the very first painted frame is
// in the log whether or not it lasts long enough to be screenshotted.
const path = require('node:path')
const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox'],
  })
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } })
  const p = await ctx.newPage()
  await p.addInitScript(() => {
    window.__frames = []
    const tick = () => {
      const root = document.getElementById('root')
      const text = root ? root.innerText : ''
      if (text.trim().length > 0 && window.__frames.length < 12)
        window.__frames.push({
          at: Math.round(performance.now()),
          shellSkeleton: !!document.querySelector('[data-testid="pages-shell-skeleton"]'),
          editorSkeleton: !!document.querySelector('[data-testid="blocks-editor-skeleton"]'),
          latin: (text.match(/[A-Za-z][A-Za-z ]{2,}/g) || []).slice(0, 8),
          textLen: text.length,
        })
      if (window.__frames.length < 12) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  await p.goto(
    `file://${path.join(__dirname, 'page.html')}?lang=ar&theme=light&pageId=pge_demo0000000000000001`,
  )
  await p.waitForTimeout(2500)
  const frames = await p.evaluate(() => window.__frames)
  for (const f of frames) console.log(JSON.stringify(f))
  process.exit(0)
})()
