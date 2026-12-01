/**
 * /share/:token — the page a share link opens (spec 11 PRM-100). Public: the token in the
 * address is the whole credential, and the visitor never sees the workspace it lives in.
 *
 * The page itself is a client component; this thin server file exists because the native static
 * export needs `generateStaticParams` for every dynamic segment. One placeholder param is
 * exported so the export builds; on the web target `dynamicParams` stays on, so every real token
 * still renders at request time.
 */
import React from 'react'
import { ShareReader } from '@/components/pages/ShareReader'

export function generateStaticParams() {
  return [{ token: 'link' }]
}

export default function Page() {
  return <ShareReader />
}
