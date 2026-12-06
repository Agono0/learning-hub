#!/bin/bash
# A stand-in compiler for the `killed` outcome.
#
# The runner asks the compiler two things: the project's file list (`--showConfig`) and one
# partition (`-p <cfg> --listFiles`). This answers the first with the fixture's files and dies on the
# second with 137, which is what a kernel kill looks like from a shell. No process is starved to
# prove a status line.
for a in "$@"; do
  if [ "$a" = "--showConfig" ]; then
    printf '{"files":["%s/clean.ts","%s/typed.ts"]}\n' "$PWD" "$PWD"
    exit 0
  fi
done
echo "fake-tsc: standing in for a killed compiler" >&2
exit 137
