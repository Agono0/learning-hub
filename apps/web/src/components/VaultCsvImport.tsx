'use client'

/**
 * Import from a password manager's CSV export (ENC-074), in the vault settings.
 *
 * The file is read on this device and never uploaded. The person sees the columns it was matched
 * to (and can change any), then the review: how many items will be imported and which rows are
 * skipped, by line number and field name, never by value. Nothing is written until they confirm.
 * Each planned row is sealed through the same `save` the editor uses, so it meets the same rules,
 * and a login becomes a note whose lines are username, password and website, since the vault
 * stores one sealed text body per item. The notice that the source file still exists is shown
 * after the import, and the parsed rows are dropped from memory as soon as it ends.
 */
import { useState } from 'react'
import { csvImport } from '@learning-hub/core/vault-items'
import type {
  ColumnMapping,
  ImportPlan,
  PlannedItem,
  TargetField,
} from '@learning-hub/core/vault-items/csv-import'
const { SOURCE_FILE_NOTICE, TARGET_FIELDS, parseCsv, planImport, proposeMapping } = csvImport
import type { PrivateVaultController } from '@/lib/private-vault-controller'
import { Button, SelectField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--vault-items'

/** Body lines of one imported row. The password is a line of its own, as the editor stores it. */
export function bodyOf(
  item: PlannedItem,
  label: (f: 'username' | 'password' | 'url') => string,
): string {
  const f = item.fields
  const lines: string[] = []
  for (const k of ['username', 'password', 'url'] as const) {
    if (f[k]) lines.push(`${label(k)}: ${f[k]}`)
  }
  if (f.notes) lines.push('', f.notes)
  return lines.join('\n')
}

export function VaultCsvImport({
  ctl,
  onImported,
}: {
  ctl: PrivateVaultController
  onImported: () => void
}) {
  const { t } = useAppTranslator()
  const [rows, setRows] = useState<string[][] | null>(null)
  const [mapping, setMapping] = useState<ColumnMapping>({})
  const [result, setResult] = useState<{ done: number; stopped: boolean } | null>(null)
  const [error, setError] = useState<'empty' | 'unreadable' | null>(null)
  const [busy, setBusy] = useState(false)

  const plan: ImportPlan | null = rows ? planImport(rows, mapping) : null

  async function choose(file: File | undefined) {
    setResult(null)
    setError(null)
    setRows(null)
    if (!file) return
    try {
      const parsed = parseCsv(await file.text())
      if (parsed.length < 2) return setError('empty')
      setRows(parsed)
      setMapping(proposeMapping(parsed[0]))
    } catch {
      setError('unreadable')
    }
  }

  async function runImport() {
    if (!plan || busy) return
    setBusy(true)
    let done = 0
    let stopped = false
    for (const item of plan.items) {
      const out = await ctl.save({
        title: item.fields.title ?? '',
        body: bodyOf(item, (k) => t(`vaultitems.csv.noteField.${k}`)),
      })
      if (!out.ok) {
        stopped = true
        break
      }
      done += 1
    }
    setRows(null)
    setMapping({})
    setResult({ done, stopped })
    setBusy(false)
    if (done > 0) onImported()
  }

  return (
    <section className="space-y-2" aria-labelledby="pv-csv-h" data-testid="pv-csv-import">
      <h4 id="pv-csv-h" className="text-sm font-semibold text-strong">
        {t('vaultitems.csv.heading')}
      </h4>
      <p className="text-sm text-tertiary">{t('vaultitems.csv.hint')}</p>
      <label className="btn btn-secondary inline-flex cursor-pointer">
        {t('vaultitems.csv.choose')}
        <input
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={(e) => {
            void choose(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
      {error && (
        <p className="text-sm text-[var(--danger-text)]" role="alert">
          {t(error === 'empty' ? 'vaultitems.csv.empty' : 'vaultitems.csv.unreadable')}
        </p>
      )}
      {rows && plan && (
        <div className="space-y-2">
          {rows[0].map((name, col) => (
            <SelectField
              key={col}
              label={t('vaultitems.csv.column', { n: col + 1, name })}
              value={mapping[col] ?? ''}
              onChange={(e) =>
                setMapping({ ...mapping, [col]: (e.target.value || null) as TargetField | null })
              }
            >
              <option value="">{t('vaultitems.csv.ignore')}</option>
              {TARGET_FIELDS.map((f) => (
                <option key={f} value={f}>
                  {t(`vaultitems.csv.field.${f}`)}
                </option>
              ))}
            </SelectField>
          ))}
          <p className="text-sm" aria-live="polite">
            {t('vaultitems.csv.review', { import: plan.importCount, skip: plan.skipCount })}
          </p>
          {plan.skipped.length > 0 && (
            <ul className="list-disc space-y-1 ps-5 text-xs text-tertiary">
              {plan.skipped.map((s) => (
                <li key={s.line}>
                  {s.reason === 'missing_title'
                    ? t('vaultitems.csv.skipMissingTitle', { line: s.line })
                    : t('vaultitems.csv.skipInvalid', {
                        line: s.line,
                        fields: (s.fields ?? []).join(', '),
                      })}
                </li>
              ))}
            </ul>
          )}
          <Button disabled={busy || plan.importCount === 0} onClick={() => void runImport()}>
            {t('vaultitems.csv.confirm', { n: plan.importCount })}
          </Button>
        </div>
      )}
      {result && (
        <div aria-live="polite" className="space-y-1 text-sm">
          <p>
            {t(result.stopped ? 'vaultitems.csv.stopped' : 'vaultitems.csv.done', {
              n: result.done,
            })}
          </p>
          {SOURCE_FILE_NOTICE && <p className="text-tertiary">{t('vaultitems.csv.sourceFile')}</p>}
        </div>
      )}
    </section>
  )
}
