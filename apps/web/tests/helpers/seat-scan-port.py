import re,os,json
SEAT=[ 'requireSeat(','requireWorkspaceMember(','requireWorkspaceOwner(','requireWorkspaceWriteSeat(','requireRuleWorkspace(','requireEndpointWorkspace(','requirePageAccess(','pageScope(','scopedPage(','scopedWorkspace(','assertSiteWorkspace(','resolveWorkspace(','resolveBillingWorkspace(','boardWorkspace(','loadMemberCapabilities(','courseActor(','authorityRefusal(','databaseScope(','examRequest(','requireSessionPrincipal(','sourcesWorkspace(','sourceFor(','requireVaultHistoryScope(','requireDeckRowInCallerWorkspace(','requireOwnAddress(']
HANDLER=re.compile(r'^export (?:const|async function) (GET|POST|PATCH|PUT|DELETE)\b')
READS=re.compile(r'readQuery\(|readJson\(|searchParams\.get\(|query\.parse\(|ctx\.params')
WID=re.compile(r'workspaceId\s*[:,)]')
ROOT='apps/web/src/server/handlers'
def walk(d,out):
    for n in sorted(os.listdir(d)):
        p=os.path.join(d,n)
        if os.path.isdir(p): walk(p,out)
        elif n.endswith('.ts'): out.append(p)
files=[]
walk(ROOT,files)
def guarded_helpers(src):
    out=[]
    for m in re.finditer(r'(?:export )?function (\w+)\s*\(',src):
        body=src[m.start():m.start()+800]
        if any(c in body for c in SEAT): out.append(m.group(1))
    return out
viol=[]
for p in files:
    src=open(p,encoding='utf8',errors='ignore').read()
    lines=src.split('\n')
    helpers=guarded_helpers(src)
    starts=[i for i,l in enumerate(lines) if HANDLER.match(l)]
    starts.append(len(lines))
    for s in range(len(starts)-1):
        frm=starts[s]; block='\n'.join(lines[frm:starts[s+1]])
        if not READS.search(block): continue
        if not WID.search(block): continue
        disch = any(c in block for c in SEAT) \
            or any(re.search(r'\b'+re.escape(h)+r'\s*\(',block) for h in helpers) \
            or re.search(r'requirePrincipal\(\s*req\s*,[^)]*workspaceId',block,re.S) \
            or ('selfOnly: true' in block) \
            or re.search(r"principal\.workspaceId\s*\?\?\s*[^\n]*(?:workspaceId|LOCAL_WORKSPACE_ID|['\"]local['\"])",block)
        if disch: continue
        m=HANDLER.match(lines[frm])
        viol.append({'file':p[len(ROOT)+1:],'method':m.group(1) if m else '?','line':frm+1})
viol.sort(key=lambda v:(v['file'],v['line']))
base=json.load(open('apps/web/tests/fixtures/workspace-seat-baseline.json'))
entries=base['entries']
key=lambda v: v['file']+':'+v['method']
found={key(v) for v in viol}
known={key(e) for e in entries}
fresh=[v for v in viol if key(v) not in known]
stale=[e for e in entries if key(e) not in found]
print('measuredAt', base.get('measuredAt'))
print('files scanned', len(files))
print('violations now', len(viol), '| baseline entries', len(entries), '| fresh(unguarded)', len(fresh), '| stale', len(stale))
print('--- fresh'); [print(' ', key(v), 'line', v['line']) for v in fresh]
print('--- stale'); [print(' ', key(e), 'removedBy', e.get('removedBy')) for e in stale]
json.dump({'viol':viol,'fresh':fresh,'stale':stale},open('/tmp/seat/main.json','w'),indent=1)
