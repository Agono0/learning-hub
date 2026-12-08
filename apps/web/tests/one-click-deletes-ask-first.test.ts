/**
 * Three destructive controls ask before they delete (#5067).
 *
 * `sources/page.tsx`, `SavedSelections.tsx` and `TaskTemplatePicker.tsx` each deleted on a single
 * click with no question in between: the row button called the mutation directly, and none of the
 * three files imported a confirm primitive at all. The screens need a browser, so this pins the two
 * halves that can be read from the source: the click goes through `ask(`, and the dialog is rendered
 * so the question can appear.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')
const read = (path: string) => readFileSync(join(WEB, path), 'utf8')

const SITES = [
  { path: 'app/sources/page.tsx', handler: 'confirmRemove' },
  // On main the question lives inside the handler the button already had, so the handler keeps its
  // name and the assertion is that the click still goes through it rather than to the mutation.
  { path: 'src/components/study-session/SavedSelections.tsx', handler: 'remove' },
  { path: 'src/components/tasks/TaskTemplatePicker.tsx', handler: 'removeTemplate' },
]

describe('the three one-click deletes', () => {
  for (const { path, handler } of SITES) {
    it(`${path} asks first`, () => {
      const source = read(path)
      expect(source).toContain("from '@/components/ui/use-confirm'")
      expect(source).toMatch(/await ask\(\{/)
      expect(source).toContain('{confirmDialog}')
      expect(source).toMatch(new RegExp(`onClick=\\{\\(\\) => void ${handler}\\(`))
    })
  }
})
