/**
 * The add-property type choices in an Arabic (right to left) and an English page, for
 * scripts/browser-render.mjs. This renders PropertyTypeOptions itself, with the real translators,
 * inside a `<select size>` so every option is visible in the screenshot (a closed native select
 * hides its options). It is not the whole DatabaseWorkspace form.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PropertyTypeOptions } from '../../../src/components/databases/PropertyTypeOptions'

function Picker({ locale, dir }: { locale: string; dir: 'rtl' | 'ltr' }) {
  const { t } = createTranslator(locale)
  return (
    <label dir={dir} id={`picker-${locale}`} style={{ display: 'grid', gap: 4, width: 260 }}>
      {t('database.workspace.propertyType')}
      <select size={16} style={{ fontSize: 15, padding: 4 }}>
        <PropertyTypeOptions t={t} />
      </select>
    </label>
  )
}

createRoot(document.getElementById('root')!).render(
  <div style={{ display: 'flex', gap: 32, padding: 16, fontFamily: 'system-ui' }}>
    <Picker locale="ar" dir="rtl" />
    <Picker locale="en" dir="ltr" />
  </div>,
)
