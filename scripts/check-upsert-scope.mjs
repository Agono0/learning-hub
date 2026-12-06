/**
 * Upsert scope ratchet - run via `npm run check:upsert-scope`.
 *
 * An `onConflictDoUpdate` whose conflict target is a client-chosen or request-derived id reaches
 * whatever row already holds that id. When the update set also writes the column that decides which
 * workspace, database, course or owner the row belongs to, a retry or a crafted request moves that
 * row into the caller's scope; when it does not, the caller still rewrites another tenant's row.
 * Both are the same hole, and both are one guard away:
 *
 *   assertScopeHeld(db, { table, tableName, key, column, expected })   // refuse the cross-scope row
 *   setWhere: scopeHeld(column, expected)                              // and hold the write to it
 *
 * This check finds the sites that carry the shape without that guard. A site is a finding when the
 * table has a scope column and the conflict target does not pin it - whether or not the update set
 * writes it. A guarded site is not a finding, so the fix and the check are the same thing.
 *
 * scripts/upsert-scope-baseline.json holds the sites that are deliberately outside the guard, each
 * with its reason: safe by construction (the key already pins the owner) or knowingly unfixed. Two
 * things fail the check, and the second is the one that keeps the baseline honest:
 *
 *   - a finding that is not in the baseline (a new upsert with the shape, or a guard removed)
 *   - a baseline entry whose site no longer produces a finding (it was fixed or deleted), because
 *     an entry nobody needs is a lie about the tree
 *
 * What it cannot tell apart: a `set` that is a whole row (`set: row`) is treated as writing every
 * column, which is the safe reading, so a row whose type happens to omit the scope column is still
 * reported. That errs toward a finding, never away from one. `--update` rewrites the baseline from
 * the current tree and will happily record a site you meant to fix, so fix first and update second.
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const BASELINE = join(root, 'scripts', 'upsert-scope-baseline.json')

/** The columns that decide who a row belongs to. `pageId` is not here: a page is content, not a scope. */
export const SCOPE_COLUMNS = new Set([
  'workspaceId',
  'ownerId',
  'ownerPrincipalId',
  'courseId',
  'userId',
  'tenantId',
  'orgId',
  'organizationId',
  'teamId',
  'accountId',
  'siteId',
  'classroomId',
  'schoolId',
  'householdId',
  'profileId',
  'databaseId',
  'documentId',
  'channelId',
  'vaultId',
])

/** Where upserts live: the db package, and the web server code that writes tables directly. */
const SCAN = ['packages/db/src', 'apps/web/src']

/** Strip comments so a doc comment about an upsert is not read as one. */
export function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1')
}

/** The text inside the parentheses of the call starting at `at`. */
function callBody(text, at) {
  const open = text.indexOf('(', at)
  if (open < 0) return null
  let depth = 0
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')') {
      depth--
      if (depth === 0) return text.slice(open + 1, i)
    }
  }
  return null
}

function splitTop(text) {
  const parts = []
  let depth = 0
  let cur = ''
  for (const ch of text) {
    if ('{[('.includes(ch)) depth++
    else if ('}])'.includes(ch)) depth--
    if (ch === ',' && depth === 0) {
      parts.push(cur)
      cur = ''
    } else cur += ch
  }
  if (cur.trim()) parts.push(cur)
  return parts
}

/** The value of `name:` in an object literal, as text. Null when the key is absent. */
export function section(body, name) {
  const re = new RegExp(`(?<![\\w.])${name}\\s*:`)
  const m = re.exec(body)
  if (!m) return null
  let k = m.index + m[0].length
  while (k < body.length && /\s/.test(body[k])) k++
  if (k >= body.length) return null
  if ('{['.includes(body[k])) {
    const open = body[k]
    const close = open === '{' ? '}' : ']'
    let depth = 0
    for (let i = k; i < body.length; i++) {
      if (body[i] === open) depth++
      else if (body[i] === close) {
        depth--
        if (depth === 0)
          return { kind: open === '{' ? 'object' : 'array', text: body.slice(k + 1, i) }
      }
    }
    return null
  }
  let depth = 0
  let i = k
  for (; i < body.length; i++) {
    const ch = body[i]
    if ('{[('.includes(ch)) depth++
    else if ('}])'.includes(ch)) {
      if (depth === 0) break
      depth--
    } else if (ch === ',' && depth === 0) break
  }
  return { kind: 'scalar', text: body.slice(k, i) }
}

const bare = (s) => s.trim().replace(/^[A-Za-z_$][\w$]*\./, '')

/** Every upsert in one file, with what its conflict target and update set say. */
export function parseUpserts(file, source) {
  const text = stripComments(source)
  const out = []
  let at = 0
  for (;;) {
    at = text.indexOf('onConflictDoUpdate', at)
    if (at < 0) break
    const body = callBody(text, at)
    at += 20
    if (body === null) continue
    const line = text.slice(0, at).split('\n').length

    const head = text.slice(Math.max(0, at - 2000), at)
    const inserts = [...head.matchAll(/\.insert\(\s*([A-Za-z_$][\w$.]*)/g)]
    const table = inserts.length ? bare(inserts[inserts.length - 1][1]) : null

    const target = section(body, 'target')
    let targets = null
    if (target?.kind === 'array') targets = splitTop(target.text).map(bare).filter(Boolean)
    else if (target?.kind === 'scalar') targets = [bare(target.text)]
    else if (target?.kind === 'object') targets = splitTop(target.text).map(bare).filter(Boolean)

    const set = section(body, 'set')
    let setKeys = []
    let wholeRow = false
    if (set?.kind === 'object') {
      setKeys = splitTop(set.text)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => {
          const m = /^([A-Za-z_$][\w$]*)\s*:/.exec(p)
          if (m) return m[1]
          if (p.startsWith('...')) {
            wholeRow = true
            return `...${p.slice(3).trim()}`
          }
          return null
        })
        .filter(Boolean)
    } else if (set) {
      // `set: row` writes the whole row, which includes every column the row carries.
      wholeRow = true
      setKeys = [set.text.trim()]
    }

    // The guard is the read plus the setWhere, and either one is accepted here: the read refuses a
    // cross-scope row loudly, the setWhere makes the write do nothing instead of landing it, and
    // both keep the row where it belongs. The read
    // sits just above the `.insert(`, not above the conflict clause, and the values block between
    // them can be long - so the window starts at the insert, not at a fixed distance back.
    const insertAt = head.lastIndexOf('.insert(')
    const window =
      insertAt < 0
        ? text.slice(Math.max(0, at - 900), at + 200)
        : text.slice(Math.max(0, at - 2000 + insertAt - 600), at)
    const guarded = window.includes('assertScopeHeld(') || /setWhere\s*:/.test(body)

    out.push({ file, line, table, targets, setKeys, wholeRow, guarded })
  }
  return out
}

/** Table name -> its column names, read from the schema modules. */
export function schemaColumns(schemaDir = join(root, 'packages', 'db', 'src', 'schema')) {
  const tables = {}
  const files = readdirSync(schemaDir).filter((f) => f.endsWith('.ts'))
  for (const f of files) {
    const text = stripComments(readFileSync(join(schemaDir, f), 'utf8'))
    const re = /export const ([A-Za-z_$][\w$]*)\s*=\s*(?:table|pgTable)\(\s*['"][\w.-]+['"]\s*,/g
    for (const m of text.matchAll(re)) {
      const open = text.indexOf('{', m.index + m[0].length - 1)
      if (open < 0) continue
      let depth = 0
      let close = -1
      for (let i = open; i < text.length; i++) {
        if (text[i] === '{') depth++
        else if (text[i] === '}') {
          depth--
          if (depth === 0) {
            close = i
            break
          }
        }
      }
      if (close < 0) continue
      const body = text.slice(open + 1, close)
      const cols = splitTop(body)
        .map((p) => /^\s*([A-Za-z_$][\w$]*)\s*:/.exec(p)?.[1])
        .filter(Boolean)
      tables[m[1]] = cols
    }
  }
  return tables
}

/** The sites that carry the shape without the guard. */
export function findings(sites, tables) {
  const out = []
  const seen = new Map()
  for (const site of sites) {
    if (site.guarded) continue
    const cols = site.table ? tables[site.table] : null
    if (!cols) continue
    const scope = cols.filter((c) => SCOPE_COLUMNS.has(c))
    if (!scope.length) continue
    const targets = site.targets ?? []
    const unpinned = scope.filter((c) => !targets.includes(c))
    if (!unpinned.length) continue
    const writes = unpinned.filter((c) => site.wholeRow || site.setKeys.includes(c))
    const kind = writes.length ? 'move' : 'rewrite'
    const base = `${site.file}|${site.table}|${targets.join(',')}|${kind}`
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    out.push({
      key: n === 1 ? base : `${base}#${n}`,
      file: site.file,
      line: site.line,
      table: site.table,
      targets,
      column: writes[0] ?? unpinned[0],
      kind,
    })
  }
  return out
}

/** Findings the baseline does not allow. */
export function regressions(found, baseline) {
  return found.filter((f) => !(f.key in baseline))
}

/** Baseline entries no finding backs any more: fixed, deleted, or spelled wrong. */
export function staleEntries(found, baseline) {
  const keys = new Set(found.map((f) => f.key))
  return Object.keys(baseline).filter((k) => !keys.has(k))
}

/** The one line a reader keeps: how many upserts exist, what is unguarded, what is allowed. */
export function summaryLine(found, baseline, ok, total = null) {
  const moves = found.filter((f) => f.kind === 'move').length
  const rewrites = found.length - moves
  const of = total === null ? '' : ` of ${total} upserts`
  return `upsert-scope: ${ok ? 'ok' : 'FAIL'}: ${found.length}${of} are unguarded (${moves} can move a row, ${rewrites} can rewrite one); the baseline allows ${Object.keys(baseline).length}`
}

/** Every upsert site under the scanned roots. */
export function scanSources(dirs = SCAN) {
  const sites = []
  const walk = (dir) => {
    const abs = join(root, dir)
    if (!existsSync(abs)) return
    for (const e of readdirSync(abs, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === 'tests') continue
      const rel = `${dir}/${e.name}`
      if (e.isDirectory()) walk(rel)
      else if (e.name.endsWith('.ts') || e.name.endsWith('.tsx')) {
        const text = readFileSync(join(root, rel), 'utf8')
        if (!text.includes('onConflictDoUpdate')) continue
        sites.push(...parseUpserts(rel, text))
      }
    }
  }
  for (const dir of dirs) walk(dir)
  return sites
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sites = scanSources()
  const tables = schemaColumns()
  const found = findings(sites, tables)

  if (process.argv.includes('--update')) {
    const next = Object.fromEntries(
      found.map((f) => [f.key, 'TODO: say why this site is safe or leave it unfixed']).sort(),
    )
    writeFileSync(BASELINE, JSON.stringify(next, null, 2) + '\n')
    console.log(`baseline written: ${Object.keys(next).length} sites`)
  } else {
    const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {}
    const bad = regressions(found, baseline)
    const stale = staleEntries(found, baseline)
    if (bad.length || stale.length) {
      for (const f of bad) {
        console.error(
          `upsert-scope: ${f.file}:${f.line} ${f.table} conflicts on ${f.targets.join(', ') || '(nothing)'} and can ${f.kind === 'move' ? 'move' : 'rewrite'} a row on ${f.column} (not in the baseline)`,
        )
      }
      for (const k of stale) {
        console.error(`upsert-scope: baseline entry no longer needed: ${k}`)
      }
      console.error(summaryLine(found, baseline, false, sites.length))
      if (bad.length)
        console.error(
          'Guard it with assertScopeHeld + setWhere from packages/db/src/repos/scope-guard.ts, or add it to scripts/upsert-scope-baseline.json with the reason it is safe.',
        )
      if (stale.length)
        console.error(
          'Delete the stale baseline entries: an entry nobody needs is a lie about the tree.',
        )
      process.exit(1)
    }
    console.log(
      `${summaryLine(found, baseline, true, sites.length)}; every unguarded site is named in the baseline`,
    )
  }
}
