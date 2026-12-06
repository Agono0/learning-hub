import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

it('the overlay fixture memoizes the menu items so Menu keeps a stable identity across renders', () => {
  const src = readFileSync(
    join(__dirname, '../src/components/accessibility/OverlayAccessibilityFixture.tsx'),
    'utf8',
  )
  expect(src).toMatch(/const actions = useMemo\(/)
  expect(src).toMatch(/\[disabled\],\n\s*\)/)
})
