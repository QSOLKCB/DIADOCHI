// Adapted for DIADOCHI from 2DLab src/field-paths.mjs, Apache-2.0.
// Omit the terrain import, graph builder and formation helper. The caller supplies edges.
function search(edges,seeds,blocked,stats,stop) {
  const dist=new Int16Array(edges.length).fill(-1)
  const prev=new Int16Array(edges.length).fill(-1)
  const queue=[]
  for(const i of seeds) if(!blocked.has(i)) {dist[i]=0;queue.push(i)}
  stats.searches++
  for(let k=0;k<queue.length;k++) {
    const i=queue[k]
    stats.visited++
    if(stop?.has(i)) {
      const path=[]
      for(let n=i;prev[n]!==-1;n=prev[n]) path.push(n)
      return path.reverse()
    }
    for(const j of edges[i]) {
      if(dist[j]>=0||blocked.has(j)) continue
      dist[j]=dist[i]+1
      prev[j]=i
      queue.push(j)
    }
  }
  return stop?[]:dist
}

// Individual search stops on the first reachable goal. A flow field floods
// the component once, from all goals, and is sampled by every group member.
export const route=(edges,from,goals,blocked,stats)=>search(edges,[from],blocked,stats,goals)
export const field=(edges,goals,blocked,stats)=>search(edges,goals,blocked,stats)
export function downhill(edges,dist,i) {
  return edges[i].filter(j=>dist[j]>=0&&dist[j]<dist[i])
}
