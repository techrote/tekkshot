// Presentation only. The arrow represents actual horizontal movement relative
// to view (up = forward), not a proposed steering command or camera change.
export function momentumGuide(state){
 const [vx,,vz]=state.velocity,yaw=state.yaw;
 const speed=Math.hypot(vx,vz);
 if(!Number.isFinite(speed)||!Number.isFinite(yaw)||speed<5)return {active:false,angle:0,forward:0,lateral:0,label:'Momentum • stationary'};
 const forward=-vx*Math.sin(yaw)-vz*Math.cos(yaw),lateral=vx*Math.cos(yaw)-vz*Math.sin(yaw);
 const angle=Math.atan2(lateral,forward)*180/Math.PI,absolute=Math.abs(angle);
 const bearing=absolute<5?'ahead':absolute>=175?'behind':Math.round(absolute)+'° '+(angle<0?'left':'right');
 return {active:true,angle,forward,lateral,label:'Momentum • '+bearing+(forward>250?' • +'+Math.round(forward-250)+' forward overspeed':'')};
}
export function jetRampLabel(flight){
 const label=(left,ramp)=>left<=1e-8?'empty':ramp>=.999?'full thrust':ramp>0?'ramp '+Math.round(ramp*100)+'%':'ready';
 return 'Thrust: Shift '+label(flight.forwardLeft,flight.forwardRamp)+' | Space '+label(flight.verticalLeft,flight.verticalRamp);
}
