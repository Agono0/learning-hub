/**
 * The block types the live-preview editor draws are registered, so Markdown import keeps them
 * as real blocks (not unsupported ones) and export writes them back unchanged.
 */
import { describe, expect, it } from 'vitest'
import {
  UNSUPPORTED_TYPE,
  defaultRegistry,
  exportMarkdown,
  importMarkdown,
  type Block,
} from '../src/blocks'

let n = 0
const importMd = (md: string) => {
  n = 0
  return importMarkdown(defaultRegistry, md, { pageId: 'p', newId: () => `b${++n}`, now: 1 })
}
const byType = (blocks: Block[], type: string) => blocks.filter((b) => b.type === type)

const DOC = [
  '<!--lh:block {"type":"column_list","props":{}}-->',
  '  <!--lh:block {"type":"column","props":{"ratio":0.4}}-->',
  '    - a',
  '  <!--lh:block {"type":"column","props":{"ratio":0.6}}-->',
  '    text',
  '',
  '<!--lh:block {"type":"bookmark","props":{"url":"https://example.com/","title":"Ex"}}-->https://example.com/',
  '',
  '<!--lh:block {"type":"video","props":{"src":"assets/v.mp4","startAt":90}}-->',
  '',
  '<!--lh:block {"type":"file","props":{"src":"assets/r.zip","name":"r.zip","size":2048}}-->',
  '',
].join('\n')

describe('editor block types are registered', () => {
  it('registers every type the editor draws', () => {
    for (const t of ['column_list', 'column', 'bookmark', 'video', 'audio', 'pdf', 'file'])
      expect(defaultRegistry.get(t), t).toBeDefined()
  })

  it('imports them as real blocks with their props and nesting', () => {
    const { blocks } = importMd(DOC)
    expect(byType(blocks, UNSUPPORTED_TYPE)).toHaveLength(0)
    const list = byType(blocks, 'column_list')[0]!
    const cols = byType(blocks, 'column')
    expect(cols).toHaveLength(2)
    expect(cols.every((c) => c.parentId === list.id)).toBe(true)
    expect(cols.map((c) => c.props.ratio)).toEqual([0.4, 0.6])
    expect(byType(blocks, 'bookmark')[0]!.props).toMatchObject({
      url: 'https://example.com/',
      title: 'Ex',
    })
    expect(byType(blocks, 'video')[0]!.props.startAt).toBe(90)
    expect(byType(blocks, 'file')[0]!.props.size).toBe(2048)
  })

  it('writes them back so the second import has the same shape', () => {
    const first = importMd(DOC)
    const md = exportMarkdown(defaultRegistry, new Map(first.blocks.map((b) => [b.id, b])))
    const second = importMd(md)
    const shape = (bs: Block[]) => bs.map((b) => `${b.type}:${JSON.stringify(b.props)}`)
    expect(shape(second.blocks)).toEqual(shape(first.blocks))
    expect(md).toContain('"type":"column_list"')
  })

  it('refuses a column list child that is not a column', () => {
    const spec = defaultRegistry.get('column_list')!
    expect(spec.allowedChildren).toEqual(['column'])
  })
})
