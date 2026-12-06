// A route-shots run has to leave its verdicts in the committed manifest. A run that shoots four
// routes and leaves their rows "unrun" proved nothing that survives the artifact. This compares the
// manifest the run wrote with the one committed on the ref, for exactly the routes it was asked to
// shoot. It asserts that a row exists, is current and is not "unrun". "captured" is the script's
// own word for "a page was taken and no guard string fired"; it is not a pass, and this never says
// it is: a pass is a person reading the pixels.
//
// Usage: node scripts/check-shot-manifest.mjs --only a,b --committed PATH --after PATH
import { readFileSync } from 'node:fs'
import { discoverRoutes, selectRoutes } from './ux-shots.mjs'

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

/**
 * @param {string[]} names the route names the run was asked for (already resolved from --only)
 * @param {{routes: object[]}|undefined} committed the manifest on the ref before the run
 * @param {{routes: object[]}|undefined} after the manifest the run wrote
 * @returns {string[]} what is wrong, empty when every requested row is recorded and committed
 */
export function manifestErrors(names, committed, after) {
  if (names.length === 0) return ['no route was requested, so there is nothing to record']
  const rows = (m) => new Map((m?.routes ?? []).map((row) => [row.name, row]))
  const was = rows(committed)
  const now = rows(after)
  const errors = []
  for (const name of names) {
    const row = now.get(name)
    if (!row) {
      errors.push(`${name}: the run's manifest has no row for it`)
      continue
    }
    if (row.verdict !== 'captured') {
      errors.push(`${name}: the run recorded "${row.verdict}", not "captured"`)
      continue
    }
    if (
      !Array.isArray(row.widths) ||
      row.widths.length === 0 ||
      !Array.isArray(row.themes) ||
      row.themes.length === 0
    ) {
      errors.push(`${name}: the row records no widths or no themes`)
      continue
    }
    const old = was.get(name)
    if (!old) {
      errors.push(`${name}: the committed manifest has no row for it`)
    } else if (old.verdict === 'unrun') {
      errors.push(
        `${name}: committed as "unrun" while the run recorded "captured"; commit the run's row`,
      )
    } else if (
      old.verdict !== row.verdict ||
      old.sha !== row.sha ||
      !same(old.widths, row.widths) ||
      !same(old.themes, row.themes) ||
      !same(old.states, row.states)
    ) {
      errors.push(
        `${name}: the committed row differs from the run's (verdict, page sha, widths, themes or states); commit the run's row`,
      )
    }
  }
  return errors
}

function flag(argv, name) {
  const i = argv.indexOf(name)
  return i < 0 ? undefined : argv[i + 1]
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return undefined
  }
}

export function main(argv = process.argv.slice(2)) {
  const only = flag(argv, '--only')?.split(',').filter(Boolean)
  const committedPath = flag(argv, '--committed')
  const afterPath = flag(argv, '--after')
  if (!only?.length || !committedPath || !afterPath) {
    console.error('usage: check-shot-manifest.mjs --only a,b --committed PATH --after PATH')
    return 2
  }
  const names = selectRoutes(discoverRoutes(), { only }).map(([, name]) => name)
  const committed = readJson(committedPath)
  const after = readJson(afterPath)
  if (!committed || !after) {
    console.error(`cannot read ${!committed ? committedPath : afterPath}`)
    return 1
  }
  const errors = manifestErrors(names, committed, after)
  for (const e of errors) console.error(`FAIL ${e}`)
  if (errors.length === 0)
    console.log(
      `shot manifest: ${names.length} row(s) recorded and committed (${names.join(', ')})`,
    )
  return errors.length ? 1 : 0
}

if (import.meta.url === `file://${process.argv[1]}`) process.exitCode = main()
