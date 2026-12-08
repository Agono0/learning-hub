/**
 * The ten `settingsUpdates.facts.*` lines whose Arabic interpolates a localized word beside the raw
 * value (#8455 part 3).
 *
 * `facts.slots.value` is the shape: the Arabic reads `{slotLabel} بينما تعمل {runningLabel}`, the
 * English reads the raw `{slot}` and `{running}`. The pairing is deliberate - every one of the ten
 * call sites in `apps/web/src/lib/platform-update-facts.ts` passes both names, the raw value and
 * `word(raw)` - and `check:i18n-parity` cannot tell it from a dropped placeholder, because it
 * compares placeholder sets across the two catalogs. That check is red for these ten today.
 *
 * This test is the evidence the ruling needs either way. If the pairing is house style, the check
 * can be taught to accept it without loosening anything else; if it is not, the call sites are not
 * where the fix goes. What it pins is narrow: each call site passes the base name beside the label.
 *
 * It asserts nothing about the catalogs, and reads no copy. A `*Label` argument with no base name
 * beside it is the failure this catches, and it catches it for any call, not only the ten.
 *
 * `forced.label` and `forced.now` are conditional on `forcedInstallPoint()`, which reads machine
 * state, so they are covered by the general rule rather than named below. The other eight are
 * unconditional rows of the same array and are named.
 *
 * Nothing here was run. The command that would, from `apps/web`:
 * `npx vitest run tests/platform-update-facts-label-pairs.test.ts`
 */
import { describe, expect, it } from 'vitest'
import type { Translator } from '@learning-hub/core/i18n/index'
import { defaultUpdateCase, updateFacts } from '@/lib/platform-update-facts'

type Call = { key: string; args?: Record<string, unknown> }

/** A translator that answers with the key and records what it was handed. */
function recording(locale: 'en' | 'ar') {
  const calls: Call[] = []
  const translator = {
    locale,
    t: (key: string, args?: Record<string, unknown>) => {
      calls.push({ key, args })
      return key
    },
  } as unknown as Translator
  return { calls, translator }
}

/** The eight unconditional pairs: catalog key, then the base name each label must sit beside. */
const PAIRS: Array<[string, string[]]> = [
  ['settingsUpdates.facts.partialInstall.value', ['onInterrupt', 'onLaunch']],
  ['settingsUpdates.facts.integrity.value', ['verdict']],
  ['settingsUpdates.facts.goingBack.value', ['allowed', 'blocked']],
  ['settingsUpdates.facts.reinstall.value', ['action']],
  ['settingsUpdates.facts.slots.value', ['slot', 'running']],
  ['settingsUpdates.facts.keyRotation.value', ['rehearsal']],
  ['settingsUpdates.facts.beta.value', ['channel']],
  ['settingsUpdates.facts.notices.value', ['source']],
]

describe('the facts line that carries a localized word beside the raw value', () => {
  it('passes both names at every call site, so the Arabic can read one and the English the other', () => {
    const { calls, translator } = recording('ar')
    updateFacts(defaultUpdateCase(), translator)

    for (const [key, bases] of PAIRS) {
      const call = calls.find((c) => c.key === key)
      expect(call, `${key} was not called for the default case`).toBeDefined()
      for (const base of bases) {
        expect(call!.args?.[base], `${key} is missing ${base}`).toBeDefined()
        expect(call!.args?.[`${base}Label`], `${key} is missing ${base}Label`).toBeDefined()
      }
    }
  })

  it('never passes a label without the raw name it labels, on any call', () => {
    const { calls, translator } = recording('ar')
    updateFacts(defaultUpdateCase(), translator)

    for (const call of calls) {
      for (const name of Object.keys(call.args ?? {})) {
        if (!name.endsWith('Label')) continue
        const base = name.slice(0, -'Label'.length)
        expect(
          call.args?.[base],
          `${call.key} passes ${name} with no ${base} beside it`,
        ).toBeDefined()
      }
    }
  })
})
