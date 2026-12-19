import json, itertools, sys
from collections import deque
# Kociemba cubie model. corners URF,UFL,ULB,UBR,DFR,DLF,DBL,DRB ; edges UR,UF,UL,UB,DR,DF,DL,DB,FR,FL,BL,BR
MOV = {
 'U': ([3,0,1,2,4,5,6,7],[0]*8,[3,0,1,2,4,5,6,7,8,9,10,11],[0]*12),
 'R': ([4,1,2,0,7,5,6,3],[2,0,0,1,1,0,0,2],[8,1,2,3,11,5,6,7,4,9,10,0],[0]*12),
 'F': ([1,5,2,3,0,4,6,7],[1,2,0,0,2,1,0,0],[0,9,2,3,4,8,6,7,1,5,10,11],[0,1,0,0,0,1,0,0,1,1,0,0]),
}
# tracked: corners DFR(4) DLF(5) DRB(7); edges DR(4) DF(5) FR(8) FL(9) BR(11)
TC = [4,5,7]; TE = [4,5,8,9,11]
def mk(face):
    cp,co,ep,eo = MOV[face]
    cmap = {cp[i]:(i,co[i]) for i in range(8)}
    emap = {ep[i]:(i,eo[i]) for i in range(12)}
    def f(st):
        cs, es = st
        nc = tuple((cmap[p][0], (o+cmap[p][1])%3) for p,o in cs)
        ne = tuple((emap[p][0], (o+emap[p][1])%2) for p,o in es)
        return (nc, ne)
    return f
BASE = {k: mk(k) for k in MOV}
def power(f,n):
    def g(s):
        for _ in range(n): s=f(s)
        return s
    return g
MOVES = {}
for k in MOV:
    MOVES[k]=BASE[k]; MOVES[k+'2']=power(BASE[k],2); MOVES[k+"'"]=power(BASE[k],3)
SOLVED = (tuple((p,0) for p in TC), tuple((p,0) for p in TE))

def bfs_table(proj, gens, start):
    dist={start:0}; q=deque([(start,start)])
    # operate on full projected state but key by proj
    seen={proj(start):0}; q=deque([start])
    while q:
        s=q.popleft(); d=seen[proj(s)]
        for m in gens:
            t=MOVES[m](s); k=proj(t)
            if k not in seen: seen[k]=d+1; q.append(t)
    return seen
GENS_ALL = ["U","U2","U'","R","R2","R'","F","F2","F'"]
pc = lambda s: s[0]
pe = lambda s: s[1]
print("building tables", file=sys.stderr)
GRU=["U","U2","U'","R","R2","R'"]; GFU=["U","U2","U'","F","F2","F'"]
TABS={}
for name,g in (("RU",GRU),("FU",GFU),("ALL",GENS_ALL)):
    TABS[name]=(bfs_table(pc,g,SOLVED),bfs_table(pe,g,SOLVED))
    print(name,len(TABS[name][0]),len(TABS[name][1]),file=sys.stderr)
CUR=["ALL"]
def h(s):
    tc,te=TABS[CUR[0]]
    return max(tc.get(s[0],99), te.get(s[1],99))

EXTRA=[2]
def search(start, gens, maxd, want_all=True):
    CUR[0]="RU" if all(m[0] in "UR" for m in gens) else ("FU" if all(m[0] in "UF" for m in gens) else "ALL")
    sols=[]
    def dfs(s, d, path, last):
        if d==0:
            if s==SOLVED: sols.append(list(path))
            return
        if h(s)>d: return
        for m in gens:
            if m[0]==last: continue
            path.append(m); dfs(MOVES[m](s), d-1, path, m[0]); path.pop()
    first=None
    for d in range(0, maxd+1):
        dfs(start, d, [], None)
        if sols and first is None: first=d
        if first is not None and d>=first+EXTRA[0]: return first, sols
    return first, sols

# enumerate cases: FR corner(URF is idx0) and FR edge
def case_state(cpos, cori, epos, eori):
    cs = ((cpos,cori),(5,0),(7,0)); es=((4,0),(5,0),(epos,eori),(9,0),(11,0))
    return (cs, es)
states=set()
for cpos in [0,1,2,3,4]:
    for cori in range(3):
        for epos in [0,1,2,3,8]:
            for eori in range(2):
                s=case_state(cpos,cori,epos,eori)
                if s!=SOLVED: states.add(s)
def canon(s):
    reps=[s]
    for _ in range(3): s=MOVES['U'](s); reps.append(s)
    return min(reps)
cases=sorted({canon(s) for s in states})
print("cases", len(cases), file=sys.stderr)

def cost(alg):
    c=len(alg)
    c+=1.2*sum(m in ("R2","F2") for m in alg)
    c+=2.5*sum(1 for a,b in zip(alg,alg[1:]) if a[0]!='U' and b[0]!='U' and a[0]!=b[0])
    c+=0.6*sum(m[0]=='F' for m in alg)
    return c
out=[]
GRU1=["U","U2","U'","R","R'"]; GFU1=["U","U2","U'","F","F'"]; GRUF1=["U","U2","U'","R","R'","F","F'"]
for c in cases:
    cands=[]
    for gens,maxd,tab in ((GRU1,13,"RU"),(GFU1,13,"FU"),(GRUF1,10,"ALL")):
        for auf in ["","U","U2","U'"]:
            st=c if not auf else MOVES[auf](c)
            CURF=tab
            d,sols=search(st,gens,maxd)
            for so in sols:
                alg=([auf] if auf else [])+so
                if len(alg)>=2 and alg[0][0]=='U' and alg[1][0]=='U': continue
                cands.append(alg)
    if not cands:
        d,sols=search(c,GENS_ALL,11); cands=sols
    best=min(cands,key=lambda a:(cost(a),a))
    out.append({"case":[list(map(list,c[0])),list(map(list,c[1]))],"alg":" ".join(best)})
    print(len(out)," ".join(best),round(cost(best),1),file=sys.stderr)
json.dump(out, open("f2l_gen.json","w"), ensure_ascii=False, indent=0)
