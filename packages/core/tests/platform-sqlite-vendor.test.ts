import { describe, expect, it } from 'vitest'
import {
  hardcodesWasmPath,
  patchesVendoredFiles,
  vendorAppliesTo,
  VENDOR_DIR,
  VENDOR_ENTRY,
  VENDORED_FILES,
  vendorEntryUrl,
} from '../src/platform-sqlite-vendor'

describe('PLAT-998 sqlite-wasm vendored asset pipeline', () => {
  it('rule 2: the entry is served as a static asset from the vendor dir', () => {
    expect(VENDOR_ENTRY).toBe('/vendor/sqlite-wasm/index.mjs')
    expect(VENDOR_DIR).toBe('public/vendor/sqlite-wasm')
  })

  it('rule 2: the runtime import resolves against the page origin', () => {
    expect(vendorEntryUrl('https://hub.example')).toBe(
      'https://hub.example/vendor/sqlite-wasm/index.mjs',
    )
  })

  it('acceptance 3: the vendored file set is exactly what the script copies', () => {
    expect(VENDORED_FILES).toEqual(['index.mjs', 'sqlite3.wasm', 'sqlite3-opfs-async-proxy.js'])
  })

  it('rule 3: the wasm is not located through a hardcoded path', () => {
    expect(hardcodesWasmPath()).toBe(false)
  })

  it('rule 5: the vendored files stay byte-untouched', () => {
    expect(patchesVendoredFiles()).toBe(false)
  })

  it('rule 4: the alias is Tauri-only', () => {
    expect(vendorAppliesTo('tauri')).toBe(true)
    expect(vendorAppliesTo('web')).toBe(false)
  })
})
