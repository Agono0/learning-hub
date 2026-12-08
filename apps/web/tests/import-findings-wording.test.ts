import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { IMPORT_FINDING_CODES } from '@learning-hub/core/courses'

/**
 * Two surfaces word a syllabus import finding from its code: the outline panel's preview and the
 * authoring import page. Each keeps the parser's English `message` as the fallback for a code this
 * build does not know, which is right for a code that postdates the build and is also how a sixth
 * code would ship as English on an Arabic screen with nothing failing.
 *
 * So both switches are held to `IMPORT_FINDING_CODES`, in both directions: a missing case is a
 * sentence left in English, and a case for a code the parser cannot emit is copy nobody can reach.
 * The switches are inline in the components and cannot be imported, so this reads their source, the
 * same shape `lane-catalogs-per-page.test.ts` uses for a registration that only exists in a file.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')

const READERS = [
  { name: 'the outline panel', file: 'src/components/CourseOutlinePanel.tsx' },
  { name: 'the import page', file: 'app/courses/authoring/import/page.tsx' },
]

/** One switch's source: from its `function importFindingText(` to the closing brace at column 0. */
function switchSource(source: string, file: string): string {
  const start = source.indexOf('function importFindingText(')
  if (start === -1) throw new Error(`${file} has no importFindingText`)
  const end = source.indexOf('\n}', start)
  if (end === -1) throw new Error(`${file}'s importFindingText has no end`)
  return source.slice(start, end)
}

describe.each(READERS)('$name words every import finding code', (reader) => {
  const body = switchSource(readFileSync(join(WEB, reader.file), 'utf8'), reader.file)
  const cases = [...body.matchAll(/case '([a-z_]+)':/g)].map((match) => match[1])

  it('has a case for each code and no case for a code the parser cannot emit', () => {
    expect([...cases].sort()).toEqual([...IMPORT_FINDING_CODES].sort())
  })

  it('names a catalog key for each code', () => {
    for (const code of IMPORT_FINDING_CODES) {
      expect(body, `${reader.file} words no key for ${code}`).toContain(
        `l9.outline.import.finding.${code}`,
      )
    }
  })

  it('keeps the parser sentence for a code this build does not know', () => {
    const fallback = body.indexOf('default:')
    expect(fallback, `${reader.file} has no default arm`).toBeGreaterThan(-1)
    expect(body.slice(fallback), `${reader.file} does not fall back to the sentence`).toContain(
      'finding.message',
    )
  })
})
