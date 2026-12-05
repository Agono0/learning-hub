import { describe, expect, it } from 'vitest'
import {
  chapterNotes,
  convertChapter,
  emptyBackStack,
  externalLinkPrompt,
  footnoteKeyAction,
  popPosition,
  pushPosition,
} from '../src/reading/epub-links'
import { LEGACY_EN as en_legacy } from '@learning-hub/core/i18n/catalogs/legacy-en'

const noteref =
  '<p>The cell divides.<a epub:type="noteref" href="#n1"><sup>1</sup></a> Then it grows.</p>' +
  '<aside epub:type="footnote" id="n1"><p>See chapter 3.</p></aside>'

describe('EPUB footnotes and links (EPB-003)', () => {
  it('a noteref becomes a footnote reference with its definition at the chapter end', () => {
    const converted = convertChapter(noteref)
    expect(converted.markdown).toContain('The cell divides.[^n1] Then it grows.')
    expect(converted.markdown).toContain('[^n1]: See chapter 3.')
    expect(converted.losses).toEqual([])
  })

  it('the marker is no longer fused to the previous word', () => {
    expect(convertChapter(noteref).markdown).not.toContain('divides.1 Then')
  })

  it('a missing target keeps the marker and counts a loss', () => {
    const converted = convertChapter(
      '<p>Note this.<a epub:type="noteref" href="#n9"><sup>9</sup></a></p>',
    )
    expect(converted.losses).toContain('footnote target missing')
    expect(converted.markdown).toContain('9')
    expect(converted.markdown).not.toContain('[^n9]')
  })

  it('internal and external links keep their targets, and an external one asks first', () => {
    const internal = convertChapter('<p>Go to <a href="ch2.xhtml#s3">section three</a></p>')
    expect(internal.markdown).toContain('[section three](chapter:ch2.xhtml#s3)')
    expect(internal.hasExternalLink).toBe(false)
    const external = convertChapter('<p>Visit <a href="https://example.com">the site</a></p>')
    expect(external.hasExternalLink).toBe(true)
    expect(external.markdown).toContain('[the site](https://example.com)')
    expect(externalLinkPrompt('https://example.com/x').host).toBe('example.com')
  })

  it('a superscript is an exponent, not a footnote marker', () => {
    // Scripts are converted by the chapter conversion itself, so the test reads the chapter it produces.
    expect(convertChapter('<p>E = mc<sup>2</sup> and H<sub>2</sub>O</p>').markdown).toBe(
      'E = mc^2^ and H~2~O',
    )
    expect(convertChapter('<p>E = mc<sup>2</sup></p>').markdown).not.toContain('mc2')
  })

  it('the back stack returns the exact offset and holds fifty', () => {
    let stack = emptyBackStack()
    stack = pushPosition(stack, { chapterId: 'ch1', offset: 120 })
    const popped = popPosition(stack)
    expect(popped.to).toEqual({ chapterId: 'ch1', offset: 120 })
    expect(popped.stack.entries).toEqual([])
    for (let i = 0; i < 55; i += 1) stack = pushPosition(stack, { chapterId: 'ch1', offset: i })
    expect(stack.entries).toHaveLength(50)
    expect(stack.entries[0]?.offset).toBe(5)
    expect(popPosition(emptyBackStack()).to).toBeNull()
  })

  it('the footnote popover opens and closes from the keyboard', () => {
    expect(footnoteKeyAction('Enter')).toBe('open')
    expect(footnoteKeyAction(' ')).toBe('open')
    expect(footnoteKeyAction('Escape')).toBe('close')
    expect(footnoteKeyAction(en_legacy['database.transfer.tab'])).toBe('none')
    // The definition is written by the conversion itself, not by a second function beside it.
    expect(convertChapter(noteref).markdown).toContain('[^n1]: See chapter 3.')
  })
})

describe('chapterNotes', () => {
  it('reads the definitions convertChapter wrote, in the order the chapter defines them', () => {
    const { markdown } = convertChapter(
      '<p>The cell divides.<a epub:type="noteref" href="#n1"><sup>1</sup></a> Then it grows.' +
        '<a epub:type="noteref" href="#n2"><sup>2</sup></a></p>' +
        '<aside epub:type="footnote" id="n1"><p>One cell becomes two.</p></aside>' +
        '<aside epub:type="footnote" id="n2"><p>Growth needs water.</p></aside>',
    )
    const notes = chapterNotes(markdown)
    expect(notes.map((note) => note.id)).toEqual(['n1', 'n2'])
    expect(notes[0].text).toContain('One cell becomes two')
    expect(notes[1].label).toBe('n2')
  })

  it('keeps a wrapped definition whole and stops at a blank line', () => {
    const notes = chapterNotes('Body text.\n\n[^a]: first line\nsecond line\n\n[^b]: other')
    expect(notes).toHaveLength(2)
    expect(notes[0].text).toBe('first line second line')
    expect(notes[1].text).toBe('other')
  })

  it('finds nothing in a chapter without notes', () => {
    expect(chapterNotes('Just prose, no notes.')).toEqual([])
  })
})
