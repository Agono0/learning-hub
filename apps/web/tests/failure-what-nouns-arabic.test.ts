/**
 * The nouns a failure sentence names, and the guard that keeps them keys.
 *
 * `writeFailureText`, `reportWriteFailure` and `loadFailureText` say the whole sentence in the
 * reader's language only when the second argument is a catalog key: `localizedFailureWords`
 * (`apps/web/src/lib/failure-words.ts`) resolves the frame, the noun and the recovery from that
 * language's own catalog, and refuses to build a mixed sentence otherwise. So a call site that
 * passes an English noun, or a noun it has already translated with `t()`, is either always English
 * or - worse - an Arabic noun inside an English frame, which reads as broken rather than
 * untranslated and gets reported as neither.
 *
 * This file holds the half a catalog test cannot see: every noun has Arabic, and that Arabic is in
 * the chunk the browser actually fetches. The call-site half is `write-failure-what-keys.test.ts`,
 * which scans the source and now covers `reportWriteFailure` too.
 */
import { describe, expect, it } from 'vitest'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/failure-what.ar'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ARABIC = /[\u0600-\u06FF]/

describe('the nouns a failure sentence names', () => {
  it('has Arabic for every English noun, and it is not the English', () => {
    const missing = Object.keys(en).filter((key) => !ar[key])
    expect(missing, `no Arabic for: ${missing.slice(0, 8).join(', ')}`).toEqual([])
    const same = Object.keys(en).filter((key) => ar[key] === en[key])
    expect(same, `Arabic is the English for: ${same.slice(0, 8).join(', ')}`).toEqual([])
    const latin = Object.keys(en).filter((key) => ar[key] && !ARABIC.test(ar[key]!))
    expect(latin, `not in Arabic letters: ${latin.slice(0, 8).join(', ')}`).toEqual([])
  })

  it('ships every noun in the Arabic chunk the browser fetches', async () => {
    const registry = await import('@learning-hub/core/i18n/catalogs/registry')
    const chunk = (await registry.CATALOG_LOADERS.ar!()) as Record<string, string>
    const missing = Object.keys(ar).filter((key) => !(key in chunk))
    expect(
      missing,
      `${missing.length} nouns are missing from the Arabic chunk (${missing.slice(0, 5).join(', ')}): failure-what.ar is not merged into ar-lanes.ts, and those sentences stay English`,
    ).toEqual([])
  })
})
