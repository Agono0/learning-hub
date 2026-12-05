/** JRA-803 acceptance 3: the coach manual says where the text is stored, and that is the Weekly tab. */
import { describe, expect, it } from 'vitest'
import { getManualMode } from '../src/ai/manual'

describe('coach manual: weekly suggestions point at where they are stored', () => {
  const steps = getManualMode('coach')?.steps ?? []
  const last = steps[steps.length - 1] ?? ''

  it('has a coach manual with the weekly self-review steps', () => {
    expect(getManualMode('coach')).not.toBeNull()
    expect(steps.length).toBeGreaterThan(0)
  })

  it('sends the person to the Weekly tab by its deep link', () => {
    expect(last).toContain('/journal?tab=weekly')
  })

  it('no longer claims the suggestions are stored as a reflection in the day entry', () => {
    const all = steps.join('\n')
    expect(all).not.toContain('stored as the reflection for the week')
    expect(all).not.toContain('into today’s journal entry')
  })
})
