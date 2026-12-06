"""Original synthesized soundtrack and game effects, no external samples."""
import math, wave, struct
from pathlib import Path
out=Path('public/islands/audio');out.mkdir(parents=True,exist_ok=True)
sr=22050
def write(name,samples):
    with wave.open(str(out/(name+'.wav')),'wb') as f:
        f.setparams((1,2,sr,0,'NONE','not compressed'))
        f.writeframes(b''.join(struct.pack('<h',int(max(-1,min(1,x))*32767)) for x in samples))
def freq(n):return 440*2**((n-69)/12)
def note(t,f,d):
    if t<0 or t>=d:return 0
    e=min(1,t/.018)*min(1,(d-t)/.065)*math.exp(-t*2.5)
    return e*(math.sin(2*math.pi*f*t)+.26*math.sin(4*math.pi*f*t)+.1*math.sin(6*math.pi*f*t))
beat=.32
mel=[76,79,81,79,74,76,79,0,72,76,79,76,74,77,81,0,76,79,84,81,79,76,74,0,72,74,76,79,77,74,72,0]
bass=[48,55,48,55,50,57,50,57,45,52,45,52,53,60,55,55]
n=int(len(mel)*beat*sr);data=[]
for i in range(n):
    t=i/sr;j=int(t/beat);u=t-j*beat;b=int(t/(2*beat));v=t-b*2*beat
    a=.24*note(u,freq(mel[j]),beat*.94) if mel[j] else 0
    a+=.18*note(v,freq(bass[b]),beat*1.95)+.09*note(u,freq(bass[b]+12),beat*.8)
    a+=.025*math.sin(2*math.pi*85*u)*math.exp(-u*30)
    data.append(a)
write('music',data)
for name,fs,d in [('jump',[220,520,760],.19),('double',[420,820,1100],.22),('coin',[880,1320],.17),('collect',[523,784,1046],.3),('hit',[180,105,65],.25),('heart',[523,659,784,1046],.36),('phase',[260,520,780],.28),('checkpoint',[392,523,784],.3),('start',[392,523,659,784],.42),('win',[523,659,784,1046,1318],.65),('lose',[440,330,220],.45),('land',[140,75],.09),('shot',[720,280],.14),('fall',[440,110],.28)]:
    samples=[]
    for i in range(int(d*sr)):
        t=i/sr;k=min(len(fs)-1,int(t/d*len(fs)));u=t-k*d/len(fs)
        samples.append(.65*note(u,fs[k],d/len(fs)))
    write(name,samples)
