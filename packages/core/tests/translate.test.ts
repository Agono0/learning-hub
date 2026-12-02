import { describe, expect, it } from 'vitest'
import { planTranslation, translationNote } from '../src/reading/translate'

const request = { text: 'القراءة', from: 'ar', to: 'en' }
const pairs = ['ar>en']

describe('translate a selection (LKP-002)', () => {
  it('always labels machine output and keeps the original beside it', () => {
    const plan = planTranslation(request, {
      supportedPairs: pairs,
      onDevice: true,
      networkConsent: false,
    })
    expect(plan.kind).toBe('machine')
    expect(plan.kind === 'machine' && plan.labelKey).toBe('l6z.translate.machine')
    expect(plan.kind === 'machine' && plan.original).toBe('القراءة')
  })

  it('needs consent before text leaves the device', () => {
    const remote = planTranslation(request, {
      supportedPairs: pairs,
      onDevice: false,
      networkConsent: false,
    })
    expect(remote.kind === 'machine' && remote.needsConsent).toBe(true)
    const consented = planTranslation(request, {
      supportedPairs: pairs,
      onDevice: false,
      networkConsent: true,
    })
    expect(consented.kind === 'machine' && consented.needsConsent).toBe(false)
  })

  it('does not ask for consent when the engine is on the device', () => {
    const local = planTranslation(request, {
      supportedPairs: pairs,
      onDevice: true,
      networkConsent: false,
    })
    expect(local.kind === 'machine' && local.needsConsent).toBe(false)
  })

  it('says so when the pair is not supported', () => {
    const plan = planTranslation(
      { text: 'x', from: 'ar', to: 'ja' },
      { supportedPairs: pairs, onDevice: true, networkConsent: true },
    )
    expect(plan).toEqual({
      kind: 'unsupported',
      from: 'ar',
      to: 'ja',
      key: 'l6z.translate.unsupported',
    })
  })

  it('saves a note with the original and the translation', () => {
    expect(translationNote(request, 'reading')).toBe('القراءة\n→ reading')
  })
})
