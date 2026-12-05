import { expect, it } from 'vitest'

// packages/core/package.json exports both `./*` and `./src/*`, and apps/web/app/{focus,habits,
// journal,motivation,physiology} import the second form. The vitest aliases must resolve it to the
// same real module, not to a stub and not to src/src/<name>.
it('resolves @learning-hub/core/src/<name> to the same module as @learning-hub/core/<name>', async () => {
  const viaSrc = await import('@learning-hub/core/src/streaks')
  const direct = await import('@learning-hub/core/streaks')
  expect(typeof direct.dayKey).toBe('function')
  expect(viaSrc.dayKey).toBe(direct.dayKey)
})
