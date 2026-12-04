/**
 * /share/plan/:token — the page a plan share link opens (spec 19.14, PLN-230 to PLN-235).
 *
 * Public: the token in the address is the whole credential, and a signed-out reader sees the same
 * payload a signed-in one does for a link share. The thin server file exists because the native
 * static export needs `generateStaticParams` for every dynamic segment; on the web target
 * `dynamicParams` stays on, so every real token renders at request time.
 */
import React from 'react'
import { SharedPlanPage } from '@/components/share/SharedPlanPage'

export function generateStaticParams() {
  return [{ token: 'link' }]
}

export default function Page() {
  return <SharedPlanPage />
}
