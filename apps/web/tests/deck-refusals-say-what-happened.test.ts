/**
 * #6445 class 1 on the deck editor: the server's English must not beat the translated sentence, and
 * a refusal the server named must reach the person as that refusal.
 *
 * Measured before this change: the four `data.error ?? t('l7.decks.error.*')` sites never ran,
 * because every one of these routes answers 4xx and the transport throws. The live path threw the
 * server's reason away instead - a 9 MB image was "the upload failed", and a missing AI provider
 * was "couldn't reach the server", which is the wrong cause and points at the wrong fix. So the
 * routes name a code and the page maps it.
 *
 * Both assertions below fail on the old tree: no route carries a code, and the page renders
 * `data.error` verbatim.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'

const page = () => readFileSync(resolve(__dirname, '../app/decks/page.tsx'), 'utf8')
const imagesRoute = () =>
  readFileSync(resolve(__dirname, '../src/server/handlers/images/route.ts'), 'utf8')
const aiRoute = () =>
  readFileSync(resolve(__dirname, '../src/server/handlers/ai/generate/route.ts'), 'utf8')

describe('the deck editor maps refusals by code', () => {
  it('renders no server message anywhere on the page', () => {
    const src = page()
    expect(src).not.toMatch(/data\.error \?\?/u)
    expect(src).not.toMatch(/set(Upload)?Error\(data\.error/u)
  })

  it('knows the codes its routes answer with', () => {
    const src = page()
    for (const code of ['ai_provider_missing', 'image_too_large', 'image_type_unsupported']) {
      expect(src).toContain(code)
    }
  })

  it('the images route names its three refusals', () => {
    const src = imagesRoute()
    for (const code of ['image_file_required', 'image_type_unsupported', 'image_too_large']) {
      expect(src).toContain(code)
    }
  })

  it('the generate route names a missing provider', () => {
    expect(aiRoute()).toContain("code: 'ai_provider_missing'")
  })

  it('the too-large refusal carries the cap it refused on, and the page passes it on', () => {
    // A sentence that states a limit has to state the limit the server enforces, or it is only true
    // until the cap moves. The route sends it with the refusal (`detail: { limitMb }`) and the page
    // reads it back, so the catalog placeholder is filled rather than shown raw.
    expect(imagesRoute()).toMatch(/limitMb: MAX_BYTES \/ \(1024 \* 1024\)/u)
    const src = page()
    expect(src).toContain("refusalNumber(e, 'limitMb')")
    expect(src).toMatch(/t\(key, limitMb === undefined \? \{\} : \{ limitMb \}\)/u)
    expect(en['l7.decks.error.upload.size']).toContain('{limitMb}')
    expect(ar['l7.decks.error.upload.size']).toContain('{limitMb}')
  })

  it.each(['l7.decks.error.upload.size', 'l7.decks.error.generate.needsSetup'])(
    '%s has a sentence in en and ar',
    (key) => {
      expect(en[key]?.length).toBeGreaterThan(10)
      expect(ar[key]?.length).toBeGreaterThan(10)
      expect(ar[key]).not.toBe(en[key])
    },
  )
})
