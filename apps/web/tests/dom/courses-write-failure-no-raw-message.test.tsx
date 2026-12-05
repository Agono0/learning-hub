/**
 * The course builder reports a failed write once, in words.
 *
 * The shape this table forbids is the inline `{mutation.error && <Callout>{mutation.error.message}</Callout>}`
 * that duplicated the toast reportWriteFailure already raised.
 *
 * Each of these files had a mutation whose `onError` already called reportWriteFailure (the shared
 * toast) and then also rendered `x.error.message` in a danger callout, so the failure appeared
 * twice and the second time as the transport's text. This table fails if the raw render comes back.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const FILES = [
  'app/courses/certificate/page.tsx',
  'app/courses/course/page.tsx',
  'app/courses/exam/page.tsx',
  'app/courses/new/page.tsx',
]

const RAW_WRITE_MESSAGE = /\{\s*\w+\.error\s*&&/

describe('the course builder never prints a failed write message', () => {
  it.each(FILES)('%s', (file) => {
    const src = readFileSync(resolve(__dirname, '../..', file), 'utf8')
    const offenders = src.split('\n').filter((line) => RAW_WRITE_MESSAGE.test(line))
    expect(offenders).toEqual([])
  })
})
