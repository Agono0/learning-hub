import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

it('the /share/plan header comes from the catalog, not literal English', () => {
  const src = readFileSync(join(__dirname, '../app/share/plan/page.tsx'), 'utf8')
  expect(src).toContain("t('planShare.title')")
  expect(src).toContain("t('planShare.intro')")
  expect(src).not.toContain('Share a study plan')
})
