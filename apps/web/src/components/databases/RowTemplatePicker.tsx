'use client'
import React from 'react'
import type { RowTemplate } from '@learning-hub/core/databases/templates'
import { useAppTranslator } from '@/lib/use-app-translator'
import './databases-lane-catalogs'

/**
 * The new-row template picker (DBS-076, DBS-077 rule 2). It only appears when the
 * choice is genuinely open: several templates and no default. One template, or a
 * default, creates the row without asking.
 */
export function RowTemplatePicker({
  templates,
  locale,
  onPick,
  onBlank,
}: {
  templates: readonly RowTemplate[]
  locale?: string
  onPick: (templateId: string) => void
  onBlank: () => void
}) {
  const { t } = useAppTranslator(locale)
  return (
    <div
      role="dialog"
      aria-label={t('database.row.templatePicker')}
      className="grid min-w-0 gap-1 rounded-xl border border-neutral-200 p-2 dark:border-neutral-700"
    >
      <p className="px-2 py-1 text-xs opacity-70">{t('database.row.templatePickerHint')}</p>
      {templates.map((template) => (
        <button
          key={template.id}
          type="button"
          dir="auto"
          className="flex min-h-11 items-center justify-between gap-2 rounded-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) px-3 py-2 text-start text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
          onClick={() => onPick(template.id)}
        >
          <span className="truncate">{template.name}</span>
          {template.isDefault && (
            <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-[11px] dark:bg-neutral-700">
              {t('database.row.templateDefault')}
            </span>
          )}
        </button>
      ))}
      <button
        type="button"
        className="min-h-11 rounded-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) px-3 py-2 text-start text-sm opacity-80 hover:bg-neutral-100 dark:hover:bg-neutral-800"
        onClick={onBlank}
      >
        {t('database.row.templateBlank')}
      </button>
    </div>
  )
}
