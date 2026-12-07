import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const dir = join(__dirname, '../src/i18n/catalogs/lanes')

it('the step-up scope note no longer says nothing checks the proof', () => {
  const en = readFileSync(join(dir, 'l5-security-vault.ts'), 'utf8')
  const ar = readFileSync(join(dir, 'l5-security-vault.ar.ts'), 'utf8')
  expect(en).not.toContain('No sign-in checks the proof yet')
  expect(en).toContain('billing routes that settle, reverse, void, correct')
  // Step-up is out of 0.1 (#3127): the note must not claim the money routes check a proof, because
  // they do not, and must say what they act on instead.
  expect(en).not.toContain('check it before they act')
  expect(en).toContain('out of 0.1')
  expect(ar).not.toContain('لا مسار تسجيل دخول يتحقق من الإثبات بعد')
})
