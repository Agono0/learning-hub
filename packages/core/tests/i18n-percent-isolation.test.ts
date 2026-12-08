import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { ar } from '../src/i18n/catalogs/ar'
import { en } from '../src/i18n/catalogs/en'

/**
 * A percent sign belongs to the number in front of it (LAN-003 rule 2, S4-S60).
 *
 * `%` is a neutral mark. Left outside the isolate that carries its digits, the bidi
 * algorithm is free to draw it on the far side of them, so an Arabic line reads `%42`
 * where the catalog wrote `{percent}%`. The translator folds a sign written directly
 * after a number slot into that slot's isolate (packages/core/src/i18n/plural.ts:
 * UNIT_AFTER and the joined-slot fold).
 *
 * This test walks every Arabic value that carries a percent, renders it with numeric
 * params, and holds that fold. Three shapes are kept apart, because they fail for
 * different reasons and only one of them is a leak:
 *
 *  - a sign written after a slot (`{percent}%`): must land inside the isolate. Every
 *    value holds today, including a number-format slot and a slot inside a plural
 *    branch, which the fold used to miss (#5057). A new leak fails here.
 *  - a sign written after literal digits (`80%` in the sentence itself): nothing is
 *    interpolated, so there is no slot to fold into and nothing can flip - the sign is
 *    already in the number's run. Those keys are listed in LITERAL_DIGIT_PERCENT_KEYS
 *    as exempt, not as outstanding: a new one fails, and a stale entry fails.
 *  - a sign with neither (a lone `%`): also held by the literal list, since the only
 *    way it can be isolated is to be part of a value the translator never sees.
 */

const ISOLATE_START = new Set(['\u2066', '\u2067', '\u2068'])
const PDI = '\u2069'

/**
 * The sign the Latin catalog writes for a percent. The Arabic values carry it in the sentence beside
 * Arabic digits, so the checks below look for the character the catalog owns rather than typing it.
 */
const PERCENT = en['s60.unit.percent']
/** The folded shape the control at the end renders: a slot followed straight away by the sign. */
const FOLDED_SLOT_PERCENT = en['habits.insights.percent']

/** How many `%` in the rendered line sit outside every isolate. */
function barePercents(rendered: string): number {
  let depth = 0
  let bare = 0
  for (const char of rendered) {
    if (ISOLATE_START.has(char)) depth += 1
    else if (char === PDI) depth = Math.max(0, depth - 1)
    else if (char === PERCENT && depth === 0) bare += 1
  }
  return bare
}

function paramsFor(value: string): Record<string, number> {
  const names = [...value.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)/g)].map((match) => match[1])
  return Object.fromEntries([...new Set(names)].map((name) => [name, 42]))
}

/** Percent lines written with literal digits: exempt, not outstanding. Nothing interpolates, so
 * there is no slot to fold into and no isolate for the sign to leave. Held as a fixed list so a
 * new one is a decision someone makes on purpose, not a slip.
 *
 * The list grew by two with ff6c96a9f. Under Arabic-Indic digits the translator no longer wraps a
 * run of literal digits in an isolate - they are one Arabic run already - so a value that writes
 * `85%` in the Arabic sentence itself now renders that sign bare. Nothing interpolates, so nothing
 * can flip.
 *
 * Where the sign belongs, so this does not get re-litigated from instinct: Arabic & Persian Layout
 * Requirements, W3C Group Draft Note 02 October 2025, "Arabic number in other uses"
 * (https://www.w3.org/TR/alreq/#h_Arabic_number_in_other_uses):
 *
 *   "The percent sign is placed on the left after the number (ie. ٪١٢ not *١٢٪), and without a
 *    space (*٪ ١٢). With European numbers, % [U+0025 PERCENT SIGN] is sometimes used, and can be
 *    placed either on the right or the left of the digits (eg. 12% or %12)."
 *
 * Sign after the number in the logical order, no space, rendered to the digits' left. Measured on a
 * 360 frame, dir=rtl, IBM Plex Sans Arabic, formatPercent(0.41,'ar') = ٤١٪؜:
 *
 *   ٤  x 310.5-323.8    ١  x 323.8-331.0    ٪  x 295.2-310.5
 *
 * contiguous, sign leftmost. The old latn shape put % to the right of 41, i.e. before the number in
 * reading order - the English side the same section allows for European digits, which is why that
 * shape is still what the isolation case tests. */
const LITERAL_DIGIT_PERCENT_KEYS = [
  'a11.weakness.forecast.calloutBody',
  'audio.mixer.loweredForTonal',
  'cls.mock.cepeda',
  'contextVariability.transfer.result',
  'dash.cat.accuracy',
  'debate.studio.protege.blurb',
  'debate.studio.tactic.exception_incorporation.value',
  'iiStudio.projection.adherencePct',
  'iiStudio.projection.daysTo',
  'l7.study.recallBelow',
  'l9.audit.examPct',
  'l9.audit.lessonPct',
  's4.contrasting.param.raw_accuracy',
  's4m.analogy.09',
  's57.informationgaphud.06',
  's57.informationgaphud.12',
  's57.informationgaphud.14',
  's57.informationgaphud.25',
  's57.peerinstructionhud.09',
  's57.peerinstructionhud.10',
  's57.peerinstructionhud.11',
  's57.successiverelearninghud.22',
  's6e.limits.threshold',
  't7.resume.otherDevice',
  'tch.sys.adaptive-new-dose.blurb',
  'tch.sys.adaptive-new-dose.evidence',
].sort()

const t = createTranslator('ar', { ar })
const percentValues = Object.entries(ar).filter(([, value]) => value.includes(PERCENT))

/** Renders one value and says how many of its signs follow a slot and land outside the isolate. */
function leakingSigns(key: string, value: string): number {
  const rendered = t.t(key, paramsFor(value))
  const bare = barePercents(rendered)
  if (bare === 0) return 0
  const total = [...value].filter((char) => char === PERCENT).length
  const afterSlot = [...value.matchAll(/\}\s*%/g)].length
  // Every sign written after literal digits stays bare by construction; only a bare sign
  // beyond that count is the fold failing on a slot.
  return Math.max(0, bare - (total - afterSlot))
}

describe('percent sign isolation in the Arabic catalog', () => {
  it('finds the percent values it is meant to check', () => {
    expect(percentValues.length).toBeGreaterThan(100)
  })

  it('folds the sign into the isolate of the slot in front of it', () => {
    const leaks = percentValues
      .filter(([key, value]) => leakingSigns(key, value) > 0)
      .map(([key]) => key)
      .sort()
    expect(leaks).toEqual([])
  })

  it('holds the percent lines written with literal digits', () => {
    const literal = percentValues
      .filter(
        ([key, value]) =>
          leakingSigns(key, value) === 0 && barePercents(t.t(key, paramsFor(value))) > 0,
      )
      .map(([key]) => key)
      .sort()
    expect(literal).toEqual(LITERAL_DIGIT_PERCENT_KEYS)
  })

  it('would catch a value that leaves the sign outside the isolate', () => {
    // The control: the sign is written apart from its slot, so it is not folded and can
    // cross the digits. If this stops reporting a bare sign, the checks above are blind.
    const control = createTranslator('ar', {
      ar: {
        'bare.space': '{percent} %',
        'bare.leading': '%{percent}',
        folded: FOLDED_SLOT_PERCENT,
      },
    })
    expect(barePercents(control.t('bare.space', { percent: 42 }))).toBe(1)
    expect(barePercents(control.t('bare.leading', { percent: 42 }))).toBe(1)
    expect(barePercents(control.t('folded', { percent: 42 }))).toBe(0)
  })
})
