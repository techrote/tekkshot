// Optional three-card flight school. It observes accepted simulation ticks, not
// held keys, camera frames or guessed trajectories. No movement/replay edits.
export const FLIGHT_CIRCUIT_STORAGE='tekkshot-flight-circuit-v1';
export const FLIGHT_CARDS=Object.freeze([
 'Launch from an E pad and land cleanly.',
 'On a different flight, spend 0.20 s on each jet and land.',
 'On a different descent, hold the chute to a gentle landing.'
]);
const validIdentity=i=>/^tekkshot1-[a-f0-9]{16}$/.test(i?.key||'')&&(i.hz===66||i.hz===100)&&!!i.profile?.flightSuite;
const validRecord=r=>typeof r?.key==='string'&&/^tekkshot1-[a-f0-9]{16}$/.test(r.key)&&(r.hz===66||r.hz===100)&&Number.isSafeInteger(r.ticks)&&r.ticks>0&&r.ticks<=300*r.hz;
const gentleLimit=identity=>identity.profile.flightSuite.glideFallSpeed+5;
export function createFlightCircuit(identity){
 if(!validIdentity(identity))throw Error('Flight circuit requires a modern flight profile');
 const hz=identity.hz;
 let stage=0,tick=0,falls=0,teleports=0,previous=null,flight=null,earned=[],status='running',notice='';
 const result=()=>Object.freeze({status,stage,ticks:tick,earned:Object.freeze([...earned]),next:FLIGHT_CARDS[stage]||null,notice,
  pad:flight?.pad||null,forward:flight?.forward||0,vertical:flight?.vertical||0,chute:flight?.glideRun/hz||0});
 function observe(s){
  if(status!=='running'||s.tick===tick)return result();
  if(s.tick!==tick+1||s.tick>300*hz||!s.tekkshotFlight){status='interrupted';flight=null;return result();}
  tick=s.tick;
  const f=s.tekkshotFlight, air=s.contact!=='GROUND', pad=s.events.find(e=>e.tick===tick&&e.type==='launch-pad');
  const before=previous;
  previous={air,vy:s.velocity[1],position:[...s.position],forward:f.forwardLeft,vertical:f.verticalLeft};
  const bad=s.invalid||s.falls!==falls||s.teleports!==teleports||s.metrics?.budgetHits;
  falls=s.falls;teleports=s.teleports;
  if(bad){flight=null;notice='Flight lost; cards retained';return result();}
  if(air){
   if(!flight){
    // Never join a flight already in progress after recovery or a skipped tick.
    if(before?.air)return result();
    flight={pad:null,forward:0,vertical:0,glideRun:0,origin:before?.position||[...s.position],airTicks:0};
    notice='';
   }
   if(pad)flight.pad=pad.id;
   flight.airTicks++;
   // Fuel deltas track actual accepted jet activation, even when a simultaneous
   // action (e.g. glide) owns the one display-action label. Ignore refill and
   // the grounded->air transition, whose forward jet could be ground work.
   if(before?.air&&!pad){
    flight.forward+=Math.max(0,Math.min(1/hz,before.forward-f.forwardLeft));
    flight.vertical+=Math.max(0,Math.min(1/hz,before.vertical-f.verticalLeft));
   }
   flight.glideRun=(s.tekkshotAction==='glide'||s.tekkshotAction==='glide-brake')&&s.velocity[1]<0?flight.glideRun+1:0;
  }else if(flight&&before?.air){
   const distance=Math.hypot(s.position[0]-flight.origin[0],s.position[2]-flight.origin[2]);
   const enough=flight.airTicks>=Math.ceil(.25*hz)&&distance>=48;
   const qualified=stage===0?Boolean(flight.pad)&&enough:
    stage===1?enough&&flight.forward>=.20-1e-7&&flight.vertical>=.20-1e-7:
    flight.airTicks>=Math.ceil(.45*hz)&&flight.glideRun>=Math.ceil(.35*hz)&&before.vy<=0&&before.vy>=-gentleLimit(identity);
   if(qualified){
    earned.push(Object.freeze({card:stage+1,tick,distance,pad:flight.pad,forward:flight.forward,vertical:flight.vertical,chute:flight.glideRun/hz,landingVy:before.vy}));
    if(++stage===FLIGHT_CARDS.length)status='complete';
    notice='Card earned';
   }else notice='Landed; retry current card';
   flight=null;
  }
  return result();
 }
 return Object.freeze({get result(){return result();},observe});
}
export function readFlightCircuitRecords(storage){
 try{
  const raw=storage.getItem(FLIGHT_CIRCUIT_STORAGE);
  if(raw===null||raw.length>8192)return [];
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length>32||rows.some(r=>!validRecord(r))||new Set(rows.map(r=>r.key+'/'+r.hz)).size!==rows.length)return [];
  return rows.map(({key,hz,ticks})=>({key,hz,ticks}));
 }catch{return [];}
}
export function flightCircuitBest(storage,identity){
 if(!validIdentity(identity))return null;
 return readFlightCircuitRecords(storage).find(r=>r.key===identity.key&&r.hz===identity.hz)||null;
}
export function recordFlightCircuit(storage,identity,result){
 if(!validIdentity(identity)||result?.status!=='complete'||result.stage!==FLIGHT_CARDS.length||result.earned?.length!==FLIGHT_CARDS.length)return 'invalid';
 const row={key:identity.key,hz:identity.hz,ticks:result.ticks};
 if(!validRecord(row))return 'invalid';
 const old=readFlightCircuitRecords(storage),prior=old.find(r=>r.key===row.key&&r.hz===row.hz);
 if(prior&&prior.ticks<=row.ticks)return 'retained';
 try{storage.setItem(FLIGHT_CIRCUIT_STORAGE,JSON.stringify([...old.filter(r=>r.key!==row.key||r.hz!==row.hz),row].slice(-32)));return 'saved';}catch{return 'unavailable';}
}
