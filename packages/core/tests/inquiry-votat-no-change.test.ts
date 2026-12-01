import { describe, expect, it } from 'vitest'
import { getInquiryLabById, runInquiryTrial } from '../src/inquiry'

const lab = getInquiryLabById('lab-pendulum-period')!
const settings = { length: 1, mass: 0.5, angle: 15, gravity: 9.81 }

describe('inquiry: a trial that changes nothing is not a VOTAT violation', () => {
  it('keeps a repeated condition compliant and reports no varied variables', () => {
    const trial = runInquiryTrial(lab, 1, settings, settings)

    expect(trial.variedVariableIds).toEqual([])
    expect(trial.confoundingVariableIds).toEqual([])
    expect(trial.votatCompliantWithPrevious).toBe(true)
  })

  it('still fails a trial that varies two variables at once', () => {
    const trial = runInquiryTrial(lab, 1, { ...settings, length: 1.5, mass: 0.8 }, settings)

    expect(trial.variedVariableIds.sort()).toEqual(['length', 'mass'])
    expect(trial.confoundingVariableIds.sort()).toEqual(['length', 'mass'])
    expect(trial.votatCompliantWithPrevious).toBe(false)
  })

  it('still passes a trial that varies exactly one variable', () => {
    const trial = runInquiryTrial(lab, 1, { ...settings, length: 1.5 }, settings)

    expect(trial.variedVariableIds).toEqual(['length'])
    expect(trial.votatCompliantWithPrevious).toBe(true)
  })
})
