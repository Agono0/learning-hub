/**
 * LMS-070 — a course bundle (manifest + one Markdown file per lesson) is read, never guessed at.
 * These tests pin the rules the preview promises: what the manifest names is what is created, a
 * missing file stops the read and is named, an unnamed file is skipped and counted, front matter
 * may set a title and a duration only, and the caps are refused with the cap named.
 */
import { describe, expect, it } from 'vitest'
import {
  BUNDLE_MAX_LESSONS,
  BUNDLE_MANIFEST_NAME,
  parseCourseBundle,
  type BundleFile,
} from '../src/curriculum/lhcf/bundle'

const manifest = (
  units: { title: string; lessons: string[] }[],
  title = 'Intro to Statistics',
) => ({
  name: BUNDLE_MANIFEST_NAME,
  text: JSON.stringify({ course: { title, level: 'beginner' }, units }),
})

const lesson = (body: string, frontMatter = '') => ({
  name: '',
  text: `${frontMatter ? `---\n${frontMatter}\n---\n` : ''}${body}\n`,
})

const bundle = (files: BundleFile[]): BundleFile[] => files

describe('parseCourseBundle', () => {
  it('reads a manifest and its lesson files into one validated course', () => {
    const result = parseCourseBundle(
      bundle([
        manifest([{ title: 'Describing data', lessons: ['01-mean.md', '02-median.md'] }]),
        { name: '01-mean.md', text: lesson('The mean is the sum divided by the count.').text },
        { name: '02-median.md', text: lesson('The median is the middle value.').text },
      ]),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.course.title).toBe('Intro to Statistics')
    expect(result.course.modules).toHaveLength(1)
    expect(result.course.modules[0]!.lessons.map((l) => l.slug)).toEqual(['mean', 'median'])
    expect(result.preview.unitCount).toBe(1)
    expect(result.preview.lessonCount).toBe(2)
    expect(result.preview.units[0]!.lessons[0]!.file).toBe('01-mean.md')
    expect(result.preview.skippedFiles).toEqual([])
  })

  it('stops when the bundle has no manifest, and names the file it wanted', () => {
    const result = parseCourseBundle(
      bundle([{ name: '01-mean.md', text: lesson('The mean is the sum.').text }]),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors[0]!.file).toBe(BUNDLE_MANIFEST_NAME)
    expect(result.errors[0]!.message).toContain(BUNDLE_MANIFEST_NAME)
  })

  it('stops when a file the manifest names is absent, and names every missing file', () => {
    const result = parseCourseBundle(
      bundle([
        manifest([
          { title: 'Unit one', lessons: ['01-present.md', '02-missing.md', '03-gone.md'] },
        ]),
        { name: '01-present.md', text: lesson('Present.').text },
      ]),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors.map((e) => e.file)).toEqual(['02-missing.md', '03-gone.md'])
    expect(result.errors[0]!.message).toContain('02-missing.md')
  })

  it('ignores and counts a file the manifest does not name', () => {
    const result = parseCourseBundle(
      bundle([
        manifest([{ title: 'Unit one', lessons: ['01-a.md'] }]),
        { name: '01-a.md', text: lesson('Content.').text },
        { name: 'notes.md', text: lesson('Not part of the course.').text },
      ]),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.preview.skippedFiles).toEqual(['notes.md'])
    expect(result.preview.lessonCount).toBe(1)
  })

  it('takes a title and a duration from front matter and lists every other key as ignored', () => {
    const result = parseCourseBundle(
      bundle([
        manifest([{ title: 'Unit one', lessons: ['01-a.md'] }]),
        {
          name: '01-a.md',
          text: '---\ntitle: Reading a histogram\nduration: 25\nauthor: nobody\ntags: [x]\n---\nBars show counts.\n',
        },
      ]),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const first = result.preview.units[0]!.lessons[0]!
    expect(first.title).toBe('Reading a histogram')
    expect(first.estMinutes).toBe(25)
    expect(first.ignoredFrontMatter).toEqual(['author', 'tags'])
    expect(result.preview.ignoredFrontMatter).toEqual(['author', 'tags'])
  })

  it('falls back to the file name for a lesson title and keeps manifest order', () => {
    const result = parseCourseBundle(
      bundle([
        manifest([
          { title: 'Second unit', lessons: ['02-second.md'] },
          { title: 'First unit', lessons: ['01-first.md'] },
        ]),
        { name: '01-first.md', text: lesson('First.').text },
        { name: '02-second.md', text: lesson('Second.').text },
      ]),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.course.modules.map((m) => m.title)).toEqual(['Second unit', 'First unit'])
    expect(result.course.modules[0]!.lessons[0]!.title).toBe('second')
  })

  it('refuses front matter that is not valid YAML, naming the file', () => {
    const result = parseCourseBundle(
      bundle([
        manifest([{ title: 'Unit one', lessons: ['01-a.md'] }]),
        { name: '01-a.md', text: '---\ntitle: [unclosed\n---\nBody.\n' },
      ]),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors[0]!.file).toBe('01-a.md')
    expect(result.errors[0]!.message).toContain('YAML')
  })

  it('refuses a bundle over the lesson cap and names the cap', () => {
    const units = Array.from({ length: 10 }, (_, u) => ({
      title: `Unit ${u + 1}`,
      lessons: Array.from({ length: 60 }, (_, l) => `u${u}-l${l}.md`),
    }))
    const files: BundleFile[] = [manifest(units)]
    for (const unit of units) {
      for (const file of unit.lessons) files.push({ name: file, text: lesson('Body.').text })
    }
    const result = parseCourseBundle(files)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors[0]!.message).toContain(String(BUNDLE_MAX_LESSONS))
    expect(result.errors[0]!.message).toContain(String(units.length * 60))
  })

  it('refuses a lesson file with no content', () => {
    const result = parseCourseBundle(
      bundle([
        manifest([{ title: 'Unit one', lessons: ['01-a.md'] }]),
        { name: '01-a.md', text: '   \n\n' },
      ]),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors[0]!.file).toBe('01-a.md')
    expect(result.errors[0]!.message).toContain('no content')
  })

  it('reports an invalid manifest as errors with the manifest named', () => {
    const result = parseCourseBundle(
      bundle([{ name: BUNDLE_MANIFEST_NAME, text: JSON.stringify({ units: [] }) }]),
    )
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.errors.every((e) => e.file === BUNDLE_MANIFEST_NAME)).toBe(true)
  })
})
