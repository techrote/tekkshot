// Read-only flight receipts. All samples come from the fixed-tick simulation;
// a receipt describes a jump, not a score or permission to change movement.
export function createLandingCoach(hz){
 if(hz!==66&&hz!==100)throw Error('Unsupported coach tick rate');
 let tick=0,falls=0,teleports=0,flight=null,last=null,status='ready',count=0;
 const minAirTicks=Math.ceil(.15*hz);
 const speed=s=>Math.hypot(s.velocity[0],s.velocity[2]);
 const snapshot=()=>Object.freeze({status,count,last,flight:flight&&Object.freeze({seconds:flight.airTicks/hz,launch:flight.launch,peak:flight.peak,distance:flight.distance})});
 function observe(s){
  if(s.tick===tick)return snapshot();
  const discontinuity=s.tick!==tick+1||s.falls!==falls||s.teleports!==teleports||s.invalid||s.metrics?.budgetHits||!Number.isFinite(speed(s))||!s.position.every(Number.isFinite);
  tick=s.tick;falls=s.falls;teleports=s.teleports;
  if(discontinuity){if(flight)status='interrupted';flight=null;return snapshot();}
  const v=speed(s),jump=s.events.find(e=>e.tick===tick&&e.type==='jump');
  if(jump&&!flight){flight={technique:jump.technique||'jump',launch:v,peak:v,previous:v,airTicks:0,origin:[s.position[0],s.position[2]],distance:0};status='airborne';}
  if(!flight)return snapshot();
  if(s.contact!=='GROUND'){
   flight.airTicks++;flight.peak=Math.max(flight.peak,v);flight.previous=v;
   flight.distance=Math.max(flight.distance,Math.hypot(s.position[0]-flight.origin[0],s.position[2]-flight.origin[1]));
  }else if(flight.airTicks){
   if(flight.airTicks>=minAirTicks){
    last=Object.freeze({tick,technique:flight.technique,seconds:flight.airTicks/hz,launch:flight.launch,peak:flight.peak,approach:flight.previous,landing:v,
      carry:flight.previous>=1?v/flight.previous:null,net:v-flight.launch,distance:Math.hypot(s.position[0]-flight.origin[0],s.position[2]-flight.origin[1])});
    count++;status='landed';
   }else status='brief';
   flight=null;
  }else{status='brief';flight=null;}
  return snapshot();
 }
 return Object.freeze({observe,get result(){return snapshot();}});
}
export function landingCoachText(result){
 const {flight,last,status,count}=result;
 const fmt=v=>Math.round(v)+' u/s';
 if(flight)return 'Flight • '+flight.seconds.toFixed(2)+' s | Launch '+fmt(flight.launch)+' • air peak '+fmt(flight.peak);
 const prefix=status==='interrupted'?'Flight interrupted • no receipt':status==='brief'?'Brief ground contact • no receipt':status==='landed'?'Clean landing #'+count:'Make a jump and land';
 if(!last)return prefix;
 const carry=last.carry===null?'carry n/a':Math.round(last.carry*100)+'% contact carry';
 return prefix+' | '+last.technique+' • '+last.seconds.toFixed(2)+' s • '+Math.round(last.distance)+' u net travel | Launch '+fmt(last.launch)+' → air peak '+fmt(last.peak)+' → land '+fmt(last.landing)+' | '+carry;
}
