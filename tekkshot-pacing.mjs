// Game-local, read-only fixed-tick momentum drill; does not change the simulation or replays.
export const PACE_TARGET=220;
const eligible=(s,i)=>s.contact==='GROUND'&&!s.tekkshotCrouched&&!i.crouch&&!i.ctrl&&!i.jump&&!i.forwardJet&&!i.glide&&!i.rocket&&!i.interact&&s.metrics?.contactPlanes<=1;
const speed=s=>Math.hypot(s.velocity[0],s.velocity[2]);
const driven=i=>Boolean(i.forward||i.strafe);
export function createPaceDrill(hz){
 if(hz!==66&&hz!==100)throw Error('Unsupported pace drill tick rate');
 let stage=0,last=0,falls=0,teleports=0,held=0,stop=0,origin=null,coast=0,peak=0,prior=0,priorPosition=null,notice='',status='running',start=0,brakeTicks=0;
 const sustain=Math.ceil(.25*hz),settle=Math.ceil(.35*hz);
 const snapshot=()=>Object.freeze({status,stage,held,stop,sustain,settle,peak,coast,brakeTicks,ticks:Math.max(0,last-start),notice});
 function reset(reason){stage=held=stop=brakeTicks=coast=peak=start=0;origin=null;notice=reason;}
 function observe(s,i){
  if(status!=='running'||s.tick===last)return snapshot();
  if(s.tick!==last+1||s.invalid||s.metrics?.budgetHits||s.falls!==falls||s.teleports!==teleports){reset('Interrupted; accelerate again');last=s.tick;falls=s.falls;teleports=s.teleports;prior=speed(s);priorPosition=s.position.slice();return snapshot();}
  last=s.tick;const v=speed(s),active=driven(i),valid=eligible(s,i);
  if(!valid){reset(stage?'Stay upright and grounded on a clear floor':'');prior=v;priorPosition=s.position.slice();return snapshot();}
  if(stage===0){
   if(active&&v>=PACE_TARGET){if(!held)start=last;held++;peak=Math.max(peak,v);if(held>=sustain){stage=1;notice='Release movement keys to coast';}}
   else reset('');
  }else if(stage===1){
   if(active){if(v<PACE_TARGET)reset('Maintain running speed');else peak=Math.max(peak,v);}
   else {stage=2;origin=[priorPosition[0],priorPosition[2]];brakeTicks=0;notice='Coast to a full stop';}
  }
  if(stage===2){
   // A wall impact cannot masquerade as a controlled friction stop.
   // Normal ground friction is <=8/s; allow 10/s plus a small numerical guard.
   if(active||prior-v>10*Math.max(prior,100)/hz+1||v>prior+2){reset('Keep the brake clean: release input, avoid impacts');}
   else {brakeTicks++;coast=Math.hypot(s.position[0]-origin[0],s.position[2]-origin[1]);stop=v<=10?stop+1:0;
    if(stop>=settle){stage=3;held=0;notice='Accelerate again';}
    else if(brakeTicks>3*hz)reset('Brake timed out; try a grippy floor');
   }
  }else if(stage===3){
   held=active&&v>=PACE_TARGET?held+1:0;
   if(held>=sustain){status='complete';stage=4;notice='Pace drill complete';}
  }
  prior=v;priorPosition=s.position.slice();return snapshot();
 }
 return Object.freeze({get result(){return snapshot();},observe});
}
export function paceDrillText(r,hz){
 const first='Pace drill '+Math.min(r.stage,3)+'/3 | ';
 if(r.status==='complete')return 'Pace drill complete | coast '+r.coast.toFixed(1)+' u / '+(r.brakeTicks/hz).toFixed(2)+' s | R to retry';
 if(r.stage===0)return first+'Run at 220+ u/s for '+(r.sustain/hz).toFixed(2)+' s'+(r.notice?' | '+r.notice:'');
 if(r.stage===1)return first+'Release movement keys';
 if(r.stage===2)return first+'Coast to <=10 u/s, hold still '+(r.stop/hz).toFixed(2)+'/'+(r.settle/hz).toFixed(2)+' s';
 return first+'Accelerate to 220+ again';
}
