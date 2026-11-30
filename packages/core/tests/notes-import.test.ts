/**
 * Notes import core tests (bundle 9, spec 15/06: IPT-001..IPT-004).
 *
 * Covers encoding (BOM, invalid UTF-8), Obsidian frontmatter, wikilinks and
 * title disambiguation, the RFC 4180 CSV parser and typed mapping, the dry-run
 * report, and the repeat-import / rollback identity rules.
 */
import { describe, expect, it } from 'vitest'
import {
  applyCsvMapping,
  buildDryRunReport,
  checkCellValue,
  decodeUtf8,
  fingerprintMarkdownFiles,
  fingerprintText,
  frontmatterIssue,
  importMarkdownFolder,
  applyFrontmatterMapping,
  csvSourceShape,
  inferCsvMapping,
  inferFrontmatterMapping,
  isRollbackSafe,
  mappingMatchesShape,
  parseCsv,
  parseFrontmatter,
  planRepeatImport,
  sourceKeyForPage,
  sourceKeyForRow,
  stripBomText,
  type ExistingImportedObject,
} from '../src/import'

const utf8 = (text: string) => new TextEncoder().encode(text)

describe('encoding', () => {
  it('reads UTF-8 with and without a BOM', () => {
    const plain = decodeUtf8(utf8('مرحبا'))
    expect(plain.ok).toBe(true)
    const withBom = decodeUtf8(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8('مرحبا')]))
    expect(withBom.ok).toBe(true)
    if (withBom.ok) expect(withBom.text).toBe('مرحبا')
    expect(stripBomText('﻿x')).toBe('x')
  })

  it('reports invalid UTF-8 instead of replacing it silently', () => {
    const result = decodeUtf8(new Uint8Array([0xff, 0xfe, 0x61]))
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBeTruthy()
  })
})

describe('frontmatter (Obsidian)', () => {
  it('parses flat properties and keeps the body', () => {
    const parsed = parseFrontmatter('---\ntitle: Alpha\ntags: one\n---\n\nBody here\n')
    expect(parsed.hadFrontmatter).toBe(true)
    expect(parsed.properties['title']).toBe('Alpha')
    expect(parsed.body.trim()).toBe('Body here')
  })

  it('treats a --- later in the file as a horizontal rule, not frontmatter', () => {
    const parsed = parseFrontmatter('intro\n\n---\nnot: frontmatter\n---\n')
    expect(parsed.hadFrontmatter).toBe(false)
    expect(parsed.body).toContain('intro')
  })

  it('flags structured values so the report can name the flattened key', () => {
    const parsed = parseFrontmatter('---\naddress:\n  city: Cairo\n---\nbody\n')
    expect(parsed.structuredKeys).toContain('address')
    // The folder importer turns the flattened key into a report line.
    const result = importMarkdownFolder([
      { path: 'page.md', bytes: utf8('---\naddress:\n  city: Cairo\n---\nbody\n') },
    ])
    expect(result.issues.some((item) => item.code === 'frontmatter-structured')).toBe(true)
  })

  it('reports a broken frontmatter block as a warning, not a crash', () => {
    const parsed = parseFrontmatter('---\n: : not yaml\n---\nbody\n')
    if (parsed.error) {
      const problem = frontmatterIssue('page.md', parsed)
      expect(problem?.code).toBe('frontmatter')
    }
  })
})

describe('markdown folder import', () => {
  it('prefers frontmatter title, then the first H1, then the file name', () => {
    const result = importMarkdownFolder([
      { path: 'a.md', bytes: utf8('---\ntitle: From Frontmatter\n---\n# Heading\nbody') },
      { path: 'b.md', bytes: utf8('# From Heading\nbody') },
      { path: 'Folder/My Page.md', bytes: utf8('no heading here') },
    ])
    const titles = Object.fromEntries(result.pages.map((page) => [page.sourcePath, page.title]))
    expect(titles['a.md']).toBe('From Frontmatter')
    expect(titles['b.md']).toBe('From Heading')
    expect(titles['Folder/My Page.md']).toBe('My Page')
    const folderPage = result.pages.find((page) => page.sourcePath === 'Folder/My Page.md')
    expect(folderPage?.folderPath).toBe('Folder')
  })

  it('resolves wikilinks between imported pages and degrades outside links', () => {
    const result = importMarkdownFolder([
      { path: 'Alpha.md', bytes: utf8('links to [[Beta]] and [[Missing Page]]') },
      { path: 'Beta.md', bytes: utf8('target page') },
    ])
    const alpha = result.pages.find((page) => page.sourcePath === 'Alpha.md')
    const beta = alpha?.links.find((link) => link.target === 'Beta')
    expect(beta?.resolvedTo).toBe('Beta.md')
    const missing = alpha?.links.find((link) => link.target === 'Missing Page')
    expect(missing?.resolvedTo).toBeNull()
    // The unresolved link stays in the body as plain text (IPT-001 rule 3).
    expect(alpha?.content).toContain('Missing Page')
    expect(alpha?.content).not.toContain('[[Missing Page]]')
  })

  it('disambiguates two files with the same title instead of dropping one', () => {
    const result = importMarkdownFolder([
      { path: 'one/Dup.md', bytes: utf8('first') },
      { path: 'two/Dup.md', bytes: utf8('second') },
    ])
    expect(result.pages).toHaveLength(2)
    const titles = result.pages.map((page) => page.title)
    expect(new Set(titles).size).toBe(2)
    expect(result.issues.some((item) => item.code === 'title-collision')).toBe(true)
  })

  it('ignores vault config folders and counts non-markdown files as attachments', () => {
    const result = importMarkdownFolder([
      { path: '.obsidian/config.md', bytes: utf8('ignored') },
      { path: 'page.md', bytes: utf8('kept') },
      { path: 'image.png', bytes: new Uint8Array([1, 2, 3]) },
    ])
    expect(result.pages.map((page) => page.sourcePath)).toEqual(['page.md'])
    expect(result.attachments).toHaveLength(1)
    expect(result.attachments[0]?.sourcePath).toBe('image.png')
  })

  it('skips a path that escapes the folder with a named reason', () => {
    const result = importMarkdownFolder([{ path: '../outside.md', bytes: utf8('nope') }])
    expect(result.pages).toHaveLength(0)
    expect(result.skipped[0]?.path).toBe('../outside.md')
  })
})

describe('CSV parsing and mapping', () => {
  it('parses quoted fields with commas, doubled quotes and embedded newlines', () => {
    const parsed = parseCsv('name,note\n"Smith, Sam","said ""hi"""\n"multi\nline",plain\n')
    expect(parsed.header).toEqual(['name', 'note'])
    expect(parsed.rows).toHaveLength(2)
    expect(parsed.rows[0]).toEqual(['Smith, Sam', 'said "hi"'])
    expect(parsed.rows[1]?.[0]).toBe('multi\nline')
    expect(parsed.rowNumbers).toEqual([2, 3])
  })

  it('handles CRLF, LF and a BOM', () => {
    const parsed = parseCsv('﻿a,b\r\n1,2\n3,4\r\n')
    expect(parsed.rows).toEqual([
      ['1', '2'],
      ['3', '4'],
    ])
  })

  it('infers column types only when every sample agrees (IPT-003 rule 4)', () => {
    const mapping = inferCsvMapping(
      ['title', 'count', 'due', 'done'],
      [
        ['One', '12', '2026-11-01', 'true'],
        ['Two', '30', '2026-11-02', 'false'],
      ],
    )
    const byColumn = Object.fromEntries(mapping.columns.map((column) => [column.column, column]))
    expect(byColumn['title']?.target).toBe('title')
    expect(byColumn['count']?.type).toBe('number')
    expect(byColumn['due']?.type).toBe('date')
    expect(byColumn['done']?.type).toBe('boolean')

    const mixed = inferCsvMapping(['count'], [['12'], ['n/a']])
    expect(mixed.columns[0]?.type).toBe('text')
  })

  it('skips a row that disagrees with the mapped type and names it (IPT-002 rule 5)', () => {
    const mapping = inferCsvMapping(['title', 'count'], [['One', '1']])
    const applied = applyCsvMapping(
      mapping,
      ['title', 'count'],
      [
        ['One', '1'],
        ['Two', 'three'],
      ],
    )
    expect(applied.records).toHaveLength(1)
    expect(applied.records[0]?.title).toBe('One')
    const cellIssue = applied.issues.find((item) => item.code === 'cell-type')
    expect(cellIssue).toBeTruthy()
    expect(cellIssue?.location).toContain('count')
  })

  it('keeps unmapped columns as text properties when keepUnknown is set', () => {
    const mapping = {
      columns: [{ column: 'title', target: 'title', type: 'text' as const }],
      keepUnknown: true,
    }
    const applied = applyCsvMapping(mapping, ['title', 'extra'], [['Hello', 'kept value']])
    expect(applied.records[0]?.values['extra']).toBe('kept value')
  })

  it('checks single cell values per type', () => {
    expect(checkCellValue('number', '12.5').ok).toBe(true)
    expect(checkCellValue('number', '12x').ok).toBe(false)
    expect(checkCellValue('boolean', 'yes').ok).toBe(true)
    expect(checkCellValue('date', '2026/11/29').ok).toBe(true)
    expect(checkCellValue('date', '29-11-2026').ok).toBe(false)
    expect(checkCellValue('text', 'anything').ok).toBe(true)
  })
})

describe('saved mappings', () => {
  it('matches a saved mapping by header shape, not by file name', () => {
    const shape = csvSourceShape(['Title', 'Count', 'Date'])
    expect(mappingMatchesShape(shape, ['title', 'count', 'date'])).toBe(true)
    expect(mappingMatchesShape(shape, ['count', 'title', 'date'])).toBe(false)
    expect(mappingMatchesShape(shape, ['title', 'other'])).toBe(false)
  })

  it('keeps every frontmatter key by default and applies renames', () => {
    const mapping = inferFrontmatterMapping(['title', 'status'])
    expect(mapping.keepUnknown).toBe(true)
    expect(mapping.rename).toEqual({ title: 'title', status: 'status' })
    const applied = applyFrontmatterMapping(
      { keepUnknown: false, rename: { status: 'state' } },
      { status: 'done', other: 'dropped' },
    )
    expect(applied.properties).toEqual({ state: 'done' })
    expect(applied.dropped).toEqual(['other'])
  })
})

describe('dry-run report (IPT-001)', () => {
  it('counts pages, links and unrepresentable items from the same objects the writer uses', () => {
    const result = importMarkdownFolder([
      { path: 'Alpha.md', bytes: utf8('[[Beta]] and [[Missing]]') },
      { path: 'Beta.md', bytes: utf8('target') },
    ])
    const report = buildDryRunReport({
      source: 'markdown',
      fingerprint: 'fp',
      createdAt: '2026-11-29T04:00:00.000Z',
      pages: result.pages,
      attachments: result.attachments,
      issues: result.issues,
      totals: { files: 2, inputBytes: 100, attachmentBytes: 0 },
    })
    expect(report.counts.pages).toBe(2)
    expect(report.counts.links).toBe(1)
    expect(report.counts.unresolvedLinks).toBe(1)
    expect(report.warnings.some((line) => line.includes('outside this folder'))).toBe(true)
  })
})

describe('repeat import and rollback identity (IPT-004)', () => {
  const existing: ExistingImportedObject[] = [
    { sourceKind: 'markdown', sourceKey: 'alpha.md', objectType: 'note', objectId: 10 },
  ]
  const incoming = [
    { sourceKind: 'markdown', sourceKey: 'alpha.md' },
    { sourceKind: 'markdown', sourceKey: 'beta.md' },
  ]

  it('splits incoming objects by the chosen repeat action', () => {
    const skip = planRepeatImport(incoming, existing, 'skip')
    expect(skip.create.map((item) => item.sourceKey)).toEqual(['beta.md'])
    expect(skip.skip).toHaveLength(1)
    expect(skip.update).toHaveLength(0)

    const update = planRepeatImport(incoming, existing, 'update')
    expect(update.update[0]?.existing.objectId).toBe(10)

    const copy = planRepeatImport(incoming, existing, 'copy')
    expect(copy.copy).toHaveLength(1)
  })

  it('drops duplicate incoming keys instead of guessing', () => {
    const plan = planRepeatImport([incoming[0]!, incoming[0]!], [], 'skip')
    expect(plan.create).toHaveLength(1)
  })

  it('builds stable, case-insensitive source keys', () => {
    expect(sourceKeyForPage('./Folder\\A.md')).toBe('folder/a.md')
    expect(sourceKeyForRow('lectures.csv', 'ID-7', 4)).toBe('lectures.csv#id-7')
    expect(sourceKeyForRow('lectures.csv', '  ', 4)).toBe('lectures.csv#row-4')
  })

  it('keeps an edited row on rollback and removes an untouched one', () => {
    expect(isRollbackSafe({ importedAt: '2026-11-29T04:00:00.000Z' })).toBe(true)
    expect(
      isRollbackSafe({
        importedAt: '2026-11-29T04:00:00.000Z',
        updatedAt: '2026-11-29T04:00:00.000Z',
      }),
    ).toBe(true)
    expect(
      isRollbackSafe({
        importedAt: '2026-11-29T04:00:00.000Z',
        updatedAt: '2026-11-29T05:00:00.000Z',
      }),
    ).toBe(false)
  })
})

describe('fingerprints', () => {
  it('changes when any file changes and ignores file order', () => {
    const a = { path: 'a.md', bytes: utf8('one') }
    const b = { path: 'b.md', bytes: utf8('two') }
    expect(fingerprintMarkdownFiles([a, b])).toBe(fingerprintMarkdownFiles([b, a]))
    expect(fingerprintMarkdownFiles([a, b])).not.toBe(
      fingerprintMarkdownFiles([a, { path: 'b.md', bytes: utf8('TWO') }]),
    )
    expect(fingerprintText('x')).not.toBe(fingerprintText('y'))
  })
})
