/**
 * The schedule badge on the Prototype & Exemplar studio, both branches.
 *
 * `retrievalOrdinal` is optional in the study-plan schema, so a refresh block can have no number.
 * The unnumbered branch is the one that matters: before it existed the component passed
 * `ordinal: undefined` into a message that interpolates `{ordinal}`, which is how a learner would
 * have read "refresh #undefined" - and nothing could see it, because the component's import closure
 * was 2,700 modules and had never been compiled.
 */
import { describe, expect, it } from 'vitest'
import { scheduleBlockLabel } from '../src/components/prototype-exemplar-schedule-label'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'

const REFRESH = 's4m.categorization.schedule.refresh'
const NUMBERED = 's4m.categorization.schedule.refreshNumbered'

describe('scheduleBlockLabel', () => {
  it('a frontier block says frontier, whatever ordinal it carries', () => {
    expect(scheduleBlockLabel({ kind: 'frontier', retrievalOrdinal: 4 })).toEqual({
      key: 's4m.categorization.schedule.frontier',
    })
  })

  it('a refresh block with an ordinal asks for the numbered label and passes the number', () => {
    expect(scheduleBlockLabel({ kind: 'refresh', retrievalOrdinal: 3 })).toEqual({
      key: NUMBERED,
      ordinal: 3,
    })
  })

  it('a refresh block with no ordinal asks for the bare label, so no number is rendered', () => {
    expect(scheduleBlockLabel({ kind: 'refresh' })).toEqual({ key: REFRESH })
    expect(scheduleBlockLabel({ kind: 'refresh', retrievalOrdinal: undefined })).toEqual({
      key: REFRESH,
    })
  })
})

describe('the two catalog keys behind the label', () => {
  it('the bare label takes no placeholder, in both languages', () => {
    expect(en[REFRESH]).toBe('refresh')
    expect(ar[REFRESH]).toBe('تحديث')
    expect(en[REFRESH]).not.toContain('{')
    expect(ar[REFRESH]).not.toContain('{')
  })

  it('only the numbered label interpolates an ordinal, in both languages', () => {
    expect(en[NUMBERED]).toBe('refresh #{ordinal}')
    expect(ar[NUMBERED]).toBe('تحديث #{ordinal}')
  })
})
