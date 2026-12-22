export function operation(tree,tracks,selected,alternative){
  const parent=alternative?tree.parents[selected]:selected;
  const id=tracks[parent];
  const fork=tree.children(parent).some(child=>tracks[child]===id);
  return {parent,id,seconds:tree.path(parent).length*4,fork:alternative||fork};
}
const $=id=>document.getElementById(id);
async function api(route,body){
  const r=await fetch('/api/'+route,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  if(!r.ok) throw Error((await r.text()).slice(0,180));
  return r.json();
}
const session=id=>'sessions/'+id;
async function done(id){
  for(let i=0;i<600;i++){
    const {status}=await api(session(id));
    if(status==='complete') return;
    if(!['running','queued','created'].includes(status)) throw Error('ACE: '+status+'. Check Library.');
    await new Promise(resolve=>setTimeout(resolve,800));
  }
  throw Error('Timed out. Check ACE Library.');
}
export async function pcm(id,start){
  const r=await fetch(`/api/sessions/${id}/pcm?start=${start*48000}&end=${(start+4)*48000}&mix=preview`);
  if(!r.ok) throw Error('Audio unavailable. Try another take.');
  const samples=new Float32Array(await r.arrayBuffer());
  if(samples.length!==384000) throw Error('Incomplete four-second phrase');
  const data=new Float32Array(192000),right=new Float32Array(192000);
  for(let i=0;i<data.length;i++){data[i]=samples[2*i];right[i]=samples[2*i+1];}
  return {data,right};
}
export async function generate(op){
  const seed=crypto.getRandomValues(new Uint32Array(1))[0]>>>1;
  const {id}=await api(session(op.id)+'/retake',{seconds:op.seconds,seed});
  await done(id);
  const {events}=await api(session(id)+'/events?since=0');
  const cut=events.find(e=>e.event==='fork');
  if(cut?.source!==op.id || cut.seconds!==op.seconds)throw Error('Unexpected cut; take saved in Library.');
  return id;
}
export async function roots(){
  const select=$('roots'), songs=[];
  for(let offset=0;;offset+=20){
    const page=await api('sessions?offset='+offset);
    songs.push(...page.sessions.filter(s=>s.status==='complete'&&s.seconds>=8&&!s.uploaded));
    if(!page.more) break;
  }
  const ws=(await api('library')).workspaces.find(w=>w.name==='Loom');
  for(const s of songs) select.add(new Option(`${s.title} · ${s.seconds}s · ${s.seed}`,s.id));
  select.onchange=()=>location.search='?root='+select.value;
  $('new').onclick=async()=>{
    const caption=prompt('Instrumental description · 24 seconds');
    if(!caption?.trim())return;
    $('new').disabled=true;$('status').textContent='Generating 24s…';
    try{
      const {id}=await api('sessions',{caption,abc:false,music:true,streaming:true,duration:24,steps:1,sampler:'euler16',workspace:ws?.id||'default'});
      await done(id);location.search='?root='+id;
    }catch(e){$('status').textContent=e.message;$('new').disabled=false;}
  };
  const requested=new URLSearchParams(location.search).get('root');
  const family=ws?songs.filter(s=>s.workspace===ws.id):[];
  const root=songs.find(s=>s.id===requested)||family.at(-1)||songs[0];
  if(!root)throw Error('Start with New.');
  select.value=root.id;
  const info=await api(session(root.id));
  if(!info.options?.music||info.options.uploaded)throw Error('Select an ACE generation, not an upload.');
  const data={parents:[0,1],tracks:[root.id,root.id,root.id],selected:1,stars:[]};
  if(root.seconds<12){data.parents.pop();data.tracks.pop();}
  // Recover short demo branches from actual fork records, never from prompt similarity.
  for(const s of family.slice(-12).reverse()){
    if(s.id===root.id)continue;
    const fork=(await api(session(s.id)+'/events?since=0')).events.find(e=>e.event==='fork');
    if(!fork||fork.seconds%4||fork.seconds+4>s.seconds)continue;
    const depth=i=>i===0?1:1+depth(data.parents[i-1]);
    const parent=data.tracks.findIndex((v,i)=>v===fork.source&&depth(i)*4===fork.seconds);
    if(parent>=0){data.parents.push(parent);data.tracks.push(s.id);}
  }
  return {root,data};
}
