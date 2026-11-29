/** Vault paths, frontmatter writer, wikilink scanner and mime table. */
import { describe, expect, it } from 'vitest'
import {
  NameAllocator,
  buildFrontmatter,
  decodePathFromLink,
  embedKindForName,
  embedWidth,
  encodePathForLink,
  extensionOf,
  findLinks,
  isInlineSafe,
  layoutPagePaths,
  mimeForName,
  resolveRelative,
  rewriteLinks,
  safeSegment,
  splitWikiBody,
  stemOf,
  yamlString,
} from '../src/vault/index'
import { parseFrontmatter } from '../src/import/frontmatter'

describe('safeSegment', () => {
  it('removes characters a file system rejects', () => {
    expect(safeSegment('a/b\\c:d*e?f"g<h>i|j')).toBe('a b c d e f g h i j')
  })
  it('removes characters Obsidian rejects in link names', () => {
    expect(safeSegment('Plan [v2] #1 ^x')).toBe('Plan v2 1 x')
  })
  it('never returns an empty name or a Windows device name', () => {
    expect(safeSegment('   ')).toBe('Untitled')
    expect(safeSegment('...')).toBe('Untitled')
    expect(safeSegment('CON')).toBe('CON_')
    expect(safeSegment('', 'file')).toBe('file')
  })
  it('strips leading dots and trailing dots or spaces', () => {
    expect(safeSegment('.hidden. ')).toBe('hidden')
  })
  it('caps the length by code points', () => {
    const name = safeSegment('😀'.repeat(300))
    expect(Array.from(name).length).toBe(120)
  })
  it('keeps Arabic titles', () => {
    expect(safeSegment('ملاحظات الدرس')).toBe('ملاحظات الدرس')
  })
})

describe('NameAllocator', () => {
  it('suffixes case-insensitive duplicates per folder', () => {
    const a = new NameAllocator()
    expect(a.claim('', 'Plan', '.md')).toBe('Plan.md')
    expect(a.claim('', 'plan', '.md')).toBe('plan (2).md')
    expect(a.claim('', 'Plan', '.md')).toBe('Plan (3).md')
    expect(a.claim('x', 'Plan', '.md')).toBe('Plan.md')
  })
})

describe('layoutPagePaths', () => {
  const p = (id: string, parentId: string | null, title: string, position = id) => ({
    id,
    parentId,
    title,
    position,
  })
  it('lays children in a folder named after the parent', () => {
    const paths = layoutPagePaths([
      p('a', null, 'Projects'),
      p('b', 'a', 'Alpha'),
      p('c', 'b', 'Spec'),
    ])
    expect(paths.get('a')).toBe('Projects.md')
    expect(paths.get('b')).toBe('Projects/Alpha.md')
    expect(paths.get('c')).toBe('Projects/Alpha/Spec.md')
  })
  it('makes duplicate titles unique and keeps tree order', () => {
    const paths = layoutPagePaths([p('b', null, 'Plan', 'b'), p('a', null, 'Plan', 'a')])
    expect(paths.get('a')).toBe('Plan.md')
    expect(paths.get('b')).toBe('Plan (2).md')
  })
  it('treats a page with a missing parent as a root page', () => {
    expect(layoutPagePaths([p('x', 'gone', 'Orphan')]).get('x')).toBe('Orphan.md')
  })
  it('survives a parent cycle', () => {
    const paths = layoutPagePaths([p('a', 'b', 'A'), p('b', 'a', 'B')])
    expect(paths.size).toBe(0)
  })
  it('does not let a sibling take the folder name of a page with children', () => {
    const paths = layoutPagePaths([
      p('a', null, 'Docs', '1'),
      p('b', 'a', 'Child'),
      p('c', null, 'Docs', '2'),
    ])
    expect(new Set(paths.values()).size).toBe(3)
    expect(paths.get('c')).toBe('Docs (2).md')
  })
})

describe('path helpers', () => {
  it('splits extensions and stems', () => {
    expect(extensionOf('a/b/C.PNG')).toBe('png')
    expect(extensionOf('a/.hidden')).toBe('')
    expect(stemOf('a/b/note.v2.md')).toBe('note.v2')
  })
  it('resolves relative links and refuses to climb out', () => {
    expect(resolveRelative('a/b/c.md', '../img/x.png')).toBe('a/img/x.png')
    expect(resolveRelative('a/c.md', '../../x.png')).toBeNull()
    expect(resolveRelative('a/c.md', '/x.png')).toBe('x.png')
  })
  it('encodes and decodes link paths with brackets and spaces', () => {
    const enc = encodePathForLink('attachments/my (1) pic.png')
    expect(enc).toBe('attachments/my%20%281%29%20pic.png')
    expect(decodePathFromLink(enc)).toBe('attachments/my (1) pic.png')
    expect(decodePathFromLink('%E0%A4%A')).toBe('%E0%A4%A')
  })
})

describe('frontmatter writer', () => {
  it('quotes values that YAML would read as another type', () => {
    expect(yamlString('plain text')).toBe('plain text')
    expect(yamlString('true')).toBe('"true"')
    expect(yamlString('123')).toBe('"123"')
    expect(yamlString('2026-01-02')).toBe('"2026-01-02"')
    expect(yamlString('a: b')).toBe('"a: b"')
    expect(yamlString(' lead')).toBe('" lead"')
    expect(yamlString('')).toBe('""')
  })
  it('writes a block the reader parses back', () => {
    const text = buildFrontmatter([
      ['lh-id', '01ARZ3NDEKTSV4RRFFQ69G5FAV'],
      ['title', 'He said "hi": ok'],
      ['aliases', ['One', 'Two words']],
      ['locked', true],
      ['n', 3],
      ['skip', undefined],
      ['empty', []],
    ])
    const parsed = parseFrontmatter(`${text}Body`)
    expect(parsed.error).toBeUndefined()
    expect(parsed.properties['title']).toBe('He said "hi": ok')
    expect(parsed.properties['aliases']).toBe('One, Two words')
    expect(parsed.properties['locked']).toBe('true')
    expect(parsed.properties['n']).toBe('3')
    expect(parsed.properties['empty']).toBeUndefined()
    expect(parsed.body).toBe('Body')
  })
  it('writes nothing when there is nothing to write', () => {
    expect(buildFrontmatter([['a', undefined]])).toBe('')
  })
})

describe('wikilink scanner', () => {
  it('reads targets, anchors and aliases', () => {
    const [l] = findLinks('see [[Folder/Note#Head|shown]] now')
    expect(l).toMatchObject({
      kind: 'wikilink',
      target: 'Folder/Note',
      anchor: 'Head',
      alias: 'shown',
    })
  })
  it('reads embeds and markdown images', () => {
    const links = findLinks('![[a.png|300]] and ![alt](b/c%20d.png "t")')
    expect(links.map((l) => [l.kind, l.target, l.alias])).toEqual([
      ['embed', 'a.png', '300'],
      ['image', 'b/c%20d.png', 'alt'],
    ])
  })
  it('ignores links in code spans and fences', () => {
    const text = 'a `[[x]]` b\n```\n[[y]]\n```\n[[z]]'
    expect(findLinks(text).map((l) => l.target)).toEqual(['z'])
  })
  it('keeps an unclosed fence as code to the end', () => {
    expect(findLinks('```\n[[x]]')).toEqual([])
  })
  it('reads an escaped pipe from a table cell', () => {
    expect(splitWikiBody('A\\|B')).toEqual({ target: 'A', anchor: '', alias: 'B' })
  })
  it('rewrites back to front so offsets stay valid', () => {
    const out = rewriteLinks('[[a]] and [[bb]] and [[c]]', (l) =>
      l.target === 'bb' ? '[[LONGER NAME]]' : null,
    )
    expect(out).toBe('[[a]] and [[LONGER NAME]] and [[c]]')
  })
  it('reads embed sizes', () => {
    expect(embedWidth('300')).toBe(300)
    expect(embedWidth('300x200')).toBe(300)
    expect(embedWidth('caption')).toBeNull()
    expect(embedWidth('0')).toBeNull()
  })
})

describe('mime table', () => {
  it('maps extensions to kinds', () => {
    expect(embedKindForName('A.PNG')).toBe('image')
    expect(embedKindForName('x.mp3')).toBe('audio')
    expect(embedKindForName('x.pdf')).toBe('pdf')
    expect(embedKindForName('x.exe')).toBe('file')
  })
  it('never renders svg inline', () => {
    expect(mimeForName('x.svg')).toBe('image/svg+xml')
    expect(embedKindForName('x.svg')).toBe('file')
    expect(isInlineSafe('image/svg+xml')).toBe(false)
    expect(isInlineSafe('text/html')).toBe(false)
    expect(isInlineSafe('image/png')).toBe(true)
  })
})
