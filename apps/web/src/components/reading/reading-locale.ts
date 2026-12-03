'use client'

/**
 * The translator every reading panel shares.
 *
 * The app renders in the interface's language, so the panels read `document.documentElement.lang`
 * once on the client and hand the catalog the same locale the page is drawn in. Reading it on the
 * client (instead of at import time) is what keeps the server render and the hydrated one identical.
 */
import { useEffect, useMemo, useState } from 'react'
import { createTranslator, type Translator } from '@learning-hub/core'

export function useReadingTranslator(): Translator {
  const [locale, setLocale] = useState('en')
  useEffect(() => {
    const lang = document.documentElement.lang
    if (lang) setLocale(lang)
  }, [])
  return useMemo(() => createTranslator(locale), [locale])
}
