"""Paint a performer's face: one picture with colour (upper half) and relief (lower half: slope x, slope y, gloss), drawn by rules from the
face's own mesh. No photographs. Used by build-performer.py. Lengths are in the mesh's own units (about a decimetre)."""
import math
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def blur(a,r):
    if r<=0:return a
    k=int(3*r)+1;w=np.exp(-.5*(np.arange(-k,k+1)/r)**2);w/=w.sum();f=lambda m:np.apply_along_axis(lambda v:np.convolve(np.pad(v,k,'edge'),w,'valid'),0,m)
    return f(f(a).T).T
def distance(mask):
    """Exact distance in pixels to the nearest True."""
    n,m=mask.shape;g=np.full(mask.shape,1e6);r=np.arange(n)[:,None]
    for s in (1,-1):
        last=np.full(m,-1e6 if s==1 else 1e6)
        for y in (range(n) if s==1 else range(n-1,-1,-1)):last=np.where(mask[y],y,last);g[y]=np.minimum(g[y],np.abs(y-last))
    g2=np.minimum(g,4000.)**2;x=np.arange(m);d=(x[:,None]-x[None])**2;return np.sqrt(np.stack([(row[None]+d).min(1) for row in g2]))
def raster(n,P,T,A,frame):
    """Frontmost surface seen from straight ahead: depth and interpolated attributes per pixel."""
    cx,cy,R=frame;X=(P[:,0]-cx)/(2*R)*n+n/2;Y=n/2-(P[:,1]-cy)/(2*R)*n;Z=P[:,2];z=np.full((n,n),-1e9);out=np.zeros((n,n,A.shape[1]))
    for a,b,c in T:
        x0,x1,x2=X[a],X[b],X[c];y0,y1,y2=Y[a],Y[b],Y[c];l,r=max(0,int(min(x0,x1,x2)-.5)),min(n-1,int(max(x0,x1,x2)+.5));t,u=max(0,int(min(y0,y1,y2)-.5)),min(n-1,int(max(y0,y1,y2)+.5));D=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
        if l>r or t>u or abs(D)<1e-9:continue
        gy,gx=np.mgrid[t:u+1,l:r+1]+.5;w0=((y1-y2)*(gx-x2)+(x2-x1)*(gy-y2))/D;w1=((y2-y0)*(gx-x2)+(x0-x2)*(gy-y2))/D;w2=1-w0-w1;inn=(w0>=-1e-3)&(w1>=-1e-3)&(w2>=-1e-3);d=w0*Z[a]+w1*Z[b]+w2*Z[c];s=z[t:u+1,l:r+1];o=inn&(d>s);s[o]=d[o];out[t:u+1,l:r+1][o]=(w0[...,None]*A[a]+w1[...,None]*A[b]+w2[...,None]*A[c])[o]
    return z,out
class Noise:
    def __init__(s,n,seed):s.n=n;s.r=np.random.default_rng(seed)
    def __call__(s,cell,oct=1):
        o=np.zeros((s.n,s.n));a=1;t=0
        for _ in range(oct):
            k=max(2,int(s.n/cell)+2);im=Image.fromarray((s.r.random((k,k))*255).astype('u1')).resize((s.n,s.n),Image.BICUBIC);o+=a*(np.asarray(im,float)/127.5-1);t+=a;a*=.5;cell=max(1.2,cell/2)
        return o/t
def strokes(n,segs,up=3):
    """Antialiased tapered hairs. segs: (x0,y0,x1,y1,bend,width,strength) in pixels."""
    im=Image.new('L',(n*up,n*up));d=ImageDraw.Draw(im);acc=np.zeros((n,n))
    for i,(x0,y0,x1,y1,bend,w,k) in enumerate(segs):
        px,py=-(y1-y0),x1-x0;q=[(x0+(x1-x0)*t+px*bend*4*t*(1-t),y0+(y1-y0)*t+py*bend*4*t*(1-t)) for t in np.linspace(0,1,6)]
        for j in range(5):
            ww=max(1,round(w*up*(1-.75*(j/4)**1.5)));d.line([(q[j][0]*up,q[j][1]*up),(q[j+1][0]*up,q[j+1][1]*up)],fill=int(255*k),width=ww)
    return np.asarray(im.resize((n,n),Image.LANCZOS),float)/255
def paint(n,frame,skinP,skinT,skinA,eyeP,eyeT,colors,look,seed):
    """skinA: columns lips mask, cavity flag. Returns an RGB picture of n by 2n pixels."""
    cx,cy,R=frame;px=n/(2*R);U=lambda u:u*px;rng=np.random.default_rng(seed);N=Noise(n,seed+1);g=look.get
    zs,at=raster(n,skinP,skinT,skinA,frame);ze,_=raster(n,eyeP,eyeT,np.zeros((len(eyeP),1)),frame)
    yy,xx=np.mgrid[0:n,0:n]+.5;X=(xx-n/2)/px+cx;Y=(n/2-yy)/px+cy;ax=np.abs(X);skin=np.array(colors['skin']);C=np.tile(skin,(n,n,1)).astype(float);H=np.zeros((n,n));gloss=np.full((n,n),.42)
    def mix(m,c,k=1.):nonlocal C;C=C+(np.array(c)-C)*np.clip(m*k,0,1)[...,None]
    def mul(m,c,k=1.):nonlocal C;C=C*(1+(np.array(c)-1)*np.clip(m*k,0,1)[...,None])
    hole=(ze>zs)&(ze>-1e8);lips=blur(at[...,0]*(1-(at[...,1]>.5)),U(.008));lipOn=at[...,0]>.5;cav=at[...,1]>.5
    ly,lx=np.where(lipOn&(ax<.45)&(Y<cy));mouthY=Y[ly,lx].mean();mouthW=ax[ly,lx].max()
    eyes=[]
    for s in(1,-1):
        m=hole&(X*s>0);e=dict(s=s,m=m,x=X[m].mean(),y=Y[m].mean(),d=distance(m)/px);e['in']=X[m][np.argmin(ax[m])];e['out']=X[m][np.argmax(ax[m])];e['outY']=Y[m][np.argmax(ax[m])];e['w']=abs(e['out']-e['in']);eyes.append(e)
    ey=np.mean([e['y'] for e in eyes]);ex=np.mean([abs(e['x']) for e in eyes]);noseY=mouthY+.40*(ey-mouthY);chinY=mouthY-.62*(ey-mouthY)
    # ----- living skin: blood under the surface, warmer nose and cheeks, cooler shadow where a beard grows -----
    mot=N(U(.22),3);C*=(1+.055*mot)[...,None];C+=np.array([.030,-.004,-.012])*N(U(.12),2)[...,None]
    G=lambda x,y,sx,sy:np.exp(-((X-x)/sx)**2-((Y-y)/sy)**2);both=lambda x,y,sx,sy:np.exp(-((ax-x)/sx)**2-((Y-y)/sy)**2)
    warm=np.array(colors['blush']);mix(G(0,noseY+.02,.13,.12),warm*[1.02,.90,.88],.40);mix(both(ex+.12,noseY+.10,.19,.17),warm,g('flush',.38));mix(G(0,chinY+.12,.16,.10),warm,.18);mul(both(ex,ey-.165,.16,.055),(.86,.80,.84),g('tired',.35));mul(both(ex-.17,ey+.02,.07,.10),(.86,.78,.78),.45)
    pore=N(1.7,1)*.5+N(2.8,1)*.5;zone=np.clip(both(.20,noseY+.08,.28,.24)+.6*G(0,noseY+.12,.12,.22)+.5*G(0,ey+.42,.45,.16)+.35,0,1);H+=-.0011*np.maximum(pore,0)*zone*g('pores',1.);H+=.0016*N(U(.055),2)*g('pores',1.);C*=(1-.045*np.maximum(pore,0)*zone)[...,None]
    # ----- modelling that carries to the back row: on the stage a face is some fifty pixels wide, where pores and single hairs have long since
    # become one even tone. As with stage make-up, hollows are laid in darker and ridges lighter, in shapes a tenth of the face wide. -----
    k=g('model',1.);mw,my=float(mouthW),float(mouthY);seg=lambda x0,y0,x1,y1:(lambda t:np.hypot(ax-x0-t*(x1-x0),Y-y0-t*(y1-y0)))(np.clip(((ax-x0)*(x1-x0)+(Y-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2),0,1))
    band=lambda w,*q:np.exp(-(seg(*q)/w)**2);eh=ey-my;hollow=np.array([.56,.44,.42])
    cheekbone=band(.085,ex+.02,noseY+.02,ex+.36,noseY+.24);sunk=band(.135,mw+.14,my+.12*eh,ex+.34,noseY-.02)
    gaunt=.68 if g('beard') else .40;dark=.85*gaunt*sunk+.60*band(.034,.125,noseY-.01,.085,ey-.02)+.70*band(.050,ex-.15,ey+.05,ex-.10,ey+.12)+.38*band(.070,ex-.04,ey+.10,ex+.14,ey+.09)+.55*G(0,my-.150,.12,.030)+.50*G(0,noseY-.070,.085,.022)+.45*band(.030,.165,noseY-.02,mw+.06,my+.02)+.70*gaunt*ss(ex+.24,ex+.50,ax+.10*(ey-Y))+.45*ss(my-.36,my-.62,Y)
    light=.80*cheekbone+.75*band(.030,.0,noseY+.05,.0,ey+.02)+.45*G(0,noseY+.03,.05,.045)+.45*G(0,ey+.34,.26,.13)+.40*G(0,chinY+.10,.11,.07)+.40*band(.026,ex-.02,ey+.150,ex+.15,ey+.145)+.35*band(.022,.05,my+.115,.02,my+.150)
    tone=N(U(.34),2);mul(np.clip(dark,0,1),hollow,.62*k);C*=(1+(.24*np.clip(light,0,1.2)*np.array([1.,.94,.88])[:,None,None]).transpose(1,2,0)*k);C*=(1+.075*tone)[...,None];C+=np.array([.034,-.010,-.012])*np.maximum(N(U(.20),2),0)[...,None]*k
    H+=(.020*blur(np.clip(light,0,1.2),U(.012))-.020*blur(np.clip(dark,0,1),U(.012)))*k;gloss+=.16*np.clip(light,0,1)*k
    # ----- lines -----
    def line(pts,w,depth,shade=.12,soft=1.):
        nonlocal H
        im=Image.new('L',(n,n));d=ImageDraw.Draw(im);q=[(U(x-cx)+n/2,n/2-U(y-cy)) for x,y in pts];t=np.linspace(0,1,40);xs=np.interp(t,np.linspace(0,1,len(q)),[a for a,_ in q]);ys=np.interp(t,np.linspace(0,1,len(q)),[b for _,b in q])
        for i in range(39):d.line([(xs[i],ys[i]),(xs[i+1],ys[i+1])],fill=int(255*math.sin(math.pi*(i+1)/40)**.6),width=max(1,round(U(w)*.6)))
        m=blur(np.asarray(im,float)/255,max(.7,U(w)*soft*.5));H=H-depth*m;mul(m,(1-shade,1-shade*1.25,1-shade*1.25));return m
    age=g('age',.3)
    for s in(1,-1):
        line([(s*.150,noseY+.03),(s*.235,noseY-.07),(s*(mouthW+.05),mouthY+.03),(s*(mouthW+.055),mouthY-.06)],.035,.010*age+.002,.14*age)
        for k in range(3):line([(s*(ex+.215),ey+.03-.045*k),(s*(ex+.29),ey+.055-.062*k)],.012,.006*age,.16*age)
        line([(s*(ex-.15),ey-.085),(s*ex,ey-.150),(s*(ex+.13),ey-.115)],.022,.007*age,.16*age);line([(s*.052,ey+.17),(s*.045,ey+.30)],.016,.008*g('stern',.0),.18*g('stern',.0))
    for k,h in enumerate((.42,.51,.60)):line([(-.36,ey+h-.01),(-.12,ey+h+.012*(-1)**k),(.14,ey+h),(.36,ey+h-.012)],.018,.008*max(0,age-.25),.16*max(0,age-.25))
    # ----- lips: creases, a darker rim and corner, moist sheen -----
    lc=np.array(colors['lips']);crease=np.sin(X*U(1)*.9+N(U(.05),2)*3.2);inner=np.exp(-((Y-mouthY)/.016)**2);mix(lips,lc,g('lipcover',.80));mul(lips,(.86,.82,.82),.35*(crease*.5+.5));rim=np.clip(lips*(1-lips)*4,0,1);mix(rim,lc*g('liner_lip',.72),g('lipliner',.35));mul(inner*lips,(.52,.42,.42),.8);mul(both(mouthW,mouthY,.035,.030),(.62,.52,.52),.55)
    H+=.010*lips-.0026*lips*(crease*.5+.5);gloss+=(g('lipgloss',.60)-gloss)*lips
    # ----- freckles, moles -----
    if g('freckles'):
        m=np.zeros((n,n));count=int(620*g('freckles'))
        im=Image.new('L',(n*3,n*3));d=ImageDraw.Draw(im)
        for _ in range(count):
            x=rng.normal(0,.36);y=noseY+.13+rng.normal(0,.135)-.05*abs(x)
            if rng.random()<.15:y+=.42*rng.random()
            r=rng.uniform(.0040,.0118)*(1.4 if rng.random()<.07 else 1);u,v=(U(x-cx)+n/2)*3,(n/2-U(y-cy))*3;q=U(r)*3;d.ellipse([u-q,v-q*.85,u+q,v+q*.85],fill=int(rng.uniform(70,200)))
        m=blur(np.asarray(im.resize((n,n),Image.LANCZOS),float)/255,.45)*(1-lips);mul(m,(.58,.40,.32),.80)
    for x,y,r in g('moles',()):m=np.exp(-(((X-x)**2+(Y-mouthY-y)**2)/r**2)**2);mix(m,skin*.28,.9);H+=.004*m
    # ----- eye make-up: distance to the eye opening, with above/below and corner told apart -----
    for e in eyes:
        s,d=e['s'],e['d'];along=(X-e['in'])*s/e['w'];above=ss(-.012,.018,Y-(e['y']+(e['outY']-e['y'])*np.clip(along,0,1.2)));near=(1-e['m'])
        mul(near*np.exp(-(d/.022)**1.5),(.60,.46,.44),.45) # every lid has a darker edge
        fold=np.exp(-((d-.055)/.013)**2)*above*ss(-.05,.2,along)*ss(1.15,.9,along);mul(fold,(.70,.60,.60),.45);H-=.006*fold
        if g('shadow') is not None:
            sh=np.array(g('shadow'));a=g('shadowA',.8);up=above*np.exp(-(d/g('shadowH',.105))**2.4)*ss(-.12,.12,along)*ss(1.42,1.05,along);lo=(1-above)*np.exp(-(d/.040)**2)*ss(.05,.5,along)*ss(1.3,1.02,along);tone=N(U(.02),2)*.10;mix(up+lo*g('smudge',.7),sh*(1+tone[...,None]),a);gloss+=(.62-gloss)*np.clip(up,0,1)*g('shimmer',.3)
        if g('eyeliner'):
            w=g('eyeliner')*.021;lc_=g('linercol',(.02,.016,.02));t=np.clip(along,0,1);mix(near*above*ss(w*(.45+.75*t)+.006,w*(.45+.75*t)-.002,d),lc_,.97);mix(near*(1-above)*ss(.012,.003,d)*ss(.15,.6,along),lc_,.75)
            L=g('wing',.0)
            if L:
                x0,y0=e['out'],e['outY'];dx,dy=(X-x0)*s,Y-y0;ca,sa=math.cos(.52),math.sin(.52);u=dx*ca+dy*sa;v=-dx*sa+dy*ca;half=w*1.05*np.clip(1-u/L,0,1)+.0015;mix(ss(half+.004,half-.002,np.abs(v-.004))*ss(-.045,-.02,u)*ss(L,L-.015,u),lc_,.97)
                if g('wingglow') is not None:mix(ss(.0085,.004,np.abs(v-.030-.05*u))*ss(-.06,.0,u)*ss(L*1.08,L*.9,u),g('wingglow'),1.)
        lash=[]
        for k in range(26):
            t=k/25;ex_=e['in']+s*e['w']*t;col=np.where(e['m'][:,min(n-1,max(0,int(U(ex_-cx)+n/2)))])[0]
            if len(col):lash.append((U(ex_-cx)+n/2,col[0]-.5,U(ex_-cx)+n/2+s*U(.030)*(t-.35),col[0]-U(.022+.020*t)*g('lash',.6),s*.12,1.,.9))
        mix(strokes(n,lash)*near,(.02,.016,.018),.8)
    # ----- brows: single hairs along the brow, rising at the inner end and lying flat toward the temple -----
    b=dict(lift=.205,arch=.045,angle=.0,thick=.050,len=.52,start=.105,hairs=150,dark=1.);b.update(g('brow',{}));b['thick']*=1.22;bc=np.array(colors.get('brow',colors['hair']))
    for s in(1,-1):
        seg=[];under=np.zeros((n,n));cut=g('browcut') if s==g('browcutside',1) else None
        fy=lambda t:ey+b['lift']+b['angle']*t+b['arch']*np.sin(np.clip(t,0,1)**1.35*math.pi*.92)-.070*np.clip(t-.72,0,1)**1.1;fw=lambda t:b['thick']*(.80+.55*np.sin(np.clip(t,0,1)*2.3))*np.clip(1.06-t,0,1)**.55
        T=(ax-b['start'])/b['len'];under=ss(-.04,.10,T)*ss(1.02,.86,T)*np.exp(-((Y-fy(T))/(fw(np.clip(T,0,1))*.62+.004))**2)*(X*s>0);k=1.
        if cut is not None:k=1-ss(.022,.012,np.abs(T-cut+.25*(Y-fy(T))));under=under*k
        mix(under,bc,.74*b['dark']);H+=.004*under
        for _ in range(int(b['hairs'])):
            t=rng.random()**.92;o=rng.uniform(-.5,.5);x=b['start']+b['len']*t;y=float(fy(np.array(t)))+o*float(fw(np.array(t)));
            if cut is not None and abs(t-cut)<.045:continue
            a=1.25-1.45*t+rng.normal(0,.14)-(o*.9);l=(.055-.018*t)*rng.uniform(.75,1.15);X0,Y0=U(s*x-cx)+n/2,n/2-U(y-l*.35*math.sin(a)-cy);seg.append((X0,Y0,X0+s*U(l)*math.cos(a),Y0-U(l)*math.sin(a),s*-.10,1.15*n/512,rng.uniform(.55,1.)))
        m=strokes(n,seg);mix(m,bc*.8,.92*b['dark']);H+=.0035*m
    # ----- beard: stubble or full, thousands of short hairs with natural borders -----
    if g('beard'):
        k=g('beard');full=g('full',0.);jaw=ss(mouthY+.34,mouthY+.06,Y-.75*np.clip(ax-.36,0,.6)+.05*N(U(.09),2));mou=np.exp(-((Y-mouthY-.115+.10*ax)/.058)**4)*ss(mouthW+.12,mouthW+.02,ax);patch=np.exp(-((Y-mouthY+.13)/.035)**2)*ss(.10,.04,ax)
        clear=1-np.exp(-((Y-mouthY)/.088)**6-((X)/(mouthW+.05))**6);dens=np.clip(np.maximum(jaw,mou)*clear,0,1)*(1-ss(.05,.5,lips));cheek=1-.75*np.exp(-((ax-.30)/.13)**2-((Y-mouthY-.10)/.10)**2);dens*=cheek if full<.6 else (.55+.45*cheek);dens=np.maximum(dens,patch*.8*(1-lips));dens*=np.clip(.80+.35*N(U(.07),2),0,1);dens*=1-ss(mouthY+.145,mouthY+.185,Y)*ss(.27,.21,ax)
        hc=np.array(colors.get('beard',colors['hair']));mix(dens,skin*.55+hc*.35,.42*k*(1-full*.3));mix(dens,hc,.80*full);cand=int(5200*(.55+.45*k));seg=[]
        xs=rng.uniform(-1,1,cand*3)*.80;ys=rng.uniform(chinY-.30,mouthY+.42,cand*3);u=np.clip((U(xs-cx)+n/2).astype(int),0,n-1);v=np.clip((n/2-U(ys-cy)).astype(int),0,n-1);ok=np.where(rng.random(cand*3)<dens[v,u])[0][:cand];l0=.018+.055*full
        for i in ok:
            a=-math.pi/2+xs[i]*.75+rng.normal(0,.28);a=a if ys[i]<mouthY+.05 else -math.pi/2+np.sign(xs[i])*(.35+1.2*min(1,abs(xs[i])/.3))+rng.normal(0,.2);l=l0*rng.uniform(.6,1.3);seg.append((U(xs[i]-cx)+n/2,n/2-U(ys[i]-cy),U(xs[i]-cx)+n/2+U(l)*math.cos(a),n/2-U(ys[i]-cy)-U(l)*math.sin(a),rng.normal(0,.08),1.*n/512,rng.uniform(.45,1)))
        m=strokes(n,seg);tip=np.array(colors.get('beardtip',hc*1.6));shade=rng.random();mix(m,hc*(.75+.5*(N(U(.03),1)[...,None]*.5+.5)),.88);mix(np.roll(m,1,1)*dens*full,tip,.25);H+=.004*m+.010*blur(dens,U(.03))*full;gloss-=.12*dens*full
    # ----- scars: a pale sunken line with a pink edge and a few cross stitches of tension -----
    for pts,w in g('scars',()):
        pts=[(x,mouthY+(ey-mouthY)*y) for x,y in pts];m=line(pts,w*1.8,-.003,0,1.1);mix(m,warm*[1.05,.80,.78],.55);m=line(pts,w,.012,0,.8);mix(m,skin*[1.10,1.02,1.0],.55);gloss+=.18*m
    # ----- paint -----
    for kind,col,a in g('marks',()):
        wear=np.clip(.86+.35*N(U(.035),3),0,1);col=np.array(col)
        if kind=='fingers': # three fingers dragged down each cheek
            m=np.zeros((n,n))
            for s in(1,-1):
                for j in range(3):q=(ax-(ex-.10+.125*j)-.05*(Y-ey));top=ey-.17-.028*(j==1)-.02*j*0;m=np.maximum(m,ss(.044,.030,np.abs(q))*ss(top+.012,top-.02,Y)*ss(top-.40-.05*(j==1),top-.20,Y)*(X*s>0))
            mix(m*wear,col,a)
        if kind=='smear': # blackened eyes, rubbed outward and down
            for e in eyes:m=np.exp(-(e['d']/(.085+.05*ss(0,.12,e['y']-Y)))**2.2)*(1-e['m']);mix(m*wear,col,a)
        if kind=='dots':
            for s in(1,-1):
                for j in range(4):mix(np.exp(-(((X-s*(ex-.10+.085*j))**2+(Y-ey+.150+.006*j*j)**2)/(.0125-.0012*j)**2)**2),col,a)
        if kind=='stripe': # a band across nose and cheeks
            mix(ss(.052,.036,np.abs(Y-noseY-.15+.04*X*X))*ss(.52,.40,ax)*wear,col,a)
    # hollows are a little darker and redder than ridges
    hol=blur(H,U(.03))-H;mul(np.clip(hol*60,0,1),(.80,.70,.70),.6);C=np.clip(C,0,1)
    # Holes (eyes, mouth) take the colour of their edge, so that no dark fringe bleeds in at a distance.
    bad=hole|cav|(zs<-1e8);w=(~bad).astype(float);fill=np.stack([blur(C[...,k]*w,U(.03)) for k in range(3)],-1)/np.maximum(blur(w,U(.03)),1e-3)[...,None];keep=bad&(blur(w,U(.03))>.02);C[keep]=fill[keep]
    gx=(np.roll(H,-1,1)-np.roll(H,1,1))*px/2;gy=(np.roll(H,1,0)-np.roll(H,-1,0))*px/2;S=.9*g('relief',1.);out=np.zeros((2*n,n,3));out[:n]=C;out[n:,:,0]=.5+.5*np.clip(gx*S,-1,1);out[n:,:,1]=.5+.5*np.clip(gy*S,-1,1);out[n:,:,2]=np.clip(gloss,0,1)
    return Image.fromarray((np.clip(out,0,1)*255).round().astype('u1')),dict(eye=(ex,ey),mouth=(mouthW,mouthY),nose=noseY)
