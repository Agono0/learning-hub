import { notFound } from 'next/navigation'
import { ControlAccessibilityFixture } from '@/components/accessibility/ControlAccessibilityFixture'

/** Test fixtures are unavailable in production; no environment override can publish them. */
export default function AccessibilityControlsPage() {
  if (process.env.NODE_ENV !== 'development') notFound()
  return <ControlAccessibilityFixture />
}
