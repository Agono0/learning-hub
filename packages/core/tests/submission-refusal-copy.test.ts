/**
 * Every refusal code the submissions route sends has words in both locales (#5673), so a person
 * never reads a raw code. The codes are read from the route source: a code added there without copy
 * fails this test.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en } from '../src/i18n/catalogs/en'
import { ar } from '../src/i18n/catalogs/ar'

const route = join(
  __dirname,
  '..',
  '..',
  '..',
  'apps/web/src/server/handlers/assignments/[id]/submissions/route.ts',
)
const codes = [
  ...new Set(
    [...readFileSync(route, 'utf8').matchAll(/^const [A-Z_]+ = '(submission\.[a-z_]+)'/gm)].map(
      (m) => m[1] as string,
    ),
  ),
]

describe('submission refusal copy', () => {
  it('finds the three codes in the route source', () => {
    expect(codes.sort()).toEqual([
      'submission.not_found',
      'submission.share_forbidden',
      'submission.teacher_only',
    ])
  })

  it.each(codes)('%s has English and Arabic copy that is not the key', (code) => {
    expect(en[code], `en ${code}`).toBeTruthy()
    expect(ar[code], `ar ${code}`).toBeTruthy()
    expect(en[code]).not.toBe(code)
    expect(ar[code]).not.toBe(code)
    expect(ar[code]).not.toBe(en[code])
  })
})
