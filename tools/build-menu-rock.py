#!/usr/bin/env python3
"""Make the menu music of the Metal scene: an original rock loop, synthesised here from nothing but arithmetic (no samples, no other recordings).
   python3 tools/build-menu-rock.py [out.mp3]
132 beats a minute, 16 bars in D minor. Everything is mixed on a circle, so tails from the end ring into the start. The file has PAD seconds
of the loop on either side of it; the game cuts exactly LOOP seconds out, so an MP3 decoder's own delay can never be heard at the seam."""
import subprocess,sys
from pathlib import Path
import numpy as np
SR=88200;BPM=132;BEAT=60/BPM;BARS=16;LOOP=BARS*4*BEAT;PAD=.25;N=round(LOOP*SR);rng=np.random.default_rng(66)
OUT=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'app/src/main/assets/www/music/metal-menu.mp3'
hz=lambda m:440*2**((m-69)/12)
def put(buf,at,x):i=(round(at*SR)+np.arange(len(x)))%N;np.add.at(buf,i,x)
def curve(x,points):
    f=np.fft.rfftfreq(len(x),1/SR);p=np.array(points,float);return np.fft.irfft(np.fft.rfft(x)*10**(np.interp(np.log10(np.maximum(f,1)),np.log10(p[:,0]),p[:,1])/20),len(x))
def pluck(m,dur,mute,pick=.13,detune=0.):
    """A string as a sum of slightly stretched partials, the high ones dying first. mute: palm on the strings."""
    f=hz(m+detune);t=np.arange(round(min(dur+.10,2.6)*SR))/SR;x=np.zeros(len(t))
    for k in range(1,34):
        fk=k*f*np.sqrt(1+.00012*k*k)
        if fk>9000:break
        x+=np.sin(np.pi*k*pick)/k*np.exp(-t*((9+2.6*k) if mute else (.55+.16*k)))*np.sin(2*np.pi*fk*t+rng.uniform(0,.6))
    x+=.10*rng.normal(size=len(t))*np.exp(-t*420);x*=np.clip(t/.0012,0,1)*np.clip((dur+.012-t)/.02,0,1);return x
# The riff: (sixteenth, length, midi root, palm mute). D2 = 38. Four bars, then again with another ending.
D,F,G,A,Bb,C=38,41,43,45,46,48
chug=[(0,2,D,1),(2,1,D,1),(3,1,D,1),(4,2,D,1),(6,2,F,0),(8,2,D,1),(10,1,D,1),(11,1,D,1),(12,2,G,0),(14,2,F,0)]
turn=[(0,2,D,1),(2,1,D,1),(3,1,D,1),(4,2,D,1),(6,2,F,0),(8,3,G,0),(11,1,D,1),(12,2,F,0),(14,2,D,1)]
end1=[(0,6,Bb,0),(6,2,A,0),(8,4,G,0),(12,4,F,0)]
wide=lambda a,b:[(0,3,a,0),(3,3,a,0),(6,2,a,1),(8,3,b,0),(11,3,b,0),(14,2,b,1)]
SONG=[chug,turn,chug,end1,chug,turn,chug,end1,wide(D,D),wide(Bb,Bb),wide(F,F),wide(C,C),wide(D,D),wide(Bb,Bb),wide(G,G),[(0,4,A,0),(4,4,A,0),(8,2,A,1),(10,2,A,1),(12,2,C,0),(14,2,A,0)]]
S16=BEAT/4
def guitar(late):
    x=np.zeros(N)
    for b,bar in enumerate(SONG):
        for s,l,r,mute in bar:
            at=(b*16+s)*S16+late+rng.normal()*.0022
            for m,g in ((r,1.),(r+7,.85),(r+12,.55)):put(x,at+(m-r)*.0003,pluck(m,l*S16*(.92 if not mute else .75),mute,.11+.05*rng.random(),rng.normal()*.03)*g*(1.15 if mute else .8))
    x=curve(x,[(20,-40),(70,-12),(120,0),(700,3),(2500,1),(9000,-14),(44000,-60)]);x/=np.sqrt((x**2).mean())
    y=np.tanh(1.9*np.tanh(2.6*x+.25)+.1);y-=y.mean()
    # speaker cabinet
    return curve(y,[(20,-60),(70,-22),(110,-2),(170,1),(420,-5),(900,-2),(2300,4),(3600,2),(5200,-9),(7500,-32),(12000,-60),(44000,-90)])
def bass():
    x=np.zeros(N)
    for b,bar in enumerate(SONG):
        for s,l,r,mute in bar:put(x,(b*16+s)*S16,pluck(r-12,l*S16*.95,False,.2)*(1 if not mute else .9))
    x/=np.abs(x).max();return curve(np.tanh(3*x),[(20,-30),(38,-2),(80,2),(250,-2),(900,-8),(2600,-14),(6000,-40),(44000,-80)])
def noise(d,rate):t=np.arange(round(d*SR))/SR;return rng.normal(size=len(t))*np.exp(-t*rate),t
def kick():t=np.arange(round(.32*SR))/SR;p=2*np.pi*(48*t+(130/38)*(1-np.exp(-38*t)));return np.sin(p)*np.exp(-t*11)+.22*rng.normal(size=len(t))*np.exp(-t*520)
def snare():n,t=noise(.34,17);n=curve(n,[(20,-40),(180,-8),(1200,0),(5000,2),(12000,-6),(44000,-40)]);return .95*n+.75*np.sin(2*np.pi*(188*t+3*(1-np.exp(-45*t))))*np.exp(-t*24)
def cymbal(d,rate,low):n,t=noise(d,rate);n=curve(n,[(20,-60),(low*.6,-30),(low,0),(11000,0),(16000,-10),(44000,-50)]);return n*(.6+.4*sum(np.sign(np.sin(2*np.pi*f*t)) for f in (417,563,741,1033))/4)
def drums():
    K,SN,H,CR=[np.zeros(N) for _ in range(4)]
    for b in range(BARS):
        half=b>=8;kicks=(0,3,6,8,11,14) if half else (0,2,3,6,8,10,11,14);fill=b%8==7
        for s in kicks:
            if not(fill and s>=8):put(K,(b*16+s)*S16,kick()*(1 if s%8==0 else .86))
        for s in (4,12):
            if not(fill and s==12):put(SN,(b*16+s)*S16,snare())
        if fill:
            for i,s in enumerate(range(8,16)):put(SN,(b*16+s)*S16,snare()*(.55+.06*i));put(K,(b*16+s)*S16,kick()*(.8 if s%2==0 else 0))
        for s in range(0,16,4 if half else 2):put(H,(b*16+s)*S16+rng.normal()*.001,cymbal(.40 if half else .14,9 if half else 34,6200)*(1 if s%4==0 else .7))
        if b%4==0:put(CR,b*16*S16,cymbal(2.2,2.3,3800))
    return 1.0*K,.62*SN,.16*H,.30*CR
def lead():
    x=np.zeros(N) # a plain tune over the wide part
    for b,notes in {8:[(0,6,69),(6,2,67),(8,8,65)],9:[(0,6,65),(6,2,67),(8,8,62)],10:[(0,6,69),(6,2,72),(8,8,69)],11:[(0,6,67),(6,2,65),(8,8,64)],12:[(0,6,69),(6,2,67),(8,8,65)],13:[(0,6,70),(6,2,69),(8,8,65)],14:[(0,6,67),(6,2,69),(8,8,70)],15:[(0,8,69),(8,4,73),(12,4,76)]}.items():
        for s,l,m in notes:
            d=l*S16*.97;t=np.arange(round((d+.05)*SR))/SR;v=2*np.pi*hz(m)*(t+.0011*np.clip(t-.18,0,.4)/.4*np.sin(2*np.pi*5.4*t)/5.4);w=sum(np.sin(k*v)/k**1.1*np.exp(-t*.25*k) for k in range(1,12));put(x,(b*16+s)*S16,w*np.clip(t/.004,0,1)*np.clip((d+.04-t)/.05,0,1))
    return curve(np.tanh(1.8*x),[(20,-60),(250,-10),(700,0),(2600,2),(4500,-6),(8000,-34),(44000,-80)])
def room(x,seconds,seed):
    n=np.zeros(N);k=round(seconds*SR);r=np.random.default_rng(seed);n[:k]=r.normal(size=k)*np.exp(-np.arange(k)/SR*6.9/seconds);n[:round(.012*SR)]=0
    y=np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(n),N);y=curve(y,[(20,-40),(250,-8),(1200,0),(5000,-6),(12000,-30),(44000,-80)]);return y/np.sqrt((y**2).mean())*np.sqrt((x**2).mean())
rms=lambda x,db:x*10**(db/20)/np.sqrt((x**2).mean())
gl,gr=rms(guitar(0),-19),rms(guitar(.006),-19);b=rms(bass(),-20);K,SN,H,CR=drums();dr=.30*(K+SN);ld=lead();ld=ld/np.abs(ld).max()*.10
mid=b+dr+.30*H;send=.5*SN*.3+.6*ld+.10*(gl+gr);L=mid+gl+.18*gr+.30*CR*.9+ld*.85+.30*room(send,1.1,1);R=mid+gr+.18*gl+.30*CR*.75+ld+.30*room(send,1.1,2)
x=np.stack([curve(c,[(20,-14),(42,-5),(70,0),(1000,0),(2000,3),(4000,8),(8000,10),(12000,8),(44000,0)]) for c in (L,R)]);x*=.33/np.sqrt((x**2).mean());x=np.tanh(x*1.25)/1.25;x*=.79/np.abs(x).max()
# to 44.1 kHz on the circle (exact length kept), then the padding
M=round(LOOP*44100);y=np.stack([np.fft.irfft(np.fft.rfft(c)[:M//2+1]*np.where(np.arange(M//2+1)*44100/M<18500,1,0),M)*M/N for c in x]);p=round(PAD*44100);y=np.concatenate([y[:,-p:],y,y[:,:p]],1)
pcm=(np.clip(y.T,-1,1)*32767).astype('<i2').tobytes();OUT.parent.mkdir(parents=True,exist_ok=True)
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar','44100','-ac','2','-i','-','-codec:a','libmp3lame','-b:a','160k','-map_metadata','-1','-metadata','title=MIDI-Beat Metal menu loop',str(OUT)],input=pcm,check=True)
print(OUT.name,round(OUT.stat().st_size/1024),'KB, loop',round(LOOP,6),'s, rms',round(20*np.log10(np.sqrt((y**2).mean())),1),'dB, step at the seam',round(float(np.abs(y[:,p]-y[:,p-1]).max()),4),'typical step',round(float(np.percentile(np.abs(np.diff(y)),99)),4))
