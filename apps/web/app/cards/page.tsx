'use client'
import { CardBrowser } from '@/components/cards/CardBrowser'

/**
 * The card browser (spec 10.17). The screen lives in the component so a second surface can mount it
 * without duplicating the bulk rules; this page only names the route.
 */
export default function CardsPage() {
  return <CardBrowser />
}
