import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

it('the preview handler header does not claim the route is readable with no account', () => {
  const src = readFileSync(
    join(__dirname, '../src/server/handlers/courses/[id]/preview/route.ts'),
    'utf8',
  )
  expect(src).toContain('await requirePrincipal(req)')
  expect(src).not.toContain('Readable with no account')
})
