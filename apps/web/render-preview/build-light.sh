#!/bin/sh
# Builds panel.css and the light-sweep bundle. Run from apps/web.
set -e
node render-preview/build-css.mjs
npx esbuild render-preview/light-entry.tsx --bundle --outfile=render-preview/light-bundle.js \
  --tsconfig=render-preview/tsconfig.json --jsx=automatic --format=iife \
  --define:process.env.NODE_ENV='"development"' \
  --banner:js='var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;' \
  --alias:next/link=./render-preview/stub-link.tsx \
  --alias:next/navigation=./render-preview/stub-navigation.ts \
  --alias:@/lib/transport=./render-preview/stub-transport.ts \
  --external:node:* --external:fs --external:path --external:url --external:better-sqlite3 \
  --loader:.svg=dataurl
