'use client'

/**
 * The expiry choice of a vault item (ENC-075): never, in a day, a week or a month, or after the
 * item has been opened and closed once. When a choice other than never is on, the three lines the
 * rule says the person must read are shown beside it, so nobody sets an expiry believing it also
 * removes a copy or an earlier export.
 */
import { expiryDialogLines, type Expiry } from '@learning-hub/core/vault-items/lifecycle'
import { SelectField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--vault-items'

const DAY_MS = 24 * 60 * 60 * 1000

type Choice = 'never' | 'd1' | 'd7' | 'd30' | 'afterOpen'

const CHOICES: readonly Choice[] = ['never', 'd1', 'd7', 'd30', 'afterOpen']

/**
 * The choices whose label carries a day count. The sentence around it is fixed words in both
 * languages; only the number goes through the translator, so it follows the reader's numerals.
 */
const DAYS: Partial<Record<Choice, number>> = { d7: 7, d30: 30 }

/** The choice a stored expiry reads as. A timed expiry that was set by another path reads as the closest day count. */
export function choiceOf(expiry: Expiry | null | undefined, nowMs: number): Choice {
  if (!expiry) return 'never'
  if (expiry.kind === 'after-first-open') return 'afterOpen'
  const days = (expiry.at - nowMs) / DAY_MS
  return days <= 1.5 ? 'd1' : days <= 10 ? 'd7' : 'd30'
}

/** The expiry a choice means, from now. The controller refuses a past one. */
export function expiryOf(choice: Choice, nowMs: number): Expiry | null {
  switch (choice) {
    case 'never':
      return null
    case 'afterOpen':
      return { kind: 'after-first-open' }
    case 'd1':
      return { kind: 'at', at: nowMs + DAY_MS }
    case 'd7':
      return { kind: 'at', at: nowMs + 7 * DAY_MS }
    case 'd30':
      return { kind: 'at', at: nowMs + 30 * DAY_MS }
  }
}

export function VaultExpiryField({
  value,
  onChange,
}: {
  value: Expiry | null
  /** A timed choice is stored as the moment it was chosen plus the span, never recomputed on save. */
  onChange: (expiry: Expiry | null) => void
}) {
  const { t } = useAppTranslator()
  const choice = choiceOf(value, Date.now())
  return (
    <div className="space-y-2" data-testid="pv-expiry">
      <SelectField
        label={t('vaultitems.expiry.label')}
        value={choice}
        onChange={(e) => onChange(expiryOf(e.target.value as Choice, Date.now()))}
      >
        {CHOICES.map((c) => (
          <option key={c} value={c}>
            {t(
              `vaultitems.expiry.${c === 'afterOpen' ? 'afterOpen' : c}`,
              DAYS[c] === undefined ? undefined : { days: DAYS[c] },
            )}
          </option>
        ))}
      </SelectField>
      {value !== null && (
        <ul className="list-disc space-y-1 ps-5 text-xs text-tertiary">
          {expiryDialogLines().map((line) => (
            <li key={line}>{t(`vaultitems.expiry.${line}`)}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
