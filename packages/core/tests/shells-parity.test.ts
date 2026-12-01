/** One session, three shells (AMB-3600). */
import { describe, expect, it } from 'vitest'
import {
  DIFFERENCE_AREAS,
  SHELLS,
  differenceTable,
  recordShellFields,
  sessionFields,
  statesUnavailable,
} from '../src/shells/shells'

describe('AMB-3600 shells', () => {
  it('has three shells and four places they may differ', () => {
    expect(SHELLS).toEqual(['tab', 'desktop', 'phone'])
    expect(DIFFERENCE_AREAS).toHaveLength(4)
  })

  it('keeps the session identical everywhere', () => {
    expect(sessionFields()).toEqual({ timer: true, scene: true, sound: true, record: true })
  })

  it('carries only a shell label in the record', () => {
    expect(recordShellFields()).toEqual(['shell'])
  })

  it('states a missing capability rather than hiding it', () => {
    expect(statesUnavailable({ shell: 'tab', feature: 'widget' })).toEqual({
      stated: true,
      shell: 'tab',
      feature: 'widget',
    })
  })

  it('keeps the differences in one table', () => {
    expect(differenceTable()).toEqual({ rows: 12, oneScreen: true })
  })
})
