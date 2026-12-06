/**
 * A panel that declares `locale = 'en'` as a parameter default always asks the translator for
 * English, because `useAppTranslator` falls back to the stored language only for `undefined`
 * (#2732, #2884). These panels still carry that default, so every caller has to hand them the
 * reader's locale. A caller that leaves it out puts an English panel on an Arabic page.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..')

/** The opening tag of every `<Name ...>` in a file, braces respected. */
function openingTags(source: string, name: string): string[] {
  const tags: string[] = []
  for (const match of source.matchAll(new RegExp(`<${name}\\b`, 'g'))) {
    let depth = 0
    let i = match.index! + match[0].length
    for (; i < source.length; i++) {
      const c = source[i]
      if (c === '{') depth++
      else if (c === '}') depth--
      else if (c === '>' && depth === 0 && source[i - 1] !== '=') break
    }
    tags.push(source.slice(match.index!, i))
  }
  return tags
}

const CALLERS: Array<[file: string, panels: string[]]> = [
  [
    'app/online/page.tsx',
    [
      'TutorsPanel',
      'TutorSessionsPanel',
      'TutorRequestsPanel',
      'CourseEnrolmentPanel',
      'CourseAccommodationsPanel',
    ],
  ],
  [
    'src/components/forms/FormsWorkspace.tsx',
    ['FormWelcomePanel', 'FormFieldsEditor', 'FormSettingsPanel'],
  ],
]

describe('callers of panels that default their locale to English', () => {
  for (const [file, panels] of CALLERS) {
    for (const panel of panels) {
      it(`${file} passes a locale to ${panel}`, () => {
        const tags = openingTags(readFileSync(join(root, file), 'utf8'), panel)
        expect(tags.length).toBeGreaterThan(0)
        for (const tag of tags) expect(tag).toMatch(/\blocale=\{/)
      })
    }
  }
})
