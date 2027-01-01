// Read-only Sump Junction survey. The plan depicts authored colliders, not a
// navigable path or visibility guarantee. No physics, replay or input writes.
import {PASSPORT_LANDMARKS} from './tekkshot-passport.mjs';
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
export function chooseSurveyTarget(state,{manual='',courierTarget=null,visited=null,passportGuidance=true}={}){
 const selected=PASSPORT_LANDMARKS.find(m=>m.id===manual);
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
 for(const m of PASSPORT_LANDMARKS){
  const pin=shape('circle',{cx:m.floor[0],cy:m.floor[2],r:29,class:'survey-pin'});
  const label=shape('title',{});label.textContent=m.name+' • floor '+m.floor[1];pin.append(label);markers.append(pin);pins.set(m.id,pin);
 }
 const arrow=shape('polygon',{points:'0,-68 -38,40 0,22 38,40',class:'survey-player'});
 svg.replaceChildren(floor,street,raised,ramps,markers,arrow);
 let activePin=null,layer='all';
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
 return {setLayer,get layer(){return layer;},update(s,target){
  if(finite3(s.position)&&Number.isFinite(s.yaw))arrow.setAttribute('transform','translate('+s.position[0]+' '+s.position[2]+') rotate('+(-radToDeg(s.yaw))+')');
  const next=pins.get(target?.id)||null;
  if(next!==activePin){activePin?.classList.remove('survey-selected');next?.classList.add('survey-selected');activePin=next;}
 }};
}
