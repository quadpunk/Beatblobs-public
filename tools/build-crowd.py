#!/usr/bin/env python3
"""Bake the Ultra crowd from the same MakeHuman CC0 data as the performers: four low-polygon people per venue, each
with twelve to fourteen dance clips.
   pip install fast-simplification; python3 -I tools/build-crowd.py --data DIR [--only metal]
The file holds a skinned mesh and bone matrices; ultra-dance.js bakes them to one pose texture at load."""
import base64,json,math,runpy,sys
from pathlib import Path
import numpy as np,fast_simplification as fs
only=sys.argv[sys.argv.index('--only')+1] if '--only' in sys.argv else None
if only:i=sys.argv.index('--only');del sys.argv[i:i+2]
B=runpy.run_path(str(Path(__file__).with_name('build-performer.py')),run_name='crowd');BONES,RIG=B['BONES'],B['RIG'];OUT=B['OUT'];nb=len(BONES)
f=lambda k,*w:{'macrodetails/caucasian-female-young':1-k,'macrodetails/african-female-young':k,**dict(zip(('macrodetails/universal-female-young-averagemuscle-averageweight','macrodetails/universal-female-young-averagemuscle-minweight','macrodetails/universal-female-young-averagemuscle-maxweight'),w))}
m=lambda k,*w:{'macrodetails/caucasian-male-young':1-k,'macrodetails/african-male-young':k,**dict(zip(('macrodetails/universal-male-young-averagemuscle-averageweight','macrodetails/universal-male-young-averagemuscle-minweight','macrodetails/universal-male-young-averagemuscle-maxweight'),w))}
SK=[(.80,.60,.49),(.66,.47,.37),(.46,.31,.23),(.74,.55,.44)]
def col(skin,hair,trousers,shoe,sole=(.75,.74,.72),tip=None):return dict(skin=skin,blush=skin,lips=tuple(np.array(skin)*(.80,.55,.55)),lid=skin,nail=skin,hair=hair,tip=tip or hair,iris=(.05,.04,.04),jacket=(.85,.85,.85),rib=(.85,.85,.85),trousers=trousers,shoe=shoe,sole=sole,phones=(0,0,0),metal=(.4,.4,.4),glow=(0,0,0))
st=lambda **k:dict(height=1.8,phones=False,locks=26,lockw=.34,**k)
DARK=(.08,.06,.05)
CROWD={
 'neon':[(f(.1,.8,.2),col(SK[0],(.30,.17,.09),(.10,.11,.15),(.85,.85,.85)),st(hair='long',sleeve=.30,neck=.8,seed=3),'wave'),
  (m(.0,.7,.3),col(SK[3],(.20,.13,.08),(.16,.20,.30),(.80,.80,.82)),st(hair='swept',sleeve=.62,neck=.5,seed=4),'pump'),
  (f(.8,.7,.1,.2),col(SK[2],DARK,(.12,.10,.14),(.30,.75,.80)),st(hair='bob',sleeve=.12,neck=.9,seed=5),'clap'),
  (m(.7,.8),col(SK[1],DARK,(.09,.09,.10),(.70,.25,.30)),st(hair='swept',sleeve=1,seed=6),'groove')],
 'ibiza':[(f(.0,.8,.2),col(SK[3],(.62,.45,.24),(.75,.70,.62),(.55,.38,.24)),st(hair='long',sleeve=.08,neck=1.0,shorts=True,seed=7),'wave'),
  (m(.1,.7,.3),col(SK[1],(.35,.23,.13),(.80,.42,.30),(.85,.83,.78)),st(hair='swept',sleeve=.10,neck=.8,shorts=True,seed=8),'pump'),
  (f(.7,.8,.1,.1),col(SK[2],DARK,(.20,.45,.50),(.85,.80,.70)),st(hair='bob',sleeve=.10,neck=.9,shorts=True,seed=9),'clap'),
  (m(.6,.8,.0,.2),col(SK[2],DARK,(.72,.66,.54),(.40,.28,.20)),st(hair='swept',sleeve=.60,neck=1.2,shorts=True,seed=10),'groove')],
 'metal':[(m(.0,.7,.3),col(SK[0],(.24,.15,.09),(.11,.12,.16),(.07,.07,.07),(.12,.12,.12)),st(hair='long',sleeve=.55,neck=.5,beard=.8,seed=12),'bang'),
  (f(.05,.8,.2),col(SK[0],(.10,.05,.06),(.07,.07,.08),(.07,.07,.07),(.12,.12,.12),(.40,.05,.07)),st(hair='long',sleeve=.10,neck=.8,seed=13),'horns'),
  (m(.4,.7,.0,.3),col(SK[1],DARK,(.08,.08,.09),(.09,.08,.08),(.14,.14,.14)),st(hair='swept',sleeve=.55,neck=.5,beard=1.,seed=14),'pump'),
  (f(.5,.8,.1,.1),col(SK[2],DARK,(.14,.09,.09),(.07,.07,.07),(.12,.12,.12)),st(hair='bob',sleeve=.35,neck=.6,seed=15),'bang')]}
BUDGET=dict(skin=480,eye=16,hair=240,locks=9999,cloth=430,leather=130)

FAR={0:110,1:0,2:0,3:110,4:96,5:36,6:80,7:40}
def far(V,F,part):
    """Distant body: about 450 triangles that reuse vertices of the full one, so poses, clothes and light are shared."""
    group=np.where(part<=2,0,part);out=[]
    for g,want in FAR.items():
        f=F[group[F[:,0]]==g]
        if not want or not len(f):continue
        ids=np.unique(f);m=np.zeros(len(V),int);m[ids]=np.arange(len(ids));v=V[ids]
        if len(f)>want:
            v2,f2=fs.simplify(v.astype('f4'),m[f].astype('i4'),target_count=want,agg=5);near=((v2[:,None]-v[None])**2).sum(2).argmin(1);f=ids[near[f2]]
            f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
        out.append(f)
    return np.concatenate(out)

def rot(x=0,y=0,z=0):
    c,s=np.cos,np.sin;X=np.array([[1,0,0],[0,c(x),-s(x)],[0,s(x),c(x)]]);Y=np.array([[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]]);Z=np.array([[c(z),-s(z),0],[s(z),c(z),0],[0,0,1]]);return Y@X@Z
def between(a,b):
    a,b=a/np.linalg.norm(a),b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c+1e-9)
SIDE=dict(l=1,r=-1)
# Clips are two beats long, four half-beat keys; even keys are on the beat. LOW fits calm music, HIGH the choruses.
LOW=dict(neon=['sway','bounce','claplow','groove','phone'],ibiza=['sway','groove','claplow','bounce','phone'],metal=['nod','bounce','sway','claplow','phone'])
HIGH=dict(neon=['wave','clap','pumpr','pumpl','swing','cheer','jump'],ibiza=['wave','swing','clap','pumpl','pumpr','cheer','jump'],metal=['bang','pumpr','pumpl','bangfist','horns','jump','cheer'])
EXTRA=dict(metal=['mosh']) # last: only for people in the pit
HORNS=[f'{f}_0{j}_{q}' for q in 'lr' for f in('middle','ring') for j in(1,2)] # fingers that fold in the sign of the horns; the others follow the hand
def action(name,k,rnd):
    """Body turns and wrist targets (metres, 1.8 m tall, facing +z). rnd: small fixed differences so two bodies never do a move alike."""
    beat=k%2==0;s=[1,0,-1,0][k];T={};a=rnd[0];bob=(.045 if beat else .008)*a;lean,nod,sway=.04,.06*beat,.042*s*a;up=0 if beat else .06*a;h=rnd[1];w=rnd[2];tilt=rnd[3];H={}
    out={q:(SIDE[q],-.7,-.35) for q in 'lr'};hang=dict(l=((.27,.90,.04+.05*s),(.2,-.2,-1)),r=((-.27,.90,.04-.05*s),(-.2,-.2,-1)));waist={q:((SIDE[q]*(.27+w),1.12+h+.05*s*SIDE[q],.27),out[q]) for q in 'lr'}
    raised=lambda q,y,x=.24,z=.14:((SIDE[q]*(x+w),y+h,z),(SIDE[q],-.25,.15))
    if name=='rest':bob,lean,nod,sway=.004,.02,.02,.016*s;H=hang
    elif name=='sway':bob*=.6;sway*=1.5;H=hang
    elif name=='nod':bob*=.5;nod=.24*beat-.02;H=hang
    elif name=='bounce':H=waist;bob*=.9
    elif name=='groove':sway*=1.5;H={q:((SIDE[q]*(.25+w+.05*s*SIDE[q]),1.20+h+.13*s*SIDE[q],.28),out[q]) for q in 'lr'}
    elif name=='claplow':d=.05 if beat else .20;H={q:((SIDE[q]*d,1.28+h,.35),(SIDE[q],-.5,-.3)) for q in 'lr'};bob*=.7
    elif name=='wave':H={q:((SIDE[q]*(.25+w)+.13*s,1.92+h+up*.5,.12),(SIDE[q],-.2,.1)) for q in 'lr'}
    elif name=='swing':H={q:((SIDE[q]*.22+.24*s,1.84+h-.05*abs(s),.14),(SIDE[q],-.2,.1)) for q in 'lr'};sway*=2
    elif name=='clap':d=.05 if beat else .23;H={q:((SIDE[q]*d,1.86+h-(0 if beat else .03),.16),(SIDE[q],-.4,.1)) for q in 'lr'}
    elif name in('pumpr','pumpl'):q=name[-1];o='l' if q=='r' else 'r';H={q:raised(q,1.70 if beat else 1.96),o:(waist if tilt>0 else hang)[o]}
    elif name=='phone':H=dict(r=((-.16+.17*s,1.90+h-.03*abs(s),.20),(-1,-.3,.1)),l=waist['l'] if tilt>0 else hang['l']);sway*=1.7;bob*=.4
    elif name=='jump':H={q:raised(q,1.62 if beat else 1.93,.20,.22) for q in 'lr'};bob*=1.9 # the flight itself is added by ultra-dance.js
    elif name=='cheer':H=dict(l=raised('l',1.88+.03*s,.38,.05),r=raised('r',1.86-.03*s,.40,.05));bob*=1.2
    elif name=='bang':nod=.60*beat-.08;lean=.20;H=waist
    elif name=='horns':q='r' if tilt>-.3 else 'l';o='l' if q=='r' else 'r';nod=.22*beat-.05;H={q:raised(q,1.80 if beat else 1.98,.22,.16),o:raised(o,1.76 if beat else 1.92,.27,.14) if abs(tilt)>.6 else waist[o]};bob*=1.2
    elif name=='mosh':lean=.34;nod=.16*beat-.20;sway*=1.8;bob*=1.5;H={q:((SIDE[q]*(.30+w),1.24+h+.10*s*SIDE[q],.30+.06*s*SIDE[q]),(SIDE[q],.25,-.1)) for q in 'lr'} # elbows out, one knee after the other
    elif name=='bangfist':nod=.42*beat-.06;lean=.14;q='r' if tilt>0 else 'l';o='l' if q=='r' else 'r';H={q:raised(q,1.80 if beat else 1.92),o:waist[o]}
    high=name in('wave','swing','clap','cheer','jump');y=.16*s*a;tz=tilt*.05
    T.update(pelvis=(0,y*.5,-sway*1.6),spine_01=(lean*.4,-y*.2,sway),spine_02=(lean*.35+nod*.15,-y*.2,sway),spine_03=(lean*.25+nod*.2,-y*.2,sway*.6),neck_01=(nod*.4-(.10 if high else 0),tz,-sway*.6+tz),head=(nod*.6-.04,tz*2-y*.3,-sway+tz))
    for q in 'lr':
        o=SIDE[q];lift=(.42 if name=='mosh' else .10)*max(0,o*s)*a;T['thigh_'+q]=(-bob*2.6-lift,0,o*.035+sway*1.1);T['calf_'+q]=(bob*5.2+lift*2,0,0);T['foot_'+q]=(-bob*2.6-lift*.6,0,-o*.035-sway*.3)
    return T,H,(sway*.9,-bob,0)
def turn(axis,a):
    x,y,z=axis/np.linalg.norm(axis);K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]);return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*(K@K)
def palm(J,q):
    """Along the hand, across it and out of the palm, in the resting position."""
    a=J['hand_'+q];d=a-J['lowerarm_'+q];d/=np.linalg.norm(d);x=J['index_01_'+q]-J['pinky_01_'+q];x-=d*(x@d);x/=np.linalg.norm(x);n=np.cross(d,x);return d,x,n*(-1 if (J['thumb_02_'+q]-a)@n<0 else 1)
def horns(J,T,H,root):
    """Index and little finger up, the two between folded, the palm towards the stage."""
    R,_=pose(J,T,H,root)
    for q,(t,_) in H.items():
        if t[1]<1.5:continue
        d,_,n=palm(J,q);A=R['lowerarm_'+q];w=A.T@np.array([0,0,1.]);w-=d*(w@d);a=math.atan2(np.cross(n,w)@d,n@w);T['hand_'+q]=turn(d,a);k=np.cross(d,n)
        for f in('middle','ring'):T[f'{f}_01_{q}']=turn(k,1.75);T[f'{f}_02_{q}']=turn(k,1.5)
    return T
def pose(J,T,H,root):
    R,P={},{}
    def fk(names=BONES):
        for b in names:
            p=RIG[b]['parent'];L=rot(*T[b]) if not isinstance(T.get(b),np.ndarray) and b in T else T.get(b,np.eye(3));pr=R[p] if p else np.eye(3);R[b]=pr@L;P[b]=(P[p]+pr@(J[b]-J[p])) if p else J[b]+np.array(root)
    fk()
    for q,(t,pole) in H.items():
        U,F_,W=J['upperarm_'+q],J['lowerarm_'+q],J['hand_'+q];u,f_=F_-U,W-F_;l1,l2=np.linalg.norm(u),np.linalg.norm(f_);S=P['upperarm_'+q];to=np.array(t,float)-S;d=min(np.linalg.norm(to),(l1+l2)*.985);to/=np.linalg.norm(to)
        c=np.clip((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1);b_=np.array(pole,float);b_-=to*(b_@to);b_/=np.linalg.norm(b_);e=to*l1*c+b_*l1*math.sqrt(1-c*c)
        pr=R[RIG['upperarm_'+q]['parent']];A=between(u,pr.T@e);T['upperarm_'+q]=A;T['lowerarm_'+q]=between(f_,(pr@A).T@(to*d-e));T.setdefault('hand_'+q,np.eye(3))
    fk();return R,P
def person(mix,colors,style,clips,hatKind):
    c=B['performer']('crowd',mix,colors,style,True,True);sc,fl=c['scale'],c['floor'];tx=lambda v:(np.asarray(v)-[0,fl,0])*sc;J={b:tx(v) for b,v in c['J'].items()}
    inv={v:k for k,v in B['MAT'].items()};groups={}
    for q in c['parts']:
        if q is c['locks'] and c['swept']:continue # short hair is one lifted shell; loose strands would be torn by the reduction
        groups.setdefault('top' if q is c['top'] else 'locks' if q is c['locks'] else inv[int(q.M[0])],[]).append(q)
    PP,FF,CC,CL,WW,TT=[],[],[],[],[],[];n0=0;PART=dict(top=3,cloth=4,leather=5,hair=6,locks=6,eye=8)
    for g,L in groups.items():
        V=np.concatenate([tx(q.P) for q in L]);o=np.cumsum([0]+[len(q.P) for q in L]);Q=np.concatenate([q.Q+o[i] for i,q in enumerate(L)]);C=np.concatenate([q.C for q in L]);W=np.concatenate([q.W for q in L])[:,:nb]
        F=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]);F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
        want=BUDGET.get('cloth' if g=='top' else g,60)
        v2,f2=fs.simplify(V.astype('f4'),F.astype('i4'),target_count=want,agg=4) if len(F)>want else (V,F)
        near=np.concatenate([((v2[i:i+400,None]-V[None])**2).sum(2).argmin(1) for i in range(0,len(v2),400)])
        PP.append(v2);FF.append(f2+n0);CC.append(C[near]);CL.append(np.full(len(v2),float(g=='top')));TT.append(np.full(len(v2),PART.get(g,0)));WW.append(W[near]);n0+=len(v2)
    V,F,C,cl,W=map(np.concatenate,(PP,FF,CC,CL,WW));V=V.astype(float);F=F.astype(int)
    part=np.concatenate(TT);main=np.array([BONES[i] for i in W.argmax(1)]);isSkin=part==0
    part[isSkin&np.array([b[:-2] in('upperarm','lowerarm') for b in main])]=1;part[isSkin&np.array([b.startswith(('thigh','calf','foot','ball')) for b in main])]=2
    hp,hf,line=hat(hatKind,V,part);alt=np.arange(len(V));skinHead=np.where((part==0)&(V[:,1]>1.5))[0];hairTop=np.where(((part==6)|(part==7))&(V[:,1]>line-.004))[0]
    alt[hairTop]=skinHead[((V[hairTop,None]-V[None,skinHead])**2).sum(2).argmin(1)] # under a hat the hair lies against the scalp
    F=np.concatenate([F,hf+len(V)]);alt=np.concatenate([alt,len(V)+np.arange(len(hp))]);V=np.concatenate([V,hp]);C=np.concatenate([C,np.full((len(hp),3),.5)]);cl=np.concatenate([cl,np.zeros(len(hp))]);part=np.concatenate([part,np.full(len(hp),7)])
    hw=np.zeros((len(hp),W.shape[1]));hw[:,BONES.index('head')]=1;W=np.concatenate([W,hw])
    keep=[b for b in BONES if b in HORNS and 'horns' in clips or not any(b.startswith(t) for t in ('thumb','index','middle','ring','pinky'))];w=np.zeros((len(V),len(keep))) # fingers follow the hand
    for i,b in enumerate(BONES):
        while b not in keep:b=RIG[b]['parent']
        w[:,keep.index(b)]+=W[:,i]
    top=np.argsort(-w,1)[:,:4];tw=np.take_along_axis(w,top,1);tw/=tw.sum(1,keepdims=True);w=np.zeros_like(w);np.put_along_axis(w,top,tw,1)
    M=[];D=np.array([-1,1,-1]);r=np.random.default_rng(style['seed'])
    for name in clips:
        rnd=(r.uniform(.85,1.2),r.uniform(-.05,.05),r.uniform(-.02,.05),r.uniform(-1,1))
        for k in range(4):
            T,H,root=action(name,k,rnd);T=horns(J,dict(T),H,root) if name=='horns' else T;R,Po=pose(J,dict(T),H,root);v=sum(w[:,i:i+1]*((V-J[b])@R[b].T+Po[b]) for i,b in enumerate(keep));low=v[:,1].min()
            for b in keep: # the crowd faces the stage at -z
                t=(Po[b]-R[b]@J[b]-[0,low,0])*D+[0,0,-.06];M.append(np.concatenate([D[:,None]*R[b],t[:,None]],1).ravel())
    a=J['hand_r'];d=a-J['lowerarm_r'];d/=np.linalg.norm(d);across=J['index_01_r']-J['pinky_01_r'];across-=d*(across@d);across/=np.linalg.norm(across);out=np.cross(d,across);out*=-1 if (J['thumb_02_r']-a)@out<0 else 1
    hand=dict(bone=keep.index('hand_r'),at=(a+d*.11+out*.046).round(4).tolist(),up=d.round(4).tolist(),side=across.round(4).tolist()) # where a held phone sits, palm side
    return V,F,C,cl,top,tw,np.array(M),len(keep),hand,part,alt
HAT=dict(neon=['cap','back','beanie','cap'],ibiza=['straw','cap','bucket','back'],metal=['beanie','cap','back','beanie'])
def hat(kind,V,part):
    """Closed low-polygon headwear around the head (and short hair), facing +z. Returns points, faces, brim line."""
    face=V[(part==0)&(V[:,1]>1.5)];top=face[:,1].max();y0=top-.105;m=(V[:,1]>y0)&((part==0)|(part>=6));H=V[m&(part==0)];cz=(H[:,2].min()+H[:,2].max())/2
    rx=np.abs(H[:,0]).max()+.016;rz=(H[:,2].max()-H[:,2].min())/2+.016;ry=.105+.022;n=12;P,F=[],[]
    if kind=='beanie':y0-=.012;ry+=.03
    rings=[(1.02,-.012),(1.0,.35),(.80,.72),(.42,.95)] if kind!='straw' else [(1.02,-.012),(.98,.45),(.90,.90),(.45,1.0)]
    for a,h in rings:
        for i in range(n):t=2*np.pi*i/n;P.append((np.sin(t)*rx*a,y0+h*ry,cz+np.cos(t)*rz*a))
    P.append((0,y0+ry,cz))
    for q in range(3):
        for i in range(n):a,b=q*n+i,q*n+(i+1)%n;F+=[(a,b,b+n),(a,b+n,a+n)]
    F+=[(3*n+i,3*n+(i+1)%n,4*n) for i in range(n)]
    def brim(ts,out,drop,loop):
        k=len(P);m_=len(ts)
        for lift in (.004,-.006):
            for t,o in zip(ts,out):
                for e in (0,1):P.append((np.sin(t)*(rx*.98+o*e),y0+lift-drop*e,cz+np.cos(t)*(rz*.98+o*e)))
        for i in range(m_ if loop else m_-1):
            j=(i+1)%m_;a,b,c,d=k+2*i,k+2*i+1,k+2*j+1,k+2*j;u=2*m_;F.extend([(a,b,c),(a,c,d),(a+u,c+u,b+u),(a+u,d+u,c+u),(b,b+u,c+u),(b,c+u,c)])
    if kind in('cap','back'):
        t0=0 if kind=='cap' else np.pi;ts=np.linspace(-1.05,1.05,6);brim(ts+t0,.075*np.cos(ts*1.15)**.6,.014,False)
    if kind in('straw','bucket'):ts=2*np.pi*np.arange(n)/n;brim(ts,np.full(n,.105 if kind=='straw' else .05),.012 if kind=='straw' else .035,True)
    return np.array(P),np.array(F),y0
def pack(a,t):return base64.b64encode(np.ascontiguousarray(a).astype(t).tobytes()).decode()
for venue,cast in CROWD.items():
    if only and venue!=only:continue
    out=[];clips=['rest']+LOW[venue]+HIGH[venue]+EXTRA.get(venue,[])
    for mix,colors,style,act in cast:
        V,F,C,cl,top,tw,M,n,hand,part,alt=person(mix,colors,style,clips,HAT[venue][len(out)]);assert np.abs(V).max()<2.6 and np.abs(M).max()<4
        out.append(dict(name=act,low=len(LOW[venue]),clips=clips,hand=hand,bones=n,vertices=len(V),triangles=len(F),p=pack(np.round(V/2.6*32767),'<i2'),b=pack(top,'u1'),w=pack(np.round(tw*255),'u1'),m=pack(np.round(M/4*32767),'<i2'),c=pack(np.round(np.clip(C,0,1)*255),'u1'),hat=HAT[venue][len(out)],part=pack(part,'u1'),alt=pack(alt,'<u2'),i=pack(F,'<u2'),far=pack(far(V,F,part),'<u2')));print(venue,act,len(V),len(F),n,'bones',len(far(V,F,part)),'far')
    t='/* CC0 1.0. Derived from the MakeHuman base mesh, targets and rig (makehumancommunity.org); clothes, hair and poses are original. Built by tools/build-crowd.py */\n(globalThis.BBUltraCrowd||={})['+json.dumps(venue)+']='+json.dumps(out,separators=(',',':'))+';\n';(OUT/f'ultra-crowd-{venue}.js').write_text(t);print(venue,len(t)//1024,'KB')
