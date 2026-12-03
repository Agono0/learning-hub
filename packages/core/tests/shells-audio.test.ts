/** Audio differences between shells (AMB-3603). */
import { describe, expect, it } from 'vitest'
import {
  askPermission,
  backgroundAudioLine,
  onPlatformStop,
  shellGainChange,
  whenCannotContinue,
} from '../src/shells/shell-audio'

describe('AMB-3603 shell audio', () => {
  it('states each shell case in one line without promising platform behaviour', () => {
    expect(backgroundAudioLine('desktop')).toMatch(/can keep playing/i)
    expect(backgroundAudioLine('tab')).toMatch(/if your browser allows/i)
    expect(backgroundAudioLine('phone')).toMatch(/if the system allows/i)
  })

  it('pauses rather than playing silence when a shell cannot continue', () => {
    expect(whenCannotContinue()).toEqual({ pauses: true, playsSilence: false })
  })

  it('says it once on return and offers a resume', () => {
    expect(onPlatformStop()).toEqual({ saysOnce: true, offersResume: true })
  })

  it('asks a permission once at most, in one sentence', () => {
    expect(askPermission({ refusedBefore: false })).toEqual({ asks: true, oneSentence: true })
    expect(askPermission({ refusedBefore: true }).asks).toBe(false)
  })

  it('never changes the mix per shell', () => {
    expect(shellGainChange('tab')).toBe(0)
    expect(shellGainChange('desktop')).toBe(0)
  })
})
