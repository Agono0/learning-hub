/**
 * Renders the capture surfaces to a static HTML file, so the page can be looked at on a box where
 * the dev server does not come up.
 *
 * What it renders is the real components with the app's own compiled stylesheet. What it does not
 * prove: the page's own wiring (which query feeds which prop), and nothing here runs an effect, so
 * no request is made and no data is loaded - the panels are shown in their empty state.
 *
 *   npx tsx scripts/render-capture-intake.tsx /tmp/capture.html
 *   google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
 *     --screenshot=/downloads/capture-intake.png --window-size=1440,1600 file:///tmp/capture.html
 */
import './_react-global'
import { writeFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { IntakeHub } from '@/components/capture/intake/IntakeHub'
import { QuickCapturePanel } from '@/components/capture/QuickCapturePanel'
import { InboxFilterBar } from '@/components/capture/inbox/InboxFilterBar'
import { UndoBar } from '@/components/capture/inbox/UndoBar'

const out = process.argv[2] ?? '/tmp/capture.html'

function section(title: string, child: () => unknown): string {
  try {
    return renderToStaticMarkup(
      h(
        'section',
        { className: 'space-y-3' },
        h('h2', { className: 'text-lg font-bold' }, title),
        child() as never,
      ),
    )
  } catch (error) {
    return `<section><h2>${title}</h2><p>render failed: ${String(error)}</p></section>`
  }
}

const only = process.env.ONLY ?? 'both'
const parts = [
  only === 'inbox' ? null : section('/ingest — intake hub', () => h(IntakeHub, {})),
  only === 'ingest'
    ? null
    : [
        section('/inbox — quick capture box', () =>
          h(QuickCapturePanel, { entry: 'app', onSaved: () => {} }),
        ),
        section('/inbox — filter bar', () => h(InboxFilterBar, { onParsed: () => {} })),
        section('/inbox — undo bar, after the toast window', () =>
          h(UndoBar, {
            action: { kind: 'delete', itemId: '1', at: Date.now() - 60_000 },
            onUndo: () => {},
            onOpenTrash: () => {},
          }),
        ),
      ].join('\n'),
].filter((part) => part !== null)
const body = parts.join('\n')

const markup = `<!doctype html>
<html lang="en" class="dark">
<head><meta charset="utf-8"><title>/ingest and /inbox — capture surfaces</title>
<style>__CSS__</style></head>
<body class="bg-(--hub-bg) text-(--hub-text)"><main class="mx-auto max-w-4xl space-y-8 p-8">${body}</main></body>
</html>
`

async function css(): Promise<string> {
  try {
    const postcss = (await import('postcss')).default
    const tailwind = (await import('@tailwindcss/postcss')).default
    const { readFileSync } = await import('node:fs')
    const source = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
    const result = await postcss([tailwind()]).process(source, {
      from: new URL('../app/globals.css', import.meta.url).pathname,
    })
    return result.css
  } catch (error) {
    console.warn('[render] stylesheet not compiled, writing unstyled markup:', String(error))
    return ''
  }
}

css().then((sheet) => {
  writeFileSync(out, markup.replace('__CSS__', sheet))
  console.log(`[render] wrote ${out} (${sheet.length} bytes of css)`)
})
