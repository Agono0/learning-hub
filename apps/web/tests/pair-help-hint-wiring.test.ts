import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * #2936: the sentence that says where a pairing code comes from was split in two, and the second
 * half - "already paired elsewhere? run pair-device or ask in Settings" - sat below the form as its
 * own paragraph. Nothing tied it to the field, so a screen reader met it after the submit button,
 * and a reader tabbing through the form never heard it while typing the code.
 *
 * The fix is not a new component: the kit's `Field` already gives its hint an id and lists it in the
 * control's `aria-describedby`. Both sentences are the field's hint now.
 */
const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string): string => readFileSync(join(WEB, rel), 'utf8')
const page = read('app/pair/page.tsx')
const field = read('src/ui/Field.tsx')

describe('/pair help wiring (#2936)', () => {
  it('keeps the kit composing the hint into aria-describedby', () => {
    expect(field).toContain('hasHint ? `${id}-hint` :')
    expect(field).toContain("'aria-describedby': describedBy")
  })

  it('gives both help sentences to the code field', () => {
    expect(page).toContain("t('l5auth.help.first')")
    expect(page).toContain("t('l5auth.help.more')")
    // Both sit inside the `hint` prop of the code field, in that order.
    const hint = page.slice(page.indexOf('hint={'), page.indexOf("error={ownerExists"))
    expect(hint).toContain("t('l5auth.help.first')")
    expect(hint).toContain("t('l5auth.help.more')")
  })

  it('no longer renders the second sentence as a paragraph under the form', () => {
    expect(page).not.toContain(`<p className="text-xs opacity-70">{t('l5auth.help.more')}</p>`)
    const outside = page.slice(page.indexOf('</form>'))
    expect(outside).not.toContain("l5auth.help.more")
  })
})
