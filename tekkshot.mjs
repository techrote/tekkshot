import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {createTekkshotRun,prepareTekkshotPlaybackForScenes,TEKKSHOT_REPLAY_LIMITS} from './tekkshot-replay.mjs';
import {TEKKSHOT_PRESETS,TEKKSHOT_SETTINGS_LIMIT,settingsForProfile,parseTekkshotSettings,loadTekkshotSettings,saveTekkshotSettings,runtimeTekkshotProfile} from './tekkshot-profiles.mjs';
import * as yardScenes from './tekkshot-yard.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT,nearbyLaunchPad} from './tekkshot-flight-systems.mjs';
const {yard}=yardScenes,legacyYard=yardScenes.legacyYard??yard;
const flightDefault=new URLSearchParams(location.search).get("flight")==="legacy"?false:TEKKSHOT_FLIGHT_DEFAULT;
import {city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity} from './tekkshot-city.mjs';
import {chain,createChainProgress} from './tekkshot-chain.mjs';
import {createFlightFeedback} from './tekkshot-flight-hud.mjs';
import {loadHudMode,saveHudMode,toggleHudMode} from './tekkshot-hud.mjs';
import {DEFAULT_LOOK,loadLook,saveLook,mouseLook,keyboardLook,validateLook} from './tekkshot-look.mjs';
import {createLandingCoach,landingCoachText} from './tekkshot-landing-coach.mjs';
import {momentumGuide,jetRampLabel} from './tekkshot-momentum-guide.mjs';
import {createMovementCombo} from './tekkshot-combo.mjs';
import {createPaceDrill,paceDrillText} from './tekkshot-pacing.mjs';
import {createExhibition,exhibitionBest,recordExhibition} from './tekkshot-exhibition.mjs';
import {createFlightCircuit,flightCircuitBest,recordFlightCircuit} from './tekkshot-flight-circuit.mjs';
import {COURIER_JOBS,createCourier,courierCompleted,saveCourierCompletion,courierExpressBest,recordCourierExpress} from './tekkshot-courier.mjs';
import {PASSPORT_LANDMARKS,createPassport,readPassport,savePassport} from './tekkshot-passport.mjs';
import {chooseSurveyTarget,surveyGuide,mountSurveyMap,surveyLandmarks,createSurveyApproach} from './tekkshot-wayfinding.mjs';
import {createSpindleTrial,recordSpindleBest,spindleBest} from './tekkshot-challenge.mjs';
import {createFullscreenControls} from './tekkshot-fullscreen.mjs';
import {createWorldRenderer} from './render-world.mjs';
import {createPresentationBuffer} from './presentation.mjs';
import {createCameraBank,loadBank,saveBank} from './tekkshot-camera-bank.mjs';
import {createSpeedLens,loadLensMode,saveLensMode,validLensMode} from './tekkshot-speed-lens.mjs';
import {DEFAULT_KEYS,RIGHT_HAND_KEYS,KEY_ACTIONS,KEY_CHOICES,loadKeys,saveKeys,swapKey,keyName,keyboardDrive} from './tekkshot-keyboard.mjs';

const $=id=>document.getElementById(id);
const requestedMap=new URLSearchParams(location.search).get('map');
const activeMap=['city','chain'].includes(requestedMap)?requestedMap:'yard';
const activeScene=activeMap==='city'?city:activeMap==='chain'?chain:yard;
const replayScenes=activeMap==='city'?[city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity]:activeMap==='yard'?[yard,legacyYard]:[chain];
document.body.dataset.map=activeMap;
const locationLabel=activeMap==='city'?' // PRE-ALPHA / SUMP JUNCTION':activeMap==='chain'?' // PRE-ALPHA / SPINDLE RUN':' // PRE-ALPHA / SWITCHYARD';
$('location').textContent=locationLabel;
$('maplink').href=activeMap==='yard'?'?map=city':'?map=yard';
$('maplink').textContent=activeMap==='yard'?'Explore Sump Junction':'Return to Switchyard';
$('survey-menu').hidden=activeMap!=='city';
const surveyMap=activeMap==='city'?mountSurveyMap($('survey-svg'),activeScene):null;
const surveyApproach=activeMap==='city'?createSurveyApproach(activeScene):null;
const surveyDestinations=activeMap==='city'?surveyLandmarks(activeScene):PASSPORT_LANDMARKS;
const surveyGroups=[['Passport landmarks',m=>!m.feature],['Exploration · grade connections',m=>m.feature]];
for(const [label,include] of surveyGroups){
 const group=document.createElement('optgroup');group.label=label;
 for(const m of surveyDestinations.filter(include)){const opt=document.createElement('option');opt.value=m.id;opt.textContent=m.name+' • floor '+m.floor[1];group.append(opt);}
 if(group.children.length)$('survey-target').append(group);
}
$('courier-menu').hidden=activeMap!=='city';$('passport-menu').hidden=activeMap!=='city';$('chainlink').hidden=activeMap==='chain';$('chainhint').hidden=$('chain-progress').hidden=$('trial-menu').hidden=activeMap!=='chain';
// Preserve an explicit renderer selection when changing the practice map.
if(new URLSearchParams(location.search).get('renderer')==='webgl')for(const id of ['maplink','chainlink'])$(id).href+='&renderer=webgl';
if(flightDefault===false)for(const id of ['maplink','chainlink'])$(id).href+='&flight=legacy';
let paceDrill;
let courier,courierSave,interactTap=false,flightFeedback,landingCoach;
let world,sim,recording,playback,playbackScene,loadedRun,loadedScene,settings,presentation,chainProgress,trial,trialSave,combo,exhibition,flightCircuit,exhibitionSave,passport,passportSaved,lookYaw=0,lookPitch=0,last=performance.now(),accumulator=0,playing=false,keyboardMode=false,paused=true,jumpTap=false,slideTap=false,rocketTap=false,ctrlModifier=false;
for(const job of COURIER_JOBS){const opt=document.createElement('option');opt.value=job.id;opt.textContent=job.legs?job.name+' | '+[job.legs[0].from.name,...job.legs.map(l=>l.to.name)].join(' / '):job.name+' • '+job.from.name+' → '+job.to.name;$('courier-job').append(opt);}
const pressed=new Set(),pressedMouse=new Set();
const flightFields={jetforwardseconds:"forwardSeconds",jetverticalseconds:"verticalSeconds",jetforwardramp:"forwardRamp",jetverticalramp:"verticalRamp",bulletmultiplier:"bulletMultiplier",parachutefall:"glideFallSpeed"};
const modern=()=>!!sim?.settings.tekkshotProfile?.flightSuite;
const shiftDown=()=>pressed.has("ShiftLeft")||pressed.has("ShiftRight");
let keyboardLayout=DEFAULT_KEYS;
const sr50Down=()=>modern()?pressedMouse.has(2)||pressed.has(keyboardLayout.sr50):shiftDown();
let lookControls=DEFAULT_LOOK;
const speedLens=createSpeedLens(),cameraBank=createCameraBank();
let importRevision=0;
const fields={lock:"sr50HeadingLock",auto:"autoBhop",buffer:"jumpBufferSeconds",coyote:"coyoteSeconds",crouchheight:"crouchHalfHeight",gain:"launchGain",horizontal:"launchHorizontalMax",vertical:"launchVerticalMax",airassist:"airAssist",bulletmin:"bulletMinSpeed",bulletblend:"bulletBlend",rocketimpulse:"rocketImpulse",rocketheld:"rocketHeldPulse",rocketcooldown:"rocketCooldown",rocketcap:"rocketProjectionCap",wallgravity:"wallGravity",wallfall:"wallFallSpeed",glidegravity:"glideGravity",glidefall:"glideFallSpeed",glidebrake:"glideAirbrake",flightcoyote:"flightCoyote",flightcarve:"flightCarve"};
const fullscreen=createFullscreenControls(document,navigator.keyboard);
const slideCodes=()=>['ControlLeft','ControlRight','KeyV',$('slidekey').value];
const stanceDown=()=>ctrlModifier||slideCodes().some(code=>pressed.has(code));
function numeric(id,fallback){const input=$(id),value=input.valueAsNumber;return Number.isFinite(value)?Math.max(Number(input.min),Math.min(Number(input.max),value)):fallback;}
// Guard the browser storage accessor itself (e.g. opaque/file origins).
const local=()=>{try{return window.localStorage;}catch{return null;}};
// HUD preference is presentation-only and never recreates the simulation.
function showHudMode(mode,persist=false){
 document.body.dataset.hud=mode;$('hud-mode').value=mode;
 if(persist)saveHudMode(local(),mode);
}

function showLookControls(value){
 lookControls=value;$('look-mouse').value=String(value.mouse);$('look-keyboard').value=String(value.keyboard);$('look-invert').checked=value.invertPitch;
}
function updateLookControls(){
 const candidate=validateLook({mouse:numeric('look-mouse',lookControls.mouse),keyboard:numeric('look-keyboard',lookControls.keyboard),invertPitch:$('look-invert').checked});
 showLookControls(candidate);const stored=saveLook(local(),candidate);
 $('notice').textContent=stored?'Look controls saved locally; current run retained.':'Look controls applied; local storage unavailable.';
}
const keyLabel=action=>keyName(keyboardLayout[action]);
function showKeyboardLayout(layout){
 keyboardLayout=layout;
 for(const action of Object.keys(KEY_ACTIONS))$('bind-'+action).value=layout[action];
 $('bind-summary').textContent=[keyLabel('forward'),keyLabel('left'),keyLabel('back'),keyLabel('right')].join(' ')+' move • '+keyLabel('glide')+' glide • '+keyLabel('launch')+' launch • '+keyLabel('courier')+' courier • '+keyLabel('sr50')+' SR50';
 $('bind-legend').textContent=$('bind-summary').textContent+' | Space jump/vertical jet • Shift forward jet • Ctrl / C or X / V crouch • M2 SR50 • M3/M4 glide • R reset • Esc pause';
 $('bind-legacy').textContent='Legacy flight: Shift SR50, '+keyLabel('launch')+' rocket, '+keyLabel('glide')+' glide. Hold '+keyLabel('forward')+' to retain earned overspeed with modern flight.';
 $('rocket-label').textContent='Hold '+keyLabel('launch')+' to repeat charged rocket pulses';
 $('brake-label').textContent=keyLabel('glide')+' + '+keyLabel('back')+' airbrake (descending glide only)';
}
function applyKeyboardLayout(layout){
 if(playing)return;
 // Menu-only edit. Clear any input edges without recreating or modifying
 // the simulation, existing recording, or canonical replay descriptor.
 pressed.clear();pressedMouse.clear();interactTap=jumpTap=slideTap=rocketTap=ctrlModifier=false;
 showKeyboardLayout(layout);
 const stored=saveKeys(local(),layout);
 $('notice').textContent=stored?'Keyboard layout saved locally; current run retained.':'Keyboard layout applied; local storage unavailable.';
 if(sim)updateHUD();
}
function mountKeyboardLayout(){
 for(const [action,labelText] of Object.entries(KEY_ACTIONS)){
  const label=document.createElement('label'),select=document.createElement('select');
  select.id='bind-'+action;label.textContent=labelText+' ';label.append(select);
  for(const code of KEY_CHOICES){const option=document.createElement('option');option.value=code;option.textContent=keyName(code);select.append(option);}
  select.onchange=()=>applyKeyboardLayout(swapKey(keyboardLayout,action,select.value));$('bind-grid').append(label);
 }
 $('bind-default').onclick=()=>applyKeyboardLayout(DEFAULT_KEYS);
 $('bind-right').onclick=()=>applyKeyboardLayout(RIGHT_HAND_KEYS);
 showKeyboardLayout(loadKeys(local()));
}
function selectedProfile(){
 const p={...TEKKSHOT_DEFAULT,...(settings?.profile||{})};
 for(const [id,name] of Object.entries(fields)){const el=$(id);p[name]=el.type==='checkbox'?el.checked:numeric(id,p[name]);}
 p.flightSuite=$('flight-enabled').checked?Object.fromEntries(Object.entries(flightFields).map(([id,name])=>[name,numeric(id,TEKKSHOT_FLIGHT_DEFAULT[name])])):false;
 if(!p.flightSuite){p.flightCoyote=false;p.flightCarve=false;}
 return p;
}
function showSettings(value){
 settings=value;$('profile').value=value.mode;$('hz').value=String(value.hz);
 const p=value.profile||TEKKSHOT_DEFAULT;
 for(const [id,name] of Object.entries(fields)){const el=$(id);if(el.type==='checkbox')el.checked=p[name];else el.value=String(p[name]);el.disabled=value.mode==='classic';}
 const enabled=(p.flightSuite??flightDefault)!==false, f=p.flightSuite||TEKKSHOT_FLIGHT_DEFAULT;
 $('flight-enabled').checked=enabled;$('flight-enabled').disabled=value.mode==='classic';
 for(const [id,name] of Object.entries(flightFields)){const el=$(id);el.value=String(f[name]);el.disabled=value.mode==='classic'||!enabled;}
 for(const id of ['rocketimpulse','rocketheld','rocketcooldown','rocketcap','lock','glidegravity','glidefall'])$(id).disabled=value.mode==='classic'||enabled;
 $('flightcoyote').disabled=$('flightcarve').disabled=value.mode==='classic'||!enabled;
}
function changeSettings(value){
 if(playing)pause();
 showSettings(value);
 const stored=saveTekkshotSettings(local(),value);
 newSimulation();
 $('notice').textContent=stored?'Movement settings saved locally. New run started.':'Movement settings applied; local storage unavailable.';
}
function newSimulation(){
  ++importRevision;if(playbackScene&&playbackScene!==activeScene)world.load(activeScene,{name:activeScene.name,mode:"lab",theme:0});playback=null;playbackScene=null;$('location').textContent=locationLabel;
  const profile=runtimeTekkshotProfile(settings.profile,flightDefault);
  const options={hz:settings.hz,launch:0,...(profile?{tekkshotProfile:profile}: {})};
  recording=options.tekkshotProfile?createTekkshotRun(activeScene,options):null;sim=recording?.sim||createSimulation(activeScene,options);$('savereplay').disabled=!recording;
  $('pace-enabled').disabled=!recording;
  $('combo-enabled').disabled=$('landing-coach-enabled').disabled=!recording;
  $('exhibition-enabled').disabled=$('exhibition-kind').disabled=!recording;
  $('exhibition-flight-option').disabled=!modern()||!(activeScene.launchPads?.length);
  if($('exhibition-flight-option').disabled)$('exhibition-kind').value='style';
  $('courier-enabled').disabled=$('courier-job').disabled=$('courier-express').disabled=!recording||activeMap!=='city';
  $('passport-enabled').disabled=!recording||activeMap!=='city';
  $('survey-target').disabled=$('survey-map-enabled').disabled=$('survey-layer').disabled=$('survey-scale').disabled=!recording||activeMap!=='city';
  $('trial-enabled').disabled=!recording||activeMap!=='chain';
  initPresentation();
}
function initPresentation(){
  paceDrill=recording&&$('pace-enabled').checked?createPaceDrill(recording.identity.hz):null;
  flightFeedback=recording?createFlightFeedback(sim.settings.tekkshotProfile,sim.settings.hz):null;
  landingCoach=recording?createLandingCoach(sim.settings.hz):null;
  chainProgress=activeMap==='chain'?createChainProgress():null;
  courier=activeMap==='city'&&recording&&$('courier-enabled').checked?createCourier($('courier-job').value,{hz:recording.identity.hz,express:$('courier-express').checked}):null;courierSave=null;interactTap=false;
  passport=activeMap==='city'&&recording&&$('passport-enabled').checked?createPassport(readPassport(local(),recording.identity.sceneHash)):null;passportSaved=true;
  const flightKind=$('exhibition-kind').value==='flight'&&modern()&&activeScene.launchPads?.length;
  exhibition=recording&&$('exhibition-enabled').checked&&!flightKind?createExhibition(recording.identity):null;
  flightCircuit=recording&&$('exhibition-enabled').checked&&flightKind?createFlightCircuit(recording.identity):null;exhibitionSave=null;
  combo=recording&&($('combo-enabled').checked||exhibition)?createMovementCombo(recording.identity.hz,{flight:modern()}):null;
  trial=chainProgress&&recording&&$('trial-enabled').checked?createSpindleTrial(recording.identity):null;trialSave=null;
  presentation=createPresentationBuffer(sim.state);speedLens.reset(sim.state);cameraBank.reset(sim.state);lookYaw=sim.state.yaw;lookPitch=sim.state.pitch;accumulator=0;jumpTap=slideTap=rocketTap=ctrlModifier=false;pressed.clear();pressedMouse.clear();
  $('launch').textContent='No launch recorded';updateTrialRecords();updateExhibitionRecords();updatePassportRecords();updateCourierRecords();updateHUD();
}
function downloadJSON(data,name){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function readFileInput(input,limit,apply){
 const f=input.files?.[0];input.value='';if(!f||playing)return;
 const revision=++importRevision;
 $('notice').textContent='Reading local file...';
 try {
  if(f.size>limit)throw Error('Local file exceeds its size limit');
  const raw=await f.text();
  if(revision!==importRevision||playing)return;
  apply(raw);
 }catch(e){if(revision===importRevision)$('notice').textContent=e.message;}
}
function beginReplay(){
 if(!loadedRun||playing)return;
 ++importRevision; // An explicit replay start retires any pending file import.
 try{
  world.load(loadedScene,{name:loadedScene.name,mode:"lab",theme:0});playbackScene=loadedScene;playback=loadedRun;playback.reset();recording=null;sim=playback.sim;
  $('location').textContent=locationLabel+(playbackScene!==activeScene?' / ARCHIVED REPLAY':' / REPLAY');
  $('savereplay').disabled=true;initPresentation();
  playing=true;keyboardMode=true;paused=false;document.body.classList.add('playing');$('exit').hidden=false;$('capturestatus').textContent='Local verified replay • Esc to stop';
  $('notice').textContent=(playbackScene!==activeScene?'Watching archived replay: ':'Watching current replay: ')+playback.identity.key;
 }catch(e){$('notice').textContent=e.message;}
}
function trialText(r,hz){return (r.ticks/hz).toFixed(2)+' s';}
function updateTrialHUD(){
 const el=$('trial-progress'),identity=recording?.identity;el.hidden=!trial;
 if(trial){const r=trial.result;el.textContent=r.status==='interrupted'?'Trial interrupted • R to retry':r.status==='complete'?r.medal+' • '+r.line+' • '+trialText(r,identity.hz)+' • '+({saved:'new local best',retained:'best retained',unavailable:'not saved',invalid:'not saved'}[trialSave]||'complete'):'Trial '+trialText(r,identity.hz)+' • '+r.line+' • '+r.decks.length+'/3';}
}
function updateTrialRecords(){
 const identity=recording?.identity;
 if(activeMap==='chain')$('trial-records').textContent=identity?['upper','recovery'].map(line=>{const best=spindleBest(local(),identity,line);return line+': '+(best?trialText(best,best.hz):'—');}).join(' | '):'Local bests require a live Tekkshot profile.';
}
function updateExhibitionRecords(){
 const flightKind=$('exhibition-kind').value==='flight';
 $('exhibition-style-hint').hidden=flightKind;$('exhibition-flight-hint').hidden=!flightKind;
 if(flightKind){const f=recording?flightCircuitBest(local(),recording.identity):null;
  $('exhibition-records').textContent=f?'Flight circuit local best • '+(f.ticks/f.hz).toFixed(2)+' s':'No completed local flight circuit for this profile/map.';return;}
 const best=recording?exhibitionBest(local(),recording.identity):null;
 $('exhibition-records').textContent=best?'Local best • '+best.points+' pts / '+(best.ticks/best.hz).toFixed(2)+' s':recording?(modern()?'No completed modern flight-style exhibition for this profile/map.':'No completed local exhibition for this profile/map.'):'Local exhibition requires a live Tekkshot profile.';
}
function updatePassportRecords(){
 const list=$('passport-records'),visited=activeMap==='city'&&recording?(passport?.result.visited||readPassport(local(),recording.identity.sceneHash)):[];
 list.replaceChildren(...PASSPORT_LANDMARKS.map(m=>{
  const item=document.createElement('li');item.textContent=(visited.includes(m.id)?'✓ ':'○ ')+m.name+' — '+m.hint;return item;
 }));
}
function updateCourierRecords(){
 const done=recording&&activeMap==='city'?courierCompleted(local(),recording.identity.sceneHash):[];
 $('courier-records').textContent='Completed locally: '+done.length+'/'+COURIER_JOBS.length+(done.length?' • '+COURIER_JOBS.filter(j=>done.includes(j.id)).map(j=>j.name).join(', '):'');
 const best=recording&&activeMap==='city'?courierExpressBest(local(),recording.identity,$('courier-job').value):null;
 if($('courier-express').checked)$('courier-records').textContent+=' | Express best: '+(best?(best.ticks/best.hz).toFixed(2)+' s':'—');
}
function updateCourierHUD(){
 const el=$('courier-progress');el.hidden=!courier;
 if(!courier)return;
 const r=courier.result;
 const leg=r.legs?' | Leg '+r.leg+'/'+r.legs:'';
 if(r.status==='complete'){el.textContent='Courier • '+r.message+(r.express?' • '+(r.elapsedTicks/r.hz).toFixed(2)+' s • '+({saved:'new local best',retained:'best retained',unavailable:'not saved',invalid:'not saved'}[courierSave]||'complete'):(courierSave?' • saved locally':' • not saved'));return;}
 const [x,,z]=sim.state.position,m=r.target;
 const distance=Math.round(Math.hypot(x-m.floor[0],z-m.floor[2]));
 const bearing=(Math.atan2(m.floor[0]-x,-(m.floor[2]-z))*180/Math.PI+360)%360;
 el.textContent='Courier • '+r.packageName+leg+' • '+(r.status==='pickup'?'collect at ':'deliver to ')+m.name+' • '+distance+' u / '+Math.round(bearing)+'° N=−Z • floor '+m.floor[1]+' • '+(r.ready?keyLabel('courier')+' to '+(r.status==='pickup'?'collect':'deliver'):r.message)+(r.express?' • Express '+(r.remainingTicks/r.hz).toFixed(1)+' s left':'')+(r.losses?' • lost '+r.losses:'');
}
function updatePassportHUD(){
 const el=$('passport-progress');el.hidden=!passport;
 if(!passport){$('passport-hint').hidden=true;return;}
 const r=passport.result,s=sim.state,mark=r.recent&&PASSPORT_LANDMARKS.find(m=>m.id===r.recent);
 el.textContent='District passport '+r.visited.length+'/'+PASSPORT_LANDMARKS.length+(r.complete?' • district explored':mark?' • Visited '+mark.name:' • explore in any order')+(!passportSaved?' • progress not saved':'');
 // Compass hint is optional and never influences controls; level names
 // remain in the menu so the district can also be explored without it.
 const hint=$('passport-hint');hint.hidden=!$('passport-guidance').checked||r.complete;
 if(!hint.hidden){
  const nearest=PASSPORT_LANDMARKS.filter(m=>!r.visited.includes(m.id)).map(m=>({m,dx:m.floor[0]-s.position[0],dz:m.floor[2]-s.position[2]})).sort((a,b)=>Math.hypot(a.dx,a.dz)-Math.hypot(b.dx,b.dz))[0];
  const dir=['N','NE','E','SE','S','SW','W','NW'][((Math.round(Math.atan2(nearest.dx,-nearest.dz)*4/Math.PI)%8)+8)%8];
  hint.textContent='Nearest unvisited: '+nearest.m.name+' • '+dir+' '+Math.round(Math.hypot(nearest.dx,nearest.dz))+' u';
 }
}
function updateSurveyHUD(){
 const map=$('survey-map'),guide=$('survey-guide');
 const active=Boolean(surveyMap&&recording);
 map.hidden=!active||!$('survey-map-enabled').checked;
 const target=active?chooseSurveyTarget(sim.state,{manual:$('survey-target').value,courierTarget:courier?.result.target,visited:passport?.result.visited,passportGuidance:$('passport-guidance').checked,landmarks:surveyDestinations}):null;
 const via=target?surveyApproach?.(sim.state,target.marker):null;
 const info=target?surveyGuide(sim.state,via??target.marker):null;
 guide.hidden=!info;
 if(info)guide.textContent=target.reason+' • '+target.marker.name+(via?' | Via '+via.name:'')+' | '+info.turn+' • '+Math.round(info.distance)+' u '+info.bearing+' | '+info.level+(info.atFloor&&!via?' • grounded at target':'');
 if(!map.hidden){surveyMap.setLayer($('survey-layer').value);surveyMap.setScale($('survey-scale').value);$('survey-map-layer').textContent=$('survey-scale').selectedOptions[0].textContent+' | '+$('survey-layer').selectedOptions[0].textContent;surveyMap.update(sim.state,target?.marker);$('survey-map-target').textContent=target?target.marker.name+' • floor '+target.marker.floor[1]+(via?' • Via '+via.name:'')+(!surveyMap.targetVisible?' (outside local view)':''):'No marked destination';}
}
function updateHUD(){
  const s=sim.state,p=sim.settings.tekkshotProfile;
  $('speed').textContent=Math.hypot(s.velocity[0],s.velocity[2]).toFixed(1);
  const momentum=momentumGuide(s);
  $('momentum-arrow').hidden=!momentum.active;
  $('momentum-arrow').style.transform='rotate('+momentum.angle.toFixed(1)+'deg)';
  $('momentum-label').textContent=momentum.label;
  $('jet-ramp-readout').hidden=!s.tekkshotFlight;
  if(s.tekkshotFlight)$('jet-ramp-readout').textContent=jetRampLabel(s.tekkshotFlight);
  $('drive').textContent=s.contact+' // '+(p?(sr50Down()?'SR50':'SR40'):'CLASSIC');
  if(s.tekkshotCrouched)$('drive').textContent+=' / '+(s.tekkshotStandBlocked?'CROUCHED (ceiling)':'CROUCHED');
  if(s.tekkshotAction)$('drive').textContent+=' / '+s.tekkshotAction;
  if(s.tekkshotWall)$('drive').textContent+=' @ '+s.tekkshotWall.id+' / n '+s.tekkshotWall.normal.map(x=>x.toFixed(1)).join(',');
  $('position').textContent='XYZ '+s.position.map(x=>x.toFixed(1)).join(', ');
  $('view').textContent='View '+[s.yaw,s.pitch].map(x=>(x*180/Math.PI).toFixed(1)).join(', ')+'°';
  if(chainProgress){const r=chainProgress.observe(s);$('chain-progress').textContent=r.interrupted?'Spindle Run interrupted • R to restart':r.completedAt!==null?'Spindle Run complete • '+r.completedAt.toFixed(2)+' s • '+(r.lower?'recovery line':'upper line'):'Decks '+r.decks.length+'/3 • '+(r.decks.at(-1)||'Run-up ahead')+(r.lower?' • lower recovery':'');}
  updateTrialHUD();updatePassportHUD();updateCourierHUD();updateSurveyHUD();
  const paceHUD=$('pace-progress');paceHUD.hidden=!paceDrill;if(paceDrill)paceHUD.textContent=paceDrillText(paceDrill.result,sim.settings.hz);
  const comboHUD=$('combo-progress');comboHUD.hidden=!combo;
  if(combo){const r=combo.result;comboHUD.textContent=(r.status==='active'?'Style '+r.points+' • '+(r.styles.join(' + ')||'build a chain')+' • '+Math.floor(r.distance)+' u':r.status==='Banked'?'Banked '+r.lastBank:r.status==='Chain lost'?'Chain lost • try again':r.status==='No award'?'Mix two styles and travel 96 u':'Style ready')+' | Best '+r.best+' • Total '+r.total;}

  const exhibitionHUD=$('exhibition-progress');exhibitionHUD.hidden=!exhibition&&!flightCircuit;
  if(exhibition){const r=exhibition.result;exhibitionHUD.textContent=r.status==='complete'?'Exhibition complete • '+r.points+' pts • '+({saved:'new local best',retained:'best retained',unavailable:'not saved',invalid:'not saved'}[exhibitionSave]||'complete'):r.status==='interrupted'?'Exhibition interrupted • R to retry':'Exhibition '+r.stage+'/3 • '+r.points+' pts • '+r.next;}
  if(flightCircuit){const r=flightCircuit.result;const measured=r.stage===1?' • Shift '+r.forward.toFixed(2)+'/0.20 s | Space '+r.vertical.toFixed(2)+'/0.20 s':r.stage===2?' • Chute '+r.chute.toFixed(2)+'/0.35 s':'';exhibitionHUD.textContent=r.status==='complete'?'Flight circuit complete • '+(r.ticks/recording.identity.hz).toFixed(2)+' s • '+({saved:'new local best',retained:'best retained',unavailable:'not saved',invalid:'not saved'}[exhibitionSave]||'complete'):r.status==='interrupted'?'Flight circuit interrupted • R to retry':'Flight circuit '+r.stage+'/3 • '+r.next+measured+(r.notice?' • '+r.notice:'');}
  const coach=$('landing-coach');coach.hidden=!landingCoach||!$('landing-coach-enabled').checked;
  if(!coach.hidden)coach.textContent=landingCoachText(landingCoach.result);
  const flight=$('flight-feedback');flight.hidden=!flightFeedback&&!s.tekkshotFlight;
  if(s.tekkshotFlight){const f=s.tekkshotFlight,pad=nearbyLaunchPad((playback?playbackScene:activeScene).launchPads||[],s.position);flight.textContent='Shift jet '+f.forwardLeft.toFixed(1)+'s | Space jet '+f.verticalLeft.toFixed(1)+'s | M3/M4/'+keyLabel('glide')+' chute ∞'+(pad?' | '+keyLabel('launch')+': Launch '+pad.id:'');}
  else if(flightFeedback){const f=flightFeedback.feedback(s);flight.textContent=keyLabel('launch')+': '+f.rocket+' | '+keyLabel('glide')+': '+f.glide;}
  $('stats').textContent='Tick '+s.tick+' | VY '+s.velocity[1].toFixed(1)+' | Falls '+s.falls;
  $('identity').textContent=sim.settings.physicsVersion+' / '+sim.settings.hz+' Hz'+(recording?' / '+recording.identity.key:playback?' / '+playback.identity.key+' / REPLAY '+playback.ticks+'/'+playback.total:'');
  for(const event of s.events)if(event.type==='launch-pad')$('launch').textContent='Launch pad '+event.id;
  for(const event of s.events)if(event.type==='rocket')$('launch').textContent='Rocket +'+event.thrust.toFixed(1)+' u/s';
  for(const event of s.events)if(event.type==='jump')$('launch').textContent=event.technique==='bullet-jump'?'Bullet jump '+event.launchSpeed.toFixed(1)+' u/s':event.technique==='coyote'?'Coyote jump':event.technique==='crouch-hop'?'Crouch hop':event.approachSpeed===undefined?'Classic jump':'Launch '+event.approachSpeed.toFixed(1)+' +'+event.bonus.toFixed(1)+' | Y +'+event.verticalBonus.toFixed(1);
}
function pause(){
  if(playing&&playback&&!playback.done)$('notice').textContent='Replay stopped: '+playback.ticks+'/'+playback.total+' ticks. Watch again to restart.';
  playing=false;keyboardMode=false;paused=true;accumulator=0;interactTap=false;jumpTap=slideTap=rocketTap=ctrlModifier=false;pressed.clear();pressedMouse.clear();if(recording)recording.clearInput();else if(!playback)sim?.clearTekkshotInput?.();
  flightFeedback?.release();
  document.body.classList.remove('playing');updateHUD();
  fullscreen.release();
  $('exit').hidden=true;
  if(document.pointerLockElement)document.exitPointerLock();
}
function begin(keyboard){
  if(fullscreen.isPending())return;
  if(playback)newSimulation();
  ++importRevision;playing=true;keyboardMode=keyboard;paused=false;
  $('notice').textContent='Live movement session.';
  document.body.classList.add('playing');world.canvas.focus();
  if(!keyboard)try{
    const result=world.canvas.requestPointerLock();
    if(result?.catch)result.catch(()=>{pause();$('notice').textContent='Mouse capture denied. Try keyboard-only entry.';});
  }catch{pause();$('notice').textContent='Mouse capture unavailable. Try keyboard-only entry.';}
  if(playing&&$('fullscreen').checked){
    $('capturestatus').textContent='Requesting fullscreen game controls...';
    fullscreen.enter().then(status=>{
      if(!playing||status==='cancelled')return;
      $('capturestatus').textContent=status==='locked'?'Fullscreen game controls active; use the alternate crouch key if Ctrl conflicts':status==='browser-requested'?'Fullscreen requested; browser shortcuts still apply, use the alternate crouch key':'Fullscreen key capture unavailable or denied; use the alternate crouch key';
      $('notice').textContent=$('capturestatus').textContent;
    });
  }else $('capturestatus').textContent='Windowed controls: use '+$('slidekey').selectedOptions[0].textContent+' or V instead of Ctrl+W';
  $('exit').hidden=!playing;
}
const axis=(positive,negative)=>Number(pressed.has(positive))-Number(pressed.has(negative));
function tick(){
  if(playback){
   try{playback.step();}catch(e){pause();$('notice').textContent=e.message;return;}lookYaw=sim.state.yaw;lookPitch=sim.state.pitch;presentation.advance(sim.state);speedLens.advance(sim.state,sim.settings.hz);cameraBank.advance(sim.state,sim.settings.hz);updateHUD();
   if(playback.done){pause();$('notice').textContent='Replay finished: '+playback.total+' ticks • '+playback.final;}
   return;
  }
  if(keyboardMode){[lookYaw,lookPitch]=keyboardLook(lookYaw,lookPitch,axis('ArrowRight','ArrowLeft'),axis('ArrowUp','ArrowDown'),sim.settings.dt,lookControls);}
  const stance=slideTap||stanceDown();
  const keys=keyboardDrive(pressed,keyboardLayout);
  const input={forward:keys.forward,strafe:keys.strafe,yaw:lookYaw,pitch:lookPitch,jump:jumpTap||pressed.has('Space'),sr50:sr50Down(),ctrl:stance,rocket:!modern()&&(rocketTap||keys.launch),forwardJet:modern()&&shiftDown(),interact:modern()&&(rocketTap||keys.launch),glide:keys.glide||(modern()&&(pressedMouse.has(1)||pressedMouse.has(3))),crouch:stance};
  (recording||sim).step(input);flightFeedback?.observe(sim.state,input);landingCoach?.observe(sim.state);
  if(courier&&courier.result.status!=='complete'){const r=courier.observe(sim.state,interactTap);if(r.status==='complete'){courierSave=r.express?recordCourierExpress(local(),recording.identity,r):saveCourierCompletion(local(),recording.identity.sceneHash,r.id);updateCourierRecords();}}
  interactTap=false;
  paceDrill?.observe(sim.state,input);
  combo?.observe(sim.state);
  if(passport){const before=passport.result.visited.length,r=passport.observe(sim.state);if(r.visited.length!==before){passportSaved=savePassport(local(),recording.identity.sceneHash,r.visited);updatePassportRecords();}}
  if(exhibition&&exhibition.result.status==='running'){const r=exhibition.observe(sim.state,combo.result);if(r.status==='complete'){exhibitionSave=recordExhibition(local(),recording.identity,r);updateExhibitionRecords();}}
  if(flightCircuit&&flightCircuit.result.status==='running'){const r=flightCircuit.observe(sim.state);if(r.status==='complete'){exhibitionSave=recordFlightCircuit(local(),recording.identity,r);updateExhibitionRecords();}}
  if(trial&&trial.result.status==='running'){const r=trial.advance(sim.state);if(r.status==='complete'){trialSave=recordSpindleBest(local(),recording.identity,r);updateTrialRecords();}}
  jumpTap=slideTap=rocketTap=false;lookYaw=sim.state.yaw;lookPitch=sim.state.pitch;presentation.advance(sim.state);speedLens.advance(sim.state,sim.settings.hz);cameraBank.advance(sim.state,sim.settings.hz);updateHUD();
}
function frame(now){
  const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
  if(playing&&!document.hidden&&(keyboardMode||document.pointerLockElement===world.canvas)){
    accumulator+=dt;while(playing&&accumulator>=sim.settings.dt){accumulator-=sim.settings.dt;tick();}
  }
  const alpha=paused?1:accumulator/sim.settings.dt;
  world.render(presentation.sample(alpha),{yaw:lookYaw,pitch:lookPitch,fov:speedLens.sample(alpha),cameraBank:cameraBank.sample(alpha),speedFov:false,effects:.15,atmosphere:false});
  const lensReadoutBank=$('lens-readout'),bankValue=String(world.camera.rotation.z);if(lensReadoutBank.dataset.bank!==bankValue)lensReadoutBank.dataset.bank=bankValue;
  const lensText='Camera FOV '+world.camera.fov.toFixed(1)+'°',lensReadout=$('lens-readout');
  if(lensReadout.textContent!==lensText)lensReadout.textContent=lensText;
  requestAnimationFrame(frame);
}
document.addEventListener('keydown',e=>{
  if(!playing)return;
  if(e.code==='Escape'){pause();return;}
  // A genuine game-local display toggle, also available while watching replay.
  if(e.code==='KeyH'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
   e.preventDefault();if(!e.repeat)showHudMode(toggleHudMode(document.body.dataset.hud),true);return;
  }
  if(playback)return;
  if(!['Space','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyR',...Object.values(keyboardLayout),...slideCodes()].includes(e.code))return;
  // The browser retains its own shortcuts. Do not add any keyboard lock or
  // modifier interception for remapped letters.
  if(e.altKey||e.metaKey)return;
  // Retain the established default input path; newly assigned letters
  // with Ctrl held are not used to suppress a browser shortcut.
  if(!e.ctrlKey||!KEY_CHOICES.includes(e.code)||Object.values(DEFAULT_KEYS).includes(e.code))e.preventDefault();
  const previousCtrl=ctrlModifier;ctrlModifier=e.ctrlKey;
  if(ctrlModifier&&!previousCtrl)slideTap=true;
  if(e.code==='KeyR'&&!e.repeat){newSimulation();return;}
  if(e.code===keyboardLayout.courier&&!e.repeat&&courier)interactTap=true;
  if(e.code==='Space'&&!e.repeat)jumpTap=true;
  if(e.code===keyboardLayout.launch&&!e.repeat)rocketTap=true;
  if(slideCodes().includes(e.code)&&!e.repeat)slideTap=true;
  pressed.add(e.code);
});
document.addEventListener('keyup',e=>{pressed.delete(e.code);ctrlModifier=e.ctrlKey;});
const mouseGame=()=>playing&&!playback&&modern()&&(keyboardMode||document.pointerLockElement===world.canvas);
document.addEventListener('mousedown',e=>{if(mouseGame()&&[1,2,3].includes(e.button)){e.preventDefault();pressedMouse.add(e.button);}});
document.addEventListener('mouseup',e=>{if(mouseGame()&&[1,2,3].includes(e.button))e.preventDefault();pressedMouse.delete(e.button);});
document.addEventListener('auxclick',e=>{if(mouseGame()&&[1,2,3].includes(e.button))e.preventDefault();});
document.addEventListener('contextmenu',e=>{if(mouseGame())e.preventDefault();});
document.addEventListener('auxclick',e=>{if(mouseGame()&&[1,2,3].includes(e.button))e.preventDefault();});
document.addEventListener('mousemove',e=>{if(playing&&!playback&&document.pointerLockElement===world.canvas){[lookYaw,lookPitch]=mouseLook(lookYaw,lookPitch,e.movementX,e.movementY,lookControls);}});
document.addEventListener('pointerlockchange',()=>{if(playing&&!keyboardMode&&document.pointerLockElement!==world.canvas)pause();});
document.addEventListener('pointerlockerror',()=>{pause();$('notice').textContent='Mouse capture unavailable; keyboard-only entry remains available.';});
document.addEventListener('fullscreenchange',()=>{if(playing&&fullscreen.isOwned()&&!document.fullscreenElement)pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause();});
window.addEventListener('blur',()=>{if(playing)pause();});
window.addEventListener('resize',()=>world?.resize());
try{
  const initialBackend=new URLSearchParams(location.search).get('renderer')==='webgl'?'webgl':'webgpu';
  $('backend').value=initialBackend;
  world=createWorldRenderer({container:$('world'),pixelRatio:1,backend:initialBackend});
  world.onCanvasChange(()=>{if(playing)pause();});
  showHudMode(loadHudMode(local()));const lensMode=loadLensMode(local());speedLens.setMode(lensMode);$('camera-lens').value=lensMode;const bankEnabled=loadBank(local());cameraBank.setEnabled(bankEnabled);$('camera-bank').checked=bankEnabled;showLookControls(loadLook(local()));mountKeyboardLayout();showSettings(loadTekkshotSettings(local(),flightDefault!==false));newSimulation();world.load(activeScene,{name:activeScene.name,mode:'lab',theme:0});
  const ready=await world.ready;
  $('notice').textContent='Backend: '+ready.activeBackend+' | Keyboard-only: arrows look, '+[keyLabel('forward'),keyLabel('left'),keyLabel('back'),keyLabel('right')].join(' ')+' move.';
  $('play').disabled=$('keyboard').disabled=false;
  $('play').onclick=()=>begin(false);$('keyboard').onclick=()=>begin(true);$('exit').onclick=pause;
  $('loadreplay').disabled=$('savesettings').disabled=$('loadsettings').disabled=false;
  $('savereplay').onclick=()=>{try{const data=recording.exportReplay();downloadJSON(data,'tekkshot-'+data.identity.key+'-run.json');$('notice').textContent='Exported '+data.ticks+' recorded ticks (Tekkshot only).';}catch(e){$('notice').textContent=e.message;}};
  $('loadreplay').onchange=()=>readFileInput($('loadreplay'),TEKKSHOT_REPLAY_LIMITS.bytes,raw=>{
   const {scene,playback:candidate}=prepareTekkshotPlaybackForScenes(raw,replayScenes);
   loadedScene=scene;
   loadedRun=candidate;$('playreplay').disabled=false;
   $('replayinfo').textContent='Verified '+candidate.total+' ticks at '+candidate.identity.hz+' Hz • '+candidate.identity.key+' | '+(scene===activeScene?'Current layout':'Archived layout')+': '+(scene.id??scene.name);
   $('notice').textContent=(scene===activeScene?'Local run verified.':'Local archived layout verified.')+' Watch it without replacing your live map or saved movement settings.';
  });
  $('playreplay').onclick=beginReplay;
  $('savesettings').onclick=()=>downloadJSON(settings.profile&&settings.profile.flightSuite===undefined&&flightDefault?settingsForProfile(settings.hz,selectedProfile(),'custom'):settings,'tekkshot-movement-settings.json');
  $('loadsettings').onchange=()=>readFileInput($('loadsettings'),TEKKSHOT_SETTINGS_LIMIT,raw=>changeSettings(parseTekkshotSettings(raw)));
  $('combo-enabled').onchange=()=>{if(!playing)newSimulation();};
  $('landing-coach-enabled').onchange=updateHUD;
  $('hud-mode').onchange=()=>showHudMode($('hud-mode').value,true);
  $('camera-lens').onchange=()=>{const mode=$('camera-lens').value;if(!validLensMode(mode))return;speedLens.setMode(mode,sim.state);const stored=saveLensMode(local(),mode);$('notice').textContent=stored?'Camera feel saved locally; current run retained.':'Camera feel applied; local storage unavailable.';};
  $('camera-bank').onchange=()=>{const enabled=$('camera-bank').checked;cameraBank.setEnabled(enabled,sim.state);$('notice').textContent=saveBank(local(),enabled)?'Camera bank saved locally; current run retained.':'Camera bank applied; local storage unavailable.';};
  for(const id of ['look-mouse','look-keyboard','look-invert'])$(id).onchange=updateLookControls;
  $('look-reset').onclick=()=>{showLookControls(DEFAULT_LOOK);updateLookControls();};
  $('pace-enabled').onchange=()=>{if(!playing)newSimulation();};
  $('exhibition-enabled').onchange=$('exhibition-kind').onchange=()=>{if(!playing)newSimulation();};
  $('courier-enabled').onchange=$('courier-job').onchange=$('courier-express').onchange=()=>{if(!playing)newSimulation();};
  $('passport-enabled').onchange=()=>{if(!playing)newSimulation();};
  $('passport-guidance').onchange=()=>{updatePassportHUD();updateSurveyHUD();};
  $('survey-target').onchange=$('survey-map-enabled').onchange=$('survey-layer').onchange=$('survey-scale').onchange=updateSurveyHUD;
  $('trial-enabled').onchange=()=>{if(!playing)newSimulation();};
  $('profile').onchange=()=>{
   const mode=$('profile').value;
   const p=mode==='classic'?null:TEKKSHOT_PRESETS[mode]||settings.profile||TEKKSHOT_DEFAULT;
   changeSettings(settingsForProfile(settings.hz,p,mode));
  };
  $('hz').onchange=()=>changeSettings(settingsForProfile(Number($('hz').value),settings.profile,settings.mode));
  for(const id of [...Object.keys(fields),...Object.keys(flightFields),'flight-enabled'])$(id).onchange=()=>changeSettings(settingsForProfile(settings.hz,selectedProfile(),'custom'));
  $('backend').onchange=async()=>{pause();$('play').disabled=$('keyboard').disabled=true;
    try{const result=await world.setBackend($('backend').value);$('notice').textContent='Backend: '+result.activeBackend;}
    finally{$('play').disabled=$('keyboard').disabled=false;}
  };
  requestAnimationFrame(frame);
}catch(error){$('notice').textContent='Renderer initialization failed: '+error.message+' (classic reference remains separately available).';}
