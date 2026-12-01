'use client'
/**
 * A published page at its address (spec 04 PGS-290 to PGS-295). The reader owns the layout, the
 * theme and the report form; this file only supplies the address and the translator.
 */
import { useParams } from 'next/navigation'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PublicReader } from '@/components/public/Reader'
import { useStoredSetting } from '@/lib/settings-store'

export default function PublishedPage() {
  const params = useParams<{ token?: string | string[] }>()
  const locale = useStoredSetting<string>('language.locale')
  const translator = createTranslator(locale)
  const raw = params?.token
  const token = Array.isArray(raw) ? (raw[0] ?? '') : (raw ?? '')
  return (
    <PublicReader
      token={token}
      t={(key, values) => translator.t(key, values)}
      locale={locale ?? 'en'}
    />
  )
}
