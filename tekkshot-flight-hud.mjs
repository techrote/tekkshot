// Read-only flight feedback. The simulation retains ownership of physics and
// input edges; this observer is never included in replay or score identities.
export function createFlightFeedback(profile,hz){
 const cooldownTicks=Math.ceil((profile.rocketCooldown-1e-8)*hz);
 let tick=0,lastRocket=-Infinity,falls=0,teleports=0,held=false,glideHeld=false;
 function observe(state,input={}){
  if(state.tick===tick)return;
  const recovered=state.tick!==tick+1||state.falls!==falls||state.teleports!==teleports;
  if(recovered)lastRocket=-Infinity;
  else if(state.events.some(e=>e.tick===state.tick&&e.type==='rocket'&&e.thrust>0))lastRocket=state.tick;
  tick=state.tick;falls=state.falls;teleports=state.teleports;
  held=!recovered&&Boolean(input.rocket);glideHeld=!recovered&&Boolean(input.glide);
 }
 function release(){held=false;glideHeld=false;}
 function feedback(state){
  // A new press happens on the next simulation tick, where the timer first
  // decreases. Pause freezes this value rather than using wall-clock time.
  const remaining=Math.max(0,lastRocket+cooldownTicks-(tick+1));
  const airborne=state.contact!=='GROUND';
  let rocket=profile.rocketImpulse===0?'disabled':remaining?'recharge '+(remaining/hz).toFixed(2)+' s':profile.rocketHeldPulse===true?(airborne?(held?'held • awaiting headroom':'charged • hold E'):'charged • jump first'):held?'release E':airborne?'charged • tap E':'charged • jump first';
  let glide=state.tekkshotAction==='glide-brake'&&airborne?'airbrake • release S to steer':state.tekkshotAction==='glide'&&airborne?'gliding':state.tekkshotAction==='wallslide'&&airborne?'wallslide':!airborne?'airborne only':state.velocity[1]>=0?(glideHeld?'armed • descending only':'descending only'):glideHeld?'held':'hold Q';
  return Object.freeze({rocket,glide,remaining,held,glideHeld});
 }
 return Object.freeze({observe,release,feedback});
}
