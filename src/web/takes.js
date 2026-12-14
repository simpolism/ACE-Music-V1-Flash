// Compare saved inputs, not generated captions or the score itself.
const terms = text => (text || "").split(/[,\n]+/).map(x=>x.trim()).filter(Boolean);
export function heldSeed(value,roll) {
  return value==="" || Number(value)<0 ? String(roll()) : value;
}
export function related(left,right) {
  const a=new Set(terms(left?.toLowerCase())), b=new Set(terms(right?.toLowerCase()));
  const common=[...a].filter(x=>b.has(x)).length;
  return common>0 && common*2>=Math.max(a.size,b.size);
}
function flatten(options, prefix="", out=new Map()) {
  for(const [key,value] of Object.entries(options)) {
    if(!prefix && ["caption","score"].includes(key)) continue;
    const name=(prefix+key).replaceAll("_"," ");
    if(value && typeof value==="object") flatten(value,key==="sampling"?"":name+" ",out);
    else out.set(name,value);
  }
  return out;
}
export function delta(base,current) {
  const removed=terms(base.caption), changes=[];
  for(const word of terms(current.caption)) {
    const i=removed.indexOf(word);
    if(i<0) changes.push("+ "+word);
    else removed.splice(i,1);
  }
  changes.push(...removed.map(x=>"− "+x));
  if(!changes.length && base.caption!==current.caption) changes.push("Prompt edited");
  const a=flatten(base), b=flatten(current);
  for(const key of new Set([...a.keys(),...b.keys()])) {
    if(a.get(key)===b.get(key)) continue;
    changes.push(key==="lyrics"?"Lyrics edited":`${key} ${a.get(key)??"auto"} → ${b.get(key)??"auto"}`);
  }
  return changes;
}
