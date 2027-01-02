// Separate Tekkshot recording identity; never read/write donor PB or replay storage.
// The compact input stream is local deterministic evidence, not an anti-cheat system.
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_MOVEMENT_VERSION,validateTekkshotProfile} from './tekkshot-movement.mjs';
import {canonicalStringify,hashData,captureState} from './replay.mjs';
import {TEKKSHOT_NUMERICS_ID} from './tekkshot-numerics.mjs';

export const TEKKSHOT_REPLAY_LIMITS=Object.freeze({seconds:300,bytes:3_000_000});
const legacyActions=['jump','sr50','ctrl','rocket','glide','crouch'];
const actionsFor=p=>p.flightSuite?[...legacyActions,'forwardJet','interact']:legacyActions;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function descriptor(scene,settings){
 if(settings.physicsVersion!==TEKKSHOT_MOVEMENT_VERSION)throw Error('Tekkshot recording requires current Tekkshot physics');
 return {physicsVersion:settings.physicsVersion,hz:settings.hz,launch:settings.launch,gravity:settings.gravity,killY:settings.killY,
  profile:validateTekkshotProfile(settings.tekkshotProfile),...(settings.movementProfile?{movementProfile:settings.movementProfile}:{}),
  sceneHash:hashData(scene),triggerCollation:'utf16-code-unit',numerics:TEKKSHOT_NUMERICS_ID};
}
export function tekkshotIdentity(scene,settings){
 const d=descriptor(scene,settings);return {...d,key:'tekkshot1-'+hashData(d)};
}
const stateHash=s=>hashData({...captureState(s),surface:s.surface,normal:s.normal,gravityScale:s.gravityScale,
 checkpoint:s.checkpoint,halfHeight:s.tekkshotHalfHeight,crouched:s.tekkshotCrouched,standBlocked:s.tekkshotStandBlocked,
 action:s.tekkshotAction,wall:s.tekkshotWall,events:s.events,...(s.tekkshotFlight?{flight:s.tekkshotFlight}:{})});
function packed(i,s,clear,actions){
 const axis=n=>clamp(Number(n)||0,-1,1);
 const yaw=Number.isFinite(i.yaw)?i.yaw:s.yaw,pitch=Number.isFinite(i.pitch)?clamp(i.pitch,-1.5,1.5):s.pitch;
 if(Math.abs(yaw)>1e9)throw Error('Replay view outside portable bounds');
 return [axis(i.forward),axis(i.strafe),yaw,pitch,actions.reduce((b,k,n)=>b|(i[k]?1<<n:0),0),clear?1:0];
}
function unpack(f,actions){
 const [,forward,strafe,yaw,pitch,flags]=f;
 return {forward,strafe,yaw,pitch,...Object.fromEntries(actions.map((k,i)=>[k,Boolean(flags&(1<<i))]))};
}
export function createTekkshotRun(scene,options){
 const sim=createSimulation(scene,options),identity=tekkshotIdentity(scene,sim.settings);
 const actions=actionsFor(identity.profile),frames=[],checks=[];let pendingClear=false,ticks=0,final=null,complete=true;
 return {sim,identity,
  clearInput(){sim.clearTekkshotInput();pendingClear=true;},
  step(input={}){
   if(sim.state.done)return sim.state;
   const data=packed(input,sim.state,pendingClear,actions);pendingClear=false;
   const state=sim.step(unpack([1,...data],actions));
   if(!complete)return state;
   if(ticks>=sim.settings.hz*TEKKSHOT_REPLAY_LIMITS.seconds){complete=false;return state;}
   const prev=frames.at(-1);
   if(prev&&!data[5]&&data.every((x,n)=>x===prev[n+1]))prev[0]++;
   else frames.push([1,...data]);
   ticks++;final=stateHash(state);
   if(ticks%sim.settings.hz===0)checks.push([ticks,final]);
   return state;
  },
  exportReplay(){
   const replay={format:'tekkshot-input-run',version:1,identity:structuredClone(identity),ticks,frames:frames.map(f=>[...f]),checks:checks.map(c=>[...c]),final,complete};
   if(!ticks)throw Error('Record at least one simulation tick before exporting');
   if(!complete)throw Error('Recording exceeded its portable duration limit');
   if(JSON.stringify(replay).length>TEKKSHOT_REPLAY_LIMITS.bytes)throw Error('Recording exceeded its portable byte limit');
   return replay;
  }
 };
}
export function verifyTekkshotReplay(source,scene,options){
 const encoded=typeof source==='string'?source:JSON.stringify(source);
 if(typeof encoded!=='string'||encoded.length>TEKKSHOT_REPLAY_LIMITS.bytes)throw Error('Tekkshot replay size limit');
 const r=JSON.parse(encoded),sim=createSimulation(scene,options),identity=tekkshotIdentity(scene,sim.settings);
 if(!r||r.format!=='tekkshot-input-run'||r.version!==1||r.complete!==true||canonicalStringify(r.identity)!==canonicalStringify(identity))throw Error('Tekkshot replay identity mismatch');
 if(!Number.isInteger(r.ticks)||r.ticks<1||r.ticks>identity.hz*TEKKSHOT_REPLAY_LIMITS.seconds||!Array.isArray(r.frames)||r.frames.length<1||r.frames.length>r.ticks||!Array.isArray(r.checks)||r.checks.length!==Math.floor(r.ticks/identity.hz)||typeof r.final!=='string'||!/^[a-f0-9]{16}$/.test(r.final))throw Error('Invalid Tekkshot replay duration or checks');
 const actions=actionsFor(identity.profile);let total=0;
 for(const f of r.frames){
  if(!Array.isArray(f)||f.length!==7||!f.every(Number.isFinite)||!Number.isInteger(f[0])||f[0]<1||Math.abs(f[1])>1||Math.abs(f[2])>1||Math.abs(f[3])>1e9||Math.abs(f[4])>1.5||!Number.isInteger(f[5])||f[5]<0||f[5]>=(1<<actions.length)||![0,1].includes(f[6])||(f[6]&&f[0]!==1))throw Error('Invalid Tekkshot input frame');
  total+=f[0];if(total>r.ticks)throw Error('Tekkshot input count exceeds duration');
 }
 if(total!==r.ticks)throw Error('Tekkshot input count differs from duration');
 for(let i=0;i<r.checks.length;i++)if(!Array.isArray(r.checks[i])||r.checks[i].length!==2||r.checks[i][0]!==identity.hz*(i+1)||!(/^[a-f0-9]{16}$/).test(r.checks[i][1]))throw Error('Invalid Tekkshot checkpoint');
 for(const f of r.frames){
  if(f[6])sim.clearTekkshotInput();
  const data=unpack(f,actions);
  for(let j=0;j<f[0];j++){
   if(sim.state.done)throw Error('Tekkshot inputs continue after terminal state');
   sim.step(data);
   if(sim.state.tick%identity.hz===0&&stateHash(sim.state)!==r.checks[sim.state.tick/identity.hz-1][1])throw Error('Tekkshot replay diverged at tick '+sim.state.tick);
  }
 }
 if(stateHash(sim.state)!==r.final)throw Error('Tekkshot replay final state diverged');
 return {ticks:r.ticks,final:stateHash(sim.state),state:sim.state,identity};
}

// The lab accepts only a run from its own current compiled scene and ordinary
// movement settings. Imported files cannot supply arbitrary launch/gravity/world.
export function prepareTekkshotPlayback(source,scene){
 if(typeof source!=='string'||source.length>TEKKSHOT_REPLAY_LIMITS.bytes)throw Error('Tekkshot replay size limit');
 const replay=JSON.parse(source);
 const profile=validateTekkshotProfile(replay?.identity?.profile);
 const options={hz:replay.identity.hz,launch:0,tekkshotProfile:profile};
 const verified=verifyTekkshotReplay(source,scene,options);
 const sim=createSimulation(scene,options);
 const actions=actionsFor(profile);let cursor=0,offset=0,ticks=0;
 return {sim,identity:verified.identity,total:replay.ticks,final:verified.final,
  get ticks(){return ticks;},get done(){return ticks===replay.ticks;},
  reset(){sim.reset();cursor=offset=ticks=0;},
  step(){
   if(ticks===replay.ticks)return sim.state;
   const f=replay.frames[cursor];
   if(offset===0&&f[6])sim.clearTekkshotInput();
   const state=sim.step(unpack(f,actions));ticks++;offset++;
   if(offset===f[0]){cursor++;offset=0;}
   if(ticks===replay.ticks&&stateHash(state)!==verified.final)throw Error('Tekkshot playback final state diverged');
   return state;
  }
 };
}

// Retained layouts are trusted, shipped scene descriptors only. Read the
// recorded hash to choose exactly one, then perform the same full identity,
// input, checkpoint and final-state validation as a current-layout run.
// Never retry a malformed/divergent recording against a different layout.
export function prepareTekkshotPlaybackForScenes(source,scenes){
 if(typeof source!=='string'||source.length>TEKKSHOT_REPLAY_LIMITS.bytes)throw Error('Tekkshot replay size limit');
 const requestedHash=JSON.parse(source)?.identity?.sceneHash;
 if(typeof requestedHash!=='string'||!/^[a-f0-9]{16}$/.test(requestedHash))throw Error('Tekkshot replay identity mismatch');
 const scene=scenes.find(candidate=>hashData(candidate)===requestedHash);
 if(!scene)throw Error('Tekkshot replay identity mismatch: layout is not retained for this map');
 return {scene,playback:prepareTekkshotPlayback(source,scene)};
}
