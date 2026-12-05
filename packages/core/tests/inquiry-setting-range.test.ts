/**
 * Settings the lab's apparatus cannot reach (spec 44-07). The headless server, MCP and the CLI
 * check caller-supplied settings with these helpers before running a trial; the web route that
 * used to do it was a duplicate of those surfaces and was removed.
 */
import { describe, expect, it } from 'vitest'
import {
  describeInquirySettingViolation,
  findInquirySettingViolations,
  getInquiryLabById,
  runInquiryTrial,
} from '../src/inquiry/inquiry-engine'

const lab = getInquiryLabById('lab-pendulum-period')!

describe('findInquirySettingViolations', () => {
  it('flags a setting above its variable range and names the range', () => {
    const v = findInquirySettingViolations(lab, { length: 100 })
    expect(v).toHaveLength(1)
    expect(v[0]!.variableId).toBe('length')
    expect(describeInquirySettingViolation(v)).toContain('length')
    expect(describeInquirySettingViolation(v)).toContain('0.2')
  })

  it('checks the previous settings too', () => {
    const v = findInquirySettingViolations(lab, { mass: -3 }, { length: 1 })
    expect(v.map((x) => x.variableId)).toEqual(['mass'])
  })

  it('passes in-range settings, unknown ids and missing sets', () => {
    expect(findInquirySettingViolations(lab, { length: 1.5 }, undefined)).toEqual([])
    expect(findInquirySettingViolations(lab, { nothing: 1e9 })).toEqual([])
    expect(describeInquirySettingViolation([])).toBeNull()
    expect(runInquiryTrial(lab, 0, { length: 1.5 }).observedOutputs.period).toBeGreaterThan(0)
  })
})
