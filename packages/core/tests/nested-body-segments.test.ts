/**
 * A column body and a tab body survive a trip through segments (#4733, item 1).
 *
 * A block nested inside a column or a tab is edited by rewriting the parent block's body: the nested
 * render is handed a `setText` that maps its own segment onto the body, and the body goes back into
 * the column or tab carrier. That write is only safe if a body can be cut into segments and put back
 * unchanged, with every carrier line still where it was - a serializer that drops one deletes a block
 * silently, which is worse than the read-only render this replaces.
 *
 * The body below is the shape the issue names: plain paragraphs, a callout and a task list, in one
 * column and in one tab.
 */
import { describe, expect, it } from 'vitest'
import { newColumnsMarkdown, parseColumns, setColumnBody } from '../src/blocks/columns'
import { joinSegments, replaceSegmentText, splitSegments } from '../src/blocks/live-preview'
import { newTabsMarkdown, parseTabs, serializeTabs, setTabBody } from '../src/blocks/tabs'

const BODY = [
  'A paragraph before the callout.',
  '',
  '> [!note] Keep this',
  '> The callout body is a block of its own.',
  '',
  '- [ ] a nested task',
  '- [x] a done one',
  '',
  'A paragraph after.',
].join('\n')

/** The segment holding the task list, found by what it says rather than by position. */
const taskSegment = (body: string) =>
  splitSegments(body).find((segment) => segment.text.includes('a nested task'))!

describe('a nested body cut into segments', () => {
  it('joins back to the bytes it was cut from', () => {
    expect(joinSegments(splitSegments(BODY))).toBe(BODY)
  })

  it('keeps the callout and the task list as segments of their own', () => {
    const segments = splitSegments(BODY)
    const callout = segments.find((segment) => segment.text.startsWith('> [!note]'))
    expect(callout?.text).toBe('> [!note] Keep this\n> The callout body is a block of its own.')
    // One list line is one segment, so a nested task is edited on its own line.
    expect(taskSegment(BODY).text).toBe('- [ ] a nested task')
    expect(taskSegment(BODY).kind).toBe('task')
  })

  it('rewrites one segment and leaves every other line as it was', () => {
    const next = replaceSegmentText(BODY, taskSegment(BODY).index, '- [x] a nested task')
    expect(next).toBe(BODY.replace('- [ ] a nested task', '- [x] a nested task'))
    expect(next.split('\n').length).toBe(BODY.split('\n').length)
    expect(next).toContain('> [!note] Keep this')
  })

  it('returns the body unchanged for an index the body does not have', () => {
    expect(replaceSegmentText(BODY, 99, 'x')).toBe(BODY)
  })
})

describe('the same body inside a column', () => {
  it('goes in and comes back out of the column it belongs to', () => {
    const source = newColumnsMarkdown(2)
    const written = setColumnBody(source, 0, BODY)
    const parsed = parseColumns(written)
    expect(parsed?.columns[0]?.body).toBe(BODY)
    // The other column is untouched, and the list still has both of its carriers.
    expect(parsed?.columns[1]?.body).toBe(parseColumns(source)?.columns[1]?.body)
    expect(written.split('\n').filter((line) => line.includes('"type":"column"'))).toHaveLength(2)
  })

  it('rewrites one nested segment through the column body and nothing else', () => {
    const source = setColumnBody(newColumnsMarkdown(2), 0, BODY)
    const body = parseColumns(source)!.columns[0]!.body
    const edited = setColumnBody(
      source,
      0,
      replaceSegmentText(body, taskSegment(body).index, '- [x] a nested task'),
    )
    expect(parseColumns(edited)?.columns[0]?.body).toBe(
      BODY.replace('- [ ] a nested task', '- [x] a nested task'),
    )
    expect(edited.split('\n').filter((line) => line.includes('"type":"column"'))).toHaveLength(2)
  })
})

describe('the same body inside a tab', () => {
  it('goes in and comes back out of the tab it belongs to', () => {
    const written = setTabBody(newTabsMarkdown(2, ['One', 'Two']), 0, BODY)
    const parsed = parseTabs(written)
    expect(parsed?.tabs[0]?.body).toBe(BODY)
    expect(parsed?.tabs[0]?.label).toBe('One')
    expect(parsed?.tabs[1]?.label).toBe('Two')
  })

  it('serializes what it parsed, so a body written once is written the same way again', () => {
    const once = serializeTabs(
      parseTabs(setTabBody(newTabsMarkdown(2, ['One', 'Two']), 0, BODY))!.tabs,
    )
    const twice = serializeTabs(parseTabs(once)!.tabs)
    expect(twice).toBe(once)
    expect(parseTabs(twice)?.tabs[0]?.body).toBe(BODY)
  })

  it('rewrites one nested segment through the tab body and nothing else', () => {
    const source = setTabBody(newTabsMarkdown(2, ['One', 'Two']), 0, BODY)
    const body = parseTabs(source)!.tabs[0]!.body
    const edited = setTabBody(
      source,
      0,
      replaceSegmentText(body, taskSegment(body).index, '- [x] a nested task'),
    )
    expect(parseTabs(edited)?.tabs[0]?.body).toBe(
      BODY.replace('- [ ] a nested task', '- [x] a nested task'),
    )
    expect(parseTabs(edited)?.tabs[1]?.label).toBe('Two')
  })
})
