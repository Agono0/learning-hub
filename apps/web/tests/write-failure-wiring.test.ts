/**
 * A write that fails must say so. These pages carry the person's own work (a grade
 * that drives scheduling, a reflection, a deck), so every mutation they declare
 * reports its failure instead of looking stored.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8')

/**
 * Blanks comments and string/template literals so bracket matching is safe.
 * An apostrophe inside JSX text ("Don't") is not a string start, so a `'`
 * preceded by a word character is left alone.
 */
function blankNonCode(src: string): string {
  const out = src.split('')
  const blank = (from: number, to: number) => {
    for (let k = from; k < Math.min(to, src.length); k++) out[k] = ' '
  }
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (c === '/' && src[i + 1] === '/') {
      const nl = src.indexOf('\n', i)
      const end = nl < 0 ? src.length : nl
      blank(i, end)
      i = end
    } else if (c === '/' && src[i + 1] === '*') {
      const close = src.indexOf('*/', i + 2)
      const end = close < 0 ? src.length : close + 2
      blank(i, end)
      i = end
    } else if (c === '"' || c === '`' || (c === "'" && !/[\p{L}\p{N}_$]/u.test(src[i - 1] ?? ''))) {
      const quote = c
      let j = i + 1
      while (j < src.length) {
        if (src[j] === '\\') {
          j += 2
          continue
        }
        if (src[j] === quote) {
          j += 1
          break
        }
        if (src[j] === '\n' && quote !== '`') break
        j += 1
      }
      blank(i, j)
      i = j
    } else {
      i += 1
    }
  }
  return out.join('')
}

const CLOSE: Record<string, string> = { '{': '}', '(': ')', '[': ']' }

/** Index of the bracket closing the one at `start`, or -1 when unbalanced. */
function matchingBracket(blanked: string, start: number): number {
  const stack = [CLOSE[blanked[start]!]!]
  for (let i = start + 1; i < blanked.length; i++) {
    const c = blanked[i]!
    if (CLOSE[c]) stack.push(CLOSE[c]!)
    else if (c === '}' || c === ')' || c === ']') {
      if (c !== stack[stack.length - 1]) return -1
      stack.pop()
      if (stack.length === 0) return i
    }
  }
  return -1
}

/** Every `useMutation({...})` options object in a file, as source slices. */
function mutationBlocks(source: string): string[] {
  const blanked = blankNonCode(source)
  const blocks: string[] = []
  const pattern = /useMutation\b/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(blanked))) {
    let i = match.index + match[0].length
    while (i < blanked.length && /\s/.test(blanked[i]!)) i++
    if (blanked[i] === '<') {
      let depth = 0
      for (; i < blanked.length; i++) {
        if (blanked[i] === '<') depth++
        else if (blanked[i] === '>') depth--
        if (depth === 0) break
      }
      i++
      while (i < blanked.length && /\s/.test(blanked[i]!)) i++
    }
    if (blanked[i] !== '(') continue
    let open = i + 1
    while (open < blanked.length && /\s/.test(blanked[open]!)) open++
    if (blanked[open] !== '{') continue
    const close = matchingBracket(blanked, open)
    if (close < 0) {
      blocks.push(source.slice(open))
      continue
    }
    blocks.push(source.slice(open, close + 1))
  }
  return blocks
}

function tsxFiles(dir: string): string[] {
  const found: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) found.push(...tsxFiles(full))
    else if (entry.endsWith('.tsx') && !entry.endsWith('.test.tsx')) found.push(full)
  }
  return found
}

const APP_DIR = new URL('../app', import.meta.url).pathname
const COMPONENTS_DIR = new URL('../src/components', import.meta.url).pathname

describe('write failures are reported', () => {
  it('the review page reports a grade that did not reach the server', () => {
    const page = read('../app/review/page.tsx')
    expect(page).toContain("reportWriteFailure(err, 'failure.what.grade')")
    // Nothing advances on a failure: the card stays until the grade is stored.
    const gradeBlock = page.slice(page.indexOf('const gradeMutation = useMutation({'))
    expect(gradeBlock.slice(0, 4000)).toContain('onError')
  })

  it('the journal page reports a reflection that did not save', () => {
    const page = read('../app/journal/page.tsx')
    expect(page).toContain("what: 'this reflection'")
    expect(page).toContain('writeFailureNotice')
  })

  it('the quotes page reports a quote and a favourite that did not save', () => {
    const page = read('../app/quotes/page.tsx')
    expect(page).toContain("reportWriteFailure(err, 'failure.what.quote')")
    expect(page).toContain("reportWriteFailure(err, 'failure.what.favourite')")
  })

  it('every mutation under app/ and src/components/ declares an onError', () => {
    const offenders: string[] = []
    for (const file of [...tsxFiles(APP_DIR), ...tsxFiles(COMPONENTS_DIR)]) {
      const source = readFileSync(file, 'utf8')
      mutationBlocks(source).forEach((block, index) => {
        if (!/onError\s*:/.test(block))
          offenders.push(`${file.replace(APP_DIR, 'app')}#${index + 1}`)
      })
    }
    expect(offenders).toEqual([])
  })

  it('a note delete that failed offers no undo, because the note is still there', () => {
    const src = read('../src/components/focus/SessionNotes.tsx')
    const remove = src.slice(src.indexOf('const remove = async'))
    const body = remove.slice(0, remove.indexOf('const restore'))
    expect(body).toContain("reportWriteFailure(err, 'failure.what.noteDelete')")
    expect(body.indexOf('setUndo(row.id)')).toBeGreaterThan(body.indexOf('catch'))
  })

  it('a failed range delete is not reported as an empty range', () => {
    const src = read('../src/components/focus/SessionHistory.tsx')
    expect(src).toContain("reportWriteFailure(err, 'failure.what.rangeDelete')")
    // Treating the failure as "0 deleted" told the person there was nothing there.
    expect(src).not.toContain('.catch(() => null)')
  })

  it('the quick HUD reports a grade it could not post', () => {
    const src = read('../src/components/QuickHudModal.tsx')
    expect([...src.matchAll(/void apiSend\('\/api\/review', 'POST'/g)]).toHaveLength(2)
    expect([
      ...src.matchAll(/\.catch\(\(err\) => reportWriteFailure\(err, 'failure\.what\.grade'\)\)/g),
    ]).toHaveLength(2)
  })

  it('a share that did not save puts the toggle back', () => {
    const src = read('../src/components/StudyBuddiesPanel.tsx')
    expect(src).toContain("reportWriteFailure(err, 'failure.what.shareSettings')")
    expect(src).toContain('setShare(share)')
  })

  it('the studios report a write they could not complete', () => {
    expect(read('../src/components/EmbodiedLearningStudio.tsx')).toContain(
      "reportWriteFailure(err, 'failure.what.planCheck')",
    )
    expect(read('../src/components/marketplace/DesignEditor.tsx')).toContain(
      "reportWriteFailure(err, 'failure.what.designFix')",
    )
  })

  it('the toast host listens for a reported write failure', () => {
    const toast = read('../src/ui/Toast.tsx')
    expect(toast).toContain('WRITE_FAILED_EVENT')
    expect(toast).toContain('window.addEventListener(WRITE_FAILED_EVENT')
  })
})
