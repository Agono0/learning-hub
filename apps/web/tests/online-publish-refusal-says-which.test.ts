/**
 * #6445 class 1 on the online library's publish: the route already named its refusals with a code,
 * and the panel ignored it twice - the resolved branch read the English `error`, and the thrown
 * branch painted `writeFailureText`, which builds English regardless of the reader's language. So an
 * Arabic reader whose device was not registered got an English sentence, and never the one line
 * that says "register it in Identity, then publish again".
 *
 * Both assertions fail on the old tree: the panel calls `writeFailureText`, and it knows none of the
 * codes the route sends.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/online-hub.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/online-hub'

const panel = () => readFileSync(resolve(__dirname, '../src/components/online/LibraryPanels.tsx'), 'utf8')

describe('the online library says which refusal it got', () => {
  it('no longer builds an English sentence for a refused publish', () => {
    expect(panel()).not.toMatch(/writeFailureText\(/u)
    expect(panel()).toContain('localizedFailureText')
  })

  it('knows the codes the route sends', () => {
    const src = panel()
    for (const code of [
      'register_required',
      'verification_unavailable',
      'signature_rejected',
      'marketplace_closed',
    ]) {
      expect(src).toContain(code)
    }
  })

  it.each([
    'online.hub.library.panel.publish.refused.register',
    'online.hub.library.panel.publish.refused.unverified',
    'online.hub.library.panel.publish.refused.signature',
    'online.hub.library.panel.publish.refused.closed',
  ])('%s has a sentence in en and ar', (key) => {
    expect(en[key]?.length).toBeGreaterThan(10)
    expect(ar[key]?.length).toBeGreaterThan(10)
    expect(ar[key]).not.toBe(en[key])
  })
})
