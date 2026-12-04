'use client'

/**
 * /share/bulk: share several pages at once (section 6 slice U). One screen, one selection, one
 * request. The single-page link row stays in each page's own share dialog.
 */
import { PageHeader } from '@/ui'
import { BulkSharePanel } from '@/components/share/BulkSharePanel'
import { useAppTranslator } from '@/lib/use-app-translator'

export default function ShareBulkPage() {
  const { t } = useAppTranslator()
  return (
    <div className="space-y-4">
      <PageHeader title={t('bulkShare.title')} subtitle={t('bulkShare.subtitle')} />
      <BulkSharePanel />
    </div>
  )
}
