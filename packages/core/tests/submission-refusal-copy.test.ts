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

const routes = [
  'apps/web/src/server/handlers/assignments/[id]/submissions/route.ts',
  'apps/web/src/server/handlers/submissions/[id]/withdraw/route.ts',
].map((file) => join(__dirname, '..', '..', '..', file))
const codes = [
  ...new Set(
    routes.flatMap((route) => [
      ...[...readFileSync(route, 'utf8').matchAll(/^const [A-Z_]+ = '([a-z_]+\.[a-z_]+)'/gm)].map(
        (m) => m[1] as string,
      ),
    ]),
  ),
]
// Codes that reach the route as core constants or problem values rather than a literal in it.
for (const code of [
  'assignment_closed',
  'submission_too_large',
  'turn_in.exists',
  'split.members',
  'split.weights',
  'submission.consent',
  'submission.opened',
])
  codes.push(code)

describe('submission refusal copy', () => {
  it('finds the codes the routes declare', () => {
    for (const code of [
      'submission.not_found',
      'submission.share_forbidden',
      'submission.teacher_only',
      'assignment.admin_only',
      'assignment.exists',
      'assignment.not_found',
    ])
      expect(codes, code).toContain(code)
  })

  it.each(codes)('%s has English and Arabic copy that is not the key', (code) => {
    expect(en[code], `en ${code}`).toBeTruthy()
    expect(ar[code], `ar ${code}`).toBeTruthy()
    expect(en[code]).not.toBe(code)
    expect(ar[code]).not.toBe(code)
    expect(ar[code]).not.toBe(en[code])
  })
})
