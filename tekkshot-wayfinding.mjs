// Read-only Sump Junction survey. The plan depicts authored colliders, not a
// navigable path or visibility guarantee. No physics, replay or input writes.
import {PASSPORT_LANDMARKS} from './tekkshot-passport.mjs';
import {PLAYER_CLEARANCE} from './simulation.mjs';
// Optional exploration destinations: physically authored grade mouths, not
// passport objectives. Feature IDs keep older replay layouts honest.
const EXPLORATION_MARKERS=Object.freeze([
 ['bellows-entry','Bellows Run · west mouth',[155,0,905],18,'bellows-run-roll-0'],
 ['bellows-exit','Bellows Run · east mouth',[545,0,905],18,'bellows-run-roll-15'],
 ['bend-entry','Return Bend · north mouth',[1177,0,793],18,'return-bend-bank-0'],
 ['bend-exit','Return Bend · west mouth',[1005,0,962],18,'return-bend-bank-11'],
 ['sorting-north','Sorting Arcade · north lane',[820,0,715],18,'sorting-arcade-west-roof'],
 ['sorting-south','Sorting Arcade · south lane',[820,0,785],18,'sorting-arcade-east-roof'],
 ['duct-riser-entry','Duct Riser · street access',[92,0,-755],18,'duct-riser-ascent'],
 ['duct-riser-deck','Duct Riser · upper walk',[92,54,-990],18,'duct-riser-deck-landing'],
 ['kilowatt-gate-north','Kilowatt Gate · gallery side',[515,0,-202],18,'kilowatt-gate-lintel'],
 ['kilowatt-gate-south','Kilowatt Gate · interlock side',[515,0,-80],18,'kilowatt-gate-lintel']
].map(([id,name,floor,radius,feature])=>Object.freeze({id,name,floor:Object.freeze(floor),radius,feature})));
export function surveyLandmarks(scene){
 const present=new Set(scene?.objects?.filter(o=>!o.decorative).map(o=>o.id)??[]);
 return Object.freeze([...PASSPORT_LANDMARKS,...EXPLORATION_MARKERS.filter(m=>present.has(m.feature))]);
}
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const radToDeg=r=>r*180/Math.PI;
const wrap=d=>((d+180)%360+360)%360-180;
const compass=b=>['N','NE','E','SE','S','SW','W','NW'][((Math.round(b/45)%8)+8)%8];
const box=o=>finite3(o.pos)&&finite3(o.size)&&o.size.every(v=>v>0);
function rectangle(o){return {id:o.id,x:o.pos[0]-o.size[0]/2,z:o.pos[2]-o.size[2]/2,w:o.size[0],d:o.size[2]};}
export function buildSurveyPlan(scene){
 const floor=scene.objects.find(o=>o.id==='district-subgrade'&&!o.decorative&&box(o));
 if(!floor)throw Error('Survey requires the authored district floor');
 const street=[],raised=[],ramps=[];
 for(const o of scene.objects){
  if(o===floor||o.decorative)continue;
  if(o.kind==='ramp'&&Array.isArray(o.triangles)){
   for(const t of o.triangles)if(t.length===3&&t.every(finite3))ramps.push({id:o.id,points:t.map(v=>[v[0],v[2]])});
  }else if(box(o)){
   const min=o.pos[1]-o.size[1]/2,max=o.pos[1]+o.size[1]/2;
   // Intersects street-level standing capsule's vertical band, not a
   // clearance test (ramps/overlapping upper decks remain separate).
   if(min<32&&max>0)street.push(rectangle(o));
   else if(min>=32)raised.push(rectangle(o));
  }
 }
 return {bounds:rectangle(floor),street,raised,ramps};
}
// Local crossover advice only, based on the actual two arcade dividers and
// standing capsule clearance. Cache authored solid rectangles once. This
// is not pathfinding for the whole district, auto steering or a ranking aid.
export function createSurveyApproach(scene){
 const objects=scene?.objects??[],markers=surveyLandmarks(scene),north=markers.find(m=>m.id==='sorting-north'),south=markers.find(m=>m.id==='sorting-south');
 if(!north||!south)return ()=>null;
 const dividers=['sorting-arcade-west-divider','sorting-arcade-east-divider'].map(id=>objects.find(o=>o.id===id&&!o.decorative&&box(o)));
 if(dividers.some(o=>!o))return ()=>null;
 const roofs=[north.feature,south.feature].map(id=>objects.find(o=>o.id===id&&!o.decorative&&box(o)));
 if(roofs.some(o=>!o))return ()=>null;
 const lo=[Math.min(...roofs.map(o=>o.pos[0]-o.size[0]/2))-45,Math.min(...roofs.map(o=>o.pos[2]-o.size[2]/2))-15],
 hi=[Math.max(...roofs.map(o=>o.pos[0]+o.size[0]/2))+45,Math.max(...roofs.map(o=>o.pos[2]+o.size[2]/2))+15];
 // A small extra margin avoids directing a player exactly against a wall.
 const pad=PLAYER_CLEARANCE+.25,rect=o=>{const r=rectangle(o);return {min:[r.x-pad,r.z-pad],max:[r.x+r.w+pad,r.z+r.d+pad]};};
 const local=r=>r.min.every((v,i)=>v<=hi[i])&&r.max.every((v,i)=>v>=lo[i]);
 const blockers=objects.filter(o=>!o.decorative&&box(o)&&o.id!=='district-subgrade'&&o.pos[1]-o.size[1]/2<2*PLAYER_CLEARANCE&&o.pos[1]+o.size[1]/2>0).map(rect).filter(local);
 const hits=(a,b,r)=>{
  let enter=0,exit=1;
  for(let i=0;i<2;i++){
   const d=b[i]-a[i];
   if(Math.abs(d)<1e-9){if(a[i]<r.min[i]||a[i]>r.max[i])return false;continue;}
   const q=(r.min[i]-a[i])/d,t=(r.max[i]-a[i])/d;
   enter=Math.max(enter,Math.min(q,t));exit=Math.min(exit,Math.max(q,t));
   if(enter>exit)return false;
  }
  return true;
 };
 const xz=m=>[m.floor[0],m.floor[2]];
 return (state,target)=>{
  if(!finite3(state?.position)||!Number.isFinite(state.tekkshotHalfHeight)||state.contact!=='GROUND'||
     Math.abs(state.position[1]-state.tekkshotHalfHeight)>4)return null;
  const here=[state.position[0],state.position[2]];
  if(here.some((v,i)=>v<lo[i]||v>hi[i]))return null;
  const destination=target?.id===north.id?north:target?.id===south.id?south:null;
  if(!destination||!finite3(target.floor)||!target.floor.every((v,i)=>v===destination.floor[i]))return null;
  const via=destination===north?south:north,goal=xz(destination),cross=xz(via);
  if(!blockers.some(r=>hits(here,goal,r)))return null;
  if(blockers.some(r=>hits(here,cross,r)||hits(cross,goal,r)))return null;
  return via;
 };
}
export function chooseSurveyTarget(state,{manual='',courierTarget=null,visited=null,passportGuidance=true,landmarks=PASSPORT_LANDMARKS}={}){
 const selected=landmarks.find(m=>m.id===manual);
 if(selected)return {marker:selected,reason:'Pinned'};
 if(courierTarget)return {marker:courierTarget,reason:'Courier'};
 if(!passportGuidance||!Array.isArray(visited)||!finite3(state.position))return null;
 const [x,,z]=state.position;
 const next=PASSPORT_LANDMARKS.filter(m=>!visited.includes(m.id)).reduce((best,m)=>{
  const distance=Math.hypot(m.floor[0]-x,m.floor[2]-z);
  return !best||distance<best.distance?{m,distance}:best;
 },null);
 return next?{marker:next.m,reason:'Passport'}:null;
}
export function surveyGuide(s,m){
 if(!finite3(s.position)||!finite3(m?.floor)||!Number.isFinite(s.yaw)||!Number.isFinite(s.tekkshotHalfHeight))return null;
 const [x,y,z]=s.position,dx=m.floor[0]-x,dz=m.floor[2]-z,dy=m.floor[1]-(y-s.tekkshotHalfHeight);
 const distance=Math.hypot(dx,dz),bearing=radToDeg(Math.atan2(dx,-dz)),relative=wrap(bearing+radToDeg(s.yaw));
 const near=distance<=m.radius;
 // Within the footprint, elevation is much more useful than a jittery arrow.
 const turn=near?'At footprint':Math.abs(relative)<12?'Ahead':Math.abs(relative)>=168?'Behind':relative<0?'Left '+Math.round(-relative)+'°':'Right '+Math.round(relative)+'°';
 const level=Math.abs(dy)<=4?'Same level':dy>0?'Floor '+Math.round(dy)+' u above':'Floor '+Math.round(-dy)+' u below';
 return {distance,relative,bearing:compass(bearing),turn,level,atFloor:near&&Math.abs(dy)<=4&&s.contact==='GROUND'};
}
// A bounded local view of the same north-up authored plan. Keep the
// district aspect ratio so changing scale does not resize the HUD.
export function surveyViewport(bounds,position,scale='district'){
 const {x,z,w,d}=bounds;
 if(scale!=='local'||!finite3(position))return [x,z,w,d];
 const width=w/4,depth=d/4;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 return [clamp(position[0]-width/2,x,x+w-width),clamp(position[2]-depth/2,z,z+d-depth),width,depth];
}
export function mountSurveyMap(svg,scene){
 const plan=buildSurveyPlan(scene),{bounds:b}=plan;
 const shape=(tag,attributes)=>{const el=svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attributes))el.setAttribute(k,String(v));return el;};
 svg.setAttribute('viewBox',[b.x,b.z,b.w,b.d].join(' '));
 const rect=(r,cls)=>shape('rect',{x:r.x,y:r.z,width:r.w,height:r.d,class:cls});
 const floor=rect(b,'survey-floor');
 const street=shape('g',{class:'survey-street'}),raised=shape('g',{class:'survey-raised'}),ramps=shape('g',{class:'survey-ramps'});
 for(const r of plan.street)street.append(rect(r,'survey-building'));
 for(const r of plan.raised)raised.append(rect(r,'survey-upper'));
 for(const r of plan.ramps)ramps.append(shape('polygon',{points:r.points.map(p=>p.join(',')).join(' ')}));
 const markers=shape('g',{}),pins=new Map();
 for(const m of surveyLandmarks(scene)){
  const pin=shape('circle',{cx:m.floor[0],cy:m.floor[2],r:m.feature?17:29,class:'survey-pin'});
  const label=shape('title',{});label.textContent=m.name+' • floor '+m.floor[1];pin.append(label);markers.append(pin);pins.set(m.id,pin);
 }
 const arrow=shape('polygon',{points:'0,-68 -38,40 0,22 38,40',class:'survey-player'});
 svg.replaceChildren(floor,street,raised,ramps,markers,arrow);
 let activePin=null,layer='all',scale='district',bounds=surveyViewport(b),lastView=bounds.join(' '),targetVisible=true;
 function setLayer(next){
  // Explicit display-only filter. Ramps stay visible in both modes because
  // their projections may cross elevation bands; no route is inferred.
  if(!['all','grade','upper'].includes(next))return false;
  if(next!==layer){layer=next;
   street.setAttribute('display',layer==='upper'?'none':'inline');
   raised.setAttribute('display',layer==='grade'?'none':'inline');
   svg.setAttribute('data-survey-layer',layer);
  }
  return true;
 }
 svg.setAttribute('data-survey-layer',layer);
 svg.setAttribute('data-survey-scale',scale);
 function setScale(next){
  if(!['district','local'].includes(next))return false;
  if(next!==scale){
   scale=next;svg.setAttribute('data-survey-scale',scale);
   for(const m of surveyLandmarks(scene))pins.get(m.id).setAttribute('r',String((m.feature?17:29)*(scale==='local'?.5:1)));
  }
  return true;
 }
 return {setLayer,setScale,get layer(){return layer;},get scale(){return scale;},get targetVisible(){return targetVisible;},update(s,target){
  bounds=surveyViewport(b,s.position,scale);
  const viewport=bounds.join(' ');
  if(viewport!==lastView){svg.setAttribute('viewBox',viewport);lastView=viewport;}
  targetVisible=scale!=='local'||!finite3(target?.floor)||(target.floor[0]>=bounds[0]&&target.floor[0]<=bounds[0]+bounds[2]&&target.floor[2]>=bounds[1]&&target.floor[2]<=bounds[1]+bounds[3]);
  if(finite3(s.position)&&Number.isFinite(s.yaw))arrow.setAttribute('transform','translate('+s.position[0]+' '+s.position[2]+') rotate('+(-radToDeg(s.yaw))+')'+(scale==='local'?' scale(0.5)':''));
  const next=pins.get(target?.id)||null;
  if(next!==activePin){activePin?.classList.remove('survey-selected');next?.classList.add('survey-selected');activePin=next;}
 }};
}
