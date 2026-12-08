/** RV-courses: mount `/courses` with the catalog read answering a non-JSON 5xx.
 *
 * The state this exists for (#3317): the page used to print the transport's `error.message` in a
 * Callout, and the transport builds that message from the response body - so a 5xx whose body is an
 * HTML error page put a fragment of that page on the screen. The shell answers the catalog read with
 * exactly that shape, which is the only way to see the difference between the old banner and the
 * classified one.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { ToastProvider } from '@/ui/Toast'
import CoursesPage from '../app/courses/page'
import { applyHarnessLocale } from './harness-locale'

applyHarnessLocale()

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/courses')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <ToastProvider>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        <CoursesPage />
      </div>
    </ToastProvider>
  </LayoutTree>,
)
