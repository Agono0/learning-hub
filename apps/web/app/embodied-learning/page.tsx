'use client'

/**
 * Embodied Learning & Gesture Studio page. Data flows through @/lib/transport
 * (HTTP on the web, the in-webview hub worker in the native apps).
 */
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { EmbodiedLearningStudio } from '@/components/EmbodiedLearningStudio'

export default function EmbodiedLearningPage() {
  const { t } = useAppTranslator()
  return (
    <div className="space-y-4">
      <PageHeader
        title={t('s4.page.embodied-learning.title')}
        subtitle={t('s4.page.embodied-learning.subtitle')}
      />
      <EmbodiedLearningStudio />
    </div>
  )
}
