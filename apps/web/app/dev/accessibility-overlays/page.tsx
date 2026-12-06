import { notFound } from 'next/navigation'

/**
 * Development-only fixtures are never published as a production route.
 *
 * The fixture is loaded inside the development branch so that production builds drop the import
 * and everything it pulls in, not just the render.
 */
export default async function AccessibilityOverlaysPage() {
  if (process.env.NODE_ENV === 'development') {
    const { OverlayAccessibilityFixture } = await import(
      '@/components/accessibility/OverlayAccessibilityFixture'
    )
    return <OverlayAccessibilityFixture />
  }
  notFound()
}
