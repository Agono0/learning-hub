/** Plain-language reading of an interference audit. */
import type { InfAudit } from './audit'
import { FIXED_COPY } from './copy'

export interface InfReport {
  headline: string
  advice: string[]
  caveats: string[]
}

export function summarizeInterference(a: InfAudit): InfReport {
  const caveats: string[] = [
    FIXED_COPY['interference.copy.caveat.text'],
    FIXED_COPY['interference.copy.caveat.observational'],
    FIXED_COPY['interference.copy.caveat.spelling'],
  ]
  if (a.truncated) caveats.push(FIXED_COPY['interference.copy.caveat.truncated'])
  if (a.skippedWords > 0)
    caveats.push(
      `${a.skippedWords} very common word(s) were too frequent to link cards. Cards that differ only in a templated slot are linked by their shared opening words or identical answer instead.`,
    )
  if (a.skippedGroups > 0)
    caveats.push(
      `${a.skippedGroups} group(s) of cards sharing the same opening words or the same answer were too large to compare pair by pair. Narrow the audit to one deck to check them.`,
    )
  if (a.unlinkedCards > 0 && a.unlinkedCards >= a.scanned * 0.5)
    caveats.push(
      `${a.unlinkedCards} of ${a.scanned} cards shared no usable words or answer with any other card, so they could not be compared.`,
    )
  const risky = a.pairs.filter((p) => p.kind !== 'near-duplicate')
  const high = risky.filter((p) => p.band === 'high')
  const proven = risky.filter((p) => p.evidence.verdict === 'interfering')
  const dupes = a.byKind['near-duplicate']
  const advice: string[] = []
  if (a.scanned < 2 || a.pairs.length === 0) {
    return {
      headline:
        a.scanned < 2
          ? FIXED_COPY['interference.copy.headline.tooFew']
          : `No lookalike cards found among ${a.scanned} cards${a.unlinkedCards >= a.scanned * 0.5 ? ` (${a.unlinkedCards} could not be compared, see notes)` : ''}.`,
      advice: a.dismissed > 0 ? [`${a.dismissed} pair(s) were dismissed and are hidden.`] : [],
      caveats,
    }
  }
  if (proven.length > 0)
    advice.push(
      `${proven.length} pair(s) show more failures right after the lookalike was reviewed. Start with those.`,
    )
  if (high.length > 0)
    advice.push(`${high.length} pair(s) are high severity. Fix the cues or run the drill.`)
  if (dupes > 0) advice.push(`${dupes} near-duplicate pair(s): merge or delete one card of each.`)
  advice.push(FIXED_COPY['interference.copy.advice.reviewOrder'])
  return {
    headline: `${risky.length} lookalike pair(s) across ${a.cardsAffected} cards${proven.length ? `, ${proven.length} with review evidence` : ''}.`,
    advice,
    caveats,
  }
}
