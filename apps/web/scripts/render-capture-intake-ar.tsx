/**
 * The Arabic render of the intake hub: the real components, the real Arabic strings.
 *
 * The app renders its default locale on the server and swaps to the stored one after mount, and
 * this harness runs no effects, so the locale is set where the app reads it from: the registry
 * default. Nothing else about the components changes, so what this shows is the layout an Arabic
 * reader gets, with `<html lang="ar" dir="rtl">` as the app's layout sets it.
 *
 *   npx tsx scripts/render-capture-intake-ar.tsx /tmp/capture-ar.html
 */
import './_react-global'
import { writeFileSync } from 'node:fs'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { IntakeHub } from '@/components/capture/intake/IntakeHub'

const out = process.argv[2] ?? '/tmp/capture-ar.html'

const locale = SETTINGS_REGISTRY.get('language.locale')
if (locale !== undefined) {
  SETTINGS_REGISTRY.set('language.locale', { ...locale, default: 'ar' } as typeof locale)
}

const body = renderToStaticMarkup(
  h('main', { className: 'mx-auto max-w-4xl space-y-8 p-8' }, h(IntakeHub, {})),
)

const markup = `<!doctype html>
<html lang="ar" dir="rtl" class="dark">
<head><meta charset="utf-8"><title>/ingest — الوارد</title>
<style>__CSS__</style></head>
<body class="bg-(--hub-bg) text-(--hub-text)">${body}</body>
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
