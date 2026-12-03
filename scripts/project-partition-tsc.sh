#!/bin/bash
#
# Project typecheck, whole project, files-only — the gate that replaced the whole-project
# `tsc -p tsconfig.json` run that cannot finish on a 2 GB box.
#
#   scripts/project-partition-tsc.sh <project-dir> <name=pattern> [<name=pattern> ...] [--heap=1536] [--probe]
#
# Why the config is shaped this way, measured on a 1993 MiB box: the SAME 2285-file web closure
# under an `extends`+`files` config was killed (137) twice and once limped to 61 s, and under a
# files-only absolute config it completes at ~1517 MiB peak. The discriminator is the shape of the
# program the config asks the compiler to read, not its size and not the box: an `extends` config
# drags in the project graph through its base, a files-only config reads exactly what you list plus
# their imports. So this script never emits `extends`, `include` or `baseUrl`: it writes absolute
# `files`, absolute `paths`, the project's own `types`, and `skipLibCheck`, `noEmit`,
# `incremental: false`. It sets no `typeRoots`: with typeRoots set, every `types` entry is resolved
# under it only, so a project that names a non-@types package (`packages/core` names
# `vitest/globals`) failed every partition with TS2688. Without it, `types` resolves by walking up
# from the config, which is written inside the project, exactly as the project's own run resolves it.
#
# It also prints `program=` next to `files=`, from --listFiles on the same run. `files` is what the
# partition asked for; `program` is the closure the compiler actually read. A one-component run
# printing program=400 is a config bug (a missing `@/*` mapping resolves through a directory index
# and drags in a tree). program=8 with a 2 GB peak is a real wall.
#
# Two numbers, never one: `files` is what the config listed (the project's own resolved file list,
# e.g. 3273 for apps/web), `program` is what the compiler actually read once imports were followed
# (the same project is 7575 from --listFiles). Quote which one you mean; two lanes quoting different
# ones look like a contradiction and are not.
#
# The `include` trap, in one line: setting `files` does NOT clear an inherited `include`, so a config
# that extends a project tsconfig and lists files is still the whole tree unless it also sets
# `include: []`. This script never extends, and a hand-written config that does must say
# `include: []` in the same file.
#
# Partitioning a web project does not help, measured: an 854-file directory partition of apps/web
# still read enough to peak at 1794 MB and die at 16 s, because the closure is the project. A
# component-sized web closure of about 2500 files does fit, at about 1600 MB. So this script is for
# core-sized programs; for web, run the component's own closure rather than the project.
#
# The same holds for packages/core, and harder, measured on a 1993 MiB box with this script:
#   packages/core/src/**      1489 files  killed  exit 137  peak 1689 MB   does not fit
#   packages/core/tests/**     887 files  killed  exit 137  peak 1692 MB   does not fit
#   packages/core/**          2376 files  killed  exit 137  peak 1688 MB   does not fit
#   one source file and its closure        exit 0  program 2911  peak 1672 MB   fits
# The reason is one clause: packages/core sets `types: ["vitest/globals"]`, and since v7.1 resolves
# that entry, the vitest type graph joins every core partition, so a partition reads far more than
# the files it listed. While the entry could not resolve, the same 1489-file src partition ran at
# 546 MB in 1.9 s and reported TS2688 instead. So on this box a core partition has to be small: one
# component, not a whole src/, and expect the program count to include the vitest graph.
# The rule that follows, and it applies to every cell here: a run killed at its peak is reported as
# did-not-fit with that peak, never as red, because a box limit is not a code failure.
#
# The dotfile rule, in one line: a changed-file gate must leave out dotfiles, because the project's
# own resolved list already does and tsc's include globs never see them. `packages/core/tests/
# .translator-shape.ts` is on main and fails on purpose (it is the proof that two translator idioms
# differ), so a gate that names changed files explicitly compiles it and exits 1 on the line the
# file intends. That exit is the file's assertion, not the branch's state. Partitions here are built
# from the resolved list, so this script cannot fail on it; only a hand-built changed-file list can.
#
# Exit codes, because one code was carrying three meanings and lanes read the wrong one: exit 1 used
# to mean "type errors", "the partitions did not cover the project" and "a partition was killed"
# alike, so a run whose only fault was an uncovered file looked identical to a red tree. Now:
#   0  every partition compiled with no errors and the union covers the project
#   1  at least one partition reported type errors (the tree is red)
#   2  the union did not cover the project, or two partitions listed the same file, with no type
#      errors: the run does not speak for the tree, which is not the same as the tree being broken
#   3  at least one partition was killed (137) or hit a V8 heap OOM (134): did-not-fit, and the peak
#      RSS is the finding, not a code failure. Never report this as red.
# When several apply the code is the first of 1, 3, 2 in that order, and the `verdict:` line printed
# before exit names every meaning that applied, so nothing is lost by the single number.
#
# Coverage: files come from the project's OWN resolved list (`tsc -p tsconfig.json --showConfig`),
# never a glob written here, and the union line reports the summed partition files against that
# count, any file appearing in two partitions (which would inflate the union), and any project file
# no partition matched. A caller cannot report coverage it did not measure, and the exit is non-zero
# when a partition fails or the union is short.
#
# Required numbers on any claim: the box's total RAM, the run's peak RSS, and the program count.
# A kill is reported as did-not-fit with its peak, never as red. A green states what it did not
# cover. Limit that stays: partitions are separate programs, so a duplicate identifier across
# partitions or global declaration merging is invisible here.
#
# The compiler is the native binary (node_modules/@typescript/typescript-linux-x64/lib/tsc, 7.0.2),
# resolved with readlink -f and run directly with --singleThreaded; peak RSS comes from
# resource.getrusage(RUSAGE_CHILDREN) because /usr/bin/time is not installed.
#
# The heap flag is INERT on the native binary: it is an ELF, not a node process, so NODE_OPTIONS
# and --max-old-space-size are never read. Measured: the same program at heap 1536, 2048 and 3072
# was killed at the same point with the same peak, 1799, 1807 and 1802 MB. What bounds a native run
# is the memory the box has, not a ceiling anyone set — which is why so many native cells die within
# a few MB of each other. So every line prints compiler= and heap=inert for the native binary, and
# a claim on a native cell is box RAM + peak RSS + closure count; the heap number is not evidence.
# With --compiler=js the flag IS read, because that compiler runs under node — but no heap ladder has
# been shown to decide fit on this box either (the same program has been killed at 2048 and completed
# at 1600), so the flag is not a bound there either. Report the peak, not the flag.
#
# Exit: 0 when every partition is clean and the union covers the project; 1 otherwise.
set -u

heap=1536
probe=0
compiler=native
args=()
for a in "$@"; do
  case "$a" in
    --heap=*) heap="${a#--heap=}" ;;
    --probe) probe=1 ;;
    --compiler=*) compiler="${a#--compiler=}" ;;
    *) args+=("$a") ;;
  esac
done
if [ "${#args[@]}" -lt 2 ]; then
  echo "usage: $0 <project-dir> <name=pattern> [<name=pattern> ...] [--heap=1536] [--probe]" >&2
  exit 2
fi

dir=$(cd "${args[0]}" && pwd) || exit 2
cd "$dir" || exit 2
repo_root=$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null)
[ -n "$repo_root" ] || repo_root=$(cd "$dir/../.." && pwd)
native="$repo_root/node_modules/@typescript/typescript-linux-x64/lib/tsc"
if [ "$compiler" = "js" ]; then
  tsc_bin=$(readlink -f "$repo_root/node_modules/.bin/tsc")
  compiler_label="js($("$tsc_bin" --version 2>/dev/null | tail -1 | tr -d '\n'))"
  heap_label="$heap"
else
  if [ -x "$native" ]; then
    tsc_bin=$(readlink -f "$native")
  else
    tsc_bin=$(readlink -f "$repo_root/node_modules/.bin/tsc")
  fi
  compiler_label="native($("$tsc_bin" --version 2>/dev/null | tail -1 | tr -d '\n'))"
  heap_label="inert"
fi
if [ ! -x "$tsc_bin" ]; then
  echo "no tsc binary at $native or $repo_root/node_modules/.bin/tsc" >&2
  exit 2
fi
type_roots="$repo_root/node_modules/@types"

showconfig=$(mktemp)
"$tsc_bin" -p tsconfig.json --showConfig > "$showconfig" 2>/dev/null
project_files=$(jq -r '.files[]' "$showconfig" | sed "s|^\./|$dir/|")
total=$(printf '%s\n' "$project_files" | grep -c . || true)
if [ "$total" -eq 0 ]; then
  echo "no project file list from tsconfig.json --showConfig" >&2
  rm -f "$showconfig"
  exit 2
fi

covered=$(mktemp); : > "$covered"
fail_types=0
fail_killed=0
fail_coverage=0
maxpeak=0

for spec in "${args[@]:1}"; do
  name="${spec%%=*}"; pattern="${spec#*=}"
  list=$(mktemp)
  printf '%s\n' "$project_files" | grep -E "$pattern" > "$list" || true
  count=$(grep -c . "$list" || true)
  if [ "$count" -eq 0 ]; then
    echo "partition=$name files=0 MATCHED-NOTHING pattern=$pattern"
    fail_coverage=1; rm -f "$list"; continue
  fi
  cat "$list" >> "$covered"
  if [ "$probe" -eq 1 ]; then
    probe_file="$dir/src/__gate_probe__.ts"
    printf 'const gateProbe: number = "not a number"\nexport default gateProbe\n' > "$probe_file"
    printf '%s\n' "$probe_file" >> "$list"
  fi
  cfg="$dir/tsconfig.gate-$name-$(date +%s).json"
  python3 - "$showconfig" "$cfg" "$list" "$type_roots" "$dir" <<'PY'
import json, sys
showconfig, cfg, listfile, type_roots, proj = sys.argv[1:6]
base = json.load(open(showconfig))["compilerOptions"]
opts = dict(base)
opts.pop("plugins", None)
opts["incremental"] = False
opts["declaration"] = False
opts["noEmit"] = True
opts["skipLibCheck"] = True
# v7: the project's own `types` list is kept. Emptying it made every partition miss the
# node globals the project relies on (`process`, `Buffer`), which reads as an error in the
# partition that has nothing to do with the change being gated.
# v7: keep the project's own `types` list, and when it has none name `node` explicitly. An
# empty list (v6's behaviour) or no list at all still hid `process`/`Buffer` here, which showed up
# as an error in whatever partition happened to import src/lib/transport.ts.
if isinstance(base.get("types"), list) and base["types"]:
    opts["types"] = base["types"]
else:
    opts["types"] = ["node"]
# v7.1: no typeRoots. Set, it resolved every `types` entry under @types only and made a partition
# of any project naming a non-@types package fail with TS2688 (measured on packages/core, whose
# list is ["vitest/globals"]). Dropping the line: same config, same closure, 0 errors.
baseurl = base.get("baseUrl")
paths = base.get("paths")
if paths:
    abs_paths = {}
    for k, targets in paths.items():
        abs_paths[k] = [
            (t if t.startswith("/") else (proj + "/" + (t[2:] if t.startswith("./") else t)))
            for t in targets
        ]
    opts["paths"] = abs_paths
opts.pop("baseUrl", None)
if baseurl:
    opts["paths"] = opts.get("paths", {})
files = [line.strip() for line in open(listfile) if line.strip()]
json.dump({"compilerOptions": opts, "files": files}, open(cfg, "w"), indent=2)
PY
  find "$dir" -maxdepth 2 -name '*.tsbuildinfo' -delete 2>/dev/null
  out="/tmp/part-$name.log"
  stats=$(python3 - "$tsc_bin" "$cfg" "$heap" "$out" "$compiler_label" <<'PY'
import resource, subprocess, sys, time
tsc, cfg, heap, out = sys.argv[1:5]
start = time.time()
with open(out, "w") as fh:
    extra = ["--singleThreaded"] if "native" in sys.argv[5] else []
    proc = subprocess.run([tsc, "-p", cfg, "--listFiles"] + extra,
                          stdout=fh, stderr=subprocess.STDOUT,
                          env={"NODE_OPTIONS": f"--max-old-space-size={heap}", "PATH": "/usr/bin:/bin"})
usage = resource.getrusage(resource.RUSAGE_CHILDREN)
code = proc.returncode
if code < 0:
    code = 128 + (-code)  # a signal is reported the way a shell reports it: 137 = SIGKILL
print(f"exit={code} wall={time.time()-start:.1f}s peakRSS={usage.ru_maxrss//1024}MB")
PY
)
  code=$(printf '%s' "$stats" | sed -n 's/.*exit=\([0-9]*\).*/\1/p')
  peak=$(printf '%s' "$stats" | sed -n 's/.*peakRSS=\([0-9]*\)MB.*/\1/p')
  program=$(grep -cE '\.(ts|tsx)$' "$out" || true)
  rm -f "$cfg" "$list"
  find "$dir" -maxdepth 2 -name '*.tsbuildinfo' -delete 2>/dev/null
  if [ "$probe" -eq 1 ]; then rm -f "$dir/src/__gate_probe__.ts"; fi
  if [ -n "${peak:-}" ] && [ "$peak" -gt "$maxpeak" ]; then maxpeak="$peak"; fi
  note=""
  [ "$code" = "134" ] && note=" (V8 heap OOM: split or check the program, not the heap)"
  [ "$code" = "137" ] && note=" (kernel kill: report did-not-fit with this peak)"
  echo "partition=$name files=$count program=$program $stats$note"
  if [ "$code" != "0" ]; then
    case "$code" in
      134|137) fail_killed=1 ;;
      *) fail_types=1 ;;
    esac
    echo "--- $name diagnostics (last 15 lines of $out) ---"
    tail -15 "$out"
  fi
done

dupes=$(sort "$covered" | uniq -d)
dupcount=$(printf '%s\n' "$dupes" | grep -c . || true)
uniquecovered=$(sort -u "$covered" | grep -c . || true)
missing=$(comm -23 <(printf '%s\n' "$project_files" | sort -u) <(sort -u "$covered"))
misscount=$(printf '%s\n' "$missing" | grep -c . || true)
boxram=$(awk '/MemTotal/ {printf "%dMB", $2/1024}' /proc/meminfo)
echo "union: partitions_sum=$(grep -c . "$covered") distinct=$uniquecovered project=$total missing=$misscount duplicate_files=$dupcount max_peak=${maxpeak}MB compiler=$compiler_label heap=$heap_label box_ram=$boxram"
[ "$dupcount" -gt 0 ] && { echo "files in two partitions (the union is inflated by these):"; printf '%s\n' "$dupes"; }
if [ "$misscount" -gt 0 ]; then
  echo "project files no partition covered:"; printf '%s\n' "$missing"; fail_coverage=1
fi
[ "$dupcount" -gt 0 ] && fail_coverage=1
verdict=""
[ "$fail_types" -eq 1 ] && verdict="$verdict type-errors"
[ "$fail_killed" -eq 1 ] && verdict="$verdict did-not-fit"
[ "$fail_coverage" -eq 1 ] && verdict="$verdict coverage-shortfall"
[ -z "$verdict" ] && verdict=" ok"
echo "verdict:$verdict"
rm -f "$covered" "$showconfig"
if [ "$fail_types" -eq 1 ]; then exit 1; fi
if [ "$fail_killed" -eq 1 ]; then exit 3; fi
if [ "$fail_coverage" -eq 1 ]; then exit 2; fi
exit 0
