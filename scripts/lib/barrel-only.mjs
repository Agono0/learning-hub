/**
 * Modules that look reachable because a barrel re-exports them.
 *
 * `export *` carries no names, so the import graph records it as a namespace re-export and the
 * module behind it gets an importer that never names anything it provides. `packages/core/src/capture`
 * is the worked example: `index.ts` re-exports `provenance`, `queue-durability` and
 * `audio-retention`, nothing outside that directory names any of their exports, and a person
 * reading imports concludes the opposite of what the caller report says. The report was right.
 *
 * This keeps the two facts apart: the count of modules with no reader stays comparable across
 * nights, and the barrel case is its own category rather than being folded in or explained away.
 */
export function barrelOnlyModules(modules, importsOf, { isTest = () => false } = {}) {
  const wanted = new Set(modules)
  const barrels = new Map()
  const named = new Set()
  for (const [file, list] of importsOf) {
    if (isTest(file)) continue
    for (const entry of list) {
      if (!wanted.has(entry.target)) continue
      if (entry.ns === 'reexport-star') {
        if (!barrels.has(entry.target)) barrels.set(entry.target, [])
        barrels.get(entry.target).push(file)
      } else if (entry.names && entry.names.size > 0) {
        named.add(entry.target)
      }
    }
  }
  return modules
    .filter((m) => barrels.has(m) && !named.has(m))
    .map((m) => ({ module: m, barrels: barrels.get(m).sort() }))
}
