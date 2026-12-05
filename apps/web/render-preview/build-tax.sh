#!/bin/bash
set -e
cd "$(dirname "$0")/.."
node render-preview/build-css.mjs >/dev/null
npx esbuild render-preview/tax-entry.tsx --bundle --outfile=render-preview/tax-bundle.js \
  --tsconfig=render-preview/tsconfig.json --jsx=automatic --format=iife \
  --define:process.env.NODE_ENV='"development"' \
  --banner:js='var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;' \
  --alias:next/link=./render-preview/stub-link.tsx \
  --alias:@/lib/transport=./render-preview/stub-transport.ts \
  --external:node:* --external:fs --external:path --external:url --external:better-sqlite3 \
  --loader:.svg=dataurl
echo BUNDLED
