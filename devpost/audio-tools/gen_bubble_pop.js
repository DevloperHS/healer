// Generates Assets/GeneratedSFX/BubblePop.wav (the click sound) by algorithmic synthesis: a fast rising sine glide plus a small blip.
// Run from the project root: node devpost/audio-tools/gen_bubble_pop.js
const fs=require('fs');
const SR=44100,N=Math.floor(0.26*SR),x=new Float32Array(N);
function bloop(t0,f0,f1,dur,amp,decay){
  const s0=Math.floor(t0*SR),n=Math.floor(dur*SR);let ph=0;
  for(let i=0;i<n&&s0+i<N;i++){
    const t=i/SR,u=Math.min(1,t/(dur*0.55));
    const f=f0*Math.pow(f1/f0,1-Math.pow(1-u,2)); // fast rising glide that settles
    ph+=2*Math.PI*f/SR;
    const env=Math.min(1,t/0.003)*Math.exp(-t*decay);
    x[s0+i]+=amp*env*(Math.sin(ph)+0.22*Math.sin(2*ph));
  }
}
bloop(0,420,1350,0.2,1,24);      // main bubble pop
bloop(0.085,900,2100,0.1,0.28,40); // small trailing blip
let p=0;for(const v of x)p=Math.max(p,Math.abs(v));
const g=Math.pow(10,-8/20)/p;
const b=Buffer.alloc(44+N*2);b.write('RIFF',0);b.writeUInt32LE(36+N*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(N*2,40);
for(let i=0;i<N;i++){const e=i>N-200?(N-i)/200:1;b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x[i]*g*e))*32767),44+i*2);}
fs.writeFileSync('Assets/GeneratedSFX/BubblePop.wav',b);
console.log('ok',N/SR);
