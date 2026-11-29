import { notFound } from 'next/navigation'
import { OverlayAccessibilityFixture } from '@/components/accessibility/OverlayAccessibilityFixture'
/** Development-only fixtures are never published as a production route. */
export default function AccessibilityOverlaysPage() {
  if (process.env.NODE_ENV !== 'development') notFound()
  return <OverlayAccessibilityFixture />
}
