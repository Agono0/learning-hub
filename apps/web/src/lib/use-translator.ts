'use client'

import { useEffect, useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core'

/** The locale the app is rendering in, read once on the client so the reader speaks the interface's language. */
export function useTranslator() {
  const [locale, setLocale] = useState('en')
  useEffect(() => {
    const lang = document.documentElement.lang
    if (lang) setLocale(lang)
  }, [])
  return useMemo(() => createTranslator(locale).t, [locale])
}
