/**
 * Sample learner profiles (VTB-220 rule 4). Fixed fixtures so a creator can check
 * bindings with realistic numbers. Never the creator's real study data.
 */
import type { SourceResult } from './data-sources'

export type SampleProfileId = 'empty' | 'new' | 'heavy'

export const SAMPLE_PROFILES: readonly { id: SampleProfileId; labelKey: string }[] = [
  { id: 'empty', labelKey: 'template.sample.empty' },
  { id: 'new', labelKey: 'template.sample.new' },
  { id: 'heavy', labelKey: 'template.sample.heavy' },
]

const FIXTURES: Record<Exclude<SampleProfileId, 'empty'>, Record<string, SourceResult>> = {
  new: {
    'reviews.dueToday': { status: 'ok', value: 10 },
    'streak.current': { status: 'ok', value: 3 },
    'study.minutesToday': { status: 'ok', value: 25 },
    'deck.accuracy': { status: 'ok', value: 0.72 },
    'exam.date': { status: 'ok', value: '2026-06-01' },
  },
  heavy: {
    'reviews.dueToday': { status: 'ok', value: 500 },
    'streak.current': { status: 'ok', value: 120 },
    'study.minutesToday': { status: 'ok', value: 180 },
    'deck.accuracy': { status: 'ok', value: 0.86 },
    'exam.date': { status: 'ok', value: '2026-04-15' },
  },
}

/**
 * A data-source reader for one profile. The empty profile answers `empty` for every
 * source, so a creator sees the widget's empty state rather than a zero.
 */
export function sampleSource(
  profile: SampleProfileId,
): (id: string, args: Record<string, string | number | boolean>) => SourceResult {
  if (profile === 'empty') return () => ({ status: 'empty' })
  const table = FIXTURES[profile]
  return (id) => table[id] ?? { status: 'error' }
}
