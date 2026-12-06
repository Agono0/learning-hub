import { describe, expect, it } from 'vitest'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { createTranslator } from '@learning-hub/core/i18n'
import { resolveDocumentLocale } from '@/lib/locale-init'

describe('direction override reload prompt (R2)', () => {
  it('registry keeps the override reload-gated and locale live', () => {
    expect(SETTINGS_REGISTRY.get('language.direction-override')?.requiresReload).toBe(true)
    expect(SETTINGS_REGISTRY.get('language.locale')?.requiresReload).not.toBe(true)
  })
  it('a pending change is detectable: booted dir differs from the wanted dir', () => {
    const booted = resolveDocumentLocale('en', 'auto').dir
    expect(resolveDocumentLocale('en', 'rtl').dir).not.toBe(booted)
    expect(resolveDocumentLocale('en', 'ltr').dir).toBe(booted)
  })
  it('prompt strings exist in en and ar', () => {
    for (const l of ['en', 'ar']) {
      const { t } = createTranslator(l)
      for (const k of ['settings.language.reload.pending', 'settings.language.reload.action']) {
        expect(t(k)).not.toBe(k)
      }
    }
  })
})
