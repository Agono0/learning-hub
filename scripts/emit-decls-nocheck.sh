#!/usr/bin/env bash
# PROBE, not wired into typecheck. Emits .d.ts for packages/core then packages/db with --noCheck
# (declaration emit without a type check) into <outroot>/<pkg>. Refs #4467.
# Measured on the 1993 MB / 1 CPU box with native tsc 7.0.2: with the check, both builds are
# kernel-killed at ~1805 MB; with --noCheck core peaks ~1198 MB and db ~1753 MB (db is close to the
# ceiling). Declarations are only as right as the source was the last time someone checked it.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
out=${1:?usage: emit-decls-nocheck.sh <outroot>}
tsc="$root/node_modules/@typescript/typescript-linux-x64/lib/tsc"
for pkg in core db; do
  rm -rf "$out/$pkg"
  (cd "$root/packages/$pkg" && "$tsc" -p tsconfig.build.json --outDir "$out/$pkg" \
    --declarationMap false --sourceMap false --emitDeclarationOnly --singleThreaded --noCheck)
  echo "emitted $pkg: $(find "$out/$pkg" -name '*.d.ts' | wc -l) .d.ts"
done
