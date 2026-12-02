import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * A mutating request inside a try whose catch does nothing is a write that can fail without
 * anyone knowing. The user then believes work is saved that is not.
 *
 * A silence is sometimes right (a best-effort sync with an authoritative surface elsewhere).
 * This test allows one only when the catch says so in the same place, with the marker
 * `silent-write-ok:` followed by the reason. An intentional silence therefore has to be named
 * at the site; an accidental one cannot hide behind an allowlist in this file.
 */
const WEB_ROOT = fileURLToPath(new URL('..', import.meta.url))
const SCANNED_DIRS = ['app', 'src']
const SKIP_DIRS = new Set(['node_modules', '.next', 'tests', '__tests__'])
const MARKER = 'silent-write-ok:'
const MUTATING = /apiSend[^\n]*['"](POST|PUT|PATCH|DELETE)['"]/

function walk(dir: string, out: string[]): string[] {
  let entries: string[]
  try {
    entries = readdirSync(dir)
  } catch {
    return out
  }
  for (const entry of entries) {
    const full = join(dir, entry)
    let st
    try {
      st = statSync(full)
    } catch {
      continue
    }
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue
      walk(full, out)
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.(ts|tsx)$/.test(entry)) {
      out.push(full)
    }
  }
  return out
}

interface Hit {
  line: number
  call: string
}

/** Brace-matched scan: try { ... } catch { ... } with nothing but comments in the catch. */
function findSilentWriteFailures(source: string): Hit[] {
  const hits: Hit[] = []
  const tryRe = /\btry\s*\{/g
  let m: RegExpExecArray | null
  while ((m = tryRe.exec(source))) {
    const tryOpen = m.index + m[0].length - 1
    let depth = 0
    let i = tryOpen
    for (; i < source.length; i++) {
      if (source[i] === '{') depth++
      else if (source[i] === '}') {
        depth--
        if (depth === 0) break
      }
    }
    const tryBody = source.slice(tryOpen + 1, i)
    const after = source.slice(i + 1)
    const catchMatch = /^\s*catch\s*(\([^)]*\))?\s*\{/.exec(after)
    if (!catchMatch) continue
    const catchOpen = i + 1 + catchMatch[0].length - 1
    let cdepth = 0
    let j = catchOpen
    for (; j < source.length; j++) {
      if (source[j] === '{') cdepth++
      else if (source[j] === '}') {
        cdepth--
        if (cdepth === 0) break
      }
    }
    const catchBody = source.slice(catchOpen + 1, j)
    if (catchBody.includes(MARKER)) continue
    const code = catchBody
      .replace(/\/\/[^\n]*/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .trim()
    if (code !== '') continue
    const callMatch = MUTATING.exec(tryBody)
    if (!callMatch) continue
    const call = callMatch[0].replace(/\s+/g, ' ').slice(0, 100)
    hits.push({ line: source.slice(0, m.index).split('\n').length, call })
  }
  return hits
}

describe('no mutating request fails silently', () => {
  it('the detector fires on an empty catch and not on a marked one', () => {
    const unmarked = `
      try {
        await apiSend('/api/thing', 'POST', { a: 1 })
      } catch {
        // nothing
      }
    `
    const marked = `
      try {
        await apiSend('/api/thing', 'POST', { a: 1 })
      } catch {
        // silent-write-ok: the focus page is the authoritative surface for this write.
      }
    `
    const reporting = `
      try {
        await apiSend('/api/thing', 'POST', { a: 1 })
      } catch (err) {
        setError(String(err))
      }
    `
    expect(findSilentWriteFailures(unmarked)).toHaveLength(1)
    expect(findSilentWriteFailures(marked)).toHaveLength(0)
    expect(findSilentWriteFailures(reporting)).toHaveLength(0)
  })

  it('every mutating request either reports its failure or names why silence is right', () => {
    const files = SCANNED_DIRS.flatMap((dir) => walk(join(WEB_ROOT, dir), []))
    expect(files.length).toBeGreaterThan(100)
    const offenders: string[] = []
    for (const file of files) {
      const source = readFileSync(file, 'utf8')
      if (!source.includes('apiSend')) continue
      for (const hit of findSilentWriteFailures(source)) {
        offenders.push(`${relative(WEB_ROOT, file)}:${hit.line} ${hit.call}`)
      }
    }
    expect(offenders).toEqual([])
  })
})
