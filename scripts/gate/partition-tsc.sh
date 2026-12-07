#!/bin/bash
#
# The scoped typecheck gate the lanes run, in the tree so everyone runs the same file.
#
# Provenance: this is the lead's partition script, v5, sent as an attachment
# (sha256 077bb1c974ed8a1e7ad56108a07409a332c5ab0e7b08e2e35b88edabb4e7d3e0). It lives here now
# because an instrument that exists only as a hand-sent copy is one bad copy away from every number
# in this repo being unverifiable.
#
# What it does: takes one project's own resolved file list, splits it into named cells, and runs the
# typechecker on each cell as its own program, printing files= (what the config listed) beside
# program= (what the compiler actually read), the wall time and the peak RSS.
#
# Why cells: the whole-program pass does not fit a 1993 MB box. CI owns that pass; a lane owes a
# scoped run at the head it pushed plus an honest statement of what the run did not cover.
#
# Read a kill as UNKNOWN, never as a pass. A cell killed for memory says nothing about the files in
# it, and a green cell says only what it covered: quote the box RAM, the peak and the program count
# with any green, and never report a whole-project pass a scoped run cannot produce.
#
# Project typecheck, whole project, files-only — the gate that replaced the whole-project
# `tsc -p tsconfig.json` run that cannot finish on a 2 GB box.
#
#   scripts/gate/partition-tsc.sh <project-dir> <name=pattern> [<name=pattern> ...] [--heap=1536] [--probe]
#
# Why the config is shaped this way, measured on a 1993 MiB box: the SAME 2285-file web closure
# under an `extends`+`files` config was killed (137) twice and once limped to 61 s, and under a
# files-only absolute config it completes at ~1517 MiB peak. The discriminator is the shape of the
# program the config asks the compiler to read, not its size and not the box: an `extends` config
# drags in the project graph through its base, a files-only config reads exactly what you list plus
# their imports. So this script never emits `extends`, `include` or `baseUrl`: it writes absolute
# `files`, absolute `paths`, `types: []` with `typeRoots` at the checkout's own @types, and
# `skipLibCheck`, `noEmit`, `incremental: false`.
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
# the heap number only means something with --compiler=js, where the compiler runs under node.
# A claim on a native cell is box RAM + peak RSS + closure count; the heap number is not evidence.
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
# Ask the binary whether it takes --singleThreaded instead of inferring it from the version string:
# a native build that does not accept it answers `error TS5023` to every partition and compiles
# nothing, so the gate covers zero files while each cell prints a diagnostic.
st=0
if "$tsc_bin" --singleThreaded --version >/dev/null 2>&1; then
  st=1
elif ! "$tsc_bin" --singleThreaded --version 2>&1 | grep -qE 'error TS5023'; then
  st=1
fi
st_label=$([ "$st" -eq 1 ] && echo "on" || echo "off(unsupported)")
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
fail=0
maxpeak=0

for spec in "${args[@]:1}"; do
  name="${spec%%=*}"; pattern="${spec#*=}"
  list=$(mktemp)
  printf '%s\n' "$project_files" | grep -E "$pattern" > "$list" || true
  count=$(grep -c . "$list" || true)
  if [ "$count" -eq 0 ]; then
    echo "partition=$name files=0 MATCHED-NOTHING pattern=$pattern"
    fail=1; rm -f "$list"; continue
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
opts["types"] = []
opts["typeRoots"] = [type_roots]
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
  stats=$(python3 - "$tsc_bin" "$cfg" "$heap" "$out" "$compiler_label" "$st" <<'PY'
import resource, subprocess, sys, time
tsc, cfg, heap, out = sys.argv[1:5]
start = time.time()
with open(out, "w") as fh:
    extra = ["--singleThreaded"] if sys.argv[6] == "1" else []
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
    fail=1
    echo "--- $name diagnostics (last 15 lines of $out) ---"
    tail -15 "$out"
    # A configuration diagnostic (TS5xxx) means the compiler refused an option and opened no file:
    # the partition is unread, not red, and saying which is the difference between "your change is
    # wrong" and "nothing was checked".
    errs=$(grep -cE 'error TS[0-9]+' "$out" || true)
    cfg=$(grep -cE 'error TS5[0-9][0-9][0-9]' "$out" || true)
    if [ "$cfg" -gt 0 ] && [ "$cfg" -eq "$errs" ]; then
      echo "not-checked: the compiler refused its configuration ($cfg TS5xxx diagnostic(s)) and opened no file, so all $count file(s) here are unread. This is not a verdict on them."
    fi
  fi
done

dupes=$(sort "$covered" | uniq -d)
dupcount=$(printf '%s\n' "$dupes" | grep -c . || true)
uniquecovered=$(sort -u "$covered" | grep -c . || true)
missing=$(comm -23 <(printf '%s\n' "$project_files" | sort -u) <(sort -u "$covered"))
misscount=$(printf '%s\n' "$missing" | grep -c . || true)
boxram=$(awk '/MemTotal/ {printf "%dMB", $2/1024}' /proc/meminfo)
echo "union: partitions_sum=$(grep -c . "$covered") distinct=$uniquecovered project=$total missing=$misscount duplicate_files=$dupcount max_peak=${maxpeak}MB compiler=$compiler_label single_threaded=$st_label heap=$heap_label box_ram=$boxram"
[ "$dupcount" -gt 0 ] && { echo "files in two partitions (the union is inflated by these):"; printf '%s\n' "$dupes"; }
if [ "$misscount" -gt 0 ]; then
  echo "project files no partition covered:"; printf '%s\n' "$missing"; fail=1
fi
rm -f "$covered" "$showconfig"
exit "$fail"
