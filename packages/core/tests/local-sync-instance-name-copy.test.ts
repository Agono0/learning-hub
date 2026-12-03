import { describe, expect, it } from 'vitest'
import { CATALOGS } from '../src/i18n'
import { INSTANCE_NAME_MAX_CHARS } from '../src/local-sync/settings'

describe('the instance-name description keeps its limit in step with the code', () => {
  // The settings registry renders a description without params, so the number is in the sentence.
  // The checker lists this key as a literal number by design; this test is what keeps it true.
  it.each(['en', 'ar'] as const)('names the %s limit', (locale) => {
    const text = CATALOGS[locale]['settings.discovery.instanceName.description']
    const western = text.match(/\d+/g) ?? []
    const arabicIndic = (text.match(/[\u0660-\u0669]+/g) ?? []).map((d) =>
      String(Number([...d].map((c) => c.charCodeAt(0) - 0x660).join(''))),
    )
    expect([...western, ...arabicIndic]).toContain(String(INSTANCE_NAME_MAX_CHARS))
  })
})
