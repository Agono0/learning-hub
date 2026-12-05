'use client'

/**
 * Settings > Editor (spec 02.05 BLK-110): one section for every editing preference. The rows come
 * from `core/blocks/editor-prefs-rows`, so this screen draws what the editor reads and nothing else.
 */
import { useState } from 'react'
import { EDITOR_PREF_ROWS } from '@learning-hub/core/blocks/editor-prefs-rows'
import { SectionHeader } from '@/components/ui/section-header'
import { SelectField, Toggle } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useEditorPrefs, writeUserEditorPrefs } from '@/lib/editor-prefs-store'

export function EditorPrefsSection() {
  const { t } = useAppTranslator()
  const { user } = useEditorPrefs()
  const [failed, setFailed] = useState(false)
  const choices = EDITOR_PREF_ROWS.filter((row) => row.kind === 'choice')
  const switches = EDITOR_PREF_ROWS.filter((row) => row.kind === 'switch')
  return (
    <section aria-labelledby="editor-prefs-title" className="space-y-4">
      <SectionHeader title={t('editor.prefs.title')} />
      <p id="editor-prefs-title" className="text-sm text-secondary">
        {t('editor.prefs.intro')}
      </p>
      {failed ? (
        <p role="alert" className="text-sm">
          {t('editor.prefs.saveFailed')}
        </p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        {choices.map((row) =>
          row.kind === 'choice' ? (
            <SelectField
              key={row.id}
              label={t(row.labelKey)}
              hint={row.perPage ? `${t(row.hintKey)} ${t('editor.prefs.perPage')}` : t(row.hintKey)}
              value={row.read(user)}
              onChange={(event) =>
                setFailed(!writeUserEditorPrefs(row.write(user, event.target.value)))
              }
            >
              {row.options.map((option) => (
                <option key={option} value={option}>
                  {t(row.optionKey(option))}
                </option>
              ))}
            </SelectField>
          ) : null,
        )}
      </div>
      <h3 className="text-sm font-medium">{t('editor.prefs.autoformat.group')}</h3>
      <div className="space-y-2">
        {switches.map((row) =>
          row.kind === 'switch' ? (
            <Toggle
              key={row.id}
              checked={row.read(user)}
              label={t(row.labelKey)}
              description={t(row.hintKey)}
              onChange={(on) => setFailed(!writeUserEditorPrefs(row.write(user, on)))}
            />
          ) : null,
        )}
      </div>
    </section>
  )
}
