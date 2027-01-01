/** Counterflow Span: a low split service-deck along the eastern retaining wall.
 * The broken elevated crossing is optional: grade below and a full-width
 * west maintenance apron provide a continuous, ordinary recovery route. */
export const COUNTERFLOW_SPAN_CHUNK=Object.freeze({version:1,id:'counterflow-span',
 origin:Object.freeze([1020,0,-900]),span:Object.freeze([220,525]),
 deck:Object.freeze([90,200,60]),gap:Object.freeze([220,340])});
const palette={iron:0x566565,dark:0x303b3b,oxide:0x9b684c,amber:0xc1a35b,
 chalk:0xe5d6b3,teal:0x669087};
export function buildCounterflowSpan(s=COUNTERFLOW_SPAN_CHUNK){
 if(!s||s.id!==COUNTERFLOW_SPAN_CHUNK.id||s.version!==1||s.origin?.length!==3||
    !s.origin.every(Number.isFinite)||s.span?.length!==2||s.span[0]!==220||s.span[1]!==525||
    s.deck?.length!==3||s.deck[0]!==90||s.deck[1]!==200||s.deck[2]!==60||
    s.gap?.length!==2||s.gap[0]!==220||s.gap[1]!==340)throw Error('Invalid Counterflow Span envelope');
 const [ox,oy,oz]=s.origin,[x0,x1,H]=s.deck,[g0,g1]=s.gap,objects=[],seen=new Set();
 const id=n=>{const k=s.id+'-'+n;if(seen.has(k))throw Error('Duplicate span part');seen.add(k);return k;};
 const p=(x,y,z)=>[ox+x,oy+y,oz+z];
 const box=(n,kind,a,b,y0,y1,z0,z1,color,extra={})=>{
  if(!(b>a&&y1>y0&&z1>z0))throw Error('Degenerate Counterflow Span part');
  objects.push({id:id(n),kind,pos:p((a+b)/2,(y0+y1)/2,(z0+z1)/2),size:[b-a,y1-y0,z1-z0],color,...extra});
 };
 const detail=(n,...a)=>box(n,'facade-detail',...a,{decorative:true});
 const platform=(n,a,b,y0,y1,z0,z1,color)=>box(n,'platform',a,b,y0,y1,z0,z1,color,{surface:'grip'});
 const ramp=(n,z0,z1,a,b)=>{
  const v=[p(x0,a,z0),p(x1,a,z0),p(x1,b,z1),p(x0,b,z1)];
  objects.push({id:id(n),kind:'ramp',shape:'bank',surface:'grip',color:palette.iron,triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 };
 // Ground grade is the existing district slab; ramps actually meet it.
 // Two clean deck ends sit 120 units apart, with an unobstructed floor below.
 ramp('north-incline',0,110,0,H);
 platform('north-deck',x0,x1,0,H,110,g0,palette.iron);
 platform('south-deck',x0,x1,0,H,g1,420,palette.iron);
 ramp('south-incline',420,525,H,0);
 // Rib faces, insulator ends and paired amber paint on the deck edges
 // are flush visual markings, deliberately never collision proxies.
 for(const [side,a,b] of [['north',110,g0],['south',g1,420]]){
  detail(side+'-edge-west',x0-1,x0+1,6,H-2,a,b,palette.dark);
  detail(side+'-edge-east',x1-1,x1+1,6,H-2,a,b,palette.dark);
  for(let z=a+12,i=0;z+5<b-5;z+=24,i++){
   detail(side+'-rib-'+i,x0-.8,x0+.8,9,H-5,z,z+4,palette.oxide);
   detail(side+'-crossplate-'+i,x0+6,x1-6,H+.1,H+.45,z,z+2,palette.dark);
  }
  const end=side==='north'?b:a;
  detail(side+'-lip',x0+3,x1-3,H+.12,H+.55,side==='north'?end-5:end,side==='north'?end:end+5,palette.amber);
  for(let i=0;i<4;i++){
   const x=x0+12+i*25;
   detail(side+'-socket-'+i,x,x+10,H-12,H-5,end-.65,end+.65,palette.teal);
  }
 }
 // A recognizable maintenance grade lane leads past (not onto) the span.
 for(let z=8,i=0;z<515;z+=36,i++){
  detail('apron-tracer-'+i,24,29,.12,.4,z,z+15,palette.chalk);
  detail('apron-divider-'+i,68,70,.12,.4,z,z+20,palette.teal);
 }
 // Two repair islands make the gap readable. These low cabinets hug the
 // retaining wall side so the central fall-through and west exit remain open.
 for(const [i,z] of [[0,245],[1,304]]){
  box('repair-cabinet-'+i,'wall',202,220,0,32,z,z+22,palette.oxide);
  detail('repair-cabinet-lid-'+i,202,220,32,33,z,z+22,palette.dark);
  detail('repair-indicator-'+i,201.3,202,20,24,z+5,z+17,palette.chalk);
 }
 for(let x=35,i=0;x<190;x+=22,i++)
  detail('recovery-hatch-'+i,x,x+12,.16,.5,278,284,palette.amber);
 const xz=(x,z)=>[ox+x,oz+z];
 return {objects,landmarks:{
  southMouth:xz(145,550),southDeck:xz(145,390),southLip:xz(145,g1+24),
  gap:xz(145,280),northLip:xz(145,g0-24),northDeck:xz(145,145),
  northMouth:xz(145,-20),gradeSouth:xz(42,550),gradeGap:xz(42,280),gradeNorth:xz(42,-20)
 }};
}
