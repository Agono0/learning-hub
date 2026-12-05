'use client'

/** Design editor route (spec 07 MKT-010): author, check, save and publish a design system. */
import React from 'react'
import Link from 'next/link'
import { PaintBucket } from 'lucide-react'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, PageHeader } from '@/ui'
import { DesignEditor } from '@/components/marketplace/DesignEditor'
import { useAppTranslator } from '@/lib/use-app-translator'
import './design-lane-catalogs'

export default function DesignPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  return (
    <div dir={dir} className="space-y-5">
      <PageHeader
        icon={<PaintBucket size={24} aria-hidden />}
        title={t('design.title')}
        subtitle={t('design.subtitle')}
        actions={
          <Link href="/marketplace">
            <Button variant="secondary">{t('design.openMarketplace')}</Button>
          </Link>
        }
      />
      <DesignEditor t={t} />
    </div>
  )
}
