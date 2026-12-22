export class Tree {
  parents = [-1];
  add(parent) {
    if (!Number.isInteger(parent) || parent < 0 || parent >= this.parents.length) throw Error('Missing junction');
    return this.parents.push(parent)-1;
  }
  children(id) { return this.parents.flatMap((p,i)=>p===id?[i]:[]); }
  path(id) {
    const path=[];
    for (;id>=0;id=this.parents[id]) path.push(id);
    return path.reverse();
  }
  leaves() {
    const visit=id=>this.children(id).length?this.children(id).flatMap(visit):[id];
    return visit(0);
  }
}
