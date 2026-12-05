import { notFound } from 'next/navigation'
import { ControlAccessibilityFixture } from '@/components/accessibility/ControlAccessibilityFixture'

/** Test fixtures are unavailable in production; the route 404s unless the build runs with NODE_ENV=development. */
export default function AccessibilityControlsPage() {
  if (process.env.NODE_ENV !== 'development') notFound()
  return <ControlAccessibilityFixture />
}
