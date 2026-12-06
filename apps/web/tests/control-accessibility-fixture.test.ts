import { expect, it } from 'vitest'
import { fixtureErrorTitle } from '../src/components/accessibility/ControlAccessibilityFixture'

it('the fixture summary title uses a singular for one error', () => {
  expect(fixtureErrorTitle(1)).toContain('1 error / ')
  expect(fixtureErrorTitle(1)).not.toContain('1 errors')
  expect(fixtureErrorTitle(2)).toContain('2 errors / ')
})
