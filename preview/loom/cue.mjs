// Original two-bar FM study. Node identity determines the phrase, not its row.
export const rate=24000;
export function phrase(id,depth) {
  const out=new Float32Array(rate*4), {sin,exp,PI}=Math;
  let state=(id+7)*991;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  function note(step,midi,len,gain,voice) {
    const start=step*rate/8, freq=2*PI*440*2**((midi-69)/12);
    for(let i=0;i<len*rate/8 && start+i<out.length;i++) {
      const t=i/rate, x=t*freq, k=i/(len*rate/8);
      const env=Math.min(1,t*400,(1-k)*12);
      let v;
      switch(voice) {
        case 'kick': v=sin(310*t+18*(1-exp(-41*t)))*exp(-16*t); break;
        case 'snare': v=(rand()-.5+.28*sin(x))*exp(-19*t); break;
        case 'hat': v=(rand()-.5)*exp(-65*t); break;
        case 'bass': v=sin(x+1.6*exp(-19*t)*sin(x*2))*exp(-5*t); break;
        case 'keys': v=sin(x+2*exp(-10*t)*sin(3*x))*exp(-6*t); break;
        default: v=(sin(x+.025*sin(35*t)+(id%4)*.52*exp(-9*t)*sin(x*2))+.22*sin(2.005*x))*exp(-3*t);
      }
      out[start+i]+=gain*v*env;
    }
  }
  const chords=[[41,4,7,11],[43,4,7,10],[40,3,7,10],[45,3,7,10],[38,3,7,10]];
  const changes=[[0,1],[2,3],[4,1],[3,2],[0,2],[3,1]];
  const rhythm=[[0,3,6,8,11,14],[0,2,4,7,10,12,13,14],[2,6,9,10,12],[0,4,6,7,8,10,14]];
  const style=(id+depth)%4;
  for(let bar=0;bar<2;bar++) {
    const base=bar*16, [root,...tones]=chords[changes[id%6][bar]];
    for(const s of [0,6,10]) note(base+s,0,2,.41,'kick');
    for(const s of [4,12]) note(base+s,50,2,.32,'snare');
    for(let s=0;s<16;s+=2) note(base+s,0,1,s%4?.16:.08,'hat');
    for(const s of [0,3,6,8,11,14]) note(base+s,root+(s===6?12:s===14?7:0),2,.26,'bass');
    for(const s of [0,7,10]) for(const n of tones) note(base+s,root+12+n,3,.072,'keys');
    const line=rhythm[(style+bar)%4];
    line.forEach((s,i)=>{
      const pitch=root+24+[0,2,...tones,12,14][Math.floor(rand()*7)];
      const len=(line[i+1]??16)-s;
      note(base+s,pitch,len*.93,.19); note(base+s+3,pitch,len,.044);
    });
  }
  for(let i=0;i<out.length;i++) out[i]=Math.tanh(out[i]*1.2)*Math.min(1,(out.length-1-i)/150);
  return out;
}
