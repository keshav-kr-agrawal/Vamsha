import json, re, numpy as np, soundfile as sf
SR=24000
tl=open('/home/user/Vamsha/studio/src/videos/02_vamsha/timeline.ts').read()
R=json.loads(re.search(r'SHOT_REAL: Record<string, number> = (\{.*?\});',tl).group(1)); CHK=json.loads(re.search(r'CHK: Record<string, number\[\]> = (\{.*?\});',tl).group(1))
END=float(re.search(r'VOICE_END = ([0-9.]+)',tl).group(1)); N=int(END*SR)
c=lambda s,i: CHK[str(s)][i]
voice,_=sf.read('/home/user/Vamsha/studio/public/02_vamsha/voice.wav'); voice=np.pad(voice,(0,max(0,N-len(voice))))[:N]
rng=np.random.default_rng(7)
def env(n,a=0.005,d=0.2): t=np.arange(n)/SR; return np.minimum(t/a,1)*np.exp(-t/d)
def add(buf,t,x,g=1.0):
    i=int(t*SR); 
    if i<0 or i>=len(buf): return
    x=x[:len(buf)-i]; buf[i:i+len(x)]+=x*g
def lp(x,k): 
    y=np.cumsum(x); y[k:]=y[k:]-y[:-k]; return y/k
# ---- SFX
def thump(): n=int(0.6*SR); t=np.arange(n)/SR; f=95*np.exp(-t*9)+40; ph=2*np.pi*np.cumsum(f)/SR; return (np.sin(ph)*np.exp(-t*7)+0.4*lp(rng.standard_normal(n),6)*np.exp(-t*40))*0.9
def tick(freq): n=int(0.35*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*freq*t)+0.35*np.sin(2*np.pi*freq*2.01*t))*np.exp(-t*14)*0.5
def whoosh2(dur=0.42):
    n=int(dur*SR); x=rng.standard_normal(n); y=np.zeros(n); a=0.0
    for i in range(n):
        t=i/n; cut=0.03+0.35*np.sin(np.pi*t)**1.3; a+=cut*(x[i]-a); y[i]=a
    return y*np.sin(np.pi*np.linspace(0,1,n))**1.5*1.6
def pop(): n=int(0.18*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(420+500*t*5)*t)*np.exp(-t*30)*0.35
def blip(f): n=int(0.12*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*f*t)*np.exp(-t*25)*0.22
sfx=np.zeros(N)
stamps=[R['s2d']+0.5, R['o6']+4.2, c(5,3)+0.5, R['o9']+2.1, R['s10b']+1.2]
for t in stamps: add(sfx,t,thump(),1.0)
lights=[R['o6']+x for x in (0.5,1.0,1.5,1.95,2.4,2.8,3.2,3.6)]
for i,t in enumerate(lights): add(sfx,t+0.15,tick(660*2**(i/8*0.6)),0.8)
pops=[R['s2c'],c(3,1),c(3,2),c(3,3),R['s5a']+0.8,c(4,2)+0.2,R['o6']+0.1,c(5,1),c(5,4)-0.1,c(5,5),c(6,1),c(6,2),R['o9']+0.1,c(7,1),c(7,2),R['o10']]+[c(8,i) for i in range(1,10)]+[R['s8a']+0.1,R['s9a'],c(9,2),c(9,3),c(9,4)]+[c(10,i) for i in range(5)]+[R['o13'],c(11,1),c(11,1)+3.2,c(11,2),c(11,3),R['end'],c(12,1),c(12,2),c(12,3)]
for t in pops: add(sfx,t,whoosh2(),0.45); add(sfx,t+0.28,pop(),0.5)
t=0.7
while t<5.2: add(sfx,t,blip(500+300*(t-0.7)/4.5),0.5); t+=0.11
for i in range(4): add(sfx,R['o9']+0.3+i*0.3,pop(),0.5)
for k in range(4): add(sfx,R['s8a']+0.4+k*0.3,blip(520+60*(k%3)),0.35)
# ---- bed: tanpura-like drone + warm pad
Sa=138.59  # C#3
def pluck(f,dur=4.2):
    n=int(dur*SR); t=np.arange(n)/SR; x=np.zeros(n)
    for h in range(1,12): x+=np.sin(2*np.pi*f*h*t*(1+0.0008*h*h))*np.exp(-t*(0.7+0.5*h))/h**0.8
    return x*(0.5+0.5*np.minimum(t/0.01,1))
bed=np.zeros(N); step=1.5; pat=[Sa*1.5,Sa*2,Sa*2,Sa]; i=0; t=0.0
while t<END: add(bed,t,pluck(pat[i%4]),0.18); t+=step; i+=1
tt=np.arange(N)/SR
pad=sum(a*np.sin(2*np.pi*f*tt+p) for f,a,p in [(Sa,0.5,0),(Sa*1.5,0.3,1.3),(Sa*2,0.35,2.1),(Sa*3,0.12,0.6)])
swell=0.55+0.45*np.sin(2*np.pi*tt/23.0)**2; pad*=swell*0.05
# gentle melody (pentatonic) bells every ~3 s, sparse, only outside the heaviest voice? kept very quiet
mel=np.zeros(N); scale=[1,9/8,5/4,3/2,5/3,2,9/4]; seq=[0,2,3,5,3,2,4,3,1,2,3,0]; 
for j,tn in enumerate(np.arange(4.0,END-4,3.1)): f=Sa*2*scale[seq[j%len(seq)]]; n=int(2.5*SR); t=np.arange(n)/SR; add(mel,tn,(np.sin(2*np.pi*f*t)+0.3*np.sin(2*np.pi*f*3*t))*np.exp(-t*2.2)*np.minimum(t/0.005,1),0.022)
music=bed+pad+mel
fade=np.minimum(1,np.minimum(tt/2.0,(END-tt)/3.0)); music*=fade
# duck music under voice
vabs=np.abs(voice); vs=lp(vabs,int(0.25*SR)); duck=1-0.45*np.clip(vs/0.05,0,1); duck=lp(duck,int(0.2*SR))
mix=voice*1.0+music*0.55*duck+sfx*0.35
mix=np.tanh(mix*1.1)/1.1; mix/=max(1e-6,np.max(np.abs(mix)))/0.92
sf.write('mix.wav',mix.astype('float32'),SR)
print('ok',END, len(stamps),len(pops))
