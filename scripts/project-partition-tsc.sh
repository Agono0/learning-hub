#!/bin/bash
#
# Project typecheck, whole project, files-only — the gate that replaced the whole-project
# `tsc -p tsconfig.json` run that cannot finish on a 2 GB box.
#
#   scripts/project-partition-tsc.sh <project-dir> <name=pattern> [<name=pattern> ...] [--heap=1536] [--probe]
#   scripts/project-partition-tsc.sh <project-dir> --buckets=<n> [--heap=1536] [--probe]
#
# `--buckets=<n>` needs no patterns: it takes the project's own resolved list, sorts it, deals it
# round-robin into n partitions, and runs each as its own program. Coverage is total by
# construction, and it is the shape to use when the project is one flat directory of many files
# (apps/web/tests holds ~1200 test files at its root) where no useful region pattern exists. Dealt
# round-robin rather than in runs, so every partition carries files from every region and the
# closures stay comparable; a partition that is short on files is still one program, so a large n
# buys memory back with wall time, and nothing else.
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
# from the config's own directory. The config is written outside the project, so that walk has
# nothing to find and every partition fails TS2688 for `node` (measured at this branch's first head,
# 5471fc334: scripts/project-partition-tsc.test.mjs 2 failed / 1 passed, and one clean partition
# reporting `error TS2688: Cannot find type definition file for 'node'`). The temp directory
# therefore gets a symlink to the repo's `node_modules`, which is the same tree the project's own
# run walks into, so resolution follows the project without a config inside the package and without
# typeRoots.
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
# Six outcomes, never three. `completed` (exit 0, the program was checked), `diagnostic-failure`
# (a semantic diagnostic, TS2xxx and up), `syntax-aborted` (only parse diagnostics, TS1xxx: the
# program stopped before it checked anything, so its files are unread and it is still a real
# failure), `config-aborted` (only configuration diagnostics, TS5xxx: the compiler refused an
# option or a config key and never opened a single file) and `killed` (134/135/137: the box, not
# the code). `config-aborted` is the one that hid worst: a rejected compiler flag reads, from a
# distance, as a type failure in whatever partition printed it, and a partition that never
# compiled anything is not evidence about its files either way. They are counted separately on the
# union line because an aborted program peaks lower than a checked one, so a run that stops at a
# parse error reads as the cheapest run in the table when it is the emptiest.
#
# The sixth is `elsewhere-failure`: a semantic diagnostic, but every one of them names a file the
# partition did not list. The program is red and it is not this partition's files that made it red,
# which is the reading a `mine=` partition gets wrong by default - the name says the files are yours,
# the exit code says the program failed, and nothing in the line says which. The partition line
# therefore prints `own=` and `other=`: the path in each diagnostic, counted against the list the
# partition asked for, not the exit code. The exit stays 1, because the program was not checked and a
# partition that compiled nothing is not a green.
#
# The dotfile rule, in one line: a changed-file gate must leave out dotfiles, because the project's
# own resolved list already does and tsc's include globs never see them. `packages/core/tests/
# .translator-shape.ts` is on main and fails on purpose (it is the proof that two translator idioms
# differ), so a gate that names changed files explicitly compiles it and exits 1 on the line the
# file intends. That exit is the file's assertion, not the branch's state. Partitions here are built
# from the resolved list, so this script cannot fail on it; only a hand-built changed-file list can.
#
# Coverage: files come from the project's OWN resolved list (`tsc -p tsconfig.json --showConfig`),
# never a glob written here, and the union line reports the summed partition files against that
# count, any file appearing in two partitions (which would inflate the union), and any project file
# no partition matched. A caller cannot report coverage it did not measure, and the exit is non-zero
# when a partition fails or the union is short; the codes are listed above the partition loop.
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
# Exit: 0 when every partition is clean and the union covers the project; 1 otherwise. 5 means the
# compiler refused its configuration and nothing was checked, which is not a verdict on the code.
set -u

heap=1536
probe=0
compiler=native
buckets=0
include_re=""
exclude_re=""
args=()
for a in "$@"; do
  case "$a" in
    --heap=*) heap="${a#--heap=}" ;;
    --probe) probe=1 ;;
    --compiler=*) compiler="${a#--compiler=}" ;;
    --buckets=*) buckets="${a#--buckets=}" ;;
    --include=*) include_re="${a#--include=}" ;;
    --exclude=*) exclude_re="${a#--exclude=}" ;;
    *) args+=("$a") ;;
  esac
done
if [ "${#args[@]}" -lt 1 ] || { [ "${#args[@]}" -lt 2 ] && [ "$buckets" -le 0 ]; }; then
  echo "usage: $0 <project-dir> <name=pattern> [<name=pattern> ...] [--heap=1536] [--probe]" >&2
  echo "       $0 <project-dir> --buckets=<n> [--heap=1536] [--probe]" >&2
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
# PARTITION_TSC_BIN overrides the compiler. It exists so the killed outcome can be tested without
# exhausting the box: a stand-in that exits 137 exercises the same classification a kernel kill takes,
# and a test that has to starve a machine to prove a status line is a test nobody will run.
if [ -n "${PARTITION_TSC_BIN:-}" ] && [ -x "${PARTITION_TSC_BIN}" ]; then
  tsc_bin=$(readlink -f "$PARTITION_TSC_BIN")
  compiler_label="override($PARTITION_TSC_BIN)"
  heap_label="inert"
fi
if [ ! -x "$tsc_bin" ]; then
  echo "no tsc binary at $native or $repo_root/node_modules/.bin/tsc" >&2
  exit 2
fi
# Ask the compiler whether it takes --singleThreaded instead of inferring it from the version
# string. The flag was added because one native binary accepts it, and every native label was then
# given it by analogy; a native build that does not accept it answers `error TS5023` to every
# partition and compiles nothing, so each cell reports a diagnostic and the run covers zero files.
# One probe at startup costs a process spawn and removes the whole class.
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
# --include / --exclude: ERE filters over the project's resolved list (absolute paths), applied
# before partitioning, so `total`, the coverage line and the buckets all describe the same subset.
# A caller that runs two complementary filters (`--include=R` then `--exclude=R`) covers the project
# exactly once between them. Unset, nothing changes.
[ -n "$include_re" ] && project_files=$(printf '%s\n' "$project_files" | grep -E -- "$include_re" || true)
[ -n "$exclude_re" ] && project_files=$(printf '%s\n' "$project_files" | grep -Ev -- "$exclude_re" || true)
total=$(printf '%s\n' "$project_files" | grep -c . || true)
if [ "$total" -eq 0 ]; then
  echo "no project file list from tsconfig.json --showConfig" >&2
  rm -f "$showconfig"
  exit 2
fi

covered=$(mktemp); : > "$covered"
# Exit codes: 0 clean, 1 type errors in a partition, 2 usage or setup error, 3 coverage shortfall (a
# partition matched nothing, or project files no partition covered), 4 a cell was killed (134, 135,
# 137: did-not-fit, which says nothing about the code). When several apply the order is 1, then 4,
# then 3, so a 1 is always a real compiler complaint and a 3 or 4 never is.
type_err=0; killed=0; shortfall=0; config_err=0
maxpeak=0
partitions=0
did_not_fit=0
files_checked=0
# Outcome per partition, one of six, because five of them used to look alike:
#   completed          exit 0, the program was checked
#   diagnostic-failure exit non-zero with a semantic diagnostic (TS2xxx and up) in a file the
#                      partition listed
#   elsewhere-failure  exit non-zero with semantic diagnostics, every one of them in a file the
#                      partition did NOT list: the program is red and this partition's own files are
#                      not the reason (#6257)
#   syntax-aborted     exit non-zero with only parse diagnostics (TS1xxx): the program stopped
#                      before it checked anything, so its files are unread, not clean
#   config-aborted     exit non-zero with only configuration diagnostics (TS5xxx): the compiler
#                      refused an option and opened no file
#   killed             134/135/137: the box, not the code
completed=0
diagnostic_failure=0
elsewhere_failure=0
syntax_aborted=0
config_aborted=0
# One partition: $1 is the name it reports under, $2 the file list it compiles. Called from the
# pattern loop below and, when --rest is given, once more for every project file no pattern matched.
run_partition() {
  name="$1"; list="$2"
  count=$(grep -c . "$list" || true)
  if [ "$count" -eq 0 ]; then
    echo "partition=$name files=0 MATCHED-NOTHING"
    shortfall=1; rm -f "$list"; return
  fi
  cat "$list" >> "$covered"
  if [ "$probe" -eq 1 ]; then
    probe_file="$dir/src/__gate_probe__.ts"
    printf 'const gateProbe: number = "not a number"\nexport default gateProbe\n' > "$probe_file"
    printf '%s\n' "$probe_file" >> "$list"
  fi
  # The config is written to a temp directory, not into the package. It used to be
  # "$dir/tsconfig.gate-$name-$(date +%s).json", removed at the end of the partition - so a run
  # that was killed before that line left a committable file in packages/db or apps/web, and one
  # was committed (packages/db/tsconfig.gate-db_src_repos-*.json, caught by check:scripts). The
  # `files` list and `paths` this writes are absolute, so the config does not have to sit beside
  # the project.
  cfgdir=$(mktemp -d)
  # `types` is resolved by walking up from the config file's own directory, and this config lives in
  # /tmp: with nothing above it, every partition fails TS2688 for `node`. The symlink gives that walk
  # the repo's tree instead, which is what typeRoots used to break (see the header).
  ln -s "$repo_root/node_modules" "$cfgdir/node_modules"
  cfg="$cfgdir/tsconfig.gate-$name.json"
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
print(f"tsc_exit={code} wall={time.time()-start:.1f}s peakRSS={usage.ru_maxrss//1024}MB")
PY
)
  code=$(printf '%s' "$stats" | sed -n 's/.*tsc_exit=\([0-9]*\).*/\1/p')
  peak=$(printf '%s' "$stats" | sed -n 's/.*peakRSS=\([0-9]*\)MB.*/\1/p')
  program=$(grep -cE '\.(ts|tsx)$' "$out" || true)
  rm -rf "$cfgdir"
  find "$dir" -maxdepth 2 -name '*.tsbuildinfo' -delete 2>/dev/null
  if [ "$probe" -eq 1 ]; then rm -f "$dir/src/__gate_probe__.ts"; fi
  if [ -n "${peak:-}" ] && [ "$peak" -gt "$maxpeak" ]; then maxpeak="$peak"; fi
  partitions=$((partitions + 1))
  [ "$code" = "0" ] && files_checked=$((files_checked + count))
  note=""
  [ "$code" = "134" ] && note=" (V8 heap OOM: split or check the program, not the heap)"
  [ "$code" = "137" ] && note=" (kernel kill: report did-not-fit with this peak)"
  # Parse diagnostics are TS1xxx; a semantic one is TS2xxx and up. A program that stops on a parse
  # error never checks the types in it, so its partition is neither clean nor a type failure and has
  # to say which it is. Two lanes lost a day to a run whose only diagnostic was TS1005 being read as
  # a cheap pass, because the peak of an aborted program is lower than the peak of a checked one.
  # Codes are four digits and the old pattern was three: `error TS[2-9][0-9][0-9]` matches the
  # first three digits of TS5023, so a configuration error was counted as a semantic one and the
  # partition read as "these files are wrong" rather than "no file was opened". Count the whole
  # family once and subtract, so a code added later lands in a bucket instead of a gap.
  errors=$(grep -cE 'error TS[0-9]+' "$out" || true)
  syntax=$(grep -cE 'error TS1[0-9][0-9][0-9]' "$out" || true)
  # TS5xxx is configuration: an option the compiler does not know, a config key it rejects. It is
  # not a finding about any file, because no file was opened.
  config=$(grep -cE 'error TS5[0-9][0-9][0-9]' "$out" || true)
  semantic=$((errors - syntax - config))
  [ "$semantic" -lt 0 ] && semantic=0
  # Whose error is it? A partition's exit code is about the whole program closure: one broken file
  # anywhere in it turns a `mine=` partition red, and the partition name then reads as the caller's
  # failure (#6257). The file path in each diagnostic is the one-step answer, so count the
  # diagnostics that name a file this partition listed against the ones that name anything else.
  # tsc prints a diagnostic path relative to its working directory, which is the project directory,
  # and the project's own list is absolute, so a path is resolved before the comparison; a path that
  # cannot be resolved is kept as printed and counts as someone else's, which is the safe side.
  own=0; other=0
  while IFS= read -r dpath; do
    [ -n "$dpath" ] || continue
    dabs=$(readlink -f -- "$dpath" 2>/dev/null || true)
    [ -n "$dabs" ] || dabs="$dpath"
    if grep -Fxq -- "$dabs" "$list"; then own=$((own + 1)); else other=$((other + 1)); fi
  done < <(sed -n 's/^\(.*\)([0-9][0-9]*,[0-9][0-9]*): error TS[0-9][0-9]*:.*/\1/p' "$out")
  case "$code" in
    0) outcome=completed ;;
    134|135|137) outcome=killed ;;
    *) if [ "$config" -gt 0 ] && [ "$semantic" -eq 0 ] && [ "$syntax" -eq 0 ]; then outcome=config-aborted
       elif [ "$semantic" -eq 0 ] && [ "$syntax" -gt 0 ]; then outcome=syntax-aborted
       elif [ "$own" -eq 0 ] && [ "$other" -gt 0 ]; then outcome=elsewhere-failure
       else outcome=diagnostic-failure; fi ;;
  esac
  echo "partition=$name files=$count program=$program $stats outcome=$outcome own=$own other=$other$note"
  case "$outcome" in
    completed) completed=$((completed + 1)) ;;
    killed) killed=1; did_not_fit=$((did_not_fit + 1)) ;;
    elsewhere-failure) type_err=1; elsewhere_failure=$((elsewhere_failure + 1)) ;;
    syntax-aborted) type_err=1; syntax_aborted=$((syntax_aborted + 1)) ;;
    config-aborted) config_err=1; config_aborted=$((config_aborted + 1)) ;;
    *) type_err=1; diagnostic_failure=$((diagnostic_failure + 1)) ;;
  esac
  if [ "$outcome" != "completed" ]; then
    # --listFiles prints the program after the diagnostics, so a plain tail of $out shows file
    # names and hides the errors. Print the errors themselves, then the last few lines.
    echo "--- $name diagnostics ---"
    # A partition the kernel killed has not been checked at all, so it must not print the same
    # "error_lines=0" a clean partition prints: that is how six killed partitions read as six
    # clean ones. did-not-fit says what actually happened.
    case "$outcome" in
      killed)
        echo "did-not-fit: killed before it checked anything ($count files unread, peak ${peak}MB)" ;;
      syntax-aborted)
        echo "syntax-aborted: $syntax parse error(s) stopped this program before it checked anything ($count file(s) unread; a parse error is a real failure, not a box limit)" ;;
      config-aborted)
        echo "not-checked: the compiler refused its configuration ($config TS5xxx diagnostic(s)) and opened no file, so all $count file(s) here are unread. This is not a verdict on them." ;;
      elsewhere-failure)
        echo "not-yours: all $other diagnostic(s) name files outside this partition's $count file(s), so these files compile and something else in the program does not. The run is red because the program was not checked, not because of this partition." ;;
      *)
        echo "error_lines=$(grep -c 'error TS' "$out" || true)" ;;
    esac
    grep -E 'error TS' "$out"
    if [ "$outcome" = "elsewhere-failure" ]; then
      # The file to read, as tsc printed it, without the diagnostic repeated a second time.
      echo "elsewhere (files this partition did not list):"
      sed -n 's/^\(.*\)([0-9][0-9]*,[0-9][0-9]*): error TS[0-9][0-9]*:.*/\1/p' "$out" | sort -u
    fi
    tail -5 "$out"
  fi
  rm -f "$list"
}

for spec in "${args[@]:1}"; do
  list=$(mktemp)
  printf '%s\n' "$project_files" | grep -E "${spec#*=}" > "$list" || true
  run_partition "${spec%%=*}" "$list"
done
# --buckets=<n>: no patterns, the project's own list dealt round-robin into n partitions.
if [ "$buckets" -gt 0 ]; then
  tmpd=$(mktemp -d)
  printf '%s\n' "$project_files" | sort -u | awk -v n="$buckets" -v d="$tmpd" '{print > (d "/b" ((NR-1)%n) ".txt")}'
  i=0
  while [ "$i" -lt "$buckets" ]; do
    if [ -f "$tmpd/b$i.txt" ]; then
      run_partition "bucket$((i+1))" "$tmpd/b$i.txt"
    else
      echo "partition=bucket$((i+1)) files=0 MATCHED-NOTHING"
      shortfall=1
    fi
    i=$((i+1))
  done
  rm -rf "$tmpd"
fi

dupes=$(sort "$covered" | uniq -d)
dupcount=$(printf '%s\n' "$dupes" | grep -c . || true)
uniquecovered=$(sort -u "$covered" | grep -c . || true)
missing=$(comm -23 <(printf '%s\n' "$project_files" | sort -u) <(sort -u "$covered"))
misscount=$(printf '%s\n' "$missing" | grep -c . || true)
boxram=$(awk '/MemTotal/ {printf "%dMB", $2/1024}' /proc/meminfo)
echo "union: partitions=$partitions completed=$completed diagnostic_failure=$diagnostic_failure elsewhere_failure=$elsewhere_failure syntax_aborted=$syntax_aborted config_aborted=$config_aborted did_not_fit=$did_not_fit of $partitions files_checked=$files_checked of $total partitions_sum=$(grep -c . "$covered") distinct=$uniquecovered project=$total missing=$misscount duplicate_files=$dupcount max_peak=${maxpeak}MB compiler=$compiler_label heap=$heap_label box_ram=$boxram"
if [ "$did_not_fit" -gt 0 ]; then
  echo "union: $did_not_fit of $partitions partition(s) were killed before they checked anything, so $((total - files_checked)) file(s) were never typechecked. This run proves nothing about those files."
fi
if [ "$syntax_aborted" -gt 0 ]; then
  echo "union: $syntax_aborted partition(s) stopped at a parse error, so the files in them were never typechecked either. That is a real failure in the tree, and its peak is the peak of an aborted program: do not read it as a cheap run."
fi
if [ "$config_aborted" -gt 0 ]; then
  echo "union: $config_aborted partition(s) never compiled anything because the compiler refused its own configuration (TS5xxx), so those files are unread, not clean and not red. Fix the configuration (compiler=$compiler_label single_threaded=$st_label) before reading any verdict from this run."
fi
if [ "$elsewhere_failure" -gt 0 ]; then
  echo "union: $elsewhere_failure partition(s) failed only on files outside themselves, so their own files compile and the diagnostics above name the files that do not. They are counted in type_errors because the program was not checked, so read the path in each diagnostic, not the partition name."
fi
[ "$dupcount" -gt 0 ] && { echo "files in two partitions (the union is inflated by these):"; printf '%s\n' "$dupes"; }
if [ "$misscount" -gt 0 ]; then
  echo "project files no partition covered:"; printf '%s\n' "$missing"; shortfall=1
fi
rm -f "$covered" "$showconfig"
if [ "$type_err" -eq 1 ]; then final=1
elif [ "$config_err" -eq 1 ]; then final=5
elif [ "$killed" -eq 1 ]; then final=4
elif [ "$shortfall" -eq 1 ]; then final=3
else final=0
fi
# One line that answers both questions a reader asks of this run: what it checked, and what it did
# not. The partition lines carry `tsc_exit=`, the compiler's own code for one partition; quoting that
# as the run's verdict is how "six files compiled" became "the typecheck passed" (#3846's shape).
echo "verdict: partitions=$partitions completed=$completed/$partitions files_checked=$files_checked/$total uncovered=$((total - files_checked)) type_errors=$type_err config_aborted=$config_aborted killed=$did_not_fit single_threaded=$st_label exit=$final"
exit "$final"
