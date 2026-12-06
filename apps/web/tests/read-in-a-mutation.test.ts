/**
 * A failed read is never filed as a failed write (#3132).
 *
 * `reportWriteFailure` feeds the write-failure channel: the person is told that a change they made
 * did not go through. A `useMutation` whose `mutationFn` only calls `apiGet`/`apiFetch` never made a
 * change, so that sentence is wrong, and the real fault (a read that failed) is recorded as the
 * wrong kind of failure.
 *
 * The scan walks every `.ts`/`.tsx` file under `apps/web` and reads each `useMutation(...)` call as a
 * balanced expression, skipping strings, template literals and comments so a `)` inside a message
 * cannot end a block early. A block that reports a write failure and calls no write verb is a
 * finding. The two instances the issue names are pinned individually as well, so a regression in
 * either one fails on its own line rather than only in the list.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')

// The transport helpers are generic: `apiGet<Shape>(` and `apiSend<Shape>(` both occur, so the
// name is matched up to either a type argument or the call paren.
const WRITE_CALL = /\bapi(Send|Post|Put|Patch|Delete)\s*(<|\()|\bmethod:\s*['"](POST|PUT|PATCH|DELETE)['"]/
const READ_CALL = /\bapi(Get|Fetch)\s*(<|\()/
const REPORTS_WRITE = /reportWriteFailure\s*\(/

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.next') return []
      return files(full)
    }
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : []
  })
}

/** The text of every `useMutation(...)` call in a file, with strings and comments removed. */
function mutationBlocks(source: string): string[] {
  const blocks: string[] = []
  let i = 0
  while ((i = source.indexOf('useMutation(', i)) !== -1) {
    let depth = 0
    let j = i + 'useMutation'.length
    let quote: string | null = null
    for (; j < source.length; j++) {
      const ch = source[j]
      const next = source[j + 1]
      if (quote) {
        if (ch === '\\') {
          j++
          continue
        }
        if (ch === quote) quote = null
        continue
      }
      if (ch === '/' && next === '/') {
        const nl = source.indexOf('\n', j)
        j = nl === -1 ? source.length : nl
        continue
      }
      if (ch === '/' && next === '*') {
        const end = source.indexOf('*/', j + 2)
        j = end === -1 ? source.length : end + 1
        continue
      }
      if (ch === "'" || ch === '"' || ch === '`') {
        quote = ch
        continue
      }
      if (ch === '(') depth++
      if (ch === ')') {
        depth--
        if (depth === 0) {
          blocks.push(source.slice(i, j + 1))
          break
        }
      }
    }
    i = j
  }
  return blocks
}

describe('no read is filed as a failed write', () => {
  it('finds no useMutation that reports a write failure and only reads', () => {
    const findings: string[] = []
    for (const file of [...files(join(WEB, 'app')), ...files(join(WEB, 'src'))]) {
      for (const block of mutationBlocks(readFileSync(file, 'utf8'))) {
        if (!REPORTS_WRITE.test(block)) continue
        if (WRITE_CALL.test(block)) continue
        if (!READ_CALL.test(block)) continue
        findings.push(`${file}: ${block.split('\n')[0]}`)
      }
    }
    expect(findings).toEqual([])
  })

  it('keeps the graph remedial check a query', () => {
    const text = readFileSync(join(WEB, 'app', 'graph', 'page.tsx'), 'utf8')
    expect(text).toContain("queryKey: ['graph-remedial', concept]")
    expect(text).toMatch(/enabled: false/)
  })

  it('keeps the capture rules preview a query', () => {
    const text = readFileSync(join(WEB, 'app', 'inbox', 'rules', 'page.tsx'), 'utf8')
    expect(text).toContain("queryKey: ['capture-rules-preview', stop]")
    expect(text).toMatch(/enabled: false/)
  })
})
