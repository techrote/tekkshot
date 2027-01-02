// Optional route-free local exhibition: sequential cards from distinct real combo banks.
import {FLIGHT_STYLE_RULES} from './tekkshot-combo.mjs';
export const EXHIBITION_STORAGE='tekkshot-exhibition-v1';
export const EXHIBITION_FLIGHT_STYLE_STORAGE='tekkshot-exhibition-flight-style-v2';
const modern=i=>!!i?.profile?.flightSuite;
const storageKey=flight=>flight?EXHIBITION_FLIGHT_STYLE_STORAGE:EXHIBITION_STORAGE;
export const EXHIBITION_CARDS=Object.freeze([
 Object.freeze({name:'Clean landing',description:'Bank a clean two-technique chain (96+ u).',accept:r=>r.styles.length>=2&&r.distance>=96}),
 Object.freeze({name:'Mix it up',description:'Bank another chain with three or more techniques.',accept:r=>r.styles.length>=3&&r.distance>=96}),
 Object.freeze({name:'Carry the line',description:'Bank another chain over 220 u with two or more techniques.',accept:r=>r.styles.length>=2&&r.distance>=220}),
]);
const validIdentity=i=>/^tekkshot1-[a-f0-9]{16}$/.test(i?.key||'')&&(i.hz===66||i.hz===100);
const validRecord=(r,flight)=>validIdentity(r)&&Number.isSafeInteger(r.ticks)&&r.ticks>0&&Number.isSafeInteger(r.points)&&r.points>0&&r.points<=3*(flight?1500:1200);
export function createExhibition(identity){
 if(!validIdentity(identity))throw Error('Exhibition requires live Tekkshot identity');
 let stage=0,lastTick=0,lastBank=0,ticks=0,points=0,status='running',earned=[];
 const result=()=>Object.freeze({status,stage,ticks,points,earned:Object.freeze([...earned]),next:EXHIBITION_CARDS[stage]?.description||null});
 return Object.freeze({
  get result(){return result();},
  observe(state,combo){
   if(status!=='running'||state.tick===lastTick)return result();
   if(state.tick!==lastTick+1){status='interrupted';return result();}
   lastTick=state.tick;ticks=lastTick;
   if(modern(identity)&&combo.rules!==FLIGHT_STYLE_RULES){status='interrupted';return result();}
   // A fall or teleport cancels the current combo in the existing tracker;
   // cards already earned remain banked. Gaps cannot advance this exhibition.
   if(combo.banked===lastBank)return result();
   const receipt=combo.lastReceipt;
   if(combo.banked!==lastBank+1||!receipt||receipt.tick!==lastTick){status='interrupted';return result();}
   lastBank=combo.banked;
   if(state.invalid||state.metrics?.budgetHits||state.contact!=='GROUND')return result();
   if(EXHIBITION_CARDS[stage].accept(receipt)){
    earned.push(Object.freeze({name:EXHIBITION_CARDS[stage].name,tick:lastTick,points:receipt.points,distance:receipt.distance,styles:receipt.styles}));
    points+=receipt.points;
    if(++stage===EXHIBITION_CARDS.length)status='complete';
   }
   return result();
  }
 });
}
export function readExhibitionRecords(storage,flight=false){
 try{
  const raw=storage.getItem(storageKey(flight));
  if(raw===null||raw.length>8192)return [];
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length>32||rows.some(r=>!validRecord(r,flight))||new Set(rows.map(r=>r.key+'/'+r.hz)).size!==rows.length)return [];
  return rows.map(({key,hz,ticks,points})=>({key,hz,ticks,points}));
 }catch{return [];}
}
export function exhibitionBest(storage,identity){
 if(!validIdentity(identity))return null;
 return readExhibitionRecords(storage,modern(identity)).find(r=>r.key===identity.key&&r.hz===identity.hz)||null;
}
export function recordExhibition(storage,identity,result){
 if(!validIdentity(identity)||result?.status!=='complete'||result.stage!==EXHIBITION_CARDS.length)return 'invalid';
 const row={key:identity.key,hz:identity.hz,ticks:result.ticks,points:result.points};
 const flight=modern(identity);
 if(!validRecord(row,flight))return 'invalid';
 const records=readExhibitionRecords(storage,flight),prior=records.find(r=>r.key===row.key&&r.hz===row.hz);
 if(prior&&(prior.points>row.points||(prior.points===row.points&&prior.ticks<=row.ticks)))return 'retained';
 const next=records.filter(r=>r.key!==row.key||r.hz!==row.hz);next.push(row);
 try{storage.setItem(storageKey(flight),JSON.stringify(next.slice(-32)));return 'saved';}catch{return 'unavailable';}
}
