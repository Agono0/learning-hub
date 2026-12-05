import { describe, expect, it } from 'vitest'
import {
  auditSource,
  classifyUtility,
  countPhysicalDirection,
  logicalToken,
  rewriteClassList,
  rewriteSource,
  countFindingsByKind,
} from '../src/i18n/rtl-audit'

describe('classifyUtility', () => {
  it('maps each physical family to its logical counterpart', () => {
    expect(classifyUtility('ml-2')).toEqual({ physical: 'ml-2', logical: 'ms-2', kind: 'spacing' })
    expect(classifyUtility('mr-1.5')?.logical).toBe('me-1.5')
    expect(classifyUtility('pl-4')?.logical).toBe('ps-4')
    expect(classifyUtility('pr-3')?.logical).toBe('pe-3')
    expect(classifyUtility('left-0')?.logical).toBe('start-0')
    expect(classifyUtility('right-full')?.logical).toBe('end-full')
    expect(classifyUtility('left-1/2')?.logical).toBe('start-1/2')
    expect(classifyUtility('text-left')?.logical).toBe('text-start')
    expect(classifyUtility('text-right')?.logical).toBe('text-end')
    expect(classifyUtility('border-l')?.logical).toBe('border-s')
    expect(classifyUtility('border-l-4')?.logical).toBe('border-s-4')
    expect(classifyUtility('border-r-primary')?.logical).toBe('border-e-primary')
    expect(classifyUtility('rounded-l-lg')?.logical).toBe('rounded-s-lg')
    expect(classifyUtility('rounded-tr')?.logical).toBe('rounded-se')
    expect(classifyUtility('rounded-bl-sm')?.logical).toBe('rounded-es-sm')
    expect(classifyUtility('float-left')?.logical).toBe('float-start')
    expect(classifyUtility('clear-right')?.logical).toBe('clear-end')
  })

  it('keeps variant prefixes and arbitrary values', () => {
    expect(logicalToken('md:ml-2')).toBe('md:ms-2')
    expect(logicalToken('hover:text-left')).toBe('hover:text-start')
    expect(logicalToken('dark:-mr-1')).toBe('dark:-me-1')
    expect(logicalToken('ml-[3px]')).toBe('ms-[3px]')
    expect(logicalToken('left-(--rail)')).toBe('start-(--rail)')
    expect(logicalToken('!pr-0')).toBe('!pe-0')
    expect(logicalToken('lg:!-right-2')).toBe('lg:!-end-2')
  })

  it('leaves logical utilities and look-alike words alone', () => {
    for (const token of [
      'ms-2',
      'me-2',
      'ps-4',
      'pe-4',
      'start-0',
      'end-0',
      'text-start',
      'border-s',
      'rounded-s-lg',
      'text-leftover',
      'border-line',
      'shadow-left',
      'ml',
      'left',
      'right-hand',
      'float-none',
      'rounded-lg',
      'bg-left',
      'object-right',
    ]) {
      expect(classifyUtility(token), token).toBeNull()
    }
  })
})

describe('rewriteClassList', () => {
  it('rewrites a whole class list and leaves spacing intact', () => {
    expect(rewriteClassList('flex  ml-2\tpr-4 text-left')).toBe('flex  ms-2\tpe-4 text-start')
    expect(rewriteClassList('absolute left-0 top-2 rounded-r-md')).toBe(
      'absolute start-0 top-2 rounded-e-md',
    )
  })

  it('is idempotent: a second pass changes nothing', () => {
    const once = rewriteClassList('ml-2 mr-1 text-right border-l-4')
    expect(once).toBe('ms-2 me-1 text-end border-s-4')
    expect(rewriteClassList(once)).toBe(once)
  })
})

describe('auditSource', () => {
  const source = [
    "const a = 'ml-2 text-left'",
    'const b = `mr-1 ${flag ? "pl-2" : "pr-2"}`',
    '// this comment mentions left-4 and ml-9',
    '/* block: right-0 */',
    'const c = "ms-3 text-start"',
  ].join('\n')

  it('finds class tokens in string literals with line and column', () => {
    const found = auditSource(source)
    expect(found.map((f) => [f.token, f.logical, f.line])).toEqual([
      ['ml-2', 'ms-2', 1],
      ['text-left', 'text-start', 1],
      ['mr-1', 'me-1', 2],
      ['pl-2', 'ps-2', 2],
      ['pr-2', 'pe-2', 2],
    ])
  })

  it('ignores comments, prose and logical utilities', () => {
    const found = auditSource('// ml-2 and left-0 in prose\nconst s = "the right-hand side"')
    expect(found).toEqual([])
  })

  it('reports the column of the token inside its line', () => {
    const [first] = auditSource('const x = "gap-1 ml-2"')
    expect(first?.column).toBe(18)
  })

  it('summarizes by kind', () => {
    const s = countFindingsByKind(auditSource(source))
    expect(s.total).toBe(5)
    expect(s.spacing).toBe(4)
    expect(s['text-align']).toBe(1)
  })
})

describe('auditSource on a class list written across lines', () => {
  const source = [
    '<div className="ml-2 mr-4 pl-3 pr-1 text-left border-l border-r',
    '  rounded-l-lg rounded-r-sm float-left clear-right',
    '  left-0 right-0 inset-x-0">',
    "  <p>don't break on this apostrophe</p>",
    '</div>',
  ].join('\n')

  it('finds every physical class on every line of the attribute', () => {
    const found = auditSource(source)
    expect(found.map((f) => [f.token, f.line])).toEqual([
      ['ml-2', 1],
      ['mr-4', 1],
      ['pl-3', 1],
      ['pr-1', 1],
      ['text-left', 1],
      ['border-l', 1],
      ['border-r', 1],
      ['rounded-l-lg', 2],
      ['rounded-r-sm', 2],
      ['float-left', 2],
      ['clear-right', 2],
      ['left-0', 3],
      ['right-0', 3],
    ])
  })

  it('reads a pasted quoted list that runs over several lines', () => {
    const pasted = '"ml-2 pl-3 text-left\n  rounded-l-lg float-left\n  left-0 right-0"'
    expect(auditSource(pasted).map((f) => [f.token, f.line])).toEqual([
      ['ml-2', 1],
      ['pl-3', 1],
      ['text-left', 1],
      ['rounded-l-lg', 2],
      ['float-left', 2],
      ['left-0', 3],
      ['right-0', 3],
    ])
  })

  it('rewrites every line, not only the first', () => {
    const out = rewriteSource(source).source
    for (const t of ['float-left', 'clear-right', 'left-0', 'right-0', 'rounded-l-lg', 'ml-2'])
      expect(out).not.toContain(t)
    expect(out).toContain('float-start')
    expect(out).toContain('clear-end')
    expect(out).toContain('start-0')
    expect(out).toContain("don't break on this apostrophe")
  })
})

describe('countPhysicalDirection (ratchet counter)', () => {
  it('counts the same tokens the ratchet baselined', () => {
    expect(
      countPhysicalDirection('className="ml-2 pr-4 text-left left-0 rounded-l-lg border-r"'),
    ).toBe(6)
    expect(
      countPhysicalDirection('className="ms-2 pe-4 text-start start-0 rounded-s-lg border-e"'),
    ).toBe(0)
    expect(countPhysicalDirection('className="mx-2 px-4 -mr-1 shadow-left"')).toBe(1)
  })
})
