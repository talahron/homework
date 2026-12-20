import {SphereGeometry} from './three.js';
import {solid,box,cone,diamond,flat,glow,group,oval,pi,relief,ring,shadow,tube} from './shape.js';

export const left=-7.62, width=6.93, back=-2.17, front=1.1, step=3.015, ground=.18;
export const inHome=(x,z)=>x>=left && x<=left+width && z>=back && z<=front;
const pages=['#cc8b9d','#d5b47e','#7f9ab7','#a998bc','#8eac9b'];
function room(g,space) {
  const w=width,h=step,d=front-back;
  box(g,space?'#b8c2df':'#d9c7b3',w/2,h/2,0,w,h,.16,.09);
  box(g,space?'#7b8db7':'#9d94a1',0,h/2,d/2,.16,h,d);
  box(g,space?'#8e9ac5':'#b59980',w/2,-.096,d/2,w+.34,.19,d+.138,.079);
  for(let i=0;i<5;i++)box(g,'#e1d5c8',i*w/5,.001,d/2,.023,.01,d,.004);
  for(const [y,c] of [[h-.088,space?'#8b9bc1':'#bba594'],[.108,space?'#7786ab':'#aa947e']]){
    box(g,c,w/2,y,.101,w,.162,.09);
    box(g,c,.084,y,d/2,.09,.162,d);
  }
}
function feet(g,w,d,h=.215,c='#79665f') {
  for(const x of [-w,w])for(const z of [-d,d])box(g,c,x,h/2,z,.131,h,.135,.024);
}
function seat(g,space,big) {
  const c=big?(space?'#a5a9d0':'#93b5a6'):(space?'#ba9bc8':'#c69882');
  const w=big?2.295:1.12;
  feet(g,w*.387,.357,.297);
  box(g,big?'#687087':c,0,.296,0,w-.09,.288,1.076,.129);
  box(g,c,0,.804,-.37,w-.141,.859,.395,.172).rotation.x=-.094;
  for(const d of [-1,1]){
    box(g,c,d*(w/2-.117),.537,0,.289,.728,1.105,.134);
    if(big){
      box(g,c,d*.448,.524,.167,.871,.313,.85,.132);
      const pillow=box(g,d===-1?'#e3b9a9':'#e8d7a7',d*.574,.898,-.048,.536,.473,.248,.114);
      pillow.rotation.set(-.23,0,d*-.184);
    }
  }
  if(!big)box(g,c,0,.52,.157,.812,.31,.854,.139);
}
function bed(g,space){
  feet(g,1,.378,.235,'#645e80');
  box(g,space?'#778fb4':'#8e766f',0,.334,0,2.34,.386,1.2,.112);
  box(g,space?'#879bc0':'#a08475',-1.076,.592,0,.286,1.031,1.25,.125);
  box(g,'#f1e7e3',.101,.574,0,2.132,.286,1.19,.116);
  box(g,'#fff8f0',-.572,.761,0,.57,.248,.861,.114);
  box(g,space?'#a9b2db':'#bda6ca',.581,.612,0,1.189,.324,1.254,.114);
  for(const x of [.22,.681])box(g,'#eae1ea',x,.607,0,.05,.359,1.272,.023);
}
function table(g,space) {
  feet(g,.419,.207,.478,'#856c62');
  cone(g,space?'#a3b6d3':'#c3a68a',0,.518,0,.723,.704,.145,32).scale.z=.693;
  oval(g,'#f0d9c6',0,.592,0,.531,.012,.334);
  for(const i of [0,1])box(g,i?'#bc8fa9':'#e6d4b6',i*.068,.64+i*.084,0,i?.335:.482,.085,.267,.021).rotation.y=i*.31;
}
function art(g,space,window) {
  if(window){
    const r=space?.175:.044;
    box(g,'#65738c',0,0,0,.845,1.096,.112,r);
    box(g,space?'#5b6899':'#7893ad',0,0,.057,.772,1.014,.079,r);
    oval(g,flat(space?'#e8bed7':'#f8dcaa'),.077,.252,.106,.132,.132,.019);
    box(g,'#7c829d',0,-.54,.072,1.047,.091,.29);
  }else{
    box(g,'#a69898',0,0,0,.916,.69,.101);
    box(g,'#f9e8d5',0,0,.056,.831,.603,.073);
    oval(g,'#edc783',.162,.127,.104,.106,.106,.013);
  }
  const y=window?-.436:-.204;
  relief(g,window?(space?'#9ba4d0':'#b0bfbd'):(space?'#9c9cc7':'#87a9a1'),0,y,.127,
    [[-.343,0],[-.343,.062],[-.101,window?.437:.287],[.112,.101],[.214,.182],[.343,.047],[.343,0]],.023,.006);
  if(window){
    box(g,'#d8e3ed',0,0,.155,.041,.998,.045,.014);
    box(g,'#d8e3ed',0,0,.151,.76,.042,.045,.013);
  }
}
function roof(g,space,has,h) {
  const w=width,d=front-back;
  if(space) {
    solid(g,new SphereGeometry(1,36,14,0,pi*2,0,pi/2),'#879abc',w/2,h+.035,d*.427,w*.577,1.275,d*.563);
    box(g,'#879abc',w/2,h+.009,d*.499,w*1.08,.167,d*1.002,.08);
    const arc=[];
    for(let i=0;i<=24;i++){
      const a=i*pi/24;
      arc.push([w/2+w*.557*Math.cos(a),h+1.137*Math.sin(a),d*.5+.933]);
    }
    tube(g,'#ccd9ef',.061,arc,32);
    box(g,'#687ea7',w/2,-.087,d+.09,w+.563,.24,.22,.102);
    for(const x of (has('beacon')?[2.588,5.749]:[2.588]))box(g,flat('#a7ede8'),x,-.071,d+.21,x<4?1.42:1.11,.105,.037);
    if(has('beacon')){
      cone(g,'#b7d3ec',w/2,h+1.398,d/2,.046,.068,.56);
      oval(g,flat('#f6da97'),w/2,h+1.736,d/2,.135,.135,.135);
      glow(g,'#ffd28c',w/2,h+1.744,d/2,.963,.79);
    }
  } else {
    for(const x of [0,w])box(g,'#8191a5',x,h/2,d,.244,h+.228,.229,.063);
    for(const x of [.36,w/2,w-.36]){
      const mid=x===w/2, rise=mid?1.473:1.014;
      const y=h+rise;
      const span=mid?1.905:1.589;
      const roof=group(g,x,h,d/2);
      const peak=cone(roof,'#53678c',0,rise/2,0,.015,1.414,rise,4);
      peak.rotation.y=pi/4;
      roof.scale.set(span,1,d/2+.081);
      box(g,'#3e5378',x,h,d/2,span*2,.126,d+.215,.046);
      tube(g,'#798bb2',.043,[[x-span,h,d+.102],[x,y,d/2+.012],[x+span,h,d+.102]],2);
      if(has('flags')&&x>.37){
        cone(g,'#f4d89f',x,y+.19,d/2,.027,.027,.491);
        relief(g,'#b38bc3',x,y+.414,d/2,[[0,0],[.569,-.11],[0,-.284]],.034,.012);
      }
    }
  }
}

export function buildHome({world,space,has,spots,animations}) {
  if(!has('room'))return null;
  const upper=has('upper');
  const floors=[group(world,left,ground,back,true)];
  shadow(world,left+width/2,-.214,4.619,2.348,.04);
  if(upper) floors.push(group(world,left,ground+step,back,true));
  floors.forEach(f=>room(f,space));
  const cap=group(world,left,ground,back,true);
  roof(cap,space,has,step*floors.length);
  const bedroom=upper?1:0;
  function item(id,slot,z,floor=0,label='',kind=id,height=0,radius=.69){
    const x=width*slot/210;
    const g=group(floors[floor],x,0,z);
    const spot={id,kind,label,x:x+left,z:z+back,floor,y:ground+floor*step,height,radius};
    if(label)spots.push(spot);
    if(height)shadow(g,.11,.102,radius*1.61,.949,.016);
    return {g,spot};
  }
  const rug=item('rug',108,2.333,0,'לנוח','sit',.039,.87).g;
  oval(rug,space?'#c3b4da':'#d9c79c',0,.028,0,1.275,.026,.792,28);
  for(const r of [1.205,.916])ring(rug,'#efe2d0',0,.057,0,r,.024,.61,true);
  diamond(rug,'#eaebd8',0,.054,0,.313,.015,.188);
  if(has('bed'))bed(item('bed',upper?55:43,1.091,bedroom,'לישון','sleep',.802,.987).g,space);
  if(has('sofa'))seat(item('sofa',upper?52:153,1.049,0,'לשבת','sit',.683,.978).g,space,true);
  if(has('chair'))seat(item('chair',upper?173:63,upper?1.087:2.349,0,'לשבת','sit',.687,.655).g,space,false);
  if(has('table'))table(item('table',upper?117:116,2.325,0,'לקרוא','read',.6,.61).g,space);
  for(const [id,x,z,floor] of [['lamp',upper?115:92,1.176,bedroom],['lampLow',15,2.452,0]]){
    if(!has(id))continue;
    const {g,spot}=item(id,x,z,floor,'לכבות','lamp',.75,.368);
    oval(g,'#827587',0,.073,0,.211,.061,.211);
    cone(g,'#927f83',0,.422,0,.029,.034,.714,10);
    cone(g,'#f3d799',0,.856,0,.183,.298,.334,24);
    cone(g,'#eac689',0,.698,0,.309,.309,.037,24);
    const light=glow(g,'#ffe58f',0,.866,.173,1.59,.81);
    animations.push(()=>{light.visible=!spot.open;spot.label=spot.open?'להדליק':'לכבות';});
  }
  if(has('dresser')){
    const {g,spot}=item('dresser',151,.981,1,'לפתוח','drawer',.81,.552);
    feet(g,.398,.221,.159,'#756d75');
    box(g,space?'#8495bc':'#b99980',0,.611,0,1.087,1.013,.67);
    box(g,space?'#95a9ce':'#c9aa85',0,1.091,0,1.17,.15,.751);
    for(let i=0;i<3;i++){
      const drawer=group(g,0,.304+i*.29,.313,true);
      box(drawer,space?'#adb9d7':'#e1c2a5',0,0,0,.903,.244,.149);
      oval(drawer,'#6f7088',0,0,.081,.052,.052,.057);
      if(i===2)animations.push(()=>{
        drawer.position.z+=((spot.open?.647:.313)-drawer.position.z)*.17;
        spot.label=spot.open?'לסגור':'לפתוח';
      });
    }
  }
  if(has('shelf')){
    const {g}=item('shelf',188,.863,1,'לקרוא','read',.875,.47);
    box(g,space?'#788bb4':'#aa8f83',0,.743,0,.879,1.48,.49);
    for(let j=0;j<3;j++){
      box(g,'#c8d1dc',0,.286+.45*j,.238,.74,.366,.055,.014);
      for(let i=0;i<5;i++){
        const h=.278-.021*(i%3);
        box(g,pages[i],(i-2)*.136,.116+j*.45+h/2,.333,.11,h,.142,.013);
      }
    }
  }
  for(const [id,x,floor,isWindow] of [['windowLow',155,0,true],['windowHigh',153,1,true],
    ['pictureLow',46,0,false],['pictureHigh',65,1,false]]){
    if(!has(id))continue;
    const {g}=item(id,x,.136,floor,isWindow?'להביט':'','look',0,.499);
    g.position.y=isWindow?1.587:1.697;
    g.scale.setScalar(floor?.96:1);
    art(g,space,isWindow);
  }
  if(has('path')){
    const path=tube(world,'#dfd5c9',.197,[[-7.022,0,1.356],[-4.271,0,1.289],[-.287,0,1.878],[2.13,0,1.984],[4.21,0,1.05]],36,10);
    path.scale.y=.118;
    path.position.y=.024;
  }
  return {floors,cap};
}
