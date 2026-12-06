import { LEGACY_EN as copyCatalog1 } from '../src/i18n/catalogs/legacy-en'
import { en as copyCatalog2 } from '../src/i18n/catalogs/lanes/l6d-reading-studio'
import { ar as copyCatalog3 } from '../src/i18n/catalogs/lanes/l6d-reading-studio'
import { ar as copyCatalog4 } from '../src/i18n/catalogs/lanes/s4-ar-leftovers.ar'
import { en as copyCatalog5 } from '../src/i18n/catalogs/lanes/l6-learning-capture'
import { en as copyCatalog6 } from '../src/i18n/catalogs/lanes/a6-ambient-blocklist'
import { describe, expect, it } from 'vitest'
import {
  FOLDER_REASON_NAMES,
  MAX_IMPORTED_BOOKMARKS,
  decodeEntities,
  folderReason,
  hostTitle,
  parseAddDate,
  parseBookmarksHtml,
  planBookmarksImport,
} from '@learning-hub/core/reading/bookmarks-import'

/** A Chrome-style export: one tag per line, a folder, and a bookmark in it. */
const CHROME = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
    <DT><H3 ADD_DATE="1700000000" LAST_MODIFIED="1700000000">Read this week</H3>
    <DL><p>
        <DT><A HREF="https://example.com/a?utm_source=news" ADD_DATE="1700000100">An article</A>
        <DT><A HREF="https://example.com/b">Second &amp; last</A>
    </DL><p>
    <DT><A HREF="https://example.com/c">Top level</A>
    <DT><A HREF="javascript:void(0)">A bookmarklet</A>
</DL><p>
`

describe('reading a bookmarks file (RWF-011 rule 1)', () => {
  const parsed = parseBookmarksHtml(CHROME)

  it('reads the url, the title and the folder', () => {
    expect(parsed.entries).toHaveLength(3)
    expect(parsed.entries[0]).toMatchObject({
      title: 'An article',
      url: 'https://example.com/a?utm_source=news',
      folder: 'Read this week',
    })
    expect(parsed.folders).toEqual(['Read this week'])
  })

  it('decodes the entities an export writes', () => {
    expect(parsed.entries[1]!.title).toBe('Second & last')
    expect(decodeEntities('a &lt;b&gt; &#39;c&#39; &quot;d&quot;')).toBe('a <b> \'c\' "d"')
  })

  it('reads ADD_DATE seconds as a date', () => {
    expect(parsed.entries[0]!.addedAt).toBe('2023-11-14T22:15:00.000Z')
    expect(parseAddDate('not-a-date')).toBeNull()
    expect(parseAddDate('1700000100000')).toBeNull()
  })

  it('skips a bookmarklet and counts it', () => {
    expect(parsed.skipped).toBe(1)
    expect(parsed.entries.some((entry) => entry.url.startsWith('javascript:'))).toBe(false)
  })

  it('keeps a top-level bookmark with no folder', () => {
    expect(parsed.entries[2]).toMatchObject({
      title: copyCatalog1['vault.import.topLevel'],
      folder: null,
    })
  })
})

describe('duplicates (rule 2)', () => {
  it('treats two addresses that differ only by tracking as one page', () => {
    const html = `<DL><p>
      <DT><A HREF="https://example.com/x?utm_source=a">One</A>
      <DT><A HREF="https://example.com/x">Two</A>
    </DL><p>`
    const parsed = parseBookmarksHtml(html)
    expect(parsed.entries).toHaveLength(1)
    expect(parsed.duplicates).toBe(1)
  })

  it('skips what the queue already holds', () => {
    const parsed = parseBookmarksHtml(CHROME)
    const summary = planBookmarksImport(parsed, ['url:https://example.com/a?utm_source=news'])
    expect(summary.added).toBe(2)
    expect(summary.skippedDuplicates).toBe(1)
  })
})

describe('folders become reasons (rule 3)', () => {
  it('maps a folder whose name is one of the four', () => {
    expect(folderReason('Read this week')).toBe('this_week')
    expect(folderReason('Bookmarks bar / Course')).toBe('course')
    expect(folderReason(copyCatalog2['l6d.cite.references'])).toBe('reference')
    expect(folderReason('fun')).toBe('fun')
  })

  it('maps an Arabic folder name too', () => {
    expect(folderReason(copyCatalog3['l6d.cite.references'])).toBe('reference')
    expect(folderReason(copyCatalog4['s4l.weekly.12'])).toBe('this_week')
  })

  it('gives no reason to any other folder', () => {
    expect(folderReason(copyCatalog5['l6.studyTimer.work'])).toBeNull()
    expect(folderReason(null)).toBeNull()
    expect(folderReason('')).toBeNull()
  })

  it('names the four reasons in the folder map', () => {
    expect(Object.keys(FOLDER_REASON_NAMES).sort()).toEqual(
      ['course', 'fun', 'reference', 'this_week'].sort(),
    )
  })

  it('applies the folder reason and the default to the drafts', () => {
    const parsed = parseBookmarksHtml(CHROME)
    const summary = planBookmarksImport(parsed, [], { defaultReason: 'reference' })
    expect(summary.drafts[0]!.reason).toBe('this_week')
    expect(summary.drafts[2]!.reason).toBe('reference')
  })
})

describe('the import summary (rule 4)', () => {
  it('reports added, skipped and failed counts', () => {
    const parsed = parseBookmarksHtml(CHROME)
    const summary = planBookmarksImport(parsed, [])
    expect(summary.added).toBe(3)
    expect(summary.failed).toBe(1)
    expect(summary.folders).toEqual(['Read this week'])
    expect(summary.truncated).toBe(false)
  })

  it('caps a huge file and says it did', () => {
    const html = Array.from(
      { length: MAX_IMPORTED_BOOKMARKS + 5 },
      (_, i) => `<DT><A HREF="https://example.com/${i}">Item ${i}</A>`,
    ).join('\n')
    const parsed = parseBookmarksHtml(html)
    expect(parsed.entries).toHaveLength(MAX_IMPORTED_BOOKMARKS)
    expect(parsed.truncated).toBe(true)
  })

  it('never needs a network fetch: a titleless link takes its host', () => {
    const parsed = parseBookmarksHtml('<DT><A HREF="https://www.example.com/page"></A>')
    expect(parsed.entries[0]!.title).toBe(copyCatalog6['focus.block.add.placeholder'])
    expect(hostTitle('https://www.example.com/page')).toBe('example.com')
  })

  it('reads an Arabic title as UTF-8', () => {
    const parsed = parseBookmarksHtml('<DT><A HREF="https://example.com/ar">مقدمة في النحو</A>')
    expect(parsed.entries[0]!.title).toBe('مقدمة في النحو')
  })
})
