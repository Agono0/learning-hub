/**
 * Per-element regression check for two shoot-light.cjs result files (base build, changed build).
 * Prints every text element whose contrast fell by more than 0.5 and ended under 4.5:1, matched by
 * order within the screen and confirmed by identical text. A screen whose total improved is not
 * improved if this list is non-empty for it.
 *
 *   node render-preview/compare-light.cjs BASE.json AFTER.json
 */
const fs = require('node:fs')
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')))
let worse = 0
for (const key of Object.keys(b)) {
  const x = a[key]?.light?.rows
  const y = b[key]?.light?.rows
  if (!x || !y) continue
  const byText = new Map()
  x.forEach((r) => byText.set(r.t + '|' + (byText.get(r.t + '|n') ?? 0), r))
  const seen = {}
  for (const r of y) {
    seen[r.t] = (seen[r.t] ?? 0) + 1
    const before = x.filter((q) => q.t === r.t)[seen[r.t] - 1]
    if (before && r.ratio < before.ratio - 0.5 && r.ratio < 4.5) {
      worse += 1
      console.log(`${key}: "${r.t}" ${before.ratio} -> ${r.ratio} (${before.fg} on ${before.bg} -> ${r.fg} on ${r.bg}) ${r.cls}`)
    }
  }
}
console.log(worse === 0 ? 'no element got worse' : `${worse} element(s) got worse`)
process.exit(worse === 0 ? 0 : 1)
