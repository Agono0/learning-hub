'use client'

/**
 * CAP-27 on the inbox row (spec 17.11, CPA-005): a clip made in a private window carries a mark the
 * person sees. The badge is text and an icon, never colour alone, and it says the item stays on this
 * device. An item from a normal window shows nothing.
 */
import { EyeOff } from 'lucide-react'
import { markPrivate } from '@learning-hub/core/capture/access/private-context'
import { Badge } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'

export function PrivateBadge({ privateContext }: { privateContext: boolean | undefined }) {
  const { t } = useAppTranslator()
  const template = markPrivate({ incognito: privateContext === true }).badgeTemplate
  if (template === null) return null
  return (
    <Badge tone="neutral" icon={<EyeOff className="h-3.5 w-3.5" />}>
      {t(template)}
    </Badge>
  )
}
