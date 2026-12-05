'use client'

/**
 * /reading/pen: pen settings (spec 18/32 PEN-001). Opens the sheet that sets the pressure curve,
 * tilt, hand, smoothing, hover and finger width for this device, with a pad to test them.
 */
import { PageHeader } from '@/ui/PageHeader'
import { PenSettings } from '@/components/reading/PenSettings'
import { ReadingSubNav } from '@/components/reading/ReadingSubNav'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

export default function ReadingPenPage() {
  const { t } = useReadingTranslator()
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <ReadingSubNav current="/reading/pen" />
      <PageHeader title={t('pen.title')} subtitle={t('pen.description')} />
      <PenSettings />
    </div>
  )
}
