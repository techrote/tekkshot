import {accelerate,groundFriction} from './physics.mjs';
import {dot,scale,add,normalize as sharedNormalize} from './collision.mjs';

import {TEKKSHOT_NUMERICS as math} from './tekkshot-numerics.mjs';
import {validateFlightSuite,createFlightJets} from './tekkshot-flight-systems.mjs';
export const TEKKSHOT_MOVEMENT_VERSION='tekkshot-movement-6';
export const TEKKSHOT_DEFAULT=Object.freeze({sr50HeadingLock:false,autoBhop:true,jumpBufferSeconds:.12,launchGain:.8,launchHorizontalMax:100,launchVerticalMax:40,approachSeconds:.12,airAssist:.8,slideImpulse:35,slideFriction:.2,bulletMinSpeed:350,bulletBlend:1,coyoteSeconds:.09,crouchHalfHeight:8,wallFallSpeed:180,wallGravity:.35,rocketImpulse:180,rocketCooldown:.32,rocketProjectionCap:650,glideGravity:.18,glideFallSpeed:90});
const limit=(v,min,max)=>Math.max(min,Math.min(max,v));

/** A separate, strictly validated identity. The inherited movement profile is not reinterpreted. */
export function validateTekkshotProfile(value) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Tekkshot movement profile');
  const optional=['rocketHeldPulse','glideAirbrake','unifiedStance','flightCoyote','flightCarve'].filter(name=>Object.hasOwn(value,name));
  const hasFlight=Object.hasOwn(value,'flightSuite');
  if(Object.keys(value).length!==Object.keys(TEKKSHOT_DEFAULT).length+optional.length+Number(hasFlight)||
    optional.some(name=>typeof value[name]!=='boolean'))throw Error('Invalid Tekkshot movement profile');
  const result={};
  for(const name of ['sr50HeadingLock','autoBhop']){
    if(typeof value[name]!=='boolean')throw Error('Invalid Tekkshot option: '+name);result[name]=value[name];
  }
  for(const [name,lo,hi] of [['jumpBufferSeconds',0,.3],['launchGain',0,2],['launchHorizontalMax',0,200],['launchVerticalMax',0,100],['approachSeconds',.05,.5],['airAssist',0,1],['slideImpulse',0,100],['slideFriction',0,1],['bulletMinSpeed',0,700],['bulletBlend',0,1],['coyoteSeconds',0,.2],['crouchHalfHeight',8,16],['wallFallSpeed',60,600],['wallGravity',.1,1],['rocketImpulse',0,350],['rocketCooldown',.15,2],['rocketProjectionCap',250,1200],['glideGravity',.05,1],['glideFallSpeed',40,400]]){
    if(!Number.isFinite(value[name])||value[name]<lo||value[name]>hi)throw Error('Invalid Tekkshot option: '+name);result[name]=value[name];
  }
  // Absent/false options retain the original movement-6 descriptors and exact
  // replay identity; only explicitly enabled custom profiles gain fields.
  for(const name of optional)if(value[name]===true)result[name]=true;
  if(hasFlight)result.flightSuite=validateFlightSuite(value.flightSuite);
  if(result.flightCoyote&&!result.flightSuite)throw Error('Flight edge grace requires the modern flight suite');
  if(result.flightCarve&&!result.flightSuite)throw Error('Forward carve requires the modern flight suite');
  return Object.freeze(result);
}
const normalize=v=>sharedNormalize(v,math);
const axes=yaw=>[[-math.sin(yaw),0,-math.cos(yaw)],[math.cos(yaw),0,-math.sin(yaw)]];

/** Drive the two orthogonal components separately. No normalized diagonal command. */
export function driveGround(relative,forward,strafe,basisYaw,sr50,dt,accel=10) {
  const [f,s]=axes(basisYaw);
  const forwardCap=250*Math.abs(forward),sideCap=(sr50?250:200)*Math.abs(strafe);
  let result=[...relative];const budget=250*accel*dt;
  if(forward)result=accelerate(result,scale(f,Math.sign(forward)),forwardCap,budget*Math.abs(forward));
  if(strafe)result=accelerate(result,scale(s,Math.sign(strafe)),sideCap,budget*Math.abs(strafe));
  return result;
}

// Broaden a deliberate forward/lateral steering window without steering idle input.
export function driveAir(velocity,wish,strafe,cap,budget,assist) {
  const speed=math.hypot(velocity[0],velocity[2]);
  if(speed>120&&strafe&&assist) {
    const heading=[velocity[0]/speed,0,velocity[2]/speed],alignment=dot(heading,wish);
    if(alignment>0&&alignment<.75) {
      const tangent=normalize(add(wish,scale(heading,-alignment)));
      const weight=assist*(1-alignment/.75);
      wish=normalize(add(scale(wish,1-weight),scale(tangent,weight)));
    }
  }
  return accelerate(velocity,wish,cap,budget);
}
export function bulletVelocity(velocity,yaw,pitch,minSpeed,blend) {
  const [f]=axes(yaw),aim=[f[0]*math.cos(pitch),math.sin(pitch),f[2]*math.cos(pitch)];
  const speed=math.hypot(...velocity),direction=speed>1e-8?normalize(velocity):aim;
  const mixed=add(scale(direction,1-blend),scale(aim,blend));
  return scale(math.hypot(...mixed)>1e-8?normalize(mixed):aim,Math.max(speed,minSpeed));
}
// Preserve carrier-relative, already-earned horizontal speed through a gentle
// change of heading. No new energy, target snap outside the tick turn budget,
// sideways magnetism, or movement while idle. The original friction branch
// still owns sharp turns. Only modern, explicit W-only runs can call this.
const FORWARD_CARVE_RATE=1.6; // radians/s; fixed for this profile identity
export function carryCarve(velocity,forwardAxis,dt){
  const speed=math.hypot(velocity[0],velocity[2]);
  if(speed<=250+1e-8)return null;
  const heading=[velocity[0]/speed,0,velocity[2]/speed],target=normalize(forwardAxis);
  const alignment=dot(heading,target);
  if(alignment<Math.SQRT1_2||alignment>=1-1e-12)return null;
  const t=FORWARD_CARVE_RATE*dt,c=math.cos(t),s=math.sin(t);
  let direction=target;
  if(alignment<c){
    const sign=Math.sign(heading[0]*target[2]-heading[2]*target[0]);
    direction=normalize([heading[0]*c-heading[2]*sign*s,0,heading[2]*c+heading[0]*sign*s]);
  }
  return [direction[0]*speed,velocity[1],direction[2]*speed];
}
export function createTekkshotGroundController(profile,dt) {
  const flight=profile.flightSuite||null,jets=flight?createFlightJets(flight,dt):null;
  let held=false,buffer=0,groundSeconds=0,lockYaw=null,priorSr50=false,slideRequested=false,sliding=false,coyote=0,bufferCtrl=false,rocketHeld=false,rocketWait=0,stanceHeld=false,bulletUsed=false;
  // Edges/timers are simulation state private to this versioned profile.
  function clearInput(){held=false;buffer=0;groundSeconds=0;lockYaw=null;priorSr50=false;slideRequested=false;sliding=false;coyote=0;bufferCtrl=false;rocketHeld=false;stanceHeld=false;jets?.clear();}
  function reset(){clearInput();rocketWait=0;bulletUsed=false;jets?.reset();}
  function step({velocity,grounded,forward,strafe,yaw,pitch=0,input,friction,acceleration,jumpImpulse,wallSupport=null,airCap,airBudget,carrier=[0,0,0],gravity=800,crouched=false}){
    const sr50=Boolean(input.sr50);
    const rocketPressed=Boolean(input.rocket),rocketEdge=rocketPressed&&!rocketHeld;rocketHeld=rocketPressed;rocketWait=Math.max(0,rocketWait-dt);
    if(sr50&&!priorSr50)lockYaw=yaw;
    if(!sr50)lockYaw=null;
    priorSr50=sr50;
    const driveYaw=sr50&&(flight||profile.sr50HeadingLock)?lockYaw:yaw;
    const pressed=Boolean(input.jump),edge=pressed&&!held;held=pressed;
    const unified=profile.unifiedStance===true||Boolean(flight),ctrl=Boolean(input.ctrl||(unified&&input.crouch)),[f,s]=axes(driveYaw);
    const [af,as]=axes(yaw),wish=normalize(add(scale(f,forward),scale(s,strafe))),airWish=normalize(add(scale(af,forward),scale(as,strafe)));
    const directional=dot(wish,wish)>0;
    if(edge){buffer=profile.jumpBufferSeconds;bufferCtrl=ctrl;}
    // Live unified stance: only a new actual crouch press while carrying
    // planar momentum initiates a slide. Holding while starting to walk does not.
    // The old independent input contract remains exact for historical replays.
    const planar=[velocity[0],0,velocity[2]],moving=math.hypot(planar[0],planar[2])>5;
    const slideRequest=ctrl&&directional;
    const slideEdge=unified?(ctrl&&!stanceHeld&&moving):(slideRequest&&!slideRequested);
    stanceHeld=ctrl;slideRequested=slideRequest;
    const slideWish=directional?wish:normalize(planar);
    if(unified){if(!ctrl||!moving)sliding=false;if(slideEdge)sliding=true;}
    // Modern edge grace is armed only by a real standing support. A legs-up
    // crouch or blocked stand cannot turn its short drop into another jump.
    if(flight&&profile.flightCoyote&&(ctrl||crouched))coyote=0;
    if(grounded){coyote=flight&&profile.flightCoyote&&(ctrl||crouched)?0:profile.coyoteSeconds;groundSeconds+=dt;bulletUsed=false;}
    else {groundSeconds=0;if(!unified)sliding=false;}
    const manual=edge||buffer>0,bullet=unified?(ctrl&&(edge||bufferCtrl)):(edge?ctrl:bufferCtrl);
    // A fresh bullet jump is available once per airtime, including after a
    // conventional jump or a fall; the crouch key must still be held.
    const bulletFire=unified&&manual&&bullet&&!bulletUsed;
    // Modern flight uses a new Space edge, never buffered/held Space,
    // during the small support-loss window. Late inputs still thrust normally.
    const modernCoyote=Boolean(flight&&profile.flightCoyote&&!grounded&&edge&&!ctrl&&!crouched&&velocity[1]<=0&&coyote>1e-8);
    const fire=bulletFire||modernCoyote||(grounded?(manual||(profile.autoBhop&&pressed&&!ctrl)):(!flight&&manual&&coyote>0));
    jets?.contact(grounded);
    const jet=jets?.step({forward:!!input.forwardJet,vertical:!grounded&&pressed&&!fire,gravity});
    const applyJets=v=>jet?add(add(v,scale(af,jet.forwardImpulse)),[0,jet.verticalImpulse,0]):v;
    const jetAction=jet?.verticalImpulse>0?'vertical-jet':jet?.forwardImpulse>0?'forward-jet':null;

    if(!fire){
      buffer=Math.max(0,buffer-dt);
      if(!grounded){
        coyote=Math.max(0,coyote-dt);
        let result=driveAir(velocity,airWish,strafe,airCap,airBudget,profile.airAssist);
        if(unified&&slideEdge)result=add(result,scale(slideWish,profile.slideImpulse));
        // Default fresh airborne presses, or an opt-in sustained E input that
        // repeats charged pulses at the same fixed-tick cooldown. Both modes
        // retain projection headroom and never add impulse on every held tick.
        const aim=[af[0]*math.cos(pitch),math.sin(pitch),af[2]*math.cos(pitch)];
        const pulseRequested=rocketEdge||(profile.rocketHeldPulse===true&&rocketPressed);
        const thrust=!flight&&pulseRequested&&rocketWait<=1e-8?Math.min(profile.rocketImpulse,Math.max(0,profile.rocketProjectionCap-dot(result,aim))):0;
        if(thrust>0){
          rocketWait=profile.rocketCooldown;
          return {velocity:add(result,scale(aim,thrust)),jump:false,technique:'rocket',thrust};
        }
        // The simulation provides a finite, revalidated contact witness rather
        // than the previous tick's generic contact label. No wall magnetism or
        // sideways/vertical launch; actual collision still owns horizontal clipping.
        const wall=Boolean(ctrl&&wallSupport&&dot(airWish,wallSupport.normal)<-.1&&result[1]<0&&result[1]<wallSupport.velocity[1]);
        if(wall&&!(flight&&input.glide)){
          const target=Math.min(0,wallSupport.velocity[1]-profile.wallFallSpeed);
          if(result[1]<target)result[1]=Math.min(target,result[1]+700*dt);
          return {velocity:applyJets(result),jump:false,technique:'wallslide',gravityMultiplier:profile.wallGravity,wallId:wallSupport.id,wallNormal:wallSupport.normal};
        }
        // Approach a descending target with bounded lift, reducing gravity only
        // while descending and not in a deliberate wallslide.
        const glide=Boolean(input.glide)&&result[1]<0;
        if(flight&&glide){
          const catchImpulse=gravity*3.5*dt;
          // Cancel sustained gravity while parachuting, but converge downward
          // at an actual small terminal rate rather than floating or rising.
          const target=-flight.glideFallSpeed;
          result[1]=result[1]<target?Math.min(target,result[1]+catchImpulse):Math.max(target,result[1]-gravity*dt);
        }else if(glide&&result[1]<-profile.glideFallSpeed)result[1]=Math.min(-profile.glideFallSpeed,result[1]+700*dt);
        // Optional game-local airbrake: while Q and backward are held during
        // descent, bleed actual incoming horizontal speed without reversing,
        // steering, or manufacturing a new impulse. Release S to steer again.
        // Rocket and verified wallslide keep their previous priority above.
        const brake=glide&&profile.glideAirbrake===true&&forward<0;
        if(brake){
          const speed=math.hypot(velocity[0],velocity[2]);
          const remain=speed>0?Math.max(0,speed-480*dt*Math.min(1,-forward))/speed:0;
          result[0]=velocity[0]*remain;result[2]=velocity[2]*remain;
        }
        return {velocity:applyJets(result),jump:false,technique:brake?'glide-brake':glide?'glide':unified&&sliding?(slideEdge?'slide-start':'slide'):jetAction,gravityMultiplier:glide?(flight?0:profile.glideGravity):1};
      }
      if(!unified)sliding=slideRequest&&(sliding||slideEdge);
      if(flight&&profile.flightCarve===true&&forward===1&&strafe===0&&!ctrl&&!crouched&&!sliding&&!sr50&&!input.forwardJet){
        const carved=carryCarve(velocity,f,dt);
        if(carved)return {velocity:applyJets(carved),jump:false,technique:'carry-carve'};
      }
      // Crouch walking is deliberate and slower; a press with existing motion
      // instead keeps the slide's full drive and reduced friction.
      const stanceScale=unified&&ctrl&&!sliding?.55:1;
      let result;
      if(flight&&sliding){
        // Same projected airstrafe control used by real airborne motion.
        result=driveAir(velocity,airWish,strafe,airCap,airBudget,profile.airAssist);
      }else{
        let slowed=groundFriction(velocity,dt,friction*(sliding?profile.slideFriction:1),100,math);
        // Preserve earned forward component, not the whole vector. Release,
        // reverse, crouch walking and perpendicular motion still experience
        // normal friction and collision owns the actual resulting velocity.
        const projection=dot(velocity,f);
        if(flight&&!ctrl&&forward>0&&projection>250*forward)
          slowed=add(slowed,scale(f,Math.max(0,projection-dot(slowed,f))));
        result=driveGround(slowed,forward*stanceScale,strafe*stanceScale,driveYaw,sr50,dt,acceleration);
      }
      if(sliding&&slideEdge)result=add(result,scale(slideWish,profile.slideImpulse));
      return {velocity:applyJets(result),jump:false,technique:sliding?(slideEdge?'slide-start':'slide'):jetAction};
    }
    coyote=0;sliding=false;
    if(manual&&bullet&&(!unified||!bulletUsed)){
      buffer=0;groundSeconds=0;if(unified)bulletUsed=true;
      const result=bulletVelocity(add(velocity,carrier),yaw,pitch,profile.bulletMinSpeed*(flight?.bulletMultiplier??1),profile.bulletBlend);
      return {velocity:applyJets(add(result,scale(carrier,-1))),jump:true,technique:'bullet-jump',approachSpeed:math.hypot(velocity[0],velocity[2]),alignment:0,bonus:0,verticalBonus:0,launchSpeed:math.hypot(...result)};
    }
    // Preserve actual approach velocity on the contact tick; do not inject a new
    // ground acceleration and friction cycle between successful airborne hops.
    buffer=0;
    const speed=math.hypot(velocity[0],velocity[2]);
    const horizontal=[velocity[0],0,velocity[2]];
    const alignment=speed>0?limit(dot(scale(horizontal,1/speed),wish),0,1):0;
    const approach=groundSeconds-dt>=profile.approachSeconds;
    // Real above-sprint approach speed earns a bounded first-launch bonus.
    // Without an established grounded approach (held bunnyhops), preserve
    // momentum but do not multiply it on each subsequent contact.
    const excess=approach?Math.max(0,speed-250)*alignment:0;
    const horizontalBonus=Math.min(profile.launchHorizontalMax,excess*profile.launchGain);
    const verticalBonus=Math.min(profile.launchVerticalMax,excess*profile.launchGain*.4);
    const result=speed>0?add(velocity,scale(horizontal,horizontalBonus/speed)):[...velocity];
    result[1]=jumpImpulse+verticalBonus;groundSeconds=0;
    return {velocity:applyJets(result),jump:true,technique:grounded?null:'coyote',approachSpeed:speed,alignment,bonus:horizontalBonus,verticalBonus};
  }
  return {step,reset,clearInput,...(jets?{flightStatus:jets.status}:{}),...(flight&&profile.flightCoyote?{cancelEdgeGrace:()=>{coyote=0;}}:{})};
}
