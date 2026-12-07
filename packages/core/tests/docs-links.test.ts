/**
 * Every relative link in `docs/` against the tree it points at, one fixture per way it can go wrong.
 *
 * The false-positive cases carry as much weight as the true ones: a link written inside a fenced code
 * block or an inline code span is not a link a reader can click, and a scan that flags those gets
 * turned off. The real tree produced 29 "broken" links before the stripping and 1 after.
 */
import { describe, expect, it } from 'vitest'

import {
  checkDocsLinks,
  documentAnchors,
  headingAnchor,
  resolveDocPath,
  withoutCode,
} from '../src/observability/docs-links'

const tree = (paths: readonly string[], docs: ReadonlyArray<{ path: string; text: string }>) => ({
  docs,
  exists: (path: string) => paths.includes(path),
})

describe('a link that resolves', () => {
  it('accepts a sibling document', () => {
    const analysis = checkDocsLinks(
      tree(
        ['docs/a.md', 'docs/b.md'],
        [
          { path: 'docs/a.md', text: 'see [b](b.md)' },
          { path: 'docs/b.md', text: '# B' },
        ],
      ),
    )
    expect(analysis.problems).toEqual([])
    expect(analysis.counts.relativeLinks).toBe(1)
  })

  it('accepts a parent path out of the docs tree, which is how a doc links the repo root', () => {
    const analysis = checkDocsLinks(
      tree(
        ['docs/a.md', 'ARCHITECTURE.md'],
        [{ path: 'docs/a.md', text: '[arch](../ARCHITECTURE.md)' }],
      ),
    )
    expect(analysis.problems).toEqual([])
  })

  it('decodes %20 in the target', () => {
    const analysis = checkDocsLinks(
      tree(
        ['docs/a.md', 'docs/some file.md'],
        [{ path: 'docs/a.md', text: '[x](some%20file.md)' }],
      ),
    )
    expect(analysis.problems).toEqual([])
  })
})

describe('a link that does not resolve', () => {
  it('names the file, the line and the target', () => {
    const analysis = checkDocsLinks(
      tree(
        ['docs/a.md'],
        [{ path: 'docs/a.md', text: 'line one\nline two\nsee [arch](ARCHITECTURE.md)' }],
      ),
    )
    expect(analysis.problems).toEqual([
      {
        kind: 'broken-relative-link',
        severity: 'block',
        path: 'docs/a.md',
        line: 3,
        target: 'ARCHITECTURE.md',
      },
    ])
    expect(analysis.counts.brokenRelativeLinks).toBe(1)
  })

  it('catches the root-file link written from inside docs/', () => {
    // The real one: docs/tasks.md pointed at ARCHITECTURE.md, which lives at the repo root.
    const analysis = checkDocsLinks(
      tree(
        ['docs/tasks.md', 'ARCHITECTURE.md'],
        [{ path: 'docs/tasks.md', text: '[a](ARCHITECTURE.md)' }],
      ),
    )
    expect(analysis.counts.brokenRelativeLinks).toBe(1)
  })
})

describe('what a reader never sees as a link', () => {
  it('ignores links inside a fenced code block', () => {
    const text = '```md\n[url](url)\n[src](src)\n```\n'
    expect(withoutCode(text).trim()).toBe('')
    expect(checkDocsLinks(tree(['docs/a.md'], [{ path: 'docs/a.md', text }])).problems).toEqual([])
  })

  it('ignores links inside an inline code span', () => {
    const analysis = checkDocsLinks(
      tree(
        ['docs/a.md'],
        [{ path: 'docs/a.md', text: 'the form `[label](path/to/file.md)` is not a link' }],
      ),
    )
    expect(analysis.problems).toEqual([])
  })

  it('ignores placeholders and images', () => {
    const text = '[a](assets/<assetId>-<safeName>) [b]({{ page }}) ![img](missing.png)\n'
    expect(checkDocsLinks(tree(['docs/a.md'], [{ path: 'docs/a.md', text }])).problems).toEqual([])
  })

  it('ignores external, mail and telephone targets', () => {
    const text = '[a](https://example.com/x) [b](mailto:x@example.com) [c](tel:+15551234)\n'
    expect(checkDocsLinks(tree(['docs/a.md'], [{ path: 'docs/a.md', text }])).problems).toEqual([])
  })
})

describe('anchors', () => {
  it('slugs a heading the way GitHub does, doubled hyphen and all', () => {
    expect(headingAnchor('Appendix I — handler inventory (143 files, verified)')).toBe(
      'appendix-i--handler-inventory-143-files-verified',
    )
    expect(headingAnchor('`code` and [a link](x.md)')).toBe('code-and-a-link')
  })

  it('resolves a link to a heading in the same document', () => {
    const text =
      '# Plan\n\n[appendix](#appendix-i--handler-inventory-143-files-verified)\n\n## Appendix I — handler inventory (143 files, verified)\n'
    expect(checkDocsLinks(tree(['docs/a.md'], [{ path: 'docs/a.md', text }])).problems).toEqual([])
  })

  it('flags an anchor whose heading was renamed', () => {
    // The real one: the link kept the old slug after "files," was added to the heading.
    const text =
      '# Plan\n\n[appendix](#appendix-i--handler-inventory-143-verified)\n\n## Appendix I — handler inventory (143 files, verified)\n'
    const analysis = checkDocsLinks(tree(['docs/a.md'], [{ path: 'docs/a.md', text }]))
    expect(analysis.problems).toEqual([
      {
        kind: 'unresolved-anchor',
        severity: 'warn',
        path: 'docs/a.md',
        line: 3,
        target: '#appendix-i--handler-inventory-143-verified',
      },
    ])
  })

  it('checks a cross-document anchor against the target document', () => {
    const docs = [
      { path: 'docs/a.md', text: '[b](b.md#setup)' },
      { path: 'docs/b.md', text: '# Setup\n' },
    ]
    expect(checkDocsLinks(tree(['docs/a.md', 'docs/b.md'], docs)).problems).toEqual([])
    const renamed = [
      { path: 'docs/a.md', text: '[b](b.md#install)' },
      { path: 'docs/b.md', text: '# Setup\n' },
    ]
    expect(checkDocsLinks(tree(['docs/a.md', 'docs/b.md'], renamed)).counts.unresolvedAnchors).toBe(
      1,
    )
  })

  it('reads every heading of a document, and none of the ones in code', () => {
    const anchors = documentAnchors('# One\n\n```\n# Not a heading\n```\n\n### Three `x`\n')
    expect([...anchors]).toEqual(['one', 'three-x'])
  })
})

describe('resolution', () => {
  it('walks up and back down from the document that carries the link', () => {
    expect(
      resolveDocPath('docs/adr/0001-one-codebase-hub-worker.md', '../decisions/DECISIONS.md'),
    ).toBe('docs/decisions/DECISIONS.md')
    expect(resolveDocPath('docs/a.md', './b.md')).toBe('docs/b.md')
  })
})
