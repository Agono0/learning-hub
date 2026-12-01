/**
 * /s/:publicId/:slug — a published site page (spec 14.4). The page itself is a client component;
 * this thin server file exists because the native static export needs `generateStaticParams`
 * for every dynamic segment. One placeholder param is exported so the export builds; on the web
 * target `dynamicParams` stays on, so every real public id still renders at request time.
 */
import React from 'react'
import { PublicSitePage } from '@/components/sites/PublicSitePage'

export function generateStaticParams() {
  return [{ publicId: 'site', path: [] as string[] }]
}

export default function Page() {
  return <PublicSitePage />
}
