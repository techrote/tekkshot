/** First editable movement witness: a flat ground-drive yard, not a city district. */
import {buildSwitchyardPlayground} from './tekkshot-yard-playground.mjs';

// Historical scene identity remains available to old replay verification.
export const legacyYard=Object.freeze({
  name:'Switchyard // movement calibration',mode:'lab',spawn:[0,16.01,300],yaw:0,launch:0,killY:-150,
  objects:[
    {id:'yard-floor',kind:'floor',pos:[0,-16,0],size:[5200,32,7600],color:0x778ca0},
    {id:'north-wall',kind:'wall',pos:[0,130,-3800],size:[5200,260,32],color:0x656b77},
    {id:'south-wall',kind:'wall',pos:[0,130,3800],size:[5200,260,32],color:0x656b77},
    {id:'east-wall',kind:'wall',pos:[2600,130,0],size:[32,260,7600],color:0x656b77},
    {id:'west-wall',kind:'wall',pos:[-2600,130,0],size:[32,260,7600],color:0x656b77},
    {id:'low-hop',kind:'platform',pos:[0,14,-1000],size:[400,28,130],color:0xbca46c},
    {id:'left-pillar',kind:'wall',pos:[-450,120,-1000],size:[64,240,64],color:0x9c7a58},
    {id:'right-pillar',kind:'wall',pos:[450,120,-1000],size:[64,240,64],color:0x9c7a58},
    {id:'left-low-hop',kind:'platform',pos:[-900,16,-1800],size:[300,32,120],color:0x9c966e},
    {id:'right-deck',kind:'platform',pos:[900,24,-2400],size:[340,48,200],color:0x979da4},
    {id:'slide-gate-left',kind:'wall',pos:[-900,80,-350],size:[28,160,420],color:0x758f95},
    {id:'slide-gate-right',kind:'wall',pos:[-620,80,-350],size:[28,160,420],color:0x758f95},
    // A 24-unit low canopy with a real 4-unit raised threshold, approached
    // from spawn by moving left. Standing hull height is 32; crouched is 16.
    {id:'crawl-canopy',kind:'ceiling',pos:[-235,34,300],size:[180,20,160],color:0xbca46c},
    {id:'crawl-threshold',kind:'platform',pos:[-235,2,300],size:[16,4,160],color:0x9c966e},
    {id:'coyote-deck',kind:'platform',pos:[900,24,-650],size:[300,48,260],color:0xbca46c},
    // A ground-accessible raised inspection deck feeds a real wall departure.
    // Separate from the main sprint lane; no trigger, teleport, or invisible aid.
    {id:'wall-approach',kind:'ramp',shape:'bank',surface:'grip',color:0x88989c,triangles:[
      [[840,-16,180],[1134,-16,180],[1134,140,-140]],
      [[840,-16,180],[1134,140,-140],[840,140,-140]]
    ]},
    {id:'wall-approach-lip',kind:'ramp',shape:'bank',surface:'grip',color:0x88989c,triangles:[
      [[840,140,-140],[1134,140,-140],[1134,140,-182]],
      [[840,140,-140],[1134,140,-182],[840,140,-182]]
    ]},
    {id:'wall-departure-deck',kind:'platform',pos:[987,70,-300],size:[294,140,238],surface:'grip',color:0x8a8f86},
    {id:'wall-practice',kind:'wall',pos:[1150,160,-715],size:[30,320,1090],color:0x978d79}
  ]
});

const playground=buildSwitchyardPlayground();
export const yard=Object.freeze({...legacyYard,objects:[...legacyYard.objects,...playground.objects],launchPads:playground.launchPads});
