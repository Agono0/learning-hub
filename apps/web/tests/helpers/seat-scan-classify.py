import json,re,collections
d=json.load(open('/tmp/seat/main.json'))
HANDLER=re.compile(r'^export (?:const|async function) (GET|POST|PATCH|PUT|DELETE)\b')
MARK=['requireSeat(','requirePrincipal(','requireDeckInWorkspace(','writeScope(','requireKeyHolds(','assertClaim(','memberIdForActor(','assertMemberClaim(','scopedWorkspace(','resolveWorkspace(','loadMemberCapabilities(','requireWorkspaceMember(','pageScope(','requirePageAccess(']
rows=[]
for v in d['fresh']:
    p='apps/web/src/server/handlers/'+v['file']
    lines=open(p,encoding='utf8',errors='ignore').read().split('\n')
    starts=[i for i,l in enumerate(lines) if HANDLER.match(l)]+[len(lines)]
    block=''
    for s in range(len(starts)-1):
        m=HANDLER.match(lines[starts[s]])
        if not m or m.group(1)!=v['method']: continue
        block='\n'.join(lines[starts[s]:starts[s+1]])
        break
    marks=[k for k in MARK if k in block]
    pin = re.search(r'requirePrincipal\([^)]*workspaceId',block,re.S) is not None
    src = 'body' if 'body.workspaceId' in block else ('query/param' if re.search(r'readQuery|searchParams|ctx\.params',block) else 'none')
    rows.append((v['file'],v['method'],src,','.join(m.replace('(','') for m in marks),pin))
c=collections.Counter((r[2],r[3],r[4]) for r in rows)
for (src,marks,pin),n in c.most_common():
    print(f'{n:3}  src={src:10} pin={pin!s:5} checks={marks}')
print('total',len(rows))
json.dump([{'file':r[0],'method':r[1],'src':r[2],'checks':r[3],'pin':r[4]} for r in rows],open('/tmp/seat/classes.json','w'),indent=1)
