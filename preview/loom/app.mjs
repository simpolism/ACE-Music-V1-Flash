import {Tree} from './tree.mjs';
const live=!!document.getElementById('roots');
const backend=live?await import('./live.mjs'):await import('./cue.mjs');
const rate=live?48000:backend.rate;
let busy=false,root,tracks=[],key='loom-v1';
function status(msg){document.getElementById('status').textContent=msg;}

const $=id=>document.getElementById(id), map=$('map'), pan=$('pan');
const t=new Tree(), cache=new Map();
const initial={parents:[0,0,0,1,1,2,2,3],selected:6,stars:[]};
let saved=initial;
if(live){
  try{
    const loaded=await backend.roots();root=loaded.root;saved=loaded.data;key='ace-loom:'+root.id;
  }catch(e){status(e.message);throw e;}
}
try { saved=JSON.parse(localStorage.getItem(key))||saved; } catch {}
saved.parents.forEach(parent=>t.add(parent));
let selected=saved.selected, stars=new Set(saved.stars);
function save(){
  try { localStorage.setItem(key,JSON.stringify({tracks,parents:t.parents.slice(1),selected,stars:[...stars]})); }
  catch { $('tip').textContent='Browser storage unavailable. This tree is temporary.'; }
}
const name=id=>id===0?'Seed':id<=26?String.fromCharCode(64+id):`#${id}`;
const time=s=>`${Math.floor(s/60)}:${(s%60).toFixed(2).padStart(5,'0')}`;
const path=()=>t.path(selected), duration=()=>path().length*4;
const siblings=()=>t.children(t.parents[selected]);
const lead=()=>Math.max(0,duration()-6);
function sound(id){
  if(!cache.has(id)){
    const {data,right}=live?audio.get(id):{data:backend.phrase(id,t.path(id).length-1)};
    let d='';
    for(let i=0;i<56;i++){
      let power=0;
      for(let j=Math.floor(i*data.length/56);j<(i+1)*data.length/56;j++) power+=data[j]**2;
      const h=Math.min(12,Math.sqrt(power)*1.05);
      d+=`M${2*i+1} ${12-h}v${2*h}`;
    }
    cache.set(id,{data,right,d});
  }
  return cache.get(id);
}
let ctx,source,origin,offset=0,raf,following;
function position(){return source?Math.min(duration(),ctx.currentTime-origin):offset;}
function pause(){
  offset=position(); cancelAnimationFrame(raf);
  if(source){source.onended=null;source.stop();source=null;}
  $('play').textContent='▶'; $('play').ariaLabel='Play';tick();
}
function play(at){
  pause();following=null;ctx??=new AudioContext();ctx.resume();
  const buffer=ctx.createBuffer(live?2:1,duration()*rate,rate);
  path().forEach((id,i)=>{
    buffer.copyToChannel(sound(id).data,0,i*4*rate);
    if(live)buffer.copyToChannel(sound(id).right,1,i*4*rate);
  });
  source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination);
  origin=ctx.currentTime-at;source.onended=pause;source.start(0,at);
  $('play').textContent='Ⅱ';$('play').ariaLabel='Pause';tick();
}
function tick(){
  const s=position(), ids=path(), index=Math.min(ids.length-1,Math.floor(s/4));
  $('seek').value=s;$('now').textContent=time(s);
  const node=$('n'+ids[index]), cursor=$('cursor');
  if(node&&cursor){
    if(source && following!==node){
      following=node;
      node.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    cursor.style.left=node.offsetLeft+node.offsetWidth*(s/4-index)+'px';
    cursor.style.top=node.offsetTop-32+'px';
  }
  if(source)raf=requestAnimationFrame(tick);
}
function choose(id){
  pause();selected=id;save();render();play(lead());
}
let layoutWidth,layoutHeight;
function drawMap(){
  layoutWidth=pan.clientWidth;layoutHeight=pan.clientHeight;
  const ids=path(), leaves=t.leaves(), coords=[], width=Math.max(102,Math.floor((pan.clientWidth-8)/3));
  const gap=Math.max(70,Math.min(100,(pan.clientHeight-32)/leaves.length));
  const height=Math.max(pan.clientHeight,32+gap*leaves.length);
  let row=0;
  function layout(id,col){
    const ys=t.children(id).map(c=>layout(c,col+1));
    const y=ys.length?(ys[0]+ys.at(-1))/2: (height+28-gap*leaves.length)/2+gap*(row++ +.5);
    coords[id]={x:col*width+12,y};return y;
  }
  layout(0,0);
  const cols=Math.max(...coords.map(c=>c.x));
  map.style.width=cols+width-4+'px';map.style.height=height+'px';
  let grid='',links='';
  for(let x=12,i=0;x<=cols;x+=width,i++)grid+=`<span class="tick" style="position:absolute;left:${x}px">${i*4}s</span>`;
  coords.forEach(({x,y},id)=>{
    if(!id)return;
    const py=coords[t.parents[id]].y;
    links+=`<path d="M${x-25} ${py} C${x-7} ${py} ${x-17} ${y} ${x} ${y}" stroke="${ids.includes(id)?'#c1fb79':'#57718b'}"/>`;
  });
  let guides=$('guides');
  if(!guides){
    map.innerHTML='<div id="guides" style="inset:0;pointer-events:none"></div><div id="cursor"></div>';
    guides=$('guides');
    $('cursor').style.zIndex=1;
  }
  guides.innerHTML=grid+`<svg width="100%" height="100%" fill="none" stroke-width="2">${links}</svg>`;
  coords.forEach(({x,y},id)=>{
    let el=$('n'+id);
    if(!el){
      el=document.createElement('button');el.id='n'+id;
      el.ariaLabel='Audition '+name(id);el.onclick=()=>choose(id);
      el.innerHTML=`${name(id)}<svg viewBox="0 0 112 24" preserveAspectRatio="none"><path d="${sound(id).d}" stroke="currentColor" stroke-width="1.4"/></svg>`;
      map.append(el);
    }
    const label=name(id)+(stars.has(id)?' ★':'');
    if(el.firstChild.data!==label)el.firstChild.data=label;
    el.className='wave '+(id===selected?'chosen':ids.includes(id)?'on':'');
    el.style.cssText=`left:${x}px;top:${y}px;width:${width-24}px`;
  });
}
function render(){
  drawMap();
  const ids=path();
  $('path').textContent=ids.map(name).join(' → ');$('path').scrollLeft=$('path').scrollWidth;
  $('seek').max=duration();$('end').textContent=time(duration());
  $('star').textContent=stars.has(selected)?'★':'☆'; $('star').ariaPressed=String(stars.has(selected));
  $('more').disabled=selected===0;$('prev').disabled=$('next').disabled=siblings().length<2;
  if(live){
    const op=backend.operation(t,tracks,selected,false);
    $('grow').textContent=op.fork?'Fork ahead':'Reveal +4s';
    $('grow').disabled=busy||op.seconds+4>root.seconds;
    $('more').disabled=busy||selected===0;
    if(!busy)status(`ACE · ${duration()} / ${root.seconds}s · ${name(selected)}${op.seconds+4>root.seconds?' · End of take':''}`);
  }
  $('n'+selected).scrollIntoView({block:'nearest',inline:'nearest'});
  if(!source)tick();
}
$('play').onclick=()=>source?pause():play(offset>=duration()?0:offset);
$('start').onclick=()=>play(0);$('again').onclick=()=>play(lead());
$('seek').oninput=e=>{const s=+e.target.value;if(source)play(s);else{offset=s;tick();}};
for(const [key,delta] of [['prev',-1],['next',1]]) $(key).onclick=()=>{
  const group=siblings();choose(group[(group.indexOf(selected)+delta+group.length)%group.length]);
};
$('more').onclick=()=>choose(t.add(t.parents[selected]));
$('grow').onclick=()=>choose(t.add(selected));
$('star').onclick=()=>{if(!stars.delete(selected))stars.add(selected);save();render();};
const audio=new Map();
async function branch(alternative){
  if(busy)return;
  const op=backend.operation(t,tracks,selected,alternative);
  busy=true;render();status(op.fork?`Generating from ${op.seconds}s…`:'Loading audio…');
  ctx??=new AudioContext();ctx.resume();
  let error;
  try{
    const track=op.fork?await backend.generate(op):op.id;
    const chunk=await backend.pcm(track,op.seconds);
    const id=t.add(op.parent);tracks.push(track);audio.set(id,chunk);choose(id);
  }catch(e){error=e.message;}
  finally {busy=false;render();if(error)status(error);}
}
if(live){
  tracks=saved.tracks;
  try{
    for(let i=0;i<tracks.length;i++)audio.set(i,await backend.pcm(tracks[i],(t.path(i).length-1)*4));
  }catch(e){status(e.message);throw e;}
  $('more').onclick=()=>branch(true);$('grow').onclick=()=>branch(false);
  document.querySelector('footer').inert=false;
}
render();
// Ignore rounding jitter. Resizing must never replace a pressed button,
// scroll the selection back into view or rewrite the controls around the map.
new ResizeObserver(()=>{
  if(Math.abs(pan.clientWidth-layoutWidth)<3 && Math.abs(pan.clientHeight-layoutHeight)<3)return;
  drawMap();
  if(!source)tick();
}).observe(pan);