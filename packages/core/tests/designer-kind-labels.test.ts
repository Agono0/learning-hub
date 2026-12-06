import { describe, expect, it } from 'vitest'
import { BUILTIN_SPECS } from '../src/blocks/specs'
import { en } from '../src/i18n/catalogs/lanes/l3p-page-designer-blocks'
import { ar } from '../src/i18n/catalogs/lanes/l3p-page-designer-blocks.ar'

// The kind picker labels each registered block kind with `designer.kind.<type>`. A kind added to the
// registry without a label shows the raw key in the picker, in both languages. `card_embed` was that.
describe('the page designer kind picker', () => {
  for (const spec of BUILTIN_SPECS) {
    it(`labels ${spec.type} in English and Arabic`, () => {
      expect(en[`designer.kind.${spec.type}`], `en label for ${spec.type}`).toBeTruthy()
      expect(ar[`designer.kind.${spec.type}`], `ar label for ${spec.type}`).toBeTruthy()
    })
  }
})
