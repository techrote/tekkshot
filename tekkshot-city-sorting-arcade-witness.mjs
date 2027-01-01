import {driver} from './tekkshot-city-condensate-witness.mjs';
export function arcadeRoute(hz,scene,choice){
 const d=driver(hz,scene);
 for(const pos of [[0,850],[650,850],[650,choice==='south'?785:715]])d.move(pos);
 const poses=[];
 for(const pos of choice==='cross'?[[820,715],[820,785],[930,785]]:choice==='south'?[[785,785],[930,785]]:[[785,715],[930,715]])poses.push(d.move(pos));
 poses.push(d.move([950,850]));
 return {run:d.run,poses,stats:d.stats(),final:[...d.s.state.position],contact:d.s.state.contact};
}
export function blockedCenter(hz,scene){
 const d=driver(hz,scene);
 for(const pos of [[0,850],[640,850],[640,750]])d.move(pos);
 let maxX=-Infinity,blocked=0;
 const hits=new Set();
 for(let i=0;i<hz*1.2;i++){
  const q=d.step({forward:1,yaw:-Math.PI/2});
  maxX=Math.max(maxX,q.position[0]);
  for(const c of q.trace.contacts)if(c.id.startsWith('sorting-arcade-')){hits.add(c.id);blocked++;}
 }
 return {maxX,blocked,hits:[...hits],final:[...d.s.state.position],contact:d.s.state.contact};
}

export function fastLane(hz,scene,lane){
 const d=driver(hz,scene);
 for(const p of [[0,850],[635,850],[635,lane]])d.move(p);
 let peak=0,maxY=0,ticks=0;
 for(let i=0;i<hz*3;i++){
  const q=d.step({forward:1,yaw:Math.atan2(-100,d.s.state.position[2]-lane)});
  peak=Math.max(peak,Math.hypot(q.velocity[0],q.velocity[2]));maxY=Math.max(maxY,q.position[1]);ticks++;
  if(q.position[0]>925)break;
 }
 return {peak,maxY,ticks,final:[...d.s.state.position],contact:d.s.state.contact};
}
