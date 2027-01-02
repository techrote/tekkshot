/** Industrial enamel sign kit, authored on real existing structural faces.
 * Local u is screen-right when facing the sign; every box is a thin
 * decorative surface, not a phantom collider or a route controller. */
const glyph={
 A:['01110','10001','10001','11111','10001','10001','10001'],
 C:['01111','10000','10000','10000','10000','10000','01111'],
 E:['11111','10000','10000','11110','10000','10000','11111'],
 G:['01110','10001','10000','10111','10001','10001','01110'],
 H:['10001','10001','10001','11111','10001','10001','10001'],
 I:['11111','00100','00100','00100','00100','00100','11111'],
 K:['10001','10010','10100','11000','10100','10010','10001'],
 L:['10000','10000','10000','10000','10000','10000','11111'],
 M:['10001','11011','10101','10101','10001','10001','10001'],
 N:['10001','11001','11001','10101','10011','10011','10001'],
 O:['01110','10001','10001','10001','10001','10001','01110'],
 P:['11110','10001','10001','11110','10000','10000','10000'],
 R:['11110','10001','10001','11110','10100','10010','10001'],
 S:['01111','10000','10000','01110','00001','00001','11110'],
 T:['11111','00100','00100','00100','00100','00100','00100'],
 U:['10001','10001','10001','10001','10001','10001','01110'],
 W:['10001','10001','10001','10101','10101','11011','10001'],
 X:['10001','10001','01010','00100','01010','10001','10001']
};
const spec=(id,support,face,u,y,cell,text,background,accent)=>Object.freeze({id,support,face,u,y,cell,text,background,accent});
export const SIGNAGE_KIT=Object.freeze([
 spec('sump','west-retaining','east',-720,162,6,'SUMP',0x263b3a,0xbba159),
 spec('freight','freight-sheds-south','south',-620,85,5,'CARGO',0x40352c,0xc3a05c),
 spec('market','market-exchange-west-lintel','west',430,127,3.8,'EXCH',0x274a47,0x8cb3a1),
 spec('kiln','kiln-court-shaft','north',0,88,2.8,'KILN',0x452e26,0xd6a16c),
 spec('exciter','exciter-hall-north-east','north',-725,100,2.35,'COIL',0x283e42,0x9ab9b4),
 spec('settlers','ash-settlers-vat-0','east',-256.5,30,3.5,'WASH',0x334644,0x9ab9a6)
]);
const facing={south:{axis:2,n:1,uAxis:0,sign:1},north:{axis:2,n:-1,uAxis:0,sign:-1},east:{axis:0,n:1,uAxis:2,sign:-1},west:{axis:0,n:-1,uAxis:2,sign:1}};
export function buildCitySignage(structures,records=SIGNAGE_KIT){
 const map=new Map(structures.map(o=>[o.id,o])),ids=new Set(),objects=[];
 for(const s of records){
  const host=map.get(s.support),f=facing[s.face],v=s.cell;
  if(!host||host.decorative||!host.pos||!host.size||!f||ids.has(s.id)||!Number.isFinite(v)||v<=0||
    !Number.isFinite(s.u)||!Number.isFinite(s.y)||!s.text||![...s.text].every(c=>glyph[c]))throw Error('Invalid wall-hosted sign '+s.id);
  ids.add(s.id);
  const w=(6*s.text.length-1)*v,h=7*v,pad=v*1.25;
  // u is measured in the face's screen-right world projection.
  const uCenter=host.pos[f.uAxis]*f.sign,maxU=host.size[f.uAxis]/2;
  if(Math.abs(s.u-uCenter)+w/2+pad>maxU||Math.abs(s.y-host.pos[1])+h/2+pad>host.size[1]/2)
   throw Error('Sign exceeds solid support '+s.id);
  const face=host.pos[f.axis]+f.n*host.size[f.axis]/2;
  const box=(suffix,u0,u1,y0,y1,d0,d1,color)=>{
   const pos=[0,(y0+y1)/2,0],size=[0,y1-y0,0];
   pos[f.axis]=face+f.n*(d0+d1)/2;size[f.axis]=d1-d0;
   pos[f.uAxis]=f.sign*(u0+u1)/2;size[f.uAxis]=u1-u0;
   objects.push({id:'enamel-sign-'+s.id+'-'+suffix,kind:'facade-detail',pos,size,color,decorative:true});
  };
  const x=s.u-w/2,y=s.y+h/2;
  // Enamel backing, accent stripe and unlit painted glyphs; no renderer changes.
  box('plate',x-pad,x+w+pad,y-h-pad,y+pad,.05,4,s.background);
  box('band',x-pad,x+w+pad,y-h-pad,y-h-pad*.52,4.02,4.2,s.accent);
  for(const [i,c] of [...s.text].entries())for(const [j,line] of glyph[c].entries()){
   for(const m of line.matchAll(/1+/g)){
    const a=x+(i*6+m.index)*v;
    box('ink-'+i+'-'+j+'-'+m.index,a,a+m[0].length*v,y-(j+1)*v,y-j*v,4.22,4.45,0xeee0be);
   }
  }
 }
 return objects;
}
