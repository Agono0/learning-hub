import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * #3172 finding 8: an `aria-label` written as an English literal on a page whose copy is in another
 * language is announced in the wrong voice. The app takes its locale from the device, so on an
 * Arabic device the surrounding copy is Arabic while the name stays English, and without a language
 * mark a screen reader reads it with the Arabic voice.
 *
 * The issue's fix has two halves: route the name through the translator, and mark `lang="en"` where a
 * name must stay English. This guard holds the second half, which is the one that is true today for
 * every literal that has not been translated yet. When one of these names is translated, its
 * `lang="en"` goes with the literal.
 *
 * Two files already did this before the sweep and are the shape to copy:
 * `src/components/accessibility/ControlAccessibilityFixture.tsx:81` and
 * `OverlayAccessibilityFixture.tsx:39`.
 */
const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const LITERAL = /aria-label="[A-Z][A-Za-z ]{3,}"/

function sources(dir: string, found: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    const stat = statSync(path)
    if (stat.isDirectory()) {
      if (entry === 'node_modules' || entry === '.next' || entry === 'render-preview') continue
      sources(path, found)
    } else if (/\.tsx?$/.test(entry)) {
      found.push(path)
    }
  }
  return found
}

describe('English aria-label literals carry lang="en" (#3172)', () => {
  it('marks every literal it has not translated yet', () => {
    const unmarked: string[] = []
    for (const file of sources(join(WEB, 'app')).concat(sources(join(WEB, 'src')))) {
      const lines = readFileSync(file, 'utf8').split('\n')
      for (const [index, line] of lines.entries()) {
        const text = line.trim()
        if (text.startsWith('*') || text.startsWith('//') || text.startsWith('/*')) continue
        if (!LITERAL.test(line)) continue
        if (line.includes('lang=')) continue
        unmarked.push(`${file.slice(WEB.length + 1)}:${index + 1}`)
      }
    }
    expect(unmarked.slice(0, 20)).toEqual([])
  })

  it('finds the files it is meant to check', () => {
    expect(sources(join(WEB, 'src')).length).toBeGreaterThan(100)
  })
})
