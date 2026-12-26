#!/usr/bin/env python3
"""Bake the Ultra performers from MakeHuman CC0 data. See GRAPHICS_ASSETS.md.
   python3 -I tools/build-performer.py --data DIR [--check-only]
DIR is src/mpfb/data of github.com/makehumancommunity/mpfb2 (assets: CC0 1.0). Only data files are read, no code is run.
Output: app/src/main/assets/www/graphics/ultra-performer-<id>.js, a quantised skinned mesh with per-vertex material."""
import argparse,base64,gzip,io,json,math,struct
from pathlib import Path
import numpy as np
from PIL import Image
ap=argparse.ArgumentParser();ap.add_argument('--data',required=True);ap.add_argument('--out');ap.add_argument('--only');ap.add_argument('--paint',help='also save the face pictures here');A=ap.parse_args()
D=Path(A.data);OUT=Path(A.out) if A.out else Path(__file__).resolve().parents[1]/'app/src/main/assets/www/graphics'
import importlib.util
_sp=importlib.util.spec_from_file_location('face_paint',Path(__file__).with_name('face_paint.py'));face_paint=importlib.util.module_from_spec(_sp);_sp.loader.exec_module(face_paint)
MAT=dict(skin=0,cloth=1,leather=2,hair=3,eye=4,metal=5,glow=6)

# ---------- source ----------
V,UV,F=[],[],{};cur=None
for l in open(D/'3dobjs/base.obj'):
    p=l.split()
    if not p:continue
    if p[0]=='v':V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt':UV.append([float(x) for x in p[1:3]])
    elif p[0]=='g':cur=p[1]
    elif p[0]=='f':F.setdefault(cur,[]).append([tuple(int(y)-1 for y in q.split('/')[:2]) for q in p[1:]])
BASE=np.array(V);UV=np.array(UV)
def target(name):
    d=np.zeros_like(BASE)
    with gzip.open(D/'targets'/(name+'.target.gz'),'rt') as f:
        for l in f:
            p=l.split()
            if len(p)==4 and p[0]!='#':d[int(p[0])]=[float(x) for x in p[1:]]
    return d
RIG=json.load(open(D/'rigs/standard/rig.game_engine.json'));RIG=RIG.get('bones',RIG)
WGT=json.load(open(D/'rigs/standard/weights.game_engine.json'))['weights']
BONES=[];
def add(n):
    if n in BONES:return
    if RIG[n]['parent']:add(RIG[n]['parent'])
    BONES.append(n)
for n in RIG:add(n)
W0=np.zeros((len(BASE),len(BONES)))
for b,l in WGT.items():
    for i,w in l:W0[i,BONES.index(b)]=w
# Facial expressions travel with the skin weights through every mesh step, as extra columns (x, y, z per expression).
FACE=dict(smile={'mouth-corner-puller':1.,'mouth-part-later':.25,'eye-*-slit':.22},blink={'eye-*-closure':1.},brow={'eyebrows-*-up':.8,'eyebrows-*-inner-up':.35,'eye-*-opened-up':.35},
 frown={'eyebrows-*-down':1.,'nose-*-elevation':.45,'eye-*-slit':.35},jaw={'mouth-open':1.},
 grit={'mouth-retraction':.55,'mouth-part-later':.55,'mouth-upward-retraction':.35,'nose-*-elevation':.7,'eye-*-slit':.45,'eyebrows-*-down':.35},
 sing={'mouth-open':.85,'mouth-elevation':.45,'mouth-depression':.55,'nose-*-dilatation':.6,'eyebrows-*-inner-up':.75,'eyebrows-*-extern-up':.15,'eye-*-slit':.65},
 smirk={'mouth-corner-puller':1.,'eyebrows-left-up':.7,'eyebrows-left-extern-up':.4,'eye-*-slit':.25})
def units(d):
    o=np.zeros_like(BASE)
    for n,w in d.items():
        for q in ([n.replace('*','left'),n.replace('*','right')] if '*' in n else [n]):o+=target('expression/units/caucasian/'+q)*w
    return o
def half(d,sign=1): # one side of the face only, blended across the middle
    t=np.clip(BASE[:,0]*sign/.24+.5,0,1);return d*(.12+.88*t*t*(3-2*t))[:,None]
W=np.hstack([W0]+[half(units(d)) if n=='smirk' else units(d) for n,d in FACE.items()]);NW=W.shape[1]
CUBE={g:sorted({v for f in q for v,_ in f}) for g,q in F.items() if g.startswith('joint')}

# ---------- mesh helpers ----------
class Mesh:
    def __init__(s,P,Q,W,C,M):s.P,s.Q,s.W,s.C,s.M=P,Q,W,C,M   # quads (triangles repeat the last index)
def normals(P,Q):
    n=np.cross(P[Q[:,2]]-P[Q[:,0]],P[Q[:,3]]-P[Q[:,1]]);N=np.zeros_like(P)
    for k in range(4):np.add.at(N,Q[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def take(P,quads,W,col,mat):
    ids=np.unique(quads);m=np.full(len(P),-1);m[ids]=np.arange(len(ids))
    return Mesh(P[ids].copy(),m[quads],W[ids].copy(),np.tile(np.array(col,float),(len(ids),1)),np.full(len(ids),MAT[mat],float)),ids
def edges(Q):
    e=np.concatenate([Q[:,[k,(k+1)%4]] for k in range(4)]);e=e[e[:,0]!=e[:,1]];return e
def subdivide(m,rounds=1):
    """Catmull-Clark on quads, open borders kept sharp; attributes follow the same averaging."""
    for _ in range(rounds):
        n=len(m.P);X=np.hstack([m.P,m.W,m.C,m.M[:,None]]);Q=m.Q
        e=edges(Q);key=np.sort(e,axis=1);uq,inv,cnt=np.unique(key,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel()
        fc=X[Q].mean(1);mid=X[uq].mean(1);side=np.concatenate([np.arange(len(Q))]*4)
        fs=np.zeros_like(mid);np.add.at(fs,inv,fc[side]);ep=np.where((cnt==2)[:,None],(mid*2+fs)/4,mid)
        border=np.zeros(n,bool);border[uq[cnt==1].ravel()]=True
        val=np.zeros(n);Fa=np.zeros_like(X);Ra=np.zeros_like(X)
        for k in range(4):np.add.at(val,Q[:,k],1);np.add.at(Fa,Q[:,k],fc)
        ec=np.zeros(n)
        for k in range(2):np.add.at(Ra,uq[:,k],mid);np.add.at(ec,uq[:,k],1)
        v=np.maximum(val,1)[:,None];new=(Fa/v+2*Ra/np.maximum(ec,1)[:,None]+(v-3)*X)/v
        bs=np.zeros_like(X);bn=np.zeros(n)
        for a,b in uq[cnt==1]:bs[a]+=X[b];bs[b]+=X[a];bn[a]+=1;bn[b]+=1
        bs*=(2/np.maximum(bn,1))[:,None]   # patches that meet in one corner have four border edges there
        new[border]=(X[border]*6+bs[border])/8
        E=inv.reshape(4,-1).T+n;C=np.arange(len(Q))+n+len(uq)
        nq=np.concatenate([np.stack([Q[:,k],E[:,k],C,E[:,(k+3)%4]],1) for k in range(4)])
        Y=np.vstack([new,ep,fc]);w=m.W.shape[1];m=Mesh(Y[:,:3],nq,Y[:,3:3+w],Y[:,3+w:6+w],Y[:,6+w])
    return m
def smooth(m,rounds,lam=.5,mask=None):
    e=edges(m.Q);n=len(m.P);deg=np.zeros(n)
    for a,b in((0,1),(1,0)):np.add.at(deg,e[:,a],1)
    for _ in range(rounds):
        s=np.zeros_like(m.P)
        for a,b in((0,1),(1,0)):np.add.at(s,e[:,a],m.P[e[:,b]])
        d=s/np.maximum(deg,1)[:,None]-m.P;m.P=m.P+d*lam*(1 if mask is None else mask[:,None])
    return m
def softNormals(m,rounds=6):
    """Normals averaged with their neighbours: thin quads along a cut edge would otherwise turn the hem into teeth."""
    n=normals(m.P,m.Q);e=edges(m.Q)
    for _ in range(rounds):
        s=n.copy()
        for a,b in((0,1),(1,0)):np.add.at(s,e[:,a],n[e[:,b]])
        n=s/np.maximum(np.linalg.norm(s,axis=1,keepdims=True),1e-9)
    return n
def trim(m,rounds=40):
    """Relax open borders along themselves, so hems and necklines are cut cleanly instead of following quad corners."""
    k,c=np.unique(np.sort(edges(m.Q),1),axis=0,return_counts=True);b=k[c==1];n=np.zeros(len(m.P))
    for a in(0,1):np.add.at(n,b[:,a],1)
    on=n>0
    for _ in range(rounds):
        s=np.zeros_like(m.P)
        for a in(0,1):np.add.at(s,b[:,a],m.P[b[:,1-a]])
        m.P[on]+=(s[on]/n[on][:,None]-m.P[on])*.5
    return m
def noise(P,f,seed=0):
    r=np.random.default_rng(seed);o=np.zeros(len(P))
    for k in range(6):
        d=r.normal(size=3);d/=np.linalg.norm(d);o+=np.sin(P@d*f*(1+.35*k)+r.uniform(0,6.28))/(1+.35*k)
    return o/3
def hemline(m,f,rounds=6):
    """Cut a garment along f=0 (inside is positive): what lies outside goes, and the open edge is moved onto the line, along the surface."""
    Q=m.Q[f(m.P)[m.Q].mean(1)>0];ids=np.unique(Q);k=np.full(len(m.P),-1);k[ids]=np.arange(len(ids));m=Mesh(m.P[ids].copy(),k[Q],m.W[ids],m.C[ids],m.M[ids])
    e,c=np.unique(np.sort(edges(m.Q),1),axis=0,return_counts=True);b=e[c==1];on=np.zeros(len(m.P),bool);on[b.ravel()]=True;N=normals(m.P,m.Q);start=m.P.copy()
    for _ in range(rounds):
        p=m.P[on];v=f(p);g=np.stack([(f(p+d)-f(p-d))/.02 for d in np.eye(3)*.01],1);n=N[on];g-=n*(g*n).sum(1)[:,None];step=g*(v/np.maximum((g*g).sum(1),.15))[:,None];l=np.linalg.norm(step,axis=1,keepdims=True);m.P[on]=p-step*np.minimum(1,.25/np.maximum(l,1e-9))
        s=np.zeros_like(m.P);t=np.zeros(len(m.P))
        for i,j in((0,1),(1,0)):np.add.at(s,b[:,i],m.P[b[:,j]]);np.add.at(t,b[:,i],1)
        m.P[on]+=.35*(s[on]/t[on][:,None]-m.P[on]) # evenly spaced along the edge
    # the cloth beside the edge follows, less and less
    move=m.P-start;E=edges(m.Q);deg=np.zeros(len(m.P));[np.add.at(deg,E[:,i],1) for i in(0,1)];d=move.copy()
    for _ in range(4):
        s=np.zeros_like(d);[np.add.at(s,E[:,i],d[E[:,j]]) for i,j in((0,1),(1,0))];d=np.where(on[:,None],move,s/deg[:,None])
    m.P=start+d;return m
def smoothstep(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def rigid(bone,P,Q,col,mat):
    w=np.zeros((len(P),NW));w[:,BONES.index(bone)]=1
    return Mesh(np.array(P,float),np.array(Q),w,np.tile(np.array(col,float),(len(P),1)),np.full(len(P),MAT[mat],float))
def lathe(profile,seg,origin,axis,bone,col,mat):
    """Surface of revolution; profile = [(radius,height)] along the axis."""
    a=np.array(axis,float);a/=np.linalg.norm(a);u=np.cross(a,[0,1,0] if abs(a[1])<.9 else [1,0,0]);u/=np.linalg.norm(u);v=np.cross(a,u)
    P=[np.array(origin)+a*h+(u*math.cos(t)+v*math.sin(t))*r for r,h in profile for t in np.arange(seg)*2*math.pi/seg]
    Q=[[i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j] for i in range(len(profile)-1) for j in range(seg)]
    return rigid(bone,P,Q,col,mat)
def tube(path,ra,rb,seg,bone,col,mat):
    """Flattened tube along a path in a plane x-y (used for the headphone band)."""
    path=np.array(path);P=[]
    for i,c in enumerate(path):
        t=path[min(i+1,len(path)-1)]-path[max(i-1,0)];t/=np.linalg.norm(t);b=np.array([0,0,1.]);n=np.cross(b,t);n/=np.linalg.norm(n)
        P+=[c+n*math.cos(a)*ra+b*math.sin(a)*rb for a in np.arange(seg)*2*math.pi/seg]
    Q=[[i*seg+j,(i+1)*seg+j,(i+1)*seg+(j+1)%seg,i*seg+(j+1)%seg] for i in range(len(path)-1) for j in range(seg)]
    return rigid(bone,P,Q,col,mat)

def quads(group,keep=None,P=None):
    q=np.array([[v for v,_ in f]+([f[-1][0]] if len(f)==3 else []) for f in F[group]])
    return q if keep is None else q[keep(P[q].mean(1))]

PICTURES={}
# Garments can be recoloured in the game: 1 top, 2 trousers, 3 shoes, 4 soles, carried in the low digits of the material byte.
def garb(m,n):m.M=m.M+n/40;return m
def picture(im,size):
    if im.width!=size:
        # halves apart, so that colour and relief do not meet
        n=im.width;o=Image.new('RGB',(size,2*size));[o.paste(im.crop((0,k*n,n,k*n+n)).resize((size,size),Image.LANCZOS),(0,k*size)) for k in (0,1)];im=o
    f=io.BytesIO();im.save(f,'JPEG',quality=90,subsampling=0,optimize=True);return base64.b64encode(f.getvalue()).decode()
def performer(id,mix,colors,style,lite=False,crowd=False):
    P=BASE.copy()
    for name,w in mix.items():
        for n in ([name.replace('*','l'),name.replace('*','r')] if '*' in name else [name]):P+=target(n)*w
    J={b:(P[CUBE[RIG[b]['head']['cube_name']]].mean(0) if RIG[b]['head'].get('cube_name') else np.zeros(3)) for b in BONES}
    tail={b:(P[CUBE[RIG[b]['tail']['cube_name']]].mean(0) if RIG[b]['tail'].get('cube_name') else J[b]) for b in BONES}
    parts=[];bodyN=normals(P,quads('body'));head,neck,wrist=J['head'],J['neck_01'],J['hand_l']
    short=style['sleeve']<1;sx=abs(wrist[0])+.02 if not short else abs(J['upperarm_l'][0])+(abs(J['lowerarm_l'][0])-abs(J['upperarm_l'][0]))*style['sleeve'];vneck=style.get('neck',0)
    knee=(J['thigh_l'][1]+J['calf_l'][1])/2
    arm=lambda c:(c[:,1]>knee)&(np.abs(c[:,0])>(sx-.45 if short else abs(wrist[0])-.55))
    # skin: head, neck and hands; the rest is inside clothing
    collar=neck[1]-(.30 if not short else 1.7)
    skinQ=quads('body',lambda c:(c[:,1]>collar)&(np.abs(c[:,0])<(1.35 if short else 1.7))|arm(c)|(style.get('shorts',False)&(c[:,1]<J['calf_l'][1]+1.3)&(c[:,1]>J['foot_l'][1])&(np.abs(c[:,0])<2.6)),P)
    crop=style.get('crop',0);waistY=J['pelvis'][1]+.25 # a short top: its lower edge this far above the waist, skin between it and the trousers
    if crop:skinQ=np.concatenate([skinQ,quads('body',lambda c:(c[:,1]>waistY+.35)&(c[:,1]<waistY+crop+.45)&(np.abs(c[:,0])<sx-.45),P)]);skinQ=np.unique(skinQ,axis=0)
    tank=None
    if style.get('scoop'): # a tank top: round neckline, lower in front than behind; armholes that keep to the shoulder and close under the arm
        def tank(p):
            v=.62+(vneck-.62)*smoothstep(neck[2]-.55,neck[2]+.25,p[:,2]);r=np.hypot(p[:,0]/style['scoop'],np.minimum(0,p[:,1]-neck[1])/v)
            return np.minimum(np.minimum((r-1)*min(style['scoop'],.9),sx-np.abs(p[:,0])-.42*(p[:,1]-J['upperarm_l'][1])),p[:,1]-waistY-crop)
    if tank:c_=P[skinQ].mean(1);skinQ=skinQ[(tank(c_)<.34)|(vneck>1.4)&(tank(c_)<1.)&(np.abs(c_[:,0])<.42)&(c_[:,2]>neck[2])&(c_[:,1]>neck[1]-vneck-.9)|(c_[:,1]>neck[1]+.3)] # nothing under the cloth that could show through it
    skin,ids=take(P,skinQ,W,colors['skin'],'skin');isHead=(skin.P[:,1]>(neck[1]-.2 if not short else collar-.1))&(np.abs(skin.P[:,0])<(1.22 if style.get('scoop') else 1.5)) # the seam to the finer head lies under the clothes
    uv=np.zeros((len(P),2))
    for f in F['body']:
        for v,t in f:uv[v]=UV[t]
    from PIL import Image
    def mask(n):
        im=np.asarray(Image.open(D/'textures'/f'mpfb_{n}.jpg').convert('L'),float)/255;h,w=im.shape
        return im[np.clip(((1-uv[ids,1])*h).astype(int),0,h-1),np.clip((uv[ids,0]*w).astype(int),0,w-1)]
    def tint(m,c,k=1):skin.C+=(np.array(c)-skin.C)*(m*k)[:,None]
    lipm=skin.P[(mask('lips')>.5)&(np.abs(skin.P[:,0])<.12)];lipZ=lipm[:,2].max();lipY=np.median(lipm[lipm[:,2]>lipZ-.10][:,1])
    tint(mask('lips'),colors['lips'],.9);tint(mask('eyelids'),colors['lid'],.45);tint(mask('ears'),colors['blush'],.25);tint(mask('fingernails'),colors['nail'],.9)
    # the mouth has an inside: whatever lies behind the lips is dark, with teeth in place
    # (flooded from a point deep in the mouth, with the lips as the border)
    rim_=mask('lips')>.35;e_=edges(skin.Q);seed_=np.where(~rim_&(skin.P[:,2]<lipZ-.35),((skin.P-[0,lipY,lipZ-.55])**2).sum(1),9e9).argmin();in_=np.zeros(len(rim_),bool);in_[seed_]=True
    for _ in range(60):
        n_=in_.copy();n_[e_[in_[e_[:,0]],1]]=True;n_[e_[in_[e_[:,1]],0]]=True;n_&=~rim_
        if (n_==in_).all():break
        in_=n_
    assert 20<in_.sum()<900 and np.abs(skin.P[in_,0]).max()<.8,('mouth cavity',in_.sum());skin.C[in_]=(.13,.0,.0) if not crowd else (.13,.03,.03);cavity=in_.astype(float);lipmask=mask('lips')
    for g_ in F:
        if 'teeth' in g_ and not crowd:t_,_=take(P,quads(g_),W,(.60,.57,.51),'leather' if not crowd else 'skin');parts.append(t_)
    # the face carries painted detail, so only the head is refined
    hq=isHead[skin.Q].all(1);whole=skin;headMesh,_=take(whole.P,whole.Q[hq],whole.W,(0,0,0),'skin');headMesh.C=whole.C[_];headMesh=headMesh if lite else subdivide(headMesh,1)
    hands,_=take(whole.P,whole.Q[~hq],whole.W,(0,0,0),'skin');hands.C=whole.C[_]
    if style.get('ink'):
        if not lite:hands=subdivide(hands,1)
        # tattoo sleeves: original flowing bands, denser toward the shoulder
        q=hands.P;al=(np.abs(q[:,0])-sx)/(abs(wrist[0])-sx);v=np.sin(q[:,1]*9+np.sin(q[:,0]*7)*1.6+noise(q,2.4,7)*3.2)+.6*np.sin(q[:,2]*13+q[:,0]*8+noise(q,3,8)*2)
        k=smoothstep(.25,.55,np.abs(v)-.35)*(np.abs(q[:,0])>sx-.4)*smoothstep(1.02,.90,al);hands.C+=(np.array([.10,.13,.15])-hands.C)*(k*.78)[:,None]
    if not crowd:
        fine,_=take(whole.P,whole.Q[hq],np.hstack([lipmask[:,None],cavity[:,None]]),(0,0,0),'skin');fine=subdivide(fine,1);T_=np.concatenate([fine.Q[:,[0,1,2]],fine.Q[:,[0,2,3]]])
        eq=np.concatenate([quads('helper-l-eye'),quads('helper-r-eye')]);ec=P[sorted({v for f in F['helper-l-eye'] for v,_ in f})].mean(0);frame=(0.,float(ec[1]-.34),1.02);size=256 if lite else 512
        if id not in PICTURES:PICTURES[id]=face_paint.paint(512,frame,fine.P,T_,fine.W,P,np.concatenate([eq[:,[0,1,2]],eq[:,[0,2,3]]]),colors,style.get('face',{}),style.get('seed',11))
        pic,marks_=PICTURES[id]
        if A.paint:pic.save(Path(A.paint)/f'face-{id}.png')
    parts.append(hands);skin=headMesh
    p=skin.P;eyeL=P[sorted({v for f in F['helper-l-eye'] for v,_ in f})].mean(0)
    front=smoothstep(.3,1.0,p[:,2]-head[2])
    cheek=np.exp(-(((np.abs(p[:,0])-.50)/.26)**2+((p[:,1]-eyeL[1]+.62)/.28)**2))*front;tint(cheek,colors['blush'],.22)
    # brows: a tapered arc painted where the mesh is dense enough to carry it
    bx=(np.abs(p[:,0])-.10)/.50;arc=eyeL[1]+.27+.09*np.sin(np.clip(bx,0,1)*2.4)-.05*bx;brow=((bx>-.05)&(bx<1.12))*np.exp(-((p[:,1]-arc)/(.044*(1.15-.65*np.clip(bx,0,1))))**2)*front;tint(np.clip(brow*1.2,0,1),colors.get('brow',colors['hair']),.68 if crowd else 0)
    if style.get('beard'):
        lm=whole.P[mask('lips')>.5];my=lm[:,1].mean();ax_=np.abs(p[:,0])
        jaw=smoothstep(my+.30,my-.06,p[:,1]-.55*np.clip(ax_-.42,0,.6))*smoothstep(-.10,.25,p[:,2]-head[2])*smoothstep(my-.92,my-.60,p[:,1]+.25*np.clip(ax_-.3,0,1))
        must=np.exp(-((p[:,1]-my-.21+.10*ax_)/.075)**2)*smoothstep(.46,.36,ax_)*front
        mouth=np.exp(-((p[:,1]-my)/.12)**4-(p[:,0]/.34)**4)*front;b=np.clip(np.maximum(jaw,must)-mouth*1.3,0,1)*style['beard'];tint(b,np.array(colors['hair'])*1.1,.93);N_=normals(skin.P,skin.Q);skin.P+=N_*(b*.055*(1+.5*noise(p,16,4)))[:,None];p=skin.P
    # scalp shade under the hair
    hairline=eyeL[1]+.66
    scalp=smoothstep(hairline-.08,hairline+.12,p[:,1]+.55*np.clip(head[2]+.35-p[:,2],0,2)*(p[:,1]>head[1]+.1));tint(scalp,np.array(colors['hair'])*.8,.95)
    parts.append(skin)
    # eyes
    for s in 'lr':
        q=quads(f'helper-{s}-eye');e,_=take(P,q,W,(.86,.86,.88),'eye');c=e.P.mean(0);r=np.linalg.norm(e.P-c,axis=1).max()
        e=e if lite else subdivide(e,1);d=(e.P-c)/r;a=np.hypot(d[:,0]-(.04 if s=='l' else -.04),d[:,1]);f=d[:,2]>0
        e.C[(a<.52)&f]=colors['iris'];e.C[(a<.24)&f]=(.01,.01,.012);parts.append(e)
        lq=np.concatenate([quads(g) for g in F if g.startswith(f'helper-{s}-eyelashes')]);l_,_=take(P,lq,W,(.02,.018,.02),'hair');parts.append(l_) if not crowd else None
    # hair: a layered shell over the scalp, parted and pushed back, with strand-direction relief
    def ishair(c):
        back=np.clip(head[2]+.30-c[:,2],0,3)
        line=hairline-np.minimum(back*1.05,1.55);side=(np.abs(c[:,0])>.62)&(np.abs(c[:,2]-(head[2]+.12))<.36)&(c[:,1]<eyeL[1]+.18)
        return (c[:,1]>line)&(c[:,1]>head[1]+.02)&~side
    hs,hid=take(P,quads('body',ishair,P),W,colors['hair'],'hair');hs=subdivide(hs,0 if lite else 1);N=normals(hs.P,hs.Q)
    q=hs.P;top=smoothstep(eyeL[1]+.5,eyeL[1]+1.35,q[:,1]);edge=np.zeros(len(q));e=edges(hs.Q);_,inv,cnt=np.unique(np.sort(e,1),axis=0,return_inverse=True,return_counts=True);edge[e[cnt[inv.ravel()]==1].ravel()]=1
    near=1-edge
    for _ in range(3):
        s=np.zeros(len(q));k=np.zeros(len(q));np.add.at(s,e[:,0],near[e[:,1]]);np.add.at(k,e[:,0],1);near=np.minimum(near,.35+s/np.maximum(k,1)*.65);near[edge>0]=0
    ang=np.arctan2(q[:,0]-.18,q[:,2]-head[2]+1.6);strand=np.sin(ang*64+noise(q,3,3)*2.2)*.5+np.sin(ang*27+noise(q,2,5)*3)*.5
    vol=style.get('vol',1.);lift=.05+.05*top*vol
    cutSide=style.get('undercut',0);shaved=smoothstep(-.16,-.26,q[:,0]*cutSide)*smoothstep(eyeL[1]+1.35,eyeL[1]+1.20,q[:,1]) if cutSide else np.zeros(len(q));lift=lift*(1-shaved)+.006*shaved
    if crowd:lift=.09+(.24*top if style['hair']=='swept' else .10*top)
    hs.P=q+N*((lift+.02*strand*(.4+top))*near)[:,None];hs.C*=(.55+.25*np.clip(strand*.5+.5,0,1))[:,None];hs.C+=(np.array(colors['skin'])*.54+np.array(colors['hair'])*.35+.03*noise(q,30,8)[:,None]-hs.C)*shaved[:,None];parts.append(hs)
    # Locks: guide curves grown from the scalp, falling under gravity and kept outside head, neck, shoulders and clothes.
    kind=style['hair'];rng=np.random.default_rng(style.get('seed',11));cand=np.where((near>.3)&(shaved<.3))[0];roots=cand[rng.permutation(len(cand))];want=style.get('locks',(150 if lite else 340) if kind!='swept' else (170 if lite else 420))
    picked=[];gap=.17 if lite else .10
    for g_ in (gap,gap*.6,gap*.35):
        for c in roots:
            if len(picked)>=want:break
            if all(((hs.P[c]-hs.P[o])**2).sum()>g_*g_ for o in picked) :picked.append(c)
        roots=np.array([c for c in roots if c not in set(picked)])
    R0=hs.P[picked];N0=N[picked];part_=style.get('part',.18);sd=(np.full(len(R0),float(cutSide)) if cutSide else np.where(R0[:,0]>part_,1.,-1.))[:,None];up=np.clip((R0[:,1]-eyeL[1]-.3)/1.0,0,1)[:,None];fz=np.clip((R0[:,2]-head[2]-.2)/.9,0,1)[:,None]
    jit=rng.normal(size=R0.shape);choppy=style.get('choppy',0.)*rng.uniform(-.3,1,len(R0))
    if kind=='swept':vel=np.array([.18,.35,-1.])*1.+N0*(.75+.6*fz)+jit*.16;Lh=.46+.50*fz[:,0]*vol+.30*up[:,0]+rng.uniform(-.06,.10,len(R0));grav=.10
    else:back_=smoothstep(head[2]+.15,head[2]-.45,R0[:,2])[:,None];vel=np.concatenate([sd*(.9+.3*up)*(1-back_)+N0[:,:1]*.7*back_,np.full_like(sd,.10),-.55-.1*fz],1)+N0*.25*vol+jit*.10;Lh=np.full(len(R0),9.);grav={'bob':.34,'long':.62}[kind]
    endY={'bob':eyeL[1]-1.02,'long':neck[1]-2.1}.get(kind,-99);seg=6 if lite else 10;step=.17 if kind=='swept' else {'bob':.30,'long':.52}[kind]*(10/seg if lite else 1)*.72
    if kind=='swept':step=(Lh/seg)[:,None]
    C0=P[np.unique(quads('body',lambda c:(c[:,1]>neck[1]-3.2)&(np.abs(c[:,0])<2.6),P))];ids_=np.unique(quads('body',lambda c:(c[:,1]>neck[1]-3.2)&(np.abs(c[:,0])<2.6),P));CN=bodyN2=normals(P,quads('body'))[ids_]
    lay=rng.uniform(.06,.22,len(R0));x=R0.copy();vel/=np.linalg.norm(vel,axis=1,keepdims=True);path_=[R0-N0*.03];alive=np.ones(len(R0))
    faceTop=eyeL[1]+.62
    for k in range(seg):
        vel=vel+np.array([0,-grav*(1+.25*k),0]) if kind!='swept' else vel+np.array([.02,-.05*k,-.05]);vel/=np.linalg.norm(vel,axis=1,keepdims=True);nx=x+vel*step
        d2=((nx[:,None]-C0[None])**2).sum(2);ni=d2.argmin(1);h_=((nx-C0[ni])*CN[ni]).sum(1);low=smoothstep(neck[1]+.3,neck[1]-.2,nx[:,1]);want_=lay+low*.20;nx+=CN[ni]*np.maximum(0,want_-h_)[:,None]
        if kind!='swept':
            # keep the face open: locks part around it instead of crossing the eyes
            f_=smoothstep(head[2]+.35,head[2]+.75,nx[:,2])*smoothstep(faceTop+.15,faceTop-.25,nx[:,1]);lim=.80+.04*np.sin(np.arange(len(nx)));nx[:,0]+=sd[:,0]*np.maximum(0,lim-np.abs(nx[:,0]))*f_;nx[:,2]-=f_*.10
            stop=endY+.10*np.sin(np.arange(len(nx))*2.4)+.10*np.abs(jit[:,1])+choppy
            if kind=='bob':nx[:,0]-=sd[:,0]*smoothstep(endY+.45,endY,nx[:,1])*.10
        # flat under the ear cups
        cup=style.get('phones',True)&(np.abs(nx[:,1]-eyeL[1]+.12)<.42)&(np.abs(nx[:,2]-head[2]-.16)<.42);nx[:,0]=np.where(cup,np.clip(nx[:,0],-.93,.93),nx[:,0])
        vel=(nx-x);vel/=np.maximum(np.linalg.norm(vel,axis=1,keepdims=True),1e-6);x=nx;path_.append(x.copy())
    G=np.stack(path_,1)
    if kind!='swept':
        for a_ in range(len(G)):
            # cut at the hairstyle's length and spread the points evenly again
            g_=G[a_];b_=np.where(g_[:,1]<stop[a_])[0]
            if len(b_) and b_[0]>0:
                e_=b_[0];f_=(g_[e_-1,1]-stop[a_])/max(1e-6,g_[e_-1,1]-g_[e_,1]);g_=np.vstack([g_[:e_],g_[e_-1]+(g_[e_]-g_[e_-1])*np.clip(f_,0.05,1)])
            l_=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(g_,axis=0),axis=1))]);G[a_]=np.stack([np.interp(np.linspace(0,l_[-1],G.shape[1]),l_,g_[:,c]) for c in range(3)],1)
    if cutSide:G=G[G[:,-1,0]*cutSide>-.12] # nothing falls across the shaved side
    if crowd:G=G[:,::2]
    V_,Q_,Cc,Ww=[],[],[],[];wbase=(style.get('lockw',.150) if lite else .104)*(.85 if kind=='swept' else 1.);bi=BONES.index
    for a_ in range(len(G)):
        g_=G[a_];t=np.gradient(g_,axis=0);t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-6);o=g_-np.array([0,head[1]+.55,head[2]+.1]);o[:,1]*=.35;o-=t*(o*t).sum(1)[:,None];o/=np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-6);b_=np.cross(t,o)
        u=np.linspace(0,1,len(g_));ww=wbase*rng.uniform(.75,1.35)*(1-u**(2.2 if kind!='swept' else 1.3))**.8*(.65+.7*np.minimum(1,u*4))+.004;base_=len(V_)*0+sum(len(v) for v in V_);ring=[g_+b_*ww[:,None],g_+o*(ww*.42)[:,None],g_-b_*ww[:,None],g_-o*(ww*.30)[:,None]]
        V_.append(np.stack(ring,1).reshape(-1,3));m_=len(g_);Q_+=[[base_+i_*4+k_,base_+i_*4+(k_+1)%4,base_+(i_+1)*4+(k_+1)%4,base_+(i_+1)*4+k_] for i_ in range(m_-1) for k_ in range(4)]
        tone_=rng.uniform(.75,1.45);tip=np.array(colors['tips'][rng.integers(len(colors['tips']))] if 'tips' in colors else colors.get('tip',colors['hair']));c_=np.array(colors['hair'])*tone_*(.62+.5*u)[:,None];c_+=(tip*tone_-c_)*(smoothstep(*style.get('fade',(.45,1)),u)*(1 if a_%3 else style.get('mix',.25)))[:,None];Cc.append(np.repeat(c_,4,0))
        w_=np.zeros((m_*4,NW));lo_=np.repeat(smoothstep(neck[1]+.35,neck[1]-1.0,g_[:,1]),4);w_[:,bi('head')]=1-lo_;w_[:,bi('spine_03')]=lo_;Ww.append(w_)
    locks=Mesh(np.concatenate(V_),np.array(Q_),np.concatenate(Ww),np.concatenate(Cc),np.full(sum(len(v) for v in V_),MAT['hair'],float));vol_=np.einsum('ij,ij->i',locks.P[locks.Q[:,0]]-locks.P.mean(0),np.cross(locks.P[locks.Q[:,1]]-locks.P[locks.Q[:,0]],locks.P[locks.Q[:,3]]-locks.P[locks.Q[:,0]])).sum()
    # consistent outward winding per lock
    m_=G.shape[1];cen=np.repeat(G.reshape(-1,3),4,0);nn=normals(locks.P,locks.Q)
    if ((locks.P-cen)*nn).sum()<0:locks.Q=locks.Q[:,[0,3,2,1]]
    parts.append(locks)
    # jacket: clothing shell with real thickness, creases at the elbow and waist, ribbed hem and cuffs
    waist=J['pelvis'][1]+.25;shell=quads('helper-tights')
    def garment(keep,off,col,mat,folds,seed,rounds=1,line=None):
        g,_=take(P,quads('helper-tights',keep,P),W,col,mat);g=trim(g) if line is None else g;g=smooth(g,2,.45);g=subdivide(g,rounds);g=g if line is None else hemline(g,line);n=softNormals(g);g.P=g.P+n*(off(g.P)+folds(g.P,seed))[:,None];return g
    el=np.abs(J['lowerarm_l']);sh=np.abs(J['upperarm_l'])
    def jacketOff(p):
        if style.get('scoop'):return .085+.03*np.exp(-((p[:,1]-waist-crop)/.5)**2)
        a=np.abs(p[:,0]);sleeve=smoothstep(sh[0]-.2,sh[0]+.4,a);return .15+.05*sleeve+.07*np.exp(-((p[:,1]-waist-.35)/.35)**2)*(1-sleeve)+.05*np.exp(-((p[:,1]-waist)/.25)**2)*(1-sleeve)+(.07*smoothstep(neck[1]-1.5,neck[1]-.7,p[:,1]) if short else 0)
    def jacketFold(p,s):
        d=np.linalg.norm(np.stack([np.abs(p[:,0])-el[0],p[:,1]-el[1]],1),axis=1);elbow=np.exp(-(d/.75)**2);a=np.abs(p[:,0]);along=(a*.72-p[:,1]*.70)
        w=np.exp(-((p[:,1]-waist-.55)/.55)**2)*(a<sh[0]);return elbow*.045*np.sin(along*15+noise(p,1.4,s)*2.5)+w*.040*np.sin(p[:,1]*13+noise(p,1.1,s+1)*3)+.020*noise(p,2.6,s+2)
    opening=lambda c:(vneck>0)&(c[:,2]>neck[2]-.25)&(np.abs(c[:,0])<np.clip((c[:,1]-(neck[1]-vneck))*.62,0,.95))
    jacket=garment((lambda c:(tank(c)>-.55)&(c[:,1]<neck[1]+.3)) if tank else lambda c:(c[:,1]>waist+crop)&(np.abs(c[:,0])<sx)&(c[:,1]<neck[1]+(-.12 if short else 9))&~opening(c),jacketOff,colors['jacket'],'cloth',jacketFold,1,1 if lite or style.get('ink') else 2,tank)
    a=np.abs(jacket.P[:,0]);y=jacket.P[:,1];z=jacket.P[:,2]
    cuff=a>(sx-.16 if short else abs(wrist[0])-.34);hem=(y<waist+crop+.30)&(a<sh[0]+.3)
    n=normals(jacket.P,jacket.Q);rib=np.sin(np.where(cuff,np.arctan2(y-wrist[1],z-wrist[2])*18,np.arctan2(jacket.P[:,0],z)*70))
    blend=np.maximum((a>9 if short else smoothstep(abs(wrist[0])-.44,abs(wrist[0])-.28,a)),(0 if short else 1)*smoothstep(waist+.40,waist+.22,y)*(a<sh[0]+.3));jacket.C+=(np.array(colors['rib'])-jacket.C)*blend[:,None];jacket.P+=n*np.where(cuff|hem,(.015 if short else -.05+.012*rib),0)[:,None]
    if style.get('emblem'):
        # own band emblem, a jagged sun around a slit eye, worn thin like an old shirt: a fine sheet of ink lying on the chest
        k_=34 if lite else 60;S_=.96;cy=neck[1]-1.95;gx,gy=[v.ravel() for v in np.meshgrid(np.linspace(-S_,S_,k_),np.linspace(-S_,S_,k_))];T_=np.concatenate([jacket.Q[:,[0,1,2]],jacket.Q[:,[0,2,3]]]);near=np.abs(jacket.P[T_][:,:,0]).min(1)<S_+.1;T_=T_[near&(jacket.P[T_][:,:,2].mean(1)>neck[2])&(np.abs(jacket.P[T_][:,:,1]-cy).min(1)<S_+.2)]
        z_,W_=face_paint.raster(k_*4,jacket.P,T_,jacket.W,(0,cy,S_*k_/(k_-1)));px_=np.clip(((gx/(2*S_*k_/(k_-1))+.5)*k_*4).astype(int),0,k_*4-1);py_=np.clip(((.5-(gy)/(2*S_*k_/(k_-1)))*k_*4).astype(int),0,k_*4-1);zz=face_paint.blur(np.where(z_<-1e8,z_[z_>-1e8].min(),z_),2)[py_,px_];q=np.stack([gx,gy+cy,zz+.028],1)
        ex_,ey_=gx/.92,gy/.92;rr=np.hypot(ex_,ey_);th=np.arctan2(ex_,ey_);ray=.60+.40*np.abs(((th*7/math.pi)%2)-1)**1.7;sun=(rr<ray)&(rr>.42);ring=(rr<.35)&(rr>.275);slit=np.abs(ex_)*2.4+np.abs(ey_)<.23;on=(sun|ring|slit)&(noise(q,9,41)<1.05)
        ids4=np.array([[a_*k_+b_,a_*k_+b_+1,(a_+1)*k_+b_+1,(a_+1)*k_+b_] for a_ in range(k_-1) for b_ in range(k_-1)]);ids4=ids4[on[ids4].sum(1)>=3];u_,inv=np.unique(ids4,return_inverse=True);wear=np.clip(.86+.45*noise(q,7,43),.35,1)[:,None]
        col=np.where((ring|slit)[:,None],np.array(style['emblem'][1]),np.array(style['emblem'][0]))*wear;w4=W_[py_,px_];w4/=np.maximum(w4.sum(1,keepdims=True),1e-6);parts.append(Mesh(q[u_],inv.reshape(-1,4),w4[u_],col[u_],np.full(len(u_),MAT['cloth'],float)))
    if style.get('print'):
        # original leaf print, painted into the weave
        q=jacket.P;f=np.sin(q[:,0]*6.4+q[:,1]*2.6+noise(q,1.6,31)*2.4)*np.sin(q[:,1]*5.2-q[:,0]*2.2+noise(q,1.5,32)*2.4+q[:,2]*3);k=smoothstep(.34,.50,f);k2=smoothstep(.46,.62,-f);jacket.C+=(np.array(style['print'][0])-jacket.C)*(k*.95)[:,None];jacket.C+=(np.array(style['print'][1])-jacket.C)*(k2*.95)[:,None]
    parts.append(garb(jacket,1))
    for sd in ('' if short else 'lr'):
        w0=J['hand_'+sd];ax=w0-J['lowerarm_'+sd];ax/=np.linalg.norm(ax);pr=[(.36,-.62),(.40,-.56),(.40,-.44),(.365,-.40),(.375,-.30),(.355,-.22),(.36,-.12),(.335,-.05),(.29,-.04),(.27,-.12)]
        c=lathe(pr,30,w0,ax,'lowerarm_'+sd,colors['rib'],'cloth');c.P=w0+(c.P-w0)*np.array([1,1,1]);parts.append(garb(c,1))
    # raised collar around the neck
    cx=neck+np.array([0,-.22,.02]);prof=[(.80,-.22),(.78,.05),(.72,.34),(.70,.46),(.66,.47),(.65,.30),(.66,.0)]
    col=lathe(prof,40,cx,[0,1,-.16],'spine_03',colors['jacket'],'cloth');col.P[:,2]=cx[2]+(col.P[:,2]-cx[2])*.92;t=np.arctan2(col.P[:,0],col.P[:,2]-cx[2]);col.P[:,1]-=.26*np.exp(-(t/.42)**2)*(col.P[:,1]>cx[1])
    if not short:parts.append(garb(col,1))
    # trousers and shoes
    ankle=J['foot_l'][1]
    def trouserFold(p,s):k=np.exp(-((p[:,1]-J['calf_l'][1])/.8)**2)+.8*np.exp(-((p[:,1]-ankle-.5)/.6)**2);return k*.04*np.sin(p[:,1]*11+noise(p,1.2,s)*3)+.015*noise(p,2.2,s)
    tr=garment(lambda c:(c[:,1]<waist+.75)&(c[:,1]>(J['calf_l'][1]+.55 if style.get('shorts') else ankle+.02))&((np.abs(c[:,0])<2.3)|(c[:,1]<knee)),lambda p:.10+.09*smoothstep(J['calf_l'][1]+1,ankle,p[:,1]),colors['trousers'],'cloth',trouserFold,9,1 if crop and not lite else 0,(lambda p:np.where(p[:,1]>knee,waist+.72-p[:,1],9.)) if crop else None);parts.append(garb(tr,2))
    # sneakers: lofted from the real foot length and direction, separate midsole, flexing at the ball of the foot
    for sd in 'lr':
        A0,B0=J['foot_'+sd],tail['ball_'+sd];lo=P[quads('body')].reshape(-1,3)[:,1].min()-.12;d=np.array([B0[0]-A0[0],0,B0[2]-A0[2]]);L=np.linalg.norm(d);d/=L;sdv=np.array([d[2],0,-d[0]]);n=16 if lite else 26
        T=np.array([-.36,-.35,-.28,-.12,.10,.32,.55,.78,.96,1.08,1.15,1.17]);wd=np.array([.02,.22,.33,.37,.36,.37,.43,.47,.43,.31,.15,.02]);hg=np.array([.60,.74,.92,1.08,1.06,.88,.68,.55,.48,.40,.30,.22])
        def loft(ws,h0,h1,col,mat,p):
            V_,t=[],np.arange(n)*2*math.pi/n;c,s=np.cos(t),np.sin(t);x=np.sign(c)*np.abs(c)**p;yy=np.sign(s)*np.abs(s)**p
            for i in range(len(T)):V_+=[A0*[1,0,1]+[0,lo,0]+d*T[i]*L+sdv*(ws[i]*x[k])+np.array([0,h0[i]+(h1[i]-h0[i])*(.5+.5*yy[k]),0]) for k in range(n)]
            q=[[i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k] for i in range(len(T)-1) for k in range(n)];q=[[a_,d_,c_,b_] for a_,b_,c_,d_ in q]
            m=rigid('foot_'+sd,V_,q,col,mat);f=np.repeat(smoothstep(.55,.80,T),n);m.W[:,BONES.index('foot_'+sd)]=1-f;m.W[:,BONES.index('ball_'+sd)]=f;return m
        parts.append(garb(loft(wd,np.full(12,.10),hg,colors['shoe'],'leather',.80),3));parts.append(garb(loft(wd*1.09+.012,np.zeros(12),np.array([.20]*7+[.19,.18,.18,.17,.16]),colors['sole'],'cloth',.55),4))
    def neckband(y0,h,lift,col,mat):
        # a band that follows the neck, with the neck's own bone weights
        seg_=20 if lite else 36;near_=skin.P[np.abs(skin.P[:,1]-y0)<.55];c0=near_[np.abs(near_[:,1]-y0)<.12].mean(0);sel=np.where((np.abs(skin.P[:,1]-y0)<.45)&(np.abs(skin.P[:,0])<1.0))[0];th_=np.arctan2(skin.P[sel,0]-c0[0],skin.P[sel,2]-c0[2]);rd=np.hypot(skin.P[sel,0]-c0[0],skin.P[sel,2]-c0[2]);Pn=[];Wn=[]
        for dy,ex_ in ((-h,0.),(-h*.8,lift),(h*.8,lift),(h,0.)):
            for t in np.arange(seg_)*2*math.pi/seg_:
                yy=y0+dy-.10*math.cos(t);w=np.exp(-(((th_-t+math.pi)%(2*math.pi)-math.pi)/.16)**2-((skin.P[sel,1]-yy)/.07)**2)+1e-9;rad=(w*rd).sum()/w.sum()+ex_+.012;Pn.append([c0[0]+math.sin(t)*rad,yy,c0[2]+math.cos(t)*rad]);Wn.append((skin.W[sel]*w[:,None]).sum(0)/w.sum())
        m=rigid('neck_01',Pn,[[i*seg_+j,i*seg_+(j+1)%seg_,(i+1)*seg_+(j+1)%seg_,(i+1)*seg_+j] for i in range(3) for j in range(seg_)],col,mat);m.W[:]=np.array(Wn);parts.append(m);return np.array(Pn[2*seg_])
    if style.get('choker'):
        f_=neckband(neck[1]+style['choker'],.075,.030,(.022,.020,.024),'leather')
        parts.append(lathe([(.058,-.012),(.074,0),(.090,-.012),(.074,-.024),(.058,-.012)],10 if lite else 18,f_+[0,-.12,.04],[0,.12,1],'neck_01',colors['metal'],'metal'))
    if style.get('earrings'):
        for sg in (1,-1):
            e_=skin.P[(skin.P[:,0]*sg>.60)&(skin.P[:,1]<eyeL[1]-.10)&(skin.P[:,1]>eyeL[1]-.75)];rim_=e_[e_[:,0]*sg>e_[:,0].__mul__(sg).max()-.17];lobe=rim_[rim_[:,1].argmin()]
            for R_,off_ in style['earrings']:parts.append(lathe([(R_-.014,0),(R_,.014),(R_+.014,0),(R_,-.014),(R_-.014,0)],10 if lite else 20,lobe+[sg*.02,.05-R_+off_[0],off_[1]],[1,0,.25],'head',colors['metal'],'metal'))
    if style.get('shades'):
        for sg in(1,-1):
            o=np.array([sg*abs(eyeL[0]),eyeL[1]-.02,eyeL[2]+.44]);l_=lathe([(.001,.045),(.155,.04),(.232,.013),(.245,-.018),(.233,-.027)],22,o,[sg*.16,0,1],'head',(.03,.025,.03),'eye');l_.P[:,1]=o[1]+(l_.P[:,1]-o[1])*.80;parts.append(l_)
            rim=lathe([(.233,.00),(.252,.016),(.260,-.01),(.245,-.026)],22,o,[sg*.16,0,1],'head',colors['metal'],'metal');rim.P[:,1]=o[1]+(rim.P[:,1]-o[1])*.80;parts.append(rim)
            a_=o+[sg*.25,.04,-.05];b_=np.array([sg*.80,eyeL[1]+.05,head[2]+.35]);v=b_-a_;parts.append(lathe([(.022,0),(.022,np.linalg.norm(v))],6,a_,v,'head',colors['metal'],'metal'))
        a_=np.array([-.13,eyeL[1]+.05,eyeL[2]+.46]);parts.append(lathe([(.018,0),(.018,.26)],6,a_,[1,0,0],'head',colors['metal'],'metal'))
    # headphones: sized from the head itself
    hd=P[quads('body',lambda c:c[:,1]>head[1]+.25,P)].reshape(-1,3);earY=eyeL[1]-.12;earZ=head[2]+.16;hw=np.abs(hd[np.abs(hd[:,1]-earY)<.25][:,0]).max();topY=hd[:,1].max()+.13+.07*vol
    if style.get('phones',True):
        path=[[math.cos(t)*(hw+.07),earY+.12+max(0,math.sin(t))**.92*(topY-earY-.12),earZ-.04] for t in np.linspace(0,math.pi,27)]
        parts.append(tube(path,.040,.15,12,'head',colors['phones'],'leather'));parts.append(tube([[x*1.035,y0+.035,z0] for x,y0,z0 in path[4:-4]],.018,.09,8,'head',colors['metal'],'metal'))
        for s in(1,-1):
            o=[s*(hw+.03),earY,earZ];parts.append(lathe([(.20,-.05),(.36,-.05),(.40,.02),(.40,.12),(.35,.17)],28,o,[s,0,0],'head',colors['phones'],'leather'))
            parts.append(lathe([(.35,.17),(.36,.20),(.34,.27),(.25,.30),(.24,.285),(.001,.285)],28,o,[s,0,0],'head',colors['metal'],'metal'));parts.append(lathe([(.245,.292),(.20,.292)],28,o,[s,0,0],'head',colors['glow'],'glow'))
    if crowd:return dict(parts=parts,top=jacket,scalp=hs,locks=locks,swept=kind=='swept',J=J,scale=style['height']/(P[quads('body')].reshape(-1,3)[:,1].max()-parts[-1].P[:,1].min()),floor=parts[-1].P[:,1].min())
    # merge
    n0=0;PP,NN,QQ,WW,CC,MM=[],[],[],[],[],[]
    for m in parts:
        n=normals(m.P,m.Q);PP.append(m.P);NN.append(n);QQ.append(m.Q+n0);WW.append(m.W);CC.append(m.C);MM.append(m.M);n0+=len(m.P)
    P1,N1,Q1,W1,C1,M1=map(np.concatenate,(PP,NN,QQ,WW,CC,MM))
    tris=np.concatenate([Q1[:,[0,1,2]],Q1[:,[0,2,3]]]);tris=tris[(tris[:,0]!=tris[:,1])&(tris[:,1]!=tris[:,2])&(tris[:,0]!=tris[:,2])]
    ao=occlusion(P1,N1)
    FD=W1[:,len(BONES):].copy();W1=W1[:,:len(BONES)];ix=np.argsort(-W1,1)[:,:4];w=np.take_along_axis(W1,ix,1);w/=np.maximum(w.sum(1,keepdims=True),1e-9);wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1)
    floor=P1[:,1].min();scale=style['height']/(P[quads('body')].reshape(-1,3)[:,1].max()-floor);P1=(P1-[0,floor,0])*scale;lo,hi=P1.min(0),P1.max(0)
    pq=np.round((P1-lo)/(hi-lo)*65535).astype('<u2');nq=np.round(N1*127).astype('i1');cq=np.round(np.clip(C1,0,1)*255).astype('u1');mq=np.round(np.clip(M1,0,6)*40).astype('u1');aq=np.round(ao*255).astype('u1')
    assert len(P1)<65536
    fd=FD*scale;fid=np.where(np.abs(fd).max(1)>1e-4)[0];fs=float(np.abs(fd).max());fq=np.round(fd[fid]/fs*127).astype('i1')
    raw=pq.tobytes()+nq.tobytes()+cq.tobytes()+mq.tobytes()+aq.tobytes()+ix.astype('u1').tobytes()+wq.astype('u1').tobytes()+(tris.astype('<u2').tobytes())+fid.astype('<u2').tobytes()+fq.tobytes()
    pos=lambda v:[round(float(x),5) for x in (v-np.array([0,floor,0]))*scale]
    meta=dict(id=id,vertices=len(P1),triangles=len(tris),min=lo.round(6).tolist(),max=hi.round(6).tolist(),height=round(float(hi[1]),4),face=dict(count=len(fid),scale=round(fs,6),names=list(FACE)),eyes=[pos(P[sorted({v for f in F[f'helper-{e}-eye'] for v,_ in f})].mean(0)) for e in 'lr'],mouth=[0,round(float((lipY-floor)*scale),5),round(float(lipZ*scale),5)],detail=dict(bandY=-9,arm=0,zip=[9,9]) if short else dict(bandY=round(float((J['spine_03'][1]+.25-floor)*scale),4),arm=round(float((sh[0]+.30)*scale),4),zip=[round(float((waist+.05-floor)*scale),4),round(float((neck[1]+.02-floor)*scale),4)]),bones=[dict(name=b,parent=BONES.index(RIG[b]['parent']) if RIG[b]['parent'] else -1,head=pos(J[b]),tail=pos(tail[b])) for b in BONES],paint=dict(y=round(float((frame[1]-floor)*scale),5),r=round(float(frame[2]*scale),5),picture=picture(pic,size)),iris=list(colors['iris']),wear=[list(colors[k]) for k in ('jacket','trousers','shoe','sole')])
    z=gzip.compress(raw,9,mtime=0) # inflated size documented; runtime uses the uncompressed base64 for old WebViews
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/f'ultra-performer-{id}{"-lite" if lite else ""}.js').write_text('/* CC0 1.0. Derived from the MakeHuman base mesh, targets and rig (makehumancommunity.org); clothing, hair and equipment are original MIDI-Beat geometry. Built by tools/build-performer.py */\n(globalThis.BBUltraPerformers||={})['+json.dumps(id)+']='+json.dumps({**meta,'data':base64.b64encode(raw).decode()},separators=(',',':'))+';\n')
    print(id,'lite' if lite else 'full',len(P1),'vertices',len(tris),'triangles',round(len(raw)/1024),'KB raw',round(len(z)/1024),'KB gzip, height',meta['height'])
def occlusion(P,N):
    """Cheap per-vertex ambient occlusion: how much of the surrounding surface sits above the tangent plane."""
    cell=.55;r=1.1;out=np.zeros(len(P));sub=np.random.default_rng(4).choice(len(P),min(len(P),6000),replace=False);S,SN=P[sub],N[sub]
    for a in range(0,len(P),1500):
        d=S[None]-P[a:a+1500,None];l=np.linalg.norm(d,axis=2)+1e-6;c=np.einsum('ijk,ik->ij',d,N[a:a+1500])/l;out[a:a+1500]=(np.clip(c-.12,0,1)*np.clip(1-l/r,0,1)*(l>.10)).sum(1)
    return np.clip(1-out/np.percentile(out,97)*.75,.22,1)

face={'eyes/*-eye-scale-incr':.45,'head/head-oval':.45,'mouth/mouth-angles-up':.35}
CAST=dict(
 neon=({'macrodetails/caucasian-female-young':.40,'macrodetails/african-female-young':.25,'macrodetails/asian-female-young':.35,'macrodetails/universal-female-young-averagemuscle-averageweight':.35,'macrodetails/universal-female-young-averagemuscle-minweight':.65,'macrodetails/height/female-young-averagemuscle-averageweight-maxheight':.30,**face,'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions':.5,'breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness':.50,'chin/chin-width-decr':.35,'nose/nose-width2-decr':.4,'nose/nose-scale-vert-decr':.2,'cheek/*-cheek-bones-incr':.45,'nose/nose-point-up':.35,'eyes/*-eye-corner2-up':.45,'mouth/mouth-cupidsbow-incr':.4,'mouth/mouth-lowerlip-volume-incr':.4},
  dict(skin=(.66,.49,.40),blush=(.68,.42,.37),lips=(.52,.24,.25),lid=(.34,.22,.22),nail=(.12,.55,.62),hair=(.085,.060,.085),tip=(.10,.42,.52),iris=(.40,.24,.13),jacket=(.075,.075,.085),rib=(.075,.075,.085),trousers=(.115,.125,.155),shoe=(.10,.10,.12),sole=(.62,.63,.66),phones=(.045,.047,.055),metal=(.50,.52,.57),glow=(.15,.85,1.0)),
  dict(height=1.70,hair='bob',sleeve=-.12,neck=1.30,scoop=.80,crop=1.05,part=.22,vol=1.0,
   face=dict(age=0,model=.55,shadow=(.16,.40,.46),shadowA=.40,shadowH=.080,shimmer=.9,smudge=.12,eyeliner=.80,linercol=(.05,.05,.07),wing=.13,wingglow=(.10,.85,.95),marks=[('dots',(.22,.62,.68),1.)],flush=.26,freckles=.10,moles=[(.21,.10,.011)],lipcover=.70,lipgloss=.80,lash=.9,brow=dict(lift=.212,arch=.062,angle=-.008,thick=.040,start=.135,dark=.85)))),
 ibiza=({'macrodetails/caucasian-male-young':.65,'macrodetails/african-male-young':.35,'macrodetails/universal-male-young-averagemuscle-averageweight':.75,'macrodetails/universal-male-young-averagemuscle-minweight':.25,'macrodetails/height/male-young-averagemuscle-averageweight-maxheight':.20,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.5,'mouth/mouth-angles-up':.5,'eyes/*-eye-scale-incr':.2,'nose/nose-scale-vert-incr':.25,'nose/nose-width2-decr':.3,'cheek/*-cheek-bones-incr':.5,'chin/chin-width-incr':.3,'chin/chin-cleft-incr':.5,'head/head-rectangular':.25},
  dict(skin=(.60,.42,.31),blush=(.62,.36,.27),lips=(.50,.29,.25),lid=(.40,.25,.19),nail=(.62,.44,.36),hair=(.20,.13,.075),tip=(.52,.36,.19),iris=(.18,.26,.20),jacket=(.50,.485,.43),rib=(.50,.485,.43),trousers=(.42,.36,.28),shoe=(.52,.50,.46),sole=(.62,.60,.55),phones=(.60,.58,.53),metal=(.62,.50,.32),glow=(1.0,.62,.28)),
  dict(height=1.80,hair='swept',sleeve=.72,neck=1.45,vol=1.25,beard=.45,shades=True,seed=5,print=((.16,.38,.36),(.62,.30,.20)),
   face=dict(age=.42,freckles=.22,flush=.5,beard=.85,full=.12,lipcover=.45,lipliner=.1,lipgloss=.5,brow=dict(lift=.168,arch=.022,angle=.030,thick=.062,start=.095,hairs=190)))),
 metal=({'macrodetails/caucasian-male-young':1.,'macrodetails/universal-male-young-maxmuscle-averageweight':.70,'macrodetails/universal-male-young-averagemuscle-averageweight':.30,'macrodetails/height/male-young-maxmuscle-averageweight-maxheight':.25,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.4,'chin/chin-prominent-incr':.3,'eyebrows/eyebrows-trans-down':.4,'nose/nose-hump-incr':.5,'nose/nose-width3-incr':.4,'forehead/forehead-trans-forward':.3,'cheek/*-cheek-inner-decr':.4,'head/head-square':.35,'eyes/*-eye-eyefold-down':.35},
  dict(skin=(.63,.48,.41),blush=(.62,.38,.33),lips=(.50,.31,.28),lid=(.33,.23,.21),nail=(.10,.10,.11),hair=(.085,.062,.050),tip=(.17,.11,.075),iris=(.20,.25,.30),jacket=(.085,.085,.09),rib=(.085,.085,.09),trousers=(.10,.105,.12),shoe=(.07,.07,.075),sole=(.16,.16,.17),phones=(.05,.05,.052),metal=(.50,.50,.52),glow=(1.0,.25,.12)),
  dict(height=1.82,hair='long',sleeve=.34,neck=.62,part=0.,vol=1.1,beard=1.,ink=True,seed=9,
   face=dict(age=.70,stern=.8,tired=.7,beard=1.,full=.85,marks=[('smear',(.035,.030,.034),.86)],scars=[([(.30,1.62),(.335,1.25),(.315,.72),(.345,.45)],.013)],browcut=.55,lipcover=.35,lipliner=.1,lipgloss=.42,brow=dict(lift=.158,arch=.012,angle=.030,thick=.070,start=.080,hairs=210)))),
 # plays the hand drums beside the Ibiza DJ
 percussion=({'macrodetails/african-female-young':.60,'macrodetails/caucasian-female-young':.40,'macrodetails/universal-female-young-averagemuscle-averageweight':.70,'macrodetails/universal-female-young-maxmuscle-averageweight':.30,'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions':.5,'eyes/*-eye-scale-incr':.35,'head/head-oval':.4,'cheek/*-cheek-bones-incr':.55,'cheek/*-cheek-volume-incr':.2,'nose/nose-width1-incr':.25,'mouth/mouth-lowerlip-volume-incr':.5,'mouth/mouth-upperlip-volume-incr':.4,'mouth/mouth-angles-up':.45,'chin/chin-width-decr':.25,'eyes/*-eye-corner2-up':.25},
  dict(skin=(.45,.295,.215),blush=(.48,.285,.215),lips=(.50,.20,.17),lid=(.30,.17,.12),nail=(.80,.42,.24),hair=(.060,.040,.032),tip=(.34,.19,.085),brow=(.07,.05,.04),iris=(.24,.14,.06),jacket=(.44,.17,.10),rib=(.44,.17,.10),trousers=(.50,.47,.41),shoe=(.36,.24,.15),sole=(.50,.42,.32),phones=(.05,.05,.05),metal=(.66,.50,.26),glow=(1.,.62,.28)),
  dict(height=1.71,hair='long',sleeve=.14,neck=.95,part=.10,vol=1.45,phones=False,seed=71,fade=(.25,.85),mix=.6,earrings=((.125,(0,0)),),print=((.62,.42,.22),(.24,.24,.20)),
   face=dict(age=.08,shadow=(.50,.27,.12),shadowA=.50,shadowH=.080,shimmer=.9,smudge=.3,eyeliner=1.0,wing=.12,freckles=.22,moles=[(-.19,.13,.011)],flush=.12,lipcover=.65,lipliner=.35,lipgloss=.85,lash=1.1,brow=dict(lift=.200,arch=.058,angle=.006,thick=.046,start=.125,hairs=190)))),
 # the metal band
 singer=({'macrodetails/caucasian-female-young':.7,'macrodetails/asian-female-young':.3,'macrodetails/universal-female-young-averagemuscle-averageweight':.55,'macrodetails/universal-female-young-maxmuscle-averageweight':.20,'macrodetails/universal-female-young-averagemuscle-minweight':.25,'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions':.5,'breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness':.45,'eyes/*-eye-scale-incr':.4,'head/head-oval':.3,'chin/chin-width-decr':.2,'cheek/*-cheek-bones-incr':.65,'cheek/*-cheek-inner-decr':.25,'nose/nose-width2-decr':.45,'nose/nose-point-up':.25,'eyes/*-eye-corner2-up':.35,'mouth/mouth-lowerlip-volume-incr':.55,'mouth/mouth-upperlip-volume-incr':.45,'mouth/mouth-cupidsbow-incr':.5},
  dict(skin=(.70,.565,.505),blush=(.68,.42,.38),lips=(.27,.035,.055),lid=(.12,.09,.10),nail=(.06,.05,.06),hair=(.040,.022,.028),tip=(.40,.035,.032),brow=(.060,.036,.036),iris=(.42,.52,.60),jacket=(.075,.072,.078),rib=(.075,.072,.078),trousers=(.075,.072,.082),shoe=(.06,.06,.065),sole=(.12,.12,.125),phones=(.05,.05,.05),metal=(.5,.5,.52),glow=(1.,.25,.12)),
  dict(height=1.72,hair='long',sleeve=-.12,neck=1.60,scoop=.84,crop=1.15,part=.12,vol=1.3,phones=False,seed=21,fade=(.10,.42),mix=.8,choker=.40,
   face=dict(age=.04,model=.75,shadow=(.17,.10,.12),shadowA=.66,shadowH=.098,smudge=.50,shimmer=.35,eyeliner=.95,wing=.13,freckles=.50,moles=[(-.20,.11,.012)],flush=.22,tired=0,lipcover=.95,lipliner=.75,lipgloss=.80,lash=1.3,brow=dict(lift=.195,arch=.072,angle=.040,thick=.046,start=.110,hairs=190)))),
 # the other lead singer: the player chooses which of the two stands in front of the band
 vocalist=({'macrodetails/caucasian-male-young':.60,'macrodetails/asian-male-young':.40,'macrodetails/universal-male-young-averagemuscle-averageweight':.45,'macrodetails/universal-male-young-averagemuscle-minweight':.35,'macrodetails/universal-male-young-maxmuscle-averageweight':.20,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.6,'eyes/*-eye-scale-incr':.35,'head/head-oval':.25,'cheek/*-cheek-bones-incr':.75,'cheek/*-cheek-inner-decr':.35,'chin/chin-width-incr':.25,'chin/chin-prominent-incr':.25,'nose/nose-width2-decr':.35,'eyebrows/eyebrows-trans-down':.20,'mouth/mouth-lowerlip-volume-incr':.3},
  dict(skin=(.66,.50,.42),blush=(.66,.42,.36),lips=(.54,.32,.29),lid=(.32,.23,.21),nail=(.06,.05,.06),hair=(.050,.044,.048),tip=(.30,.36,.42),brow=(.10,.075,.065),beard=(.13,.095,.080),beardtip=(.22,.17,.14),iris=(.28,.36,.36),jacket=(.085,.082,.088),rib=(.085,.082,.088),trousers=(.075,.072,.078),shoe=(.06,.06,.065),sole=(.13,.13,.135),phones=(.05,.05,.05),metal=(.5,.5,.52),glow=(1.,.25,.12)),
  dict(height=1.80,hair='bob',sleeve=.06,neck=.85,part=.16,vol=.95,choppy=.75,fade=(.45,1.0),mix=.7,ink=True,phones=False,seed=83,earrings=((.060,(0,0)),),
   face=dict(age=.22,model=.80,stern=.15,shadow=(.15,.11,.12),shadowA=.34,shadowH=.060,smudge=.45,eyeliner=.45,flush=.25,moles=[(.24,.02,.010)],beard=.34,full=.0,lipcover=.45,lipliner=.1,lipgloss=.5,browcut=.62,brow=dict(lift=.172,arch=.024,angle=.018,thick=.060,start=.098,hairs=200)))),
 guitarist=({'macrodetails/caucasian-male-young':.85,'macrodetails/african-male-young':.15,'macrodetails/universal-male-young-averagemuscle-averageweight':.55,'macrodetails/universal-male-young-averagemuscle-minweight':.45,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.4,'chin/chin-height-incr':.3,'nose/nose-hump-incr':.3,'cheek/*-cheek-bones-incr':.8,'cheek/*-cheek-inner-decr':.45,'nose/nose-width2-incr':.25,'head/head-rectangular':.35,'chin/chin-width-incr':.45,'chin/chin-prominent-incr':.35,'eyebrows/eyebrows-trans-down':.35,'eyes/*-eye-eyefold-down':.3},
  dict(skin=(.63,.46,.37),blush=(.64,.40,.34),lips=(.52,.33,.29),lid=(.38,.26,.22),nail=(.10,.10,.11),hair=(.30,.20,.11),tip=(.76,.58,.34),brow=(.26,.17,.10),beard=(.30,.185,.10),beardtip=(.62,.44,.25),iris=(.34,.52,.66),jacket=(.17,.055,.05),rib=(.17,.055,.05),trousers=(.12,.14,.19),shoe=(.07,.07,.075),sole=(.55,.54,.52),phones=(.05,.05,.05),metal=(.5,.5,.52),glow=(1.,.25,.12)),
  dict(height=1.84,hair='long',sleeve=.55,neck=.60,part=-.06,vol=1.0,beard=.75,phones=False,seed=33,
   face=dict(age=.85,stern=.9,tired=.6,flush=.55,pores=1.4,freckles=.14,beard=1.,full=.55,scars=[([(-.34,1.00),(-.40,.72),(-.385,.42),(-.43,.20)],.015),([(.17,2.05),(.235,1.86),(.225,1.66)],.012),([(-.47,.84),(-.36,.62)],.009)],lipcover=.35,lipliner=.1,lipgloss=.45,brow=dict(lift=.150,arch=.010,angle=.028,thick=.066,start=.085,hairs=200)))),
 bassist=({'macrodetails/asian-female-young':.65,'macrodetails/caucasian-female-young':.35,'macrodetails/universal-female-young-averagemuscle-averageweight':.75,'macrodetails/universal-female-young-averagemuscle-minweight':.25,'macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions':.5,'head/head-round':.25,'chin/chin-height-decr':.2,'cheek/*-cheek-bones-incr':.5,'cheek/*-cheek-volume-incr':.2,'nose/nose-scale-vert-decr':.35,'nose/nose-point-width-decr':.3,'eyes/*-eye-epicanthus-in':.35,'eyes/*-eye-corner2-up':.55,'mouth/mouth-lowerlip-volume-incr':.6,'mouth/mouth-upperlip-volume-incr':.35,'chin/chin-triangle':.4},
  dict(skin=(.68,.53,.44),blush=(.68,.43,.37),lips=(.56,.17,.17),lid=(.14,.12,.16),nail=(.08,.08,.10),hair=(.075,.050,.085),tips=((.84,.42,.60),(.84,.42,.60),(.36,.18,.56),(.20,.13,.36),(.16,.36,.58)),brow=(.16,.13,.12),iris=(.34,.22,.13),jacket=(.10,.098,.105),rib=(.10,.098,.105),trousers=(.06,.06,.068),shoe=(.09,.09,.095),sole=(.50,.49,.47),phones=(.05,.05,.05),metal=(.5,.5,.52),glow=(1.,.25,.12)),
  dict(height=1.74,hair='bob',sleeve=.40,neck=.62,part=-.30,vol=1.35,ink=True,phones=False,seed=57,undercut=1,choppy=.55,fade=(.12,.50),mix=1.,emblem=((.70,.67,.62),(.80,.30,.52)),earrings=((.105,(0,0)),(.065,(.17,-.05)),(.055,(.32,-.10))),
   face=dict(age=.05,shadow=(.42,.12,.30),shadowA=.55,shadowH=.090,shimmer=.7,smudge=.35,model=.75,eyeliner=.95,wing=.20,moles=[(.17,-.09,.012),(-.33,.27,.010)],flush=.45,lipcover=.75,lipliner=.45,lipgloss=.88,lash=1.1,browcut=.70,browcutside=-1,brow=dict(lift=.190,arch=.030,angle=.045,thick=.050,start=.110,hairs=200)))),
 drummer=({'macrodetails/african-male-young':.55,'macrodetails/caucasian-male-young':.45,'macrodetails/universal-male-young-maxmuscle-averageweight':.75,'macrodetails/universal-male-young-averagemuscle-averageweight':.25,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.3,'nose/nose-width1-incr':.4,'nose/nose-flaring-incr':.4,'mouth/mouth-lowerlip-volume-incr':.4,'mouth/mouth-scale-horiz-incr':.25,'head/head-square':.4,'forehead/forehead-scale-vert-decr':.25,'chin/chin-width-incr':.4},
  dict(skin=(.40,.27,.20),blush=(.44,.25,.19),lips=(.38,.22,.19),lid=(.26,.16,.13),nail=(.42,.30,.25),hair=(.045,.038,.036),tip=(.09,.07,.06),iris=(.14,.09,.06),jacket=(.11,.11,.12),rib=(.11,.11,.12),trousers=(.09,.09,.10),shoe=(.07,.07,.075),sole=(.14,.14,.145),phones=(.05,.05,.05),metal=(.5,.5,.52),glow=(1.,.25,.12)),
  dict(height=1.83,hair='swept',sleeve=.06,neck=.80,vol=.8,beard=.9,ink=True,phones=False,seed=45,
   face=dict(age=.45,stern=.4,beard=1.,full=.80,marks=[('fingers',(.50,.46,.38),.88)],lipcover=.35,lipliner=.2,lipgloss=.52,pores=1.2,flush=.3,brow=dict(lift=.170,arch=.020,angle=.020,thick=.072,start=.090,hairs=200)))))
for id,(mix,colors,style) in (CAST.items() if __name__=='__main__' else ()):
    if A.only and id!=A.only:continue
    for lite in (False,True):performer(id,mix,colors,style,lite)
