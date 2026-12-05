import { build } from 'esbuild'
const web = new URL('../../../src', import.meta.url).pathname,
  core = new URL('../../../../../packages/core/src', import.meta.url).pathname
await build({
  entryPoints: ['entry.tsx'],
  bundle: true,
  outfile: 'bundle.js',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  alias: {
    'next/link': './stubs/link.tsx',
    'next/navigation': './stubs/nav.ts',
    '@/ui': './stubs/ui.tsx',
    '@/lib/settings-store': './stubs/settings.ts',
    '@/lib/route-titles': web + '/lib/route-titles.ts',
    '@/lib/nav-store': web + '/lib/nav-store.ts',
    '@/components': web + '/components',
    '@learning-hub/core/nav/index': core + '/nav/index.ts',
    '@learning-hub/core/i18n/index': core + '/i18n/index.ts',
  },
  nodePaths: [process.env.HOME + '/dev/node_modules'],
  logLevel: 'error',
})
