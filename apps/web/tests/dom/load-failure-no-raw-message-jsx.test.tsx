/**
 * The routes fixed in this branch render a classified failure, not the transport's message.
 *
 * The existing guard (tests/dom/load-failure-no-raw-error-s4b.test.tsx) reads setters, toasts and
 * notices. It does not read JSX, which is how five routes printed the message anyway. This table
 * covers the JSX shape for the files this branch changed.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/** Files where the raw message was rendered in JSX. */
const JSX_FILES = [
  'app/analytics/page.tsx',
  'app/consistency/page.tsx',
  'app/courses/lesson/page.tsx',
  'app/courses/page.tsx',
  'app/decks/page.tsx',
]

/**
 * Files where the load branch folded the failure into the not-found copy
 * (`if (error || !data) return <Callout>{error?.message ?? 'Course not found'}</Callout>`),
 * so a failed request was reported as a missing course.
 */
const NOT_FOUND_FILES = [
  'app/courses/certificate/page.tsx',
  'app/courses/course/page.tsx',
  'app/courses/exam/page.tsx',
]

/** The message put on screen: `error.message`, `(x.error as Error).message`, `error?.message`. */
const RAW_IN_JSX = /(as Error\)\.message|\b(error|err)\??\.message)/

/** The failure and the not-found case decided by one test. */
const FOLDED_BRANCH = /if \(error \|\| !data\)/

function linesMatching(file: string, pattern: RegExp): string[] {
  const src = readFileSync(resolve(__dirname, '../..', file), 'utf8')
  return src.split('\n').filter((line) => pattern.test(line))
}

describe('these routes never print the transport message in JSX', () => {
  it.each(JSX_FILES)('%s', (file) => {
    expect(linesMatching(file, RAW_IN_JSX)).toEqual([])
  })
})

describe('these routes do not report a failed load as a missing record', () => {
  it.each(NOT_FOUND_FILES)('%s', (file) => {
    expect(linesMatching(file, FOLDED_BRANCH)).toEqual([])
  })
})
