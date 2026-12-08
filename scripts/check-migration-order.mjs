#!/usr/bin/env node
/**
 * The migration registry must be strictly increasing by id, checked without a build.
 *
 * ## The class this exists for
 *
 * `MIGRATIONS` is the list every database open replays, and `assertMigrationOrder` throws from
 * inside it when two ids are out of order: "migrations must have strictly increasing ids: 772 then
 * 762". On 2026-12-08 that throw reached main: a branch appended its migrations above the 762-769
 * block instead of at the numeric position, the registry read 760, 761, 771, 772, 762, and every
 * database open failed. The order fix landed as #7431; the gate did not exist, and the reason it
 * did not exist is the second half of the story.
 *
 * `check:migration-order` did exist, as `scripts/check-migration-order.ts` run through `tsx`. On the
 * merge lane's checkout there is no node_modules, so `tsx` is not installed and the script cannot
 * start; `scripts/lib/migration-file-ids.mjs` has the same shape one layer down, where it prints
 * "typescript is not installed, this check cannot run" and exits 2. A check that needs a tool the
 * landing box does not have is a check that is not there, which is how a registry that fails to open
 * a database stayed green through the run that pushed it.
 *
 * So this file asks the same question from the text: it reads the import map and the array order out
 * of `packages/db/src/migrations/index.ts`, reads each migration's own `id`, and compares the
 * sequence. Node built-ins only, no typescript, no tsx, no node_modules.
 *
 * It also holds each entry to its own file name. `778-revlog-actor-attribution.ts` must declare
 * `id: 778`, because the number in the name and the `id` inside are two statements of one fact and
 * nothing else compares them: the order check reads the array and the ids, and
 * `check-migration-registry-ids` reads uniqueness. An entry moved by hand keeps its file, so a name
 * that says one number over an `id` that says another is a hand edit nobody meant to keep.
 *
 * ## It fails when it cannot answer
 *
 * An unreadable registry, an array element with no import, a migration module with no parseable
 * `id`, an empty array: every one of those exits 1 and says which. There is no skip path and no
 * exit 2, because "I could not read the registry" reported as a skip is the hole this file was
 * written to close.
 *
 *   node scripts/check-migration-order.mjs
 *   node scripts/check-migration-order.mjs --root /tmp/checkout-at-an-old-commit
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const DEFAULT_ROOT = dirname(HERE)

/** Registry path, relative to the root being checked. */
export const REGISTRY = 'packages/db/src/migrations/index.ts'

/** Drop `//` and block comments, leaving string and template literals intact. */
export function stripComments(source) {
  let out = ''
  let i = 0
  while (i < source.length) {
    const c = source[i]
    const next = source[i + 1]
    if (c === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i++
      continue
    }
    if (c === '/' && next === '*') {
      i += 2
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i++
      i += 2
      continue
    }
    if (c === "'" || c === '"' || c === '`') {
      const quote = c
      out += c
      i++
      while (i < source.length) {
        out += source[i]
        if (source[i] === '\\') {
          i++
          if (i < source.length) out += source[i]
          i++
          continue
        }
        if (source[i] === quote) {
          i++
          break
        }
        i++
      }
      continue
    }
    out += c
    i++
  }
  return out
}

/** Every named import in the file, as identifier -> specifier. */
export function importMap(source) {
  const map = new Map()
  for (const match of source.matchAll(
    /\bimport\s+(?:type\s+)?\{([^}]*)\}\s+from\s+['"]([^'"]+)['"]/g,
  )) {
    for (const part of match[1].split(',')) {
      const entry = part.trim()
      if (!entry) continue
      const aliased = /^(\S+)\s+as\s+(\S+)$/.exec(entry)
      map.set(aliased ? aliased[2] : entry, match[2])
    }
  }
  return map
}

/** The identifiers between the `[` and `]` of the `MIGRATIONS` array, in source order. */
export function registryElements(source, problems) {
  const anchor = /export\s+const\s+MIGRATIONS\b[^=]*=\s*\[/.exec(source)
  if (!anchor) {
    problems.push('no `export const MIGRATIONS = [` declaration in the registry')
    return []
  }
  let depth = 0
  let start = anchor.index + anchor[0].length
  let end = -1
  for (let i = start - 1; i < source.length; i++) {
    const c = source[i]
    if (c === '[' || c === '{' || c === '(') depth++
    else if (c === ']' || c === '}' || c === ')') {
      depth--
      if (depth === 0) {
        end = i
        break
      }
    }
  }
  if (end < 0) {
    problems.push('the MIGRATIONS array is not closed')
    return []
  }
  const body = source.slice(start, end)
  const elements = []
  let token = ''
  let inner = 0
  const flush = () => {
    const trimmed = token.trim()
    token = ''
    if (!trimmed) return
    if (!/^[A-Za-z_$][\w$]*$/.test(trimmed)) {
      problems.push(`MIGRATIONS holds something that is not a bare identifier: ${trimmed}`)
      return
    }
    elements.push(trimmed)
  }
  for (const c of body) {
    if (c === '[' || c === '{' || c === '(') inner++
    else if (c === ']' || c === '}' || c === ')') inner--
    if (c === ',' && inner === 0) flush()
    else token += c
  }
  flush()
  if (!elements.length) problems.push('the MIGRATIONS array is empty')
  return elements
}

/** The `id` the named export declares in its own module, or null when it cannot be read. */
export function migrationId(source, identifier) {
  const declared = new RegExp(`export\\s+const\\s+${identifier}\\b`).exec(source)
  if (!declared) return null
  const eq = source.indexOf('=', declared.index + declared[0].length)
  if (eq < 0) return null
  const open = source.indexOf('{', eq)
  if (open < 0) return null
  let depth = 0
  let close = -1
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++
    else if (source[i] === '}') {
      depth--
      if (depth === 0) {
        close = i
        break
      }
    }
  }
  if (close < 0) return null
  const match = /\bid:\s*(\d+)\b/.exec(source.slice(open, close))
  return match ? Number(match[1]) : null
}

/**
 * Read the registry and report every reason it cannot be answered, then the first id that is not
 * above the one before it. Returns `{ ok, entries, problems, offender }`.
 */
export function checkRegistry({ root }) {
  const file = join(root, REGISTRY)
  let source
  try {
    source = readFileSync(file, 'utf8')
  } catch (error) {
    return {
      ok: false,
      entries: [],
      problems: [],
      unreadable: [`cannot read ${file}: ${error.message}`],
      offender: null,
    }
  }
  const clean = stripComments(source)
  const imports = importMap(clean)
  const problems = []
  // Two different non-passes, kept apart on purpose. `problems` is a measured defect in the
  // registry - an element with no import, an id nothing can parse, an empty array - and exits 1.
  // `unreadable` is a file this run could not open, so it measured nothing about it and exits 2
  // (#7560, #7998). One code for both told a lane it broke something when its only fault was a
  // module it could not read.
  const unreadable = []
  const elements = registryElements(clean, problems)
  const entries = []
  for (const identifier of elements) {
    const specifier = imports.get(identifier)
    if (!specifier) {
      problems.push(`${identifier} is in MIGRATIONS with no import in the registry file`)
      continue
    }
    if (!specifier.startsWith('.')) {
      problems.push(`${identifier} is imported from ${specifier}, which is not a migration module`)
      continue
    }
    const moduleFile = join(
      root,
      'packages/db/src/migrations',
      `${specifier.replace(/^\.\//, '')}.ts`,
    )
    let moduleSource
    try {
      moduleSource = stripComments(readFileSync(moduleFile, 'utf8'))
    } catch (error) {
      unreadable.push(`${identifier}: cannot read ${moduleFile}: ${error.message}`)
      continue
    }
    const id = migrationId(moduleSource, identifier)
    if (id === null) {
      problems.push(`${identifier}: no parseable \`id\` in ${specifier}`)
      continue
    }
    const file = `${specifier.replace(/^\.\//, '')}.ts`
    // The number in the file name and the `id` inside it are two statements of the same fact, and
    // this is the only place that compares them.
    const named = /^(\d+)-/.exec(file)
    if (!named) {
      problems.push(`${identifier}: ${file} carries no number in its file name`)
      continue
    }
    if (Number(named[1]) !== id) {
      problems.push(`${identifier}: ${file} declares id ${id}, but its file name says ${named[1]}`)
      continue
    }
    entries.push({ identifier, id, file })
  }
  if (problems.length || unreadable.length)
    return { ok: false, entries, problems, unreadable, offender: null }
  for (let i = 1; i < entries.length; i++) {
    if (entries[i].id <= entries[i - 1].id) {
      return {
        ok: false,
        entries,
        problems: [],
        unreadable: [],
        offender: { previous: entries[i - 1], current: entries[i] },
      }
    }
  }
  return { ok: true, entries, problems: [], unreadable: [], offender: null }
}

function main() {
  const args = process.argv.slice(2)
  const rootFlag = args.indexOf('--root')
  const root = rootFlag >= 0 ? resolve(args[rootFlag + 1]) : DEFAULT_ROOT
  const result = checkRegistry({ root })
  for (const problem of result.problems) console.error(`migration registry: ${problem}`)
  for (const line of result.unreadable) console.error(`migration registry: ${line}`)
  // A measured disorder or a defect in the registry is a finding and exits 1, even when another
  // entry could not be read: a red is never softened into "I could not look". Only a run that read
  // nothing exits 2, the repo's could-not-run code, which `run-checks.mjs:567` reports as
  // COULD-NOT-RUN rather than FAIL (#7560, #7998).
  if (result.offender) {
    const { previous, current } = result.offender
    console.error(
      `migration registry is out of order: ${previous.id} (${previous.identifier}, ${previous.file}) then ${current.id} (${current.identifier}, ${current.file})`,
    )
    process.exit(1)
  }
  if (result.problems.length > 0) process.exit(1)
  if (result.unreadable.length > 0) {
    console.error(
      'migration registry: the registry or a module it names could not be read, so the order was not established and nothing was measured - exit 2 is could-not-run, not a finding',
    )
    process.exit(2)
  }
  const ids = result.entries.map((entry) => entry.id)
  console.log(
    `migration registry is strictly increasing (${result.entries.length} entries, ${ids[0]} to ${ids[ids.length - 1]})`,
  )
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) main()
