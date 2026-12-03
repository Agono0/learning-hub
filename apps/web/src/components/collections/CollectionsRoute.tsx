'use client'
import React, { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { CollectionDetail } from './CollectionDetail'
import { CollectionsIndex } from './CollectionsIndex'

/**
 * `/collections` is the index; `/collections?id=<id>` is one collection. The id rides the query
 * string, not a path segment, because the native bundle is a static export and a dynamic path
 * segment would need every id at build time.
 */
function Inner() {
  const id = useSearchParams().get('id')
  return id ? <CollectionDetail id={id} /> : <CollectionsIndex />
}

export function CollectionsRoute() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  )
}
