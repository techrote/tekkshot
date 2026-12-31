// Optional district exploration, independent of timing and movement scores.
// Coordinates are floor centres in the authored Sump Junction neighborhood.
// A visit requires a fresh real grounded tick at the correct level; merely
// crossing above or below a landmark does not count. No simulation writes.
export const PASSPORT_STORAGE='tekkshot-district-passport-v1';
export const PASSPORT_LANDMARKS=Object.freeze([
 ['cargo','Cargo Deck',[-335,60,390],44,'Raised cargo platform, west of the central street'],
 ['exchange','Foundry Exchange',[515,0,430],46,'Main exchange floor, east of the central street'],
 ['kiln','Kiln Court',[0,0,1197],35,'Rear passage around the southern kiln'],
 ['relay','Relay Walk',[855,70,-570],35,'Raised relay seam, northeast'],
 ['transfer','Cinder Transfer',[1080,44,520],34,'Raised gallery split, eastern edge']
].map(([id,name,floor,radius,hint])=>Object.freeze({id,name,floor:Object.freeze(floor),radius,hint})));
const idOK=id=>PASSPORT_LANDMARKS.some(m=>m.id===id);
const keyOK=k=>typeof k==='string'&&/^[a-f0-9]{16}$/.test(k);
const idsOK=a=>Array.isArray(a)&&a.length<=PASSPORT_LANDMARKS.length&&a.every(idOK)&&new Set(a).size===a.length;
const ordered=a=>PASSPORT_LANDMARKS.map(m=>m.id).filter(id=>a.includes(id));
export function readPassport(storage,sceneHash){
 if(!keyOK(sceneHash))return [];
 try{
  const raw=storage.getItem(PASSPORT_STORAGE);
  if(raw===null||raw.length>8192)return [];
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length>16||rows.some(r=>!keyOK(r.sceneHash)||!idsOK(r.visited))||new Set(rows.map(r=>r.sceneHash)).size!==rows.length)return [];
  return [...(rows.find(r=>r.sceneHash===sceneHash)?.visited||[])];
 }catch{return [];}
}
export function savePassport(storage,sceneHash,visited){
 if(!keyOK(sceneHash)||!idsOK(visited))return false;
 try{
  let rows=[];
  const raw=storage.getItem(PASSPORT_STORAGE);
  if(raw!==null&&raw.length<=8192){
   const parsed=JSON.parse(raw);
   if(Array.isArray(parsed)&&parsed.length<=16&&parsed.every(r=>keyOK(r.sceneHash)&&idsOK(r.visited))&&new Set(parsed.map(r=>r.sceneHash)).size===parsed.length)rows=parsed;
  }
  const prior=rows.find(r=>r.sceneHash===sceneHash)?.visited||[];
  rows=rows.filter(r=>r.sceneHash!==sceneHash);
  rows.push({sceneHash,visited:ordered([...prior,...visited])});
  storage.setItem(PASSPORT_STORAGE,JSON.stringify(rows.slice(-16)));return true;
 }catch{return false;}
}
export function createPassport(visited=[]){
 if(!idsOK(visited))throw Error('Invalid district passport');
 const found=new Set(visited);let last=0,falls=0,teleports=0,recent=null;
 const result=()=>Object.freeze({visited:Object.freeze(ordered([...found])),recent,complete:found.size===PASSPORT_LANDMARKS.length});
 return Object.freeze({get result(){return result();},observe(s){
  if(s.tick===last)return result();
  const consecutive=s.tick===last+1,continuous=s.falls===falls&&s.teleports===teleports;
  last=s.tick;falls=s.falls;teleports=s.teleports;
  if(!consecutive||!continuous||s.invalid||s.metrics?.budgetHits||s.contact!=='GROUND'||!Array.isArray(s.position)||s.position.length!==3||!s.position.every(Number.isFinite)||!Number.isFinite(s.tekkshotHalfHeight))return result();
  const [x,y,z]=s.position;
  const mark=PASSPORT_LANDMARKS.find(m=>!found.has(m.id)&&Math.hypot(x-m.floor[0],z-m.floor[2])<=m.radius&&Math.abs(y-s.tekkshotHalfHeight-m.floor[1])<=4);
  if(mark){found.add(mark.id);recent=mark.id;}
  return result();
 }});
}
