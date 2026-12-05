#!/usr/bin/env node
/**
 * Supply-chain checks that need only the checkout (spec 22/11 REL-1301,
 * REL-1303, REL-1305).
 *
 * Gates (exit 1):
 *   - a workflow installs without the frozen lockfile (REL-1301/1),
 *   - a workspace manifest and the lockfile disagree (REL-1301/8),
 *   - a package has no declared licence, or a licence outside the allow list
 *     with no exception (REL-1303/2, /5),
 *   - a workflow action is not pinned by a full 40 character commit SHA
 *     (REL-1305/1). Pinning is a live rule of this repo; a report that cannot fail
 *     let an unpinned `actions/checkout@v4` through with exit 0.
 *
 * Reports (exit 0): duplicate major versions (REL-1301/4).
 *
 * Usage: node scripts/check-supply-chain.mjs [--today YYYY-MM-DD]
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const WIDE_LOCK_CHANGE = 50

/** Install commands in a workflow that are not `npm ci`. */
export function unfrozenInstalls(workflowText) {
  const found = []
  workflowText.split('\n').forEach((line, i) => {
    const code = line.replace(/#.*$/, '')
    if (/\bnpm\s+(install|i|add)\b/.test(code) && !/\bnpm\s+ci\b/.test(code)) {
      found.push({ line: i + 1, text: code.trim() })
    }
    if (/\b(yarn|pnpm)\s+install\b/.test(code) && !/--frozen-lockfile/.test(code)) {
      found.push({ line: i + 1, text: code.trim() })
    }
  })
  return found
}

/** Declared dependency ranges that the lockfile does not record for a manifest. */
export function lockDrift(lock, manifestPath, manifest) {
  const entry = lock.packages?.[manifestPath]
  if (!entry) return [`${manifestPath}: not in the lockfile`]
  const out = []
  for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    const declared = manifest[field] ?? {}
    const locked = entry[field] ?? {}
    for (const [name, range] of Object.entries(declared)) {
      if (locked[name] !== range) {
        out.push(
          `${manifestPath}: ${field}.${name} is ${range} in the manifest, ${locked[name] ?? 'missing'} in the lockfile`,
        )
      }
    }
    for (const name of Object.keys(locked)) {
      if (!(name in declared)) out.push(`${manifestPath}: ${field}.${name} is in the lockfile only`)
    }
  }
  return out
}

function nameOf(path) {
  return path.replace(/^.*node_modules\//, '')
}

/** Libraries resolved at more than one major version. */
export function duplicateMajors(lock) {
  const byName = new Map()
  for (const [path, info] of Object.entries(lock.packages ?? {})) {
    if (!path.includes('node_modules/') || info.link || !info.version) continue
    const major = String(info.version).split('.')[0]
    const set = byName.get(nameOf(path)) ?? new Set()
    set.add(major)
    byName.set(nameOf(path), set)
  }
  return [...byName]
    .filter(([, set]) => set.size > 1)
    .map(([name, set]) => ({ name, majors: [...set].sort() }))
}

/** How many packages a lockfile change touches, given two parsed lockfiles. */
export function lockChangeWidth(before, after) {
  const a = before.packages ?? {}
  const b = after.packages ?? {}
  let n = 0
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[key]?.version !== b[key]?.version) n += 1
  }
  return n
}

/** `uses:` references not pinned by a 40 character commit SHA. */
export function unpinnedActions(workflowText) {
  const found = []
  workflowText.split('\n').forEach((line, i) => {
    const m = line.match(/^\s*-?\s*uses:\s*([^\s#]+)/)
    if (!m || m[1].startsWith('./')) return
    if (!/@[0-9a-f]{40}$/.test(m[1])) found.push({ line: i + 1, ref: m[1] })
  })
  return found
}

/** Split an SPDX-ish expression on top-level OR / AND. OR: one allowed is enough; AND: all. */
export function licenceVerdict(expression, allow) {
  const allowed = new Set(allow)
  const clean = String(expression).replace(/[()]/g, ' ').trim()
  const ors = clean.split(/\s+OR\s+/)
  for (const alt of ors) {
    const ands = alt.split(/\s+AND\s+/).map((s) => s.trim())
    if (ands.every((id) => allowed.has(id))) return { ok: true, used: alt.trim() }
  }
  return { ok: false, used: null }
}

/** Licence findings for every installed package in the lockfile. */
export function licenceFindings(lock, policy, today) {
  const findings = []
  for (const [path, info] of Object.entries(lock.packages ?? {})) {
    if (!path || info.link) continue
    if (!path.includes('node_modules/')) continue
    const name = nameOf(path)
    if (!info.license) {
      findings.push({ name, problem: 'no declared licence' })
      continue
    }
    if (licenceVerdict(info.license, policy.allow).ok) continue
    const exception = (policy.exceptions ?? []).find((e) => name.startsWith(e.match))
    if (!exception) {
      findings.push({ name, problem: `licence ${info.license} is not on the allow list` })
    } else if (!exception.reason || !exception.review) {
      findings.push({ name, problem: 'exception has no reason or review date' })
    } else if (exception.review < today) {
      findings.push({ name, problem: `exception review date ${exception.review} has passed` })
    }
  }
  return findings
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

export function run(root, today) {
  const failures = []
  const reports = []

  const wfDir = join(root, '.github', 'workflows')
  if (existsSync(wfDir)) {
    for (const file of readdirSync(wfDir)
      .filter((f) => /\.ya?ml$/.test(f))
      .sort()) {
      const text = readFileSync(join(wfDir, file), 'utf8')
      for (const hit of unfrozenInstalls(text))
        failures.push(`${file}:${hit.line} installs without the frozen lockfile: ${hit.text}`)
      for (const hit of unpinnedActions(text))
        failures.push(`${file}:${hit.line} not pinned by SHA: ${hit.ref}`)
    }
  }

  const lock = readJson(join(root, 'package-lock.json'))
  const rootManifest = readJson(join(root, 'package.json'))
  failures.push(...lockDrift(lock, '', rootManifest))
  for (const group of ['packages', 'apps']) {
    const dir = join(root, group)
    if (!existsSync(dir)) continue
    for (const name of readdirSync(dir).sort()) {
      const manifestFile = join(dir, name, 'package.json')
      if (existsSync(manifestFile))
        failures.push(...lockDrift(lock, `${group}/${name}`, readJson(manifestFile)))
    }
  }

  const policy = readJson(join(root, 'supply-chain', 'licences.json'))
  for (const f of licenceFindings(lock, policy, today))
    failures.push(`licence: ${f.name}: ${f.problem}`)

  for (const d of duplicateMajors(lock))
    reports.push(`duplicate majors: ${d.name} ${d.majors.join(', ')}`)
  return { failures, reports }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const i = process.argv.indexOf('--today')
  const today = i > 0 ? process.argv[i + 1] : new Date().toISOString().slice(0, 10)
  const { failures, reports } = run(root, today)
  for (const r of reports.slice(0, 20)) console.log(`report: ${r}`)
  if (reports.length > 20) console.log(`report: ... and ${reports.length - 20} more`)
  for (const f of failures) console.error(`FAIL: ${f}`)
  if (failures.length) process.exit(1)
  console.log(`Supply chain: ok (${reports.length} report line(s), no gate failures).`)
}
