/**
 * The twenty movement prompts and their seated alternatives, in both locales (spec 08 file 25,
 * AMB-2502). The rule module owns which prompts exist and the prohibited terms; the lane catalog
 * owns the sentences. This test is the copy review the spec asks for, run against the real
 * catalog rather than a sample: every one of the forty sentences, in English and in Arabic, has to
 * pass the same check a new prompt would.
 */
import { describe, expect, it } from 'vitest'
import {
  MOVEMENT_PROMPTS,
  MOVEMENT_PROMPT_KEYS,
  PROHIBITED_TERMS,
  PROHIBITED_TERMS_AR,
  accepts,
  promptAt,
} from '../src/focus/breaks/movement'
import { LANE_FILES } from '../src/i18n/catalogs/lanes/files'

const lane = LANE_FILES['c4c-focus-movement']

describe('the list', () => {
  it('holds twenty prompts, each with a seated alternative', () => {
    expect(MOVEMENT_PROMPTS).toBe(20)
    expect(MOVEMENT_PROMPT_KEYS).toHaveLength(20)
    for (const keys of MOVEMENT_PROMPT_KEYS) {
      expect(keys.seated).not.toBe(keys.text)
      expect(keys.seated.startsWith(keys.text)).toBe(true)
    }
  })

  it('rotates by index and always answers with a real prompt', () => {
    expect(promptAt(0)).toEqual(MOVEMENT_PROMPT_KEYS[0])
    expect(promptAt(19)).toEqual(MOVEMENT_PROMPT_KEYS[19])
    expect(promptAt(20)).toEqual(MOVEMENT_PROMPT_KEYS[0])
  })
})

describe('the words', () => {
  it('is in the catalog in both locales, with nothing missing', () => {
    for (const keys of MOVEMENT_PROMPT_KEYS) {
      for (const locale of [lane.en, lane.ar]) {
        expect(locale[keys.text]?.trim(), keys.text).toBeTruthy()
        expect(locale[keys.seated]?.trim(), keys.seated).toBeTruthy()
      }
    }
    expect(lane.en['c4c.movement.seatedLabel']).toBe('Seated option')
    expect(lane.ar['c4c.movement.seatedLabel']).toBe('بديل من الجلوس')
  })

  it('passes the prohibited terms check in English and in Arabic', () => {
    for (const keys of MOVEMENT_PROMPT_KEYS) {
      for (const locale of [lane.en, lane.ar]) {
        const result = accepts({ text: locale[keys.text], seatedAlternative: locale[keys.seated] })
        expect(result, `${keys.text}: ${result.reason ?? ''}`).toEqual({
          accepted: true,
          reason: null,
        })
      }
    }
  })

  it('has Arabic terms to check against, so the Arabic half is not unchecked', () => {
    expect(PROHIBITED_TERMS_AR.length).toBeGreaterThan(0)
    // The Arabic list is real: a line that names pain is refused in Arabic too.
    expect(accepts({ text: 'خذ استراحة من الألم', seatedAlternative: 'اجلس' }).accepted).toBe(false)
    // And the English list is unchanged in meaning (spec 08 file 25, AMB-2502 rule 4).
    expect(PROHIBITED_TERMS).toEqual([
      'calorie',
      'weight',
      'posture',
      'pain',
      'injury',
      'health',
      'burn',
      'strain',
    ])
  })

  it('writes the Arabic as its own sentence, not the English one', () => {
    for (const keys of MOVEMENT_PROMPT_KEYS) {
      expect(lane.ar[keys.text]).not.toBe(lane.en[keys.text])
      // Arabic script, so nothing was left in Latin letters.
      expect(lane.ar[keys.text]).toMatch(/[\u0600-\u06FF]/)
      expect(lane.ar[keys.seated]).toMatch(/[\u0600-\u06FF]/)
    }
  })

  it('names one action per line, in one sentence', () => {
    for (const keys of MOVEMENT_PROMPT_KEYS) {
      expect(lane.en[keys.text].match(/[.!?]/g) ?? []).toHaveLength(1)
      expect(lane.en[keys.seated].match(/[.!?]/g) ?? []).toHaveLength(1)
      expect(lane.ar[keys.text].match(/[.!?]/g) ?? []).toHaveLength(1)
      expect(lane.ar[keys.seated].match(/[.!?]/g) ?? []).toHaveLength(1)
    }
  })
})
