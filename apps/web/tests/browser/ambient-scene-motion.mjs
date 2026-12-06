/**
 * Render proof for the ambient scene layers at 360, light and dark, with motion allowed and under
 * prefers-reduced-motion. Reads what moves from pixels, not from props: two frames 700 ms apart,
 * counting the pixels that changed in the leaf colour and in every other colour.
 *
 * Run: BROWSER_RENDER_CHROME=/usr/bin/google-chrome node scripts/browser-render.mjs \
 *        apps/web/tests/browser/ambient-scene-motion.mjs
 *
 * `AMBIENT_ORDERS=all` adds the four-layer case (AMB-2800 rule 1: three move, the fourth is still),
 * and `AMBIENT_LOOKS=dark` runs one theme, for iterating on a single question.
 */
const LOOKS = [
  { theme: 'light', reduced: false },
  { theme: 'dark', reduced: false },
  { theme: 'light', reduced: true },
  { theme: 'dark', reduced: true },
]
// Leaves paint rgb(122 162 88); rain paints blue-grey. Order matters: the law lets the first move.
const ORDERS = [
  {
    name: 'leaves-then-rain',
    overlays: [
      { kind: 'leaves', intensity: 1 },
      { kind: 'rain', intensity: 1 },
    ],
  },
  {
    name: 'rain-then-leaves',
    overlays: [
      { kind: 'rain', intensity: 1 },
      { kind: 'leaves', intensity: 1 },
    ],
  },
]
// The cap case, attributed by colour: leaves are the only layer with a green that nothing else on
// the canvas paints, so the leaf pixels say whether the fourth layer moved. Same four layers, the
// leaves last (frozen by the cap) and the leaves first (moving).
const ALL_ORDERS =
  process.env.AMBIENT_ORDERS === 'all'
    ? [
        ...ORDERS,
        {
          name: 'four-leaves-last',
          overlays: [
            { kind: 'rain', intensity: 1 },
            { kind: 'snow', intensity: 1 },
            { kind: 'stars', intensity: 1 },
            { kind: 'leaves', intensity: 1 },
          ],
        },
        {
          name: 'four-leaves-first',
          overlays: [
            { kind: 'leaves', intensity: 1 },
            { kind: 'rain', intensity: 1 },
            { kind: 'snow', intensity: 1 },
            { kind: 'stars', intensity: 1 },
          ],
        },
      ]
    : ORDERS
const WANTED = process.env.AMBIENT_LOOKS ? process.env.AMBIENT_LOOKS.split(',') : null

const frame = (page) =>
  page.evaluate(() => {
    const c = document.querySelector('canvas')
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    return { w: c.width, h: c.height, d: Array.from(d) }
  })

function changed(a, b) {
  let leaf = 0
  let other = 0
  for (let i = 0; i < a.d.length; i += 4) {
    if (
      a.d[i] === b.d[i] &&
      a.d[i + 1] === b.d[i + 1] &&
      a.d[i + 2] === b.d[i + 2] &&
      a.d[i + 3] === b.d[i + 3]
    )
      continue
    const isLeaf = (p) => p[0] > 60 && p[1] > p[0] + 20 && p[1] > p[2] + 40
    const pa = [a.d[i], a.d[i + 1], a.d[i + 2]]
    const pb = [b.d[i], b.d[i + 1], b.d[i + 2]]
    if (isLeaf(pa) || isLeaf(pb)) leaf++
    else other++
  }
  return { leaf, other }
}

export default {
  entry: 'apps/web/tests/browser/entries/ambient-scene-motion.tsx',
  css: ['.artifacts/render-css/globals.css'],
  external: ['better-sqlite3'],
  viewport: { width: 360, height: 640 },
  steps: LOOKS.filter((look) => !WANTED || WANTED.includes(look.theme)).flatMap((look) =>
    ALL_ORDERS.map((order) => ({
      name: `ambient ${look.theme} 360 ${look.reduced ? 'reduced' : 'motion'} ${order.name}`,
      run: async ({ page, check, outDir }) => {
        await page.emulateMedia({ reducedMotion: look.reduced ? 'reduce' : 'no-preference' })
        await page.setViewportSize({ width: 360, height: 640 })
        await page.evaluate((theme) => {
          document.documentElement.classList.toggle('dark', theme === 'dark')
          document.documentElement.style.colorScheme = theme
        }, look.theme)
        await page.evaluate((o) => window.setScene({ overlays: o }), order.overlays)
        await page.waitForTimeout(500)
        const a = await frame(page)
        await page.waitForTimeout(700)
        const b = await frame(page)
        const diff = changed(a, b)
        console.log(
          `[ambient] ${look.theme} ${look.reduced ? 'reduced' : 'motion'} ${order.name}: leaf px changed ${diff.leaf}, other px changed ${diff.other}`,
        )
        if (look.reduced) {
          check(
            diff.leaf === 0 && diff.other === 0,
            `reduced motion: pixels moved ${JSON.stringify(diff)}`,
          )
        } else if (order.name === 'four-leaves-last') {
          // AMB-2800 rule 1: the fourth layer is drawn as one still frame, the first three move.
          // Not zero: rain, snow and stars pass over the frozen leaves, so a few leaf pixels change
          // under a moving particle. A frozen layer reads well under the threshold and a moving one
          // reads ~800, so the two cannot be confused.
          check(diff.leaf < 100, `the fourth (leaf) layer moved: ${diff.leaf} leaf px changed`)
          check(diff.other > 0, 'the first three layers did not move')
        } else if (order.name === 'four-leaves-first') {
          check(
            diff.leaf > 400,
            `the first (leaf) layer did not move: ${diff.leaf} leaf px changed`,
          )
        } else {
          check(diff.leaf + diff.other > 0, 'motion allowed but nothing moved')
        }
        // the background fade
        const t0 = Date.now()
        await page.evaluate(() =>
          window.setScene({ background: { kind: 'color', value: '#d9c9a3' } }),
        )
        await page.waitForTimeout(50)
        const mid = await page.evaluate(() => {
          const layers = document.querySelectorAll('#stage > div > div')
          return layers.length
        })
        console.log(
          `[ambient] ${look.theme} ${look.reduced ? 'reduced' : 'motion'} background layers 50ms after swap: ${mid} (${Date.now() - t0}ms)`,
        )
        await page.waitForTimeout(1200)
        await page.screenshot({
          path: `${outDir}/ambient-${look.theme}-360-${look.reduced ? 'reduced' : 'motion'}-${order.name}.png`,
        })
        await page.evaluate(() =>
          window.setScene({
            background: {
              kind: 'gradient',
              angleDeg: 180,
              stops: [
                { color: '#10202f', at: 0 },
                { color: '#2c4a63', at: 1 },
              ],
            },
          }),
        )
      },
    })),
  ),
}
