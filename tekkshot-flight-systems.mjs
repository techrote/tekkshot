// Fictional Tekkshot player-only mobility suite. Fixed-tick fuel, acceleration
// and pad descriptors. No wall-clock, browser state, map edits or hidden force.
export const TEKKSHOT_FLIGHT_DEFAULT=Object.freeze({forwardSeconds:3,verticalSeconds:3,forwardRamp:.55,verticalRamp:.18,bulletMultiplier:4,glideFallSpeed:22});
const BOUNDS=[['forwardSeconds',.25,10],['verticalSeconds',.25,10],['forwardRamp',.05,2],['verticalRamp',.05,2],['bulletMultiplier',1,6],['glideFallSpeed',8,80]];
export function validateFlightSuite(value){
  if(value===false)return false;
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==BOUNDS.length)throw Error('Invalid Tekkshot flight suite');
  const result={};
  for(const [key,min,max] of BOUNDS){
    if(!Number.isFinite(value[key])||value[key]<min||value[key]>max)throw Error('Invalid flight option: '+key);
    result[key]=value[key];
  }
  return Object.freeze(result);
}
export function createFlightJets(config,dt){
 let forwardLeft,verticalLeft,forwardAge,verticalAge,airborneSeconds;
 const reset=()=>{forwardLeft=config.forwardSeconds;verticalLeft=config.verticalSeconds;forwardAge=verticalAge=airborneSeconds=0;};
 const clear=()=>{forwardAge=verticalAge=0;};reset();
 // Integral of a linear ramp, including a partial exhaustion tick. Unlike
 // sampling at tick boundaries this gives the same ideal impulse at 66 and 100 Hz.
 const integral=(t,ramp)=>t<=ramp?t*t/(2*ramp):t-ramp/2;
 function charge(left,age,held,ramp,peak){
   if(!held||left<=1e-8)return {left,age:0,impulse:0};
   const use=Math.min(dt,left),nextAge=age+use;
   return {left:Math.max(0,left-use),age:nextAge,impulse:peak*(integral(nextAge,ramp)-integral(age,ramp))};
 }
 function contact(grounded){
   if(grounded){
     // Shrinking stance causes a genuine short drop; it cannot be used as a
     // free fuel reset. An actual sustained airborne interval earns rearm.
     if(airborneSeconds>=.22)reset();
     airborneSeconds=0;
   }else airborneSeconds+=dt;
 }
 function step({forward,vertical,gravity}){
   const f=charge(forwardLeft,forwardAge,forward,config.forwardRamp,gravity);
   const v=charge(verticalLeft,verticalAge,vertical,config.verticalRamp,2*gravity);
   forwardLeft=f.left;forwardAge=f.age;verticalLeft=v.left;verticalAge=v.age;
   return {forwardImpulse:f.impulse,verticalImpulse:v.impulse};
 }
 function status(){return {forwardLeft,verticalLeft,forwardRamp:Math.min(1,forwardAge/config.forwardRamp),verticalRamp:Math.min(1,verticalAge/config.verticalRamp)};}
 return {reset,clear,contact,step,status};
}
export function validateLaunchPads(value){
 if(value===undefined)return [];
 if(!Array.isArray(value)||value.length>128)throw Error('Invalid Tekkshot launch pads');
 const ids=new Set(),vector=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=50000);
 return value.map(p=>{
  if(!p||typeof p.id!=='string'||!p.id||p.id.length>100||ids.has(p.id)||!vector(p.pos)||!vector(p.direction)||!Number.isFinite(p.radius)||p.radius<1||p.radius>128||!Number.isFinite(p.speed)||p.speed<1||p.speed>2500)throw Error('Invalid Tekkshot launch pad');
  const mag=Math.sqrt(p.direction.reduce((s,v)=>s+v*v,0));
  if(Math.abs(mag-1)>.002)throw Error('Invalid Tekkshot launch direction');
  ids.add(p.id);
  return Object.freeze({id:p.id,pos:Object.freeze([...p.pos]),radius:p.radius,direction:Object.freeze(p.direction.map(x=>x/mag)),speed:p.speed});
 });
}
export function nearbyLaunchPad(pads,position){
 let best=null,dist=Infinity;
 for(const pad of pads){
   const d=pad.pos.reduce((s,v,i)=>s+(position[i]-v)**2,0);
   if(d<=pad.radius**2&&(d<dist||(d===dist&&pad.id<best.id))){best=pad;dist=d;}
 }
 return best;
}
