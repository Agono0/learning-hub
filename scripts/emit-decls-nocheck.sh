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
# --singleThreaded is passed only when this binary accepts it: a native build that does not answers
# `error TS5023` and emits nothing, which reads as a build that produced no declarations rather than
# a build that never ran.
single=()
if "$tsc" --singleThreaded --version >/dev/null 2>&1 || ! "$tsc" --singleThreaded --version 2>&1 | grep -q 'TS5023'; then
  single=(--singleThreaded)
fi
# db is emitted with core resolved to core's emitted .d.ts, not to source (measured: db peak 1326 and
# 1394 MB over two runs, down from 1753 MB, and killed on a rerun, when core came from source).
rm -rf "$out"; mkdir -p "$out"
(cd "$root/packages/core" && "$tsc" -p tsconfig.build.json --outDir "$out/core" \
  --declarationMap false --sourceMap false --emitDeclarationOnly "${single[@]}" --noCheck)
echo "emitted core: $(find "$out/core" -name '*.d.ts' | wc -l) .d.ts"
cfg="$root/packages/db/tsconfig.decls-probe.json"
trap 'rm -f "$cfg"' EXIT
printf '{"extends":"./tsconfig.build.json","compilerOptions":{"paths":{"@learning-hub/core":["%s/core/index.d.ts"],"@learning-hub/core/*":["%s/core/*"]}}}' "$out" "$out" > "$cfg"
(cd "$root/packages/db" && "$tsc" -p "$cfg" --outDir "$out/db" \
  --declarationMap false --sourceMap false --emitDeclarationOnly "${single[@]}" --noCheck)
echo "emitted db: $(find "$out/db" -name '*.d.ts' | wc -l) .d.ts"
