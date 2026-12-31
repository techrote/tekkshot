import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {createTekkshotRun} from './tekkshot-replay.mjs';
import {yard} from './tekkshot-yard.mjs';
import {city} from './tekkshot-city.mjs';
import {createFullscreenControls} from './tekkshot-fullscreen.mjs';
import {createWorldRenderer} from './render-world.mjs';
import {createPresentationBuffer} from './presentation.mjs';

const $=id=>document.getElementById(id);
const activeMap=new URLSearchParams(location.search).get('map')==='city'?'city':'yard';
const activeScene=activeMap==='city'?city:yard;
document.body.dataset.map=activeMap;
$('location').textContent=activeMap==='city'?' // PRE-ALPHA / SUMP JUNCTION':' // PRE-ALPHA / SWITCHYARD';
$('maplink').href=activeMap==='city'?'?map=yard':'?map=city';
$('maplink').textContent=activeMap==='city'?'Return to Switchyard':'Explore Sump Junction';
let world,sim,recording,presentation,lookYaw=0,lookPitch=0,last=performance.now(),accumulator=0,playing=false,keyboardMode=false,paused=true,jumpTap=false,slideTap=false,rocketTap=false;
const pressed=new Set(),sensitivity=.0025;
const fullscreen=createFullscreenControls(document,navigator.keyboard);
const slideCodes=()=>['ControlLeft','ControlRight',$('slidekey').value];
function numeric(id,fallback){const input=$(id),value=input.valueAsNumber;return Number.isFinite(value)?Math.max(Number(input.min),Math.min(Number(input.max),value)):fallback;}
function selectedProfile(){return {...TEKKSHOT_DEFAULT,sr50HeadingLock:$('lock').checked,autoBhop:$('auto').checked,jumpBufferSeconds:numeric('buffer',TEKKSHOT_DEFAULT.jumpBufferSeconds),coyoteSeconds:numeric('coyote',TEKKSHOT_DEFAULT.coyoteSeconds),crouchHalfHeight:numeric('crouchheight',TEKKSHOT_DEFAULT.crouchHalfHeight),launchGain:numeric('gain',TEKKSHOT_DEFAULT.launchGain),launchHorizontalMax:numeric('horizontal',TEKKSHOT_DEFAULT.launchHorizontalMax),launchVerticalMax:numeric('vertical',TEKKSHOT_DEFAULT.launchVerticalMax),airAssist:numeric('airassist',TEKKSHOT_DEFAULT.airAssist),bulletMinSpeed:numeric('bulletmin',TEKKSHOT_DEFAULT.bulletMinSpeed),bulletBlend:numeric('bulletblend',TEKKSHOT_DEFAULT.bulletBlend),rocketImpulse:numeric('rocketimpulse',TEKKSHOT_DEFAULT.rocketImpulse),rocketCooldown:numeric('rocketcooldown',TEKKSHOT_DEFAULT.rocketCooldown),rocketProjectionCap:numeric('rocketcap',TEKKSHOT_DEFAULT.rocketProjectionCap),wallGravity:numeric('wallgravity',TEKKSHOT_DEFAULT.wallGravity),wallFallSpeed:numeric('wallfall',TEKKSHOT_DEFAULT.wallFallSpeed),glideGravity:numeric('glidegravity',TEKKSHOT_DEFAULT.glideGravity),glideFallSpeed:numeric('glidefall',TEKKSHOT_DEFAULT.glideFallSpeed)};}
function newSimulation(){
  const options={hz:Number($('hz').value),launch:0,...($('profile').value==='tekkshot'?{tekkshotProfile:selectedProfile()}: {})};
  recording=options.tekkshotProfile?createTekkshotRun(activeScene,options):null;sim=recording?.sim||createSimulation(activeScene,options);$('savereplay').disabled=!recording;
  presentation=createPresentationBuffer(sim.state);lookYaw=sim.state.yaw;lookPitch=sim.state.pitch;accumulator=0;jumpTap=slideTap=rocketTap=false;pressed.clear();
  $('launch').textContent='No launch recorded';updateHUD();
}
function updateHUD(){
  const s=sim.state,p=sim.settings.tekkshotProfile;
  $('speed').textContent=Math.hypot(s.velocity[0],s.velocity[2]).toFixed(1);
  $('drive').textContent=s.contact+' // '+(p?(pressed.has('ShiftLeft')||pressed.has('ShiftRight')?'SR50':'SR40'):'CLASSIC');
  if(s.tekkshotCrouched)$('drive').textContent+=' / '+(s.tekkshotStandBlocked?'CROUCHED (ceiling)':'CROUCHED');
  if(s.tekkshotAction)$('drive').textContent+=' / '+s.tekkshotAction;
  if(s.tekkshotWall)$('drive').textContent+=' @ '+s.tekkshotWall.id+' / n '+s.tekkshotWall.normal.map(x=>x.toFixed(1)).join(',');
  $('position').textContent='XYZ '+s.position.map(x=>x.toFixed(1)).join(', ');
  $('stats').textContent='Tick '+s.tick+' | VY '+s.velocity[1].toFixed(1)+' | Falls '+s.falls;
  $('identity').textContent=sim.settings.physicsVersion+' / '+sim.settings.hz+' Hz'+(recording?' / '+recording.identity.key:'');
  for(const event of s.events)if(event.type==='rocket')$('launch').textContent='Rocket +'+event.thrust.toFixed(1)+' u/s';
  for(const event of s.events)if(event.type==='jump')$('launch').textContent=event.technique==='bullet-jump'?'Bullet jump '+event.launchSpeed.toFixed(1)+' u/s':event.technique==='coyote'?'Coyote jump':event.technique==='crouch-hop'?'Crouch hop':event.approachSpeed===undefined?'Classic jump':'Launch '+event.approachSpeed.toFixed(1)+' +'+event.bonus.toFixed(1)+' | Y +'+event.verticalBonus.toFixed(1);
}
function pause(){
  playing=false;keyboardMode=false;paused=true;accumulator=0;jumpTap=slideTap=rocketTap=false;pressed.clear();if(recording)recording.clearInput();else sim?.clearTekkshotInput?.();
  document.body.classList.remove('playing');updateHUD();
  fullscreen.release();
  $('exit').hidden=true;
  if(document.pointerLockElement)document.exitPointerLock();
}
function begin(keyboard){
  if(fullscreen.isPending())return;
  playing=true;keyboardMode=keyboard;paused=false;
  document.body.classList.add('playing');world.canvas.focus();
  if(!keyboard)try{
    const result=world.canvas.requestPointerLock();
    if(result?.catch)result.catch(()=>{pause();$('notice').textContent='Mouse capture denied. Try keyboard-only entry.';});
  }catch{pause();$('notice').textContent='Mouse capture unavailable. Try keyboard-only entry.';}
  if(playing&&$('fullscreen').checked){
    $('capturestatus').textContent='Requesting fullscreen game controls...';
    fullscreen.enter().then(status=>{
      if(!playing||status==='cancelled')return;
      $('capturestatus').textContent=status==='locked'?'Game keys locked in fullscreen':status==='browser-requested'?'Browser fullscreen keyboard mode requested (shortcut support varies)':'Fullscreen key capture unavailable or denied; use the alternate slide key';
      $('notice').textContent=$('capturestatus').textContent;
    });
  }else $('capturestatus').textContent='Windowed controls: use '+$('slidekey').selectedOptions[0].textContent+' instead of Ctrl+W';
  $('exit').hidden=!playing;
}
const axis=(positive,negative)=>Number(pressed.has(positive))-Number(pressed.has(negative));
function tick(){
  if(keyboardMode){lookYaw-=axis('ArrowRight','ArrowLeft')*2*sim.settings.dt;lookPitch=Math.max(-1.45,Math.min(1.45,lookPitch+axis('ArrowUp','ArrowDown')*1.5*sim.settings.dt));}
  (recording||sim).step({forward:axis('KeyW','KeyS'),strafe:axis('KeyD','KeyA'),yaw:lookYaw,pitch:lookPitch,jump:jumpTap||pressed.has('Space'),sr50:pressed.has('ShiftLeft')||pressed.has('ShiftRight'),ctrl:slideTap||slideCodes().some(code=>pressed.has(code)),rocket:rocketTap||pressed.has('KeyE'),glide:pressed.has('KeyQ'),crouch:pressed.has('KeyV')});
  jumpTap=slideTap=rocketTap=false;lookYaw=sim.state.yaw;lookPitch=sim.state.pitch;presentation.advance(sim.state);updateHUD();
}
function frame(now){
  const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
  if(playing&&!document.hidden&&(keyboardMode||document.pointerLockElement===world.canvas)){
    accumulator+=dt;while(accumulator>=sim.settings.dt){tick();accumulator-=sim.settings.dt;}
  }
  world.render(presentation.sample(paused?1:accumulator/sim.settings.dt),{yaw:lookYaw,pitch:lookPitch,fov:95,effects:.15,atmosphere:false});
  requestAnimationFrame(frame);
}
document.addEventListener('keydown',e=>{
  if(!playing)return;
  if(e.code==='Escape'){pause();return;}
  if(!['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyR','KeyQ','KeyE','KeyV',...slideCodes()].includes(e.code))return;
  e.preventDefault();
  if(e.code==='KeyR'&&!e.repeat){newSimulation();return;}
  if(e.code==='Space'&&!e.repeat)jumpTap=true;
  if(e.code==='KeyE'&&!e.repeat)rocketTap=true;
  if(slideCodes().includes(e.code)&&!e.repeat)slideTap=true;
  pressed.add(e.code);
});
document.addEventListener('keyup',e=>pressed.delete(e.code));
document.addEventListener('mousemove',e=>{if(playing&&document.pointerLockElement===world.canvas){lookYaw-=e.movementX*sensitivity;lookPitch=Math.max(-1.45,Math.min(1.45,lookPitch-e.movementY*sensitivity));}});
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
  newSimulation();world.load(activeScene,{name:activeScene.name,mode:'lab',theme:0});
  const ready=await world.ready;
  $('notice').textContent='Backend: '+ready.activeBackend+' | Keyboard-only: arrows look, WASD move.';
  $('play').disabled=$('keyboard').disabled=false;
  $('play').onclick=()=>begin(false);$('keyboard').onclick=()=>begin(true);$('exit').onclick=pause;
  $('savereplay').onclick=()=>{try{const data=recording.exportReplay();const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='tekkshot-'+data.identity.key+'-run.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('notice').textContent='Exported '+data.ticks+' recorded ticks (Tekkshot only).';}catch(e){$('notice').textContent=e.message;}};
  for(const id of ['profile','hz','lock','auto','buffer','coyote','crouchheight','gain','horizontal','vertical','airassist','bulletmin','bulletblend','rocketimpulse','rocketcooldown','rocketcap','wallgravity','wallfall','glidegravity','glidefall'])$(id).onchange=()=>{newSimulation();};
  $('backend').onchange=async()=>{pause();$('play').disabled=$('keyboard').disabled=true;
    try{const result=await world.setBackend($('backend').value);$('notice').textContent='Backend: '+result.activeBackend;}
    finally{$('play').disabled=$('keyboard').disabled=false;}
  };
  requestAnimationFrame(frame);
}catch(error){$('notice').textContent='Renderer initialization failed: '+error.message+' (classic reference remains separately available).';}
