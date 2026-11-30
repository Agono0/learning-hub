import { describe, expect, it } from 'vitest'
import {
  MAX_TAG_DEPTH,
  buildTagTree,
  expandedPathFor,
  extractInlineTags,
  flattenTagTree,
  isTagWithin,
  isValidTag,
  maskNonTagText,
  noteTags,
  normalizeTag,
  pagesWithTag,
  renameTagInText,
  renameTagInProperty,
  suggestTags,
  tagAncestors,
  tagLeaf,
  tagParent,
  tagsFromProperty,
} from '../src/note-system/tags'

const keys = (text: string) => extractInlineTags(text).map((t) => t.key)

describe('tag normalization', () => {
  it('drops the hash, lowercases and trims slashes', () => {
    expect(normalizeTag('#Project/Alpha')).toBe('project/alpha')
    expect(normalizeTag('  ##a//b/ ')).toBe('a/b')
    expect(normalizeTag('')).toBe('')
  })
  it('composes Unicode so two spellings match', () => {
    expect(normalizeTag('caf\u0065\u0301')).toBe(normalizeTag('caf\u00e9'))
  })
  it('validates length, depth, characters and all digit tags', () => {
    expect(isValidTag('a')).toBe(true)
    expect(isValidTag('2024')).toBe(false)
    expect(isValidTag('2024/q1')).toBe(true)
    expect(isValidTag('a b')).toBe(false)
    expect(isValidTag('x'.repeat(101))).toBe(false)
    expect(isValidTag(Array.from({ length: MAX_TAG_DEPTH + 1 }, () => 'a').join('/'))).toBe(false)
    expect(isValidTag(Array.from({ length: MAX_TAG_DEPTH }, () => 'a').join('/'))).toBe(true)
  })
  it('walks the parent chain', () => {
    expect(tagAncestors('a/b/c')).toEqual(['a', 'a/b'])
    expect(tagAncestors('a')).toEqual([])
    expect(tagLeaf('a/b/c')).toBe('c')
    expect(tagParent('a/b')).toBe('a')
    expect(tagParent('a')).toBeNull()
    expect(expandedPathFor('a/b/c')).toEqual(['a', 'a/b'])
  })
  it('treats a tag as within itself and below, never by plain prefix', () => {
    expect(isTagWithin('project', 'project')).toBe(true)
    expect(isTagWithin('project/alpha', 'project')).toBe(true)
    expect(isTagWithin('projects', 'project')).toBe(false)
    expect(isTagWithin('project', 'project/alpha')).toBe(false)
    expect(isTagWithin('a', '')).toBe(false)
  })
})

describe('inline tag extraction', () => {
  it('finds plain and nested tags with their offsets', () => {
    const found = extractInlineTags('Read #books and #Project/Alpha today')
    expect(found.map((f) => f.key)).toEqual(['books', 'project/alpha'])
    expect(found[1].label).toBe('Project/Alpha')
    expect(found[0].index).toBe(5)
    expect(found.every((f) => f.source === 'inline')).toBe(true)
  })
  it('works at the start of a line and after punctuation', () => {
    expect(keys('#one\n(#two) "#three" [#four]')).toEqual(['one', 'two', 'three', 'four'])
  })
  it('supports Arabic and other scripts', () => {
    expect(keys('مرحبا #دراسة/رياضيات و #日本語')).toEqual(['دراسة/رياضيات', '日本語'])
  })
  it('ignores headings but not tags in a heading line', () => {
    expect(keys('# Title\n## Sub\n###### Six')).toEqual([])
    expect(keys('# Title #tagged')).toEqual(['tagged'])
    expect(keys('#heading-less')).toEqual(['heading-less'])
  })
  it('ignores a hash inside a word, an entity or after a slash', () => {
    expect(keys('abc#def &#39; a/#b item#1')).toEqual([])
  })
  it('ignores all digit tags such as issue numbers', () => {
    expect(keys('fixes #123 and #2024/plan')).toEqual(['2024/plan'])
  })
  it('stops at an empty nested part and trims trailing slashes', () => {
    expect(keys('#a/ #b//c #d/e/')).toEqual(['a', 'b', 'd/e'])
  })
  it('skips fenced code, inline code, comments, link targets and URLs', () => {
    const text = [
      'real #one',
      '```js',
      '#in-fence',
      '```',
      '~~~',
      '#in-tilde',
      '~~~',
      'inline `#in-code` text',
      '<!-- #in-comment -->',
      '[link](https://x.test/#anchor) and https://x.test/page#frag',
      'after #two',
    ].join('\n')
    expect(keys(text)).toEqual(['one', 'two'])
  })
  it('treats an unclosed fence as code to the end', () => {
    expect(keys('#a\n```\n#b\n#c')).toEqual(['a'])
  })
  it('keeps offsets stable when masking', () => {
    const text = 'x `#a` y\n```\n#b\n```\nz'
    expect(maskNonTagText(text).length).toBe(text.length)
    expect(maskNonTagText(text).split('\n').length).toBe(text.split('\n').length)
  })
  it('stops tags at punctuation that is not a tag character', () => {
    expect(keys('#a, #b. #c! #d: #e;')).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
  it('returns nothing for empty or non text input', () => {
    expect(extractInlineTags('')).toEqual([])
    expect(extractInlineTags(undefined as unknown as string)).toEqual([])
  })
})

describe('tags property', () => {
  it('reads a list, a string, hashes and junk', () => {
    expect(tagsFromProperty(['#A', 'b/c', 5, '', 'bad tag']).map((t) => t.key)).toEqual([
      'a',
      'b/c',
    ])
    expect(tagsFromProperty('x, #y z').map((t) => t.key)).toEqual(['x', 'y', 'z'])
    expect(tagsFromProperty(null)).toEqual([])
    expect(tagsFromProperty({})).toEqual([])
    expect(tagsFromProperty(['a'])[0].source).toBe('property')
  })
})

describe('note tags', () => {
  it('merges text and property, counts uses and keeps the first spelling', () => {
    const tags = noteTags({
      text: '#Idea once, #idea twice, #solo',
      properties: { tags: ['idea', 'other'] },
    })
    const idea = tags.find((t) => t.key === 'idea')!
    expect(idea).toMatchObject({ label: 'Idea', count: 3, inline: true, property: true })
    expect(tags.map((t) => t.key)).toEqual(['idea', 'other', 'solo'])
  })
  it('caps the number of tags a note can contribute', () => {
    const text = Array.from({ length: 400 }, (_, i) => `#t${i}`).join(' ')
    expect(noteTags({ text }).length).toBe(200)
  })
})

describe('tag tree', () => {
  const rows = [
    { pageId: 'p1', key: 'project', label: 'Project', count: 1 },
    { pageId: 'p1', key: 'project/alpha', label: 'Project/Alpha', count: 1 },
    { pageId: 'p2', key: 'project/alpha', label: 'Project/Alpha', count: 2 },
    { pageId: 'p3', key: 'project/beta/deep', label: 'project/beta/deep', count: 1 },
    { pageId: 'p4', key: 'solo', label: 'solo', count: 1 },
  ]
  it('connects missing parents and counts pages once', () => {
    const tree = buildTagTree(rows)
    const project = tree.find((n) => n.key === 'project')!
    expect(project.own).toBe(1)
    expect(project.total).toBe(3)
    const beta = project.children.find((n) => n.key === 'project/beta')!
    expect(beta.own).toBe(0)
    expect(beta.total).toBe(1)
    expect(beta.children[0].key).toBe('project/beta/deep')
    expect(project.children.find((n) => n.key === 'project/alpha')!.name).toBe('Alpha')
  })
  it('sorts by use then name', () => {
    expect(buildTagTree(rows).map((n) => n.key)).toEqual(['project', 'solo'])
    expect(buildTagTree(rows)[0].children.map((n) => n.key)).toEqual([
      'project/alpha',
      'project/beta',
    ])
  })
  it('flattens only expanded branches', () => {
    const tree = buildTagTree(rows)
    expect(flattenTagTree(tree, new Set()).map((r) => r.node.key)).toEqual(['project', 'solo'])
    const open = flattenTagTree(tree, new Set(['project']))
    expect(open.map((r) => [r.node.key, r.depth])).toEqual([
      ['project', 0],
      ['project/alpha', 1],
      ['project/beta', 1],
      ['solo', 0],
    ])
    expect(open[0].expanded).toBe(true)
  })
  it('finds pages by tag with or without nested tags', () => {
    expect(pagesWithTag(rows, '#project').sort()).toEqual(['p1', 'p2', 'p3'])
    expect(pagesWithTag(rows, 'project', { includeNested: false })).toEqual(['p1'])
    expect(pagesWithTag(rows, 'nothing')).toEqual([])
  })
  it('handles an empty index', () => {
    expect(buildTagTree([])).toEqual([])
  })
})

describe('tag suggestions and rename', () => {
  const known = ['project/alpha', 'project', 'projects', 'reading/books', 'Reading/Books']
  it('ranks exact, prefix, then part matches', () => {
    expect(suggestTags(known, 'project')).toEqual(['project', 'projects', 'project/alpha'])
    expect(suggestTags(known, 'books')).toEqual(['reading/books'])
    expect(suggestTags(known, '#PRO', 2)).toEqual(['project', 'projects'])
    expect(suggestTags(known, 'zzz')).toEqual([])
  })
  it('renames a tag and the tags below it, only at real tag positions', () => {
    const text = '#a and #a/b and `#a` and #ab\n```\n#a\n```'
    const r = renameTagInText(text, 'a', 'c/d')
    expect(r.text).toBe('#c/d and #c/d/b and `#a` and #ab\n```\n#a\n```')
    expect(r.changed).toBe(2)
  })
  it('refuses an invalid target', () => {
    expect(renameTagInText('#a', 'a', '123')).toEqual({ text: '#a', changed: 0 })
  })
  describe('wikilinks are not tags', () => {
    it('ignores same-page heading and block links', () => {
      expect(keys('see [[#Intro]] ... #real')).toEqual(['real'])
      expect(keys('see [[#^abc123]] and #real')).toEqual(['real'])
    })
    it('ignores embeds and page heading links', () => {
      expect(keys('![[Page#Heading]] then #real')).toEqual(['real'])
      expect(keys('[[Page#Heading|alias]] #a/b')).toEqual(['a/b'])
    })
    it('still reads a tag right next to a link', () => {
      expect(keys('[[#Intro]] #one [[#Two]] #two')).toEqual(['one', 'two'])
    })
  })

  describe('renameTagInProperty', () => {
    it('renames a tag and the tags below it in a list, keeping the hash', () => {
      const r = renameTagInProperty(['a', '#a/b', 'other'], 'a', 'x/y')
      expect(r.value).toEqual(['x/y', '#x/y/b', 'other'])
      expect(r.changed).toBe(2)
    })
    it('keeps a string a string', () => {
      expect(renameTagInProperty('a, b', 'a', 'c')).toEqual({ value: 'c, b', changed: 1 })
    })
    it('merges when the new name already exists', () => {
      expect(renameTagInProperty(['a', 'b'], 'a', 'b')).toEqual({ value: ['b'], changed: 1 })
    })
    it('leaves other values alone and ignores a bad target', () => {
      const list = ['z']
      expect(renameTagInProperty(list, 'a', 'c').value).toBe(list)
      expect(renameTagInProperty(7, 'a', 'c')).toEqual({ value: 7, changed: 0 })
      expect(renameTagInProperty(['a'], 'a', '123').changed).toBe(0)
    })
    it('does not touch a tag that only shares a prefix', () => {
      expect(renameTagInProperty(['ab'], 'a', 'c').changed).toBe(0)
    })
  })
})
