// Optional, user-requested fullscreen controls; never acquires outside fullscreen.
export const GAME_KEYS=Object.freeze(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ControlLeft','ControlRight','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyC','KeyX','KeyR','KeyE','KeyQ','KeyV']);
export function createFullscreenControls(doc,keyboard){
  const root=doc.documentElement;
  let generation=0,owned=false,pending=false;
  const release=()=>{
    generation++;
    const exit=owned||pending;
    if(exit)keyboard?.unlock?.();
    owned=false;
    if(exit&&doc.fullscreenElement===root)doc.exitFullscreen().catch(()=>{});
  };
  async function enter(){
    if(pending||doc.fullscreenElement||!doc.fullscreenEnabled||typeof root.requestFullscreen!=='function')return 'unavailable';
    pending=true;const token=++generation;
    let optionSeen=false;
    try{
      // Chromium supports a narrow list; option-based browsers cannot narrow it.
      // The latter is only requested after the user's explicit fullscreen opt-in.
      const options=keyboard?.lock?{}:{get keyboardLock(){optionSeen=true;return 'browser';}};
      await root.requestFullscreen(options);
      if(token!==generation){if(doc.fullscreenElement===root)await doc.exitFullscreen();return 'cancelled';}
      owned=doc.fullscreenElement===root;
      if(!owned)return 'unavailable';
      if(keyboard?.lock){
        try{await keyboard.lock([...GAME_KEYS]);}catch{return token===generation?'denied':'cancelled';}
        if(token!==generation||doc.fullscreenElement!==root){keyboard.unlock?.();return 'cancelled';}
        return 'locked';
      }
      return optionSeen?'browser-requested':'unsupported';
    }catch{return token===generation?'unavailable':'cancelled';}
    finally{pending=false;}
  }
  return {enter,release,isPending:()=>pending,isOwned:()=>owned};
}
