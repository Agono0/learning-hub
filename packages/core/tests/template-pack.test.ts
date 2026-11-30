/**
 * Template packs (spec 04 PGS-125, PGS-876, PGS-877): a pack with a script, an external fetch, an
 * absolute path, a parent path, a missing file or an unknown version is refused whole and names the
 * entry; a pack without a license imports with a warning; a name collision makes a suffixed copy and
 * the report says so; the size and count limits are stated with the measured value.
 */
import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import {
  MAX_PACK_TEMPLATES,
  buildPack,
  freeTitle,
  packImportRows,
  packReport,
  planPackImport,
  sanitizePackName,
  scriptProblemIn,
} from '../src/templates/pack'

const manifest = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    formatVersion: 1,
    name: 'Study pack',
    author: 'Someone',
    license: 'CC0-1.0',
    templates: [{ title: 'Lecture note', file: 'templates/lecture-note.md', category: 'study' }],
    ...over,
  })

const pack = (files: Record<string, string | Uint8Array>) =>
  zipSync(
    Object.fromEntries(
      Object.entries(files).map(([path, data]) => [
        path,
        typeof data === 'string' ? strToU8(data) : data,
      ]),
    ),
  )

describe('a good pack', () => {
  it('reads its manifest and the template body', () => {
    const plan = planPackImport(
      pack({ 'manifest.json': manifest(), 'templates/lecture-note.md': '# {{course}}\n' }),
    )
    expect(plan.ok).toBe(true)
    expect(plan.problems).toEqual([])
    expect(plan.warnings).toEqual([])
    expect(plan.templates).toEqual([
      {
        entry: 'templates/lecture-note.md',
        title: 'Lecture note',
        category: 'study',
        description: '',
        body: '# {{course}}\n',
        variables: [],
      },
    ])
    expect(plan.fingerprint).toMatch(/^[0-9a-f]{16}$/)
  })

  it('warns that the terms are unknown when there is no license', () => {
    const plan = planPackImport(
      pack({
        'manifest.json': manifest({ license: undefined }),
        'templates/lecture-note.md': 'x',
      }),
    )
    expect(plan.ok).toBe(true)
    expect(plan.warnings.map((warning) => warning.code)).toEqual(['no-license'])
  })

  it('keeps the assets it finds and fingerprints the contents', () => {
    const bytes = pack({
      'manifest.json': manifest(),
      'templates/lecture-note.md': 'x',
      'assets/diagram.png': new Uint8Array([1, 2, 3]),
    })
    const plan = planPackImport(bytes)
    expect(plan.assets.map((asset) => asset.entry)).toEqual(['assets/diagram.png'])
    const other = planPackImport(
      pack({ 'manifest.json': manifest(), 'templates/lecture-note.md': 'y' }),
    )
    expect(other.fingerprint).not.toBe(plan.fingerprint)
  })
})

describe('refusals', () => {
  it('refuses a pack with a script file and names it', () => {
    const plan = planPackImport(
      pack({
        'manifest.json': manifest(),
        'templates/lecture-note.md': 'x',
        'assets/run.js': 'console.log(1)',
      }),
    )
    expect(plan.ok).toBe(false)
    expect(plan.problems[0].code).toBe('script')
    expect(plan.problems[0].entry).toBe('assets/run.js')
    expect(plan.templates).toEqual([])
  })

  it('refuses a script tag in a template body', () => {
    const plan = planPackImport(
      pack({ 'manifest.json': manifest(), 'templates/lecture-note.md': '<script>x()</script>' }),
    )
    expect(plan.ok).toBe(false)
    expect(plan.problems[0].code).toBe('script')
    expect(plan.problems[0].entry).toBe('templates/lecture-note.md')
  })

  it('refuses an image fetched from the network', () => {
    const plan = planPackImport(
      pack({
        'manifest.json': manifest(),
        'templates/lecture-note.md': '![diagram](https://example.test/a.png)',
      }),
    )
    expect(plan.ok).toBe(false)
    expect(plan.problems[0].code).toBe('script')
    expect(plan.problems[0].detail).toContain('network')
  })

  it('leaves a plain link to a website alone', () => {
    expect(
      scriptProblemIn('templates/a.md', 'Read [the paper](https://example.test/paper)'),
    ).toBeNull()
  })

  it('refuses an absolute path and a path that climbs out', () => {
    // The bounded reader strips a leading slash, so that entry is caught as outside the folders.
    const rooted = planPackImport(
      pack({ 'manifest.json': manifest(), '/etc/passwd': 'x', 'templates/lecture-note.md': 'x' }),
    )
    expect(rooted.problems[0].entry).toBe('etc/passwd')
    expect(rooted.problems[0].code).toBe('outside-folder')
    const drive = planPackImport(
      pack({
        'manifest.json': manifest(),
        'C:\\Windows\\evil.md': 'x',
        'templates/lecture-note.md': 'x',
      }),
    )
    expect(drive.problems[0].code).toBe('absolute-path')
    const climbing = planPackImport(
      pack({ 'manifest.json': manifest(), 'templates/../escape.md': 'x' }),
    )
    expect(climbing.problems[0].code).toBe('parent-path')
  })

  it('refuses a file outside the two pack folders', () => {
    const plan = planPackImport(
      pack({ 'manifest.json': manifest(), 'notes/x.md': 'x', 'templates/lecture-note.md': 'x' }),
    )
    expect(plan.ok).toBe(false)
    expect(plan.problems[0].code).toBe('outside-folder')
    expect(plan.problems[0].entry).toBe('notes/x.md')
  })

  it('refuses a manifest that lists a file the pack does not hold', () => {
    const plan = planPackImport(pack({ 'manifest.json': manifest() }))
    expect(plan.ok).toBe(false)
    expect(plan.problems[0].code).toBe('missing-file')
    expect(plan.problems[0].entry).toBe('templates/lecture-note.md')
  })

  it('refuses an unknown format version and states what it reads', () => {
    const plan = planPackImport(
      pack({ 'manifest.json': manifest({ formatVersion: 9 }), 'templates/lecture-note.md': 'x' }),
    )
    expect(plan.problems[0].code).toBe('unsupported-version')
    expect(plan.problems[0].detail).toContain('1')
  })

  it('refuses something that is not a zip at all', () => {
    const plan = planPackImport(strToU8('not a zip'))
    expect(plan.ok).toBe(false)
    expect(plan.problems[0].code).toBe('not-zip')
  })

  it('refuses a pack that lists more templates than the limit, with the count', () => {
    const templates = Array.from({ length: MAX_PACK_TEMPLATES + 1 }, (_unused, i) => ({
      title: `Template ${i}`,
      file: `templates/t${i}.md`,
    }))
    const files: Record<string, string> = { 'manifest.json': manifest({ templates }) }
    for (const entry of templates) files[entry.file] = 'x'
    const plan = planPackImport(pack(files))
    expect(plan.problems[0].code).toBe('too-many')
    expect(plan.problems[0].detail).toContain(String(MAX_PACK_TEMPLATES + 1))
  })

  it('writes nothing when any entry is refused', () => {
    const plan = planPackImport(
      pack({
        'manifest.json': manifest(),
        'templates/lecture-note.md': 'x',
        'templates/other.md': 'x',
        'assets/bad.sh': 'rm -rf /',
      }),
    )
    expect(plan.ok).toBe(false)
    expect(plan.templates).toEqual([])
    expect(plan.fingerprint).toBe('')
  })
})

describe('import rows', () => {
  const plan = () => {
    const built = planPackImport(
      pack({
        'manifest.json': JSON.stringify({
          formatVersion: 1,
          name: 'Study pack',
          license: 'CC0-1.0',
          templates: [
            { title: 'Lecture note', file: 'templates/a.md' },
            { title: 'Reading log', file: 'templates/b.md' },
          ],
        }),
        'templates/a.md': 'BODY-ONE',
        'templates/b.md': 'BODY-TWO',
      }),
    )
    return built
  }

  it('never overwrites: a taken title becomes a suffixed copy and is reported', () => {
    const rows = packImportRows(plan(), ['lecture note'])
    expect(rows.map((row) => row.title)).toEqual(['Lecture note (2)', 'Reading log'])
    expect(rows.map((row) => row.copy)).toEqual([true, false])
    expect(packReport(rows, 0)).toContain('Lecture note (2) (copy)')
    expect(packReport(rows, 0).split('\n')[0]).toBe('Imported 1 template, 1 as a copy.')
  })

  it('keeps counting up until the title is free, and treats titles case-insensitively', () => {
    expect(freeTitle('Plan', new Set(['plan']))).toBe('Plan (2)')
    expect(freeTitle('Plan', new Set(['plan', 'plan (2)']))).toBe('Plan (3)')
    expect(freeTitle('Plan', new Set())).toBe('Plan')
  })

  it('reports names and counts only', () => {
    const rows = packImportRows(plan())
    const report = packReport(rows, 2)
    expect(report).toBe('Imported 2 templates, 2 assets.\nLecture note\nReading log')
    expect(report).not.toContain('BODY')
  })
})

describe('export', () => {
  it('builds a pack this build reads back', () => {
    const built = buildPack({
      name: 'Study pack',
      license: 'CC0-1.0',
      templates: [
        { title: 'Lecture note', body: '# {{course}}', category: 'study' },
        { title: 'Lecture note', body: 'second' },
      ],
    })
    expect(built.manifest.templates.map((entry) => entry.file)).toEqual([
      'templates/lecture-note.md',
      'templates/lecture-note-2.md',
    ])
    const plan = planPackImport(built.bytes)
    expect(plan.ok).toBe(true)
    expect(plan.templates.map((template) => template.body)).toEqual(['# {{course}}', 'second'])
  })

  it('sanitizes the pack name for a file name', () => {
    expect(sanitizePackName('  Study / Pack #2 ')).toBe('study-pack-2')
    expect(sanitizePackName('///')).toBe('template-pack')
  })
})
