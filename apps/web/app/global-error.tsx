'use client'

/**
 * Root error boundary — replaces the whole document when even the root layout
 * throws, so it must render its own <html>/<body> and re-import the global
 * stylesheet (the root layout's <html className="dark"> is gone at this point).
 */
import { useEffect, useState } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { reportCrash } from '@/lib/telemetry'
import { crashCopy } from '@learning-hub/core/crash-client'
import { readStoredSetting } from '@/lib/settings-store'
import { resolveDocumentLocale } from '@/lib/locale-init'
import './globals.css'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  /**
   * The interface language lives in localStorage, which the server never sees, and the pre-paint
   * script that normally sets `<html lang>` and `dir` lives in the root layout's head: this
   * boundary replaces that document, so it has to state both itself, from the same stored value the
   * rest of the app reads. First paint is the default and swaps after mount, which is the app's
   * convention everywhere else.
   */
  const [doc, setDoc] = useState<{ lang: string; dir: 'ltr' | 'rtl' }>({ lang: 'en', dir: 'ltr' })
  const copy = crashCopy(doc.lang)

  useEffect(() => {
    const resolved = resolveDocumentLocale(
      readStoredSetting<string>('language.locale'),
      readStoredSetting<string>('language.direction-override'),
    )
    setDoc({ lang: resolved.lang, dir: resolved.dir })
  }, [])

  useEffect(() => {
    // The shell that carries the crash prompt is what just failed, so nothing here can ask. The
    // report still goes through the same seam: `automatic` posts it, `off` drops it, and `review`
    // parks it for the session. Without this line this screen leaves no trace at all.
    void reportCrash(error, { component: 'app/global-error' }, { ask: true })
  }, [error])

  return (
    <html lang={doc.lang} dir={doc.dir} className="dark">
      <body className="bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100">
        <div className="flex min-h-screen items-center justify-center p-6">
          {/* Last-resort boundary stays dependency-light (no framer-motion): the
              entrance is the CSS-gated whitelisted utility from globals.css. */}
          <div className="panel celebrate animate-fade-in-up max-w-md space-y-4 py-10 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-status-warning-text" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{copy.boundaryTitle}</h1>
              <p className="mt-1 text-sm text-tertiary">{copy.boundaryBodyShort}</p>
              {error.digest && (
                <p className="mt-1 text-xs text-neutral-600">
                  {copy.digestLabel}: <bdi>{error.digest}</bdi>
                </p>
              )}
            </div>
            <button className="btn mx-auto" onClick={reset}>
              <RotateCcw className="h-4 w-4" /> {copy.retry}
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
