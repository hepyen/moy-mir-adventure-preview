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
tracks=[
 ('music-2',.29,[72,76,79,84,79,76,74,0,74,77,81,77,79,76,72,0],[48,55,50,57,53,60,55,55]),
 ('music-3',.36,[69,70,73,76,73,70,69,0,65,69,70,73,76,73,70,0],[45,52,46,53,45,52,48,43]),
 ('music-4',.43,[84,79,76,79,83,79,74,0,81,76,72,76,79,74,71,0],[48,55,43,50,45,52,43,55]),
 ('music-5',.25,[72,72,76,79,76,74,77,0,69,72,76,72,74,77,79,0],[48,55,50,57,45,52,53,55]),
 ('music-6',.23,[57,57,60,64,62,60,57,0,55,55,59,62,60,59,55,0],[45,45,48,52,43,43,47,50]),
 ('music-7',.38,[79,83,86,91,86,83,81,0,76,79,84,88,84,81,79,0],[55,50,52,57,48,55,53,50]),
 ('music-bonus',.24,[84,86,88,91,88,86,84,0,81,84,88,93,91,88,86,0],[60,67,62,69,57,64,55,67]),
 ('music-boss',.21,[60,60,63,60,67,66,63,0,58,58,62,58,65,63,62,0],[36,36,39,43,34,34,38,41])
]
for name,beat,mel,bass in tracks:
    melody=mel+mel[::-1];low=bass+bass[::-1]
    samples=[]
    for i in range(int(len(melody)*beat*sr)):
        t=i/sr;j=min(len(melody)-1,int(t/beat));u=t-j*beat;b=min(len(low)-1,int(t/(2*beat)));v=t-b*beat*2
        a=.24*note(u,freq(melody[j]),beat*.94) if melody[j] else 0
        a+=.19*note(v,freq(low[b]),beat*1.94)+.07*note(u,freq(low[b]+12),beat*.8)
        a+=.035*math.sin(2*math.pi*88*u)*math.exp(-u*30)
        samples.append(a)
    write(name,samples)
