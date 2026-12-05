import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const dir = join(__dirname, '../src/i18n/catalogs/lanes')

it('the step-up scope note no longer says nothing checks the proof', () => {
  const en = readFileSync(join(dir, 'l5-security-vault.ts'), 'utf8')
  const ar = readFileSync(join(dir, 'l5-security-vault.ar.ts'), 'utf8')
  expect(en).not.toContain('No sign-in checks the proof yet')
  expect(en).toContain('billing routes that settle, reverse, void, correct')
  expect(ar).not.toContain('لا مسار تسجيل دخول يتحقق من الإثبات بعد')
})
