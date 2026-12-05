// Trace which module first pulls zod into a route's eager graph.
// Usage: node /tmp/zodtrace.mjs <route-page-file>
import { build } from 'esbuild'
import { bundleOptions } from '/tmp/lh7/scripts/check-route-bytes.mjs'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const entry = process.argv[2]
const outdir = mkdtempSync(join(tmpdir(), 'zt-'))
const options = bundleOptions([entry], outdir)
const result = await build({ ...options, metafile: true, write: true })

// Build the import graph from the metafile: for each input, the inputs it imports.
const inputs = result.metafile.inputs
const importers = new Map()
for (const [file, info] of Object.entries(inputs)) {
  for (const imp of info.imports ?? []) {
    if (!imp.path) continue
    if (!importers.has(imp.path)) importers.set(imp.path, [])
    importers.get(imp.path).push({ from: file, dynamic: !!imp.dynamic })
  }
}

const zodFiles = Object.keys(inputs).filter((f) => /node_modules\/zod\//.test(f))
console.log('zod inputs:', zodFiles.length)

// Walk up from each zod input to the entry, breadth-first, to find the shortest chain.
const target = entry.replace(/^.*learning-hub\//, '')
function chainToEntry(start) {
  const seen = new Map([[start, null]])
  const queue = [start]
  while (queue.length) {
    const cur = queue.shift()
    if (cur === start && false) break
    for (const link of importers.get(cur) ?? []) {
      if (seen.has(link.from)) continue
      seen.set(link.from, { prev: cur, dynamic: link.dynamic })
      queue.push(link.from)
    }
  }
  // find the shallowest node that is an app file (not node_modules) and print the path
  let best = null
  for (const [file, meta] of seen) {
    if (file.includes('node_modules')) continue
    let depth = 0
    let cur = file
    while (seen.get(cur) && seen.get(cur).prev) {
      cur = seen.get(cur).prev
      depth++
    }
    if (!best || depth < best.depth) best = { file, depth }
  }
  return best
}

const chains = []
for (const z of zodFiles.slice(0, 6)) {
  const best = chainToEntry(z)
  if (best) chains.push([z, best.file, best.depth])
}
chains.sort((a, b) => a[2] - b[2])
for (const [z, app, depth] of chains.slice(0, 6)) console.log(depth, z.split('learning-hub/')[1] ?? z, '<- first app file:', app.split('learning-hub/')[1] ?? app)
