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
 *  - a sign written after a slot (`{percent}%`): must land inside the isolate. The
 *    values that still do not are listed in KNOWN_FOLD_GAPS with the reason, so a new
 *    leak fails here and a fix has to shrink that list.
 *  - a sign written after literal digits (`80%` in the sentence itself): nothing is
 *    interpolated, so there is no slot to fold into. Those keys are listed in
 *    LITERAL_DIGIT_PERCENT_KEYS; a new one fails, and a stale entry fails.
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

/**
 * Values where the sign follows a slot and still lands outside the isolate. Each one is
 * a real leak in the fold, not a literal digit: the slot is a number-format block or sits
 * inside a plural branch, and the fold reaches neither.
 */
const KNOWN_FOLD_GAPS: Record<string, string> = {
  'cls.mock.radar.skill':
    'the slot is a number-format block ({pct, number, 0}) and the fold only reaches a plain slot',
  'l9.outline.progress.summary':
    'the slot sits inside a plural block and the fold does not reach into a branch',
}

/** Percent lines written with literal digits: no slot to fold, so they are held as they are. */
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
    expect(leaks).toEqual(Object.keys(KNOWN_FOLD_GAPS).sort())
  })

  it('holds the percent lines written with literal digits', () => {
    const literal = percentValues
      .filter(([key, value]) => leakingSigns(key, value) === 0 && barePercents(t.t(key, paramsFor(value))) > 0)
      .map(([key]) => key)
      .sort()
    expect(literal).toEqual(LITERAL_DIGIT_PERCENT_KEYS)
  })

  it('would catch a value that leaves the sign outside the isolate', () => {
    // The control: the sign is written apart from its slot, so it is not folded and can
    // cross the digits. If this stops reporting a bare sign, the checks above are blind.
    const control = createTranslator('ar', {
      ar: { 'bare.space': '{percent} %', 'bare.leading': '%{percent}', folded: FOLDED_SLOT_PERCENT },
    })
    expect(barePercents(control.t('bare.space', { percent: 42 }))).toBe(1)
    expect(barePercents(control.t('bare.leading', { percent: 42 }))).toBe(1)
    expect(barePercents(control.t('folded', { percent: 42 }))).toBe(0)
  })
})
