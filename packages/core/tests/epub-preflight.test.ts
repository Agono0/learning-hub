import { describe, expect, it } from 'vitest'
import { zipSync, strToU8 } from 'fflate'
import {
  chaptersFromNavDocument,
  chaptersFromNcx,
  preflightEpub,
} from '../src/reading/epub-preflight'

function archive(files: Record<string, string>): Uint8Array {
  const entries: Record<string, Uint8Array> = {}
  for (const [name, body] of Object.entries(files)) entries[name] = strToU8(body)
  return zipSync(entries)
}

const OPF = `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="c1" href="text/one.xhtml" media-type="application/xhtml+xml"/>
    <item id="c2" href="text/two.xhtml" media-type="application/xhtml+xml"/>
    <item id="img" href="images/cover.png" media-type="image/png"/>
  </manifest>
</package>`

const NAV = `<?xml version="1.0"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<body><nav epub:type="toc"><ol>
  <li><a href="text/one.xhtml">The first chapter</a></li>
  <li><a href="text/two.xhtml">The second chapter</a></li>
  <li><a href="https://example.com/more">A chapter that is not in the book</a></li>
</ol></nav></body></html>`

const CONTAINER = `<?xml version="1.0"?>
<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`

function book(extra: Record<string, string> = {}): Uint8Array {
  return archive({
    mimetype: 'application/epub+zip',
    'META-INF/container.xml': CONTAINER,
    'OEBPS/content.opf': OPF,
    'OEBPS/nav.xhtml': NAV,
    'OEBPS/text/one.xhtml':
      '<html><body><p>One</p><img src="https://cdn.example.com/x.png"/></body></html>',
    'OEBPS/text/two.xhtml': '<html><body><p>Two</p></body></html>',
    ...extra,
  })
}

describe('the look before an EPUB is imported', () => {
  it('accepts a book and names the chapters the navigation document lists, in its order', () => {
    const result = preflightEpub(book())
    expect(result.accept).toEqual({ ok: true })
    expect(result.unreadable).toBe(false)
    expect(result.declaredEpub).toBe(true)
    expect(result.hasNavigation).toBe(true)
    expect(result.chapters.map((chapter) => chapter.title)).toEqual([
      'The first chapter',
      'The second chapter',
    ])
    expect(result.chapters.map((chapter) => chapter.href)).toEqual([
      'text/one.xhtml',
      'text/two.xhtml',
    ])
  })

  it('counts the images inside the archive and the ones that would leave it', () => {
    const result = preflightEpub(book())
    expect(result.images.inside).toBe(1)
    expect(result.images.external).toBe(1)
  })

  it('refuses a DRM book before anything else, with the reason the reader sees', () => {
    const result = preflightEpub(
      book({
        'META-INF/encryption.xml':
          '<encryption><EncryptedData xmlns="http://www.w3.org/2001/04/xmlenc#"/></encryption>',
      }),
    )
    expect(result.drmProtected).toBe(true)
    expect(result.accept).toEqual({ ok: false, reasonKey: 'l6.epub.drm' })
  })

  it('refuses a book over the size limit with that reason, without opening it', () => {
    const result = preflightEpub(book(), 100)
    expect(result.accept).toEqual({ ok: false, reasonKey: 'l6.epub.tooLarge' })
  })

  it('reports a file that is not an archive as not an EPUB instead of throwing', () => {
    const result = preflightEpub(strToU8('this is a text file, not a book'))
    expect(result.unreadable).toBe(true)
    expect(result.accept).toEqual({ ok: false, reasonKey: 'l6.epub.notEpub' })
  })

  it('reports an archive with no package document as not an EPUB', () => {
    const result = preflightEpub(archive({ 'readme.txt': 'nothing here' }))
    expect(result.accept).toEqual({ ok: false, reasonKey: 'l6.epub.notEpub' })
  })

  it('counts the script files it will never run', () => {
    const result = preflightEpub(book({ 'OEBPS/tool.js': 'alert(1)' }))
    expect(result.scriptFiles).toBe(1)
  })

  it('falls back to the NCX when the manifest declares no navigation document', () => {
    const opf = OPF.replace(' properties="nav"', '').replace(
      '<item id="c2"',
      '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/><item id="c2"',
    )
    const ncx = `<ncx><navMap>
      <navPoint><navLabel><text>First</text></navLabel><content src="text/one.xhtml"/></navPoint>
      <navPoint><navLabel><text>Second</text></navLabel><content src="text/two.xhtml"/></navPoint>
    </navMap></ncx>`
    const bytes = archive({
      mimetype: 'application/epub+zip',
      'META-INF/container.xml': CONTAINER,
      'OEBPS/content.opf': opf,
      'OEBPS/toc.ncx': ncx,
    })
    const result = preflightEpub(bytes)
    expect(result.hasNavigation).toBe(true)
    expect(result.chapters.map((chapter) => chapter.title)).toEqual(['First', 'Second'])
  })
})

describe('the parsers on their own', () => {
  it('ignores a nav link that points outside the book or at a fragment', () => {
    const chapters = chaptersFromNavDocument(
      '<nav><a href="#top">Top</a><a href="https://x.test/a">Elsewhere</a><a href="a.xhtml">A</a></nav>',
    )
    expect(chapters).toEqual([{ title: 'A', href: 'a.xhtml' }])
  })

  it('reads an NCX in play order', () => {
    const chapters = chaptersFromNcx(
      '<navMap><navPoint><navLabel><text>One</text></navLabel><content src="1.xhtml"/></navPoint></navMap>',
    )
    expect(chapters).toEqual([{ title: 'One', href: '1.xhtml' }])
  })
})
