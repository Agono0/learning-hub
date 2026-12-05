import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The five pages this branch gives a direction frame.
 *
 * The app shell sets `lang="en"` and no global `dir` (`app/layout.tsx`), so a page carries its own
 * direction and its sections inherit it. These five translate their headers but set no `dir`
 * anywhere on the page or in the components they render, so an Arabic reader gets an LTR frame with
 * RTL text inside it.
 *
 * A source assertion rather than five renders: each page would need its own data fixture to mount,
 * and the thing being pinned is one attribute on one element per page.
 */
const PAGES = [
  'app/chunks/page.tsx',
  'app/resurface/page.tsx',
  'app/audio-commute/page.tsx',
  'app/workload/page.tsx',
  'app/study-session/page.tsx',
]

describe('direction frame', () => {
  it.each(PAGES)('%s takes dir from the translator and puts it on its frame once', (page) => {
    const source = readFileSync(join(process.cwd(), page), 'utf8')
    expect(source).toMatch(/const \{ t, dir \} = useAppTranslator\(/)
    const frames = source.match(/dir=\{dir\}/g) ?? []
    expect(frames).toHaveLength(1)
  })
})
