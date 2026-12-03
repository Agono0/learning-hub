/**
 * One question, one implementation (spec 18.71 WHS-002).
 *
 * The body of the voice PR claims the app asks the microphone question in one component and
 * dictates through one button. That claim is only true while no second copy appears, and a copy
 * is exactly what a later edit adds when it is in a hurry. This test reads the two surfaces and
 * fails if either grows its own version back.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function source(relative: string): string {
  return readFileSync(new URL(relative, import.meta.url), 'utf8')
}

describe('the voice entry points', () => {
  it('the quick HUD asks with the shared dialog, not a copy of it', () => {
    const hud = source('../src/components/QuickHudModal.tsx')

    expect(hud).toContain("from './capture/VoiceConsentDialog'")
    expect(hud).toContain('<VoiceConsentDialog')
    // The old inline block's buttons are the tell: they can only exist in a second implementation.
    expect(hud).not.toContain("t('capture.dictation.consentAllow')")
    expect(hud).not.toContain("t('capture.dictation.consentDeny')")
  })

  it('the share target dictates through the shared button', () => {
    const share = source('../app/capture/share/page.tsx')

    expect(share).toContain("from '@/components/capture/DictateButton'")
    expect(share).toContain('<DictateButton')
  })

  it('only the dictation button writes the consent setting', () => {
    const button = source('../src/components/capture/DictateButton.tsx')
    const dialog = source('../src/components/capture/VoiceConsentDialog.tsx')

    // The dialog reports the answer; the button is the one that stores it.
    expect(button).toContain('writeStoredSetting(CONSENT_SETTING')
    expect(dialog).not.toContain('writeStoredSetting')
  })
})
