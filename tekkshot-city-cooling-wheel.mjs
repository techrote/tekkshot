/** Sump Cooling Wheel: a non-text architectural landmark on a real solid
 * retaining face. Its broad circular silhouette is recognizable at speed.
 * The relief is shallow decoration, not a passage, machine or collider. */
export const COOLING_WHEEL=Object.freeze({id:'sump-cooling-wheel',support:'west-retaining',face:'east',z:985,y:149,cell:5.8});
const palette=Object.freeze({shell:0x3b4c4d,edge:0x9aaf9c,oxide:0x96714d,slot:0x202d30,blade:0x6b8985,highlight:0xc4c7a7,hub:0xb19c72});
// Quantized relief bands stand off from the structural face by <4.5 units.
const depth={shell:[3.82,3.94],edge:[4.02,4.18],oxide:[3.93,4.08],slot:[3.78,3.9],blade:[3.96,4.12],highlight:[4.12,4.33],hub:[4.13,4.42]};
export function coolingWheelCell(x,y){
 const r=Math.hypot(x,y);
 if(r>12.45)return null;
 if(r>11.45)return 'edge';
 if(r>10.2){
  // Eight static rivet highlights in the bolt ring, avoiding extra geometry.
  const a=Math.atan2(y,x),q=Math.abs(Math.sin(4*a));
  return q<.22?'highlight':'oxide';
 }
 if(r>9.4)return 'shell';
 if(r<2.2)return 'hub';
 if(r<3.2)return 'edge';
 // Swept broad vanes, a dark recess and a bright leading lip. Static geometry.
 const a=Math.atan2(y,x)+.085*r;
 const sector=((a*6/(2*Math.PI))%1+1)%1;
 if(sector<.12)return 'highlight';
 if(sector<.51)return 'blade';
 return 'slot';
}
export function buildCoolingWheel(structures,s=COOLING_WHEEL){
 const host=structures.find(o=>o.id===s.support),v=s.cell;
 if(!host||host.decorative||host.kind!=='wall'||!host.pos||!host.size||s.face!=='east'||s.id!==COOLING_WHEEL.id||
    !Number.isFinite(v)||v<=0||!Number.isFinite(s.z)||!Number.isFinite(s.y))throw Error('Invalid solid cooling-wheel support');
 const half=12.5*v;
 if(Math.abs(s.z-host.pos[2])+half>host.size[2]/2||Math.abs(s.y-host.pos[1])+half>host.size[1]/2)
  throw Error('Cooling wheel exceeds solid face');
 const face=host.pos[0]+host.size[0]/2,result=[];
 const append=(x0,x1,y,key)=>{
  const [d0,d1]=depth[key];result.push({id:s.id+'-'+y+'-'+x0,kind:'facade-detail',decorative:true,
   pos:[face+(d0+d1)/2,s.y+y*v,s.z+(x0+x1)*v/2],size:[d1-d0,v,(x1-x0+1)*v],color:palette[key]});
 };
 for(let y=-12;y<=12;y++){
  let x=-12;
  while(x<=12){const key=coolingWheelCell(x,y);if(!key){x++;continue;}
   let last=x;while(last<12&&coolingWheelCell(last+1,y)===key)last++;
   append(x,last,y,key);x=last+1;
  }
 }
 return result;
}
