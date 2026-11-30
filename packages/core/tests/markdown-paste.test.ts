/**
 * Paste parser rules from spec 17.76 (MDQ-001): the total cap counts subtasks, subtasks over the
 * per task cap are dropped not promoted, non list lines are not tasks, wider list markers work,
 * and an unclosed fence is reported without hiding the rest of the paste.
 */
import { describe, expect, it } from 'vitest'
import {
  MAX_PASTE_SUBTASKS,
  MAX_PASTE_TASKS,
  describePasteResult,
  markdownToTaskDrafts,
  parseMarkdownPaste,
} from '../src/tasks/markdown'

const lines = (n: number, f: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => f(i)).join('\n')

describe('parseMarkdownPaste: caps', () => {
  it('500 lines give 200 tasks, truncated, 300 dropped', () => {
    const r = parseMarkdownPaste(lines(500, (i) => `- task ${i}`))
    expect(r.drafts).toHaveLength(MAX_PASTE_TASKS)
    expect(r.madeTasks).toBe(200)
    expect(r.truncated).toBe(true)
    expect(r.droppedLines).toBe(300)
    expect(r.candidateLines).toBe(500)
  })

  it('the total counts subtasks: 250 tasks with 2 subtasks each stop at 200 in all', () => {
    const md = lines(750, (i) => (i % 3 === 0 ? `- top ${i / 3}` : `  - sub ${i}`))
    const r = parseMarkdownPaste(md)
    const made = r.drafts.reduce((n, d) => n + 1 + d.subtasks.length, 0)
    expect(made).toBe(200)
    expect(r.madeTasks).toBe(200)
    expect(r.droppedLines).toBe(550)
    // The cap cuts at the line, so the last task kept its subtasks up to the cap and none were promoted.
    expect(r.drafts.every((d) => d.subtasks.length <= 2)).toBe(true)
  })

  it('one task with 300 subtasks keeps 50, drops 250 and promotes none', () => {
    const md = ['- parent', ...Array.from({ length: 300 }, (_, i) => `  - child ${i}`)].join('\n')
    const r = parseMarkdownPaste(md)
    expect(r.drafts).toHaveLength(1)
    expect(r.drafts[0].subtasks).toHaveLength(MAX_PASTE_SUBTASKS)
    expect(r.droppedLines).toBe(250)
    expect(r.truncated).toBe(true)
  })

  it('does not truncate a small paste', () => {
    const r = parseMarkdownPaste('- a\n- b')
    expect(r.truncated).toBe(false)
    expect(r.droppedLines).toBe(0)
    expect(r.madeTasks).toBe(2)
  })
})

describe('parseMarkdownPaste: lines that are not work', () => {
  it('skips horizontal rules and table rows', () => {
    const md = 'a\n---\n***\n___\n| h1 | h2 |\n|---|---|\n| x | y |\nb'
    expect(markdownToTaskDrafts(md).map((d) => d.title)).toEqual(['a', 'b'])
  })

  it('skips lone bullets and a checkbox with no text', () => {
    expect(markdownToTaskDrafts('-\n*\n+\n- [ ]\n- [x]\nreal')).toEqual([
      { title: 'real', isDone: false, subtasks: [] },
    ])
  })

  it('removes quote markers and keeps the text', () => {
    expect(markdownToTaskDrafts('> quoted item\n>> deeper').map((d) => d.title)).toEqual([
      'quoted item',
      'deeper',
    ])
  })

  it('keeps hashtag lines and #5 items (a heading needs a space)', () => {
    expect(markdownToTaskDrafts('#hashtag line\n#5 item\n# Heading').map((d) => d.title)).toEqual([
      '#hashtag line',
      '#5 item',
    ])
  })
})

describe('parseMarkdownPaste: markers', () => {
  it('reads bullet dot, en dash and em dash markers', () => {
    expect(
      markdownToTaskDrafts('\u2022 one\n\u2013 two\n\u2014 three').map((d) => d.title),
    ).toEqual(['one', 'two', 'three'])
  })

  it('reads Arabic-Indic and Persian numbering and keeps the title digits', () => {
    const md = '\u0661. \u0627\u0644\u0623\u0648\u0644\n\u06F2) \u062B\u0627\u0646\u064A 3'
    expect(markdownToTaskDrafts(md).map((d) => d.title)).toEqual([
      '\u0627\u0644\u0623\u0648\u0644',
      '\u062B\u0627\u0646\u064A 3',
    ])
  })

  it('accepts a checkbox with no space after it, and counts checked lines', () => {
    const r = parseMarkdownPaste('- [x]nospace\n- [X] spaced\n- [ ] open')
    expect(r.drafts.map((d) => [d.title, d.isDone])).toEqual([
      ['nospace', true],
      ['spaced', true],
      ['open', false],
    ])
    expect(r.checkedLines).toBe(2)
  })

  it('does not read a bare "[] e" line as a checkbox', () => {
    expect(markdownToTaskDrafts('[] e').map((d) => d.title)).toEqual(['[] e'])
  })
})

describe('parseMarkdownPaste: fences', () => {
  it('reports an unclosed fence and keeps the lines after it', () => {
    const r = parseMarkdownPaste('a\n```\nb\nc')
    expect(r.unclosedFence).toBe(true)
    expect(r.drafts.map((d) => d.title)).toEqual(['a', 'b', 'c'])
  })

  it('a fence closed by a different marker is not closed', () => {
    const r = parseMarkdownPaste('a\n```\nb\n~~~\nc')
    expect(r.unclosedFence).toBe(true)
    expect(r.drafts.map((d) => d.title)).toEqual(['a', 'b', 'c'])
  })

  it('a closed fence is skipped whole and not reported', () => {
    const r = parseMarkdownPaste('a\n~~~\nskip\n~~~\nb')
    expect(r.unclosedFence).toBe(false)
    expect(r.drafts.map((d) => d.title)).toEqual(['a', 'b'])
  })
})

describe('parseMarkdownPaste: total', () => {
  it('never throws on junk', () => {
    for (const junk of [undefined, null, 5, '', '\n\n', '\u0000', '- '.repeat(1000)]) {
      expect(() => parseMarkdownPaste(junk as unknown as string)).not.toThrow()
    }
    expect(parseMarkdownPaste('').drafts).toEqual([])
  })
})

describe('describePasteResult', () => {
  const base = {
    total: 12,
    withSubtasks: 3,
    candidateLines: 12,
    truncated: false,
    checkedLines: 0,
    keepDone: false,
    unclosedFence: false,
  }
  it('names the counts', () => {
    expect(describePasteResult(base)).toBe('Made 12 tasks (3 with subtasks).')
    expect(describePasteResult({ ...base, total: 1, withSubtasks: 0 })).toBe('Made 1 task.')
  })
  it('adds the truncation, checkbox and fence notes', () => {
    const text = describePasteResult({
      ...base,
      total: 200,
      candidateLines: 340,
      truncated: true,
      checkedLines: 2,
      unclosedFence: true,
    })
    expect(text).toContain('First 200 of 340 lines.')
    expect(text).toContain('2 checked lines were made open.')
    expect(text).toContain('code fence was left open')
  })
  it('stays silent about checked lines when they were kept as done', () => {
    expect(describePasteResult({ ...base, checkedLines: 2, keepDone: true })).not.toContain(
      'checked',
    )
  })
})
