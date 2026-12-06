import { notFound } from 'next/navigation'

/**
 * Test fixtures are unavailable in production; no environment override can publish them.
 *
 * The fixture is loaded inside the development branch so that production builds drop the import
 * and everything it pulls in, not just the render.
 */
export default async function AccessibilityControlsPage() {
  if (process.env.NODE_ENV === 'development') {
    const { ControlAccessibilityFixture } = await import(
      '@/components/accessibility/ControlAccessibilityFixture'
    )
    return <ControlAccessibilityFixture />
  }
  notFound()
}
