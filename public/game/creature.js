import {LatheGeometry,Vector2} from './three.js';
import {inventory} from './catalog.js';
import {group,oval,flat,tube,ring,solid,diamond,relief,spark,glow,shadow,sweep,batch,pi,tau} from './shape.js';

const sides=[-1,1], gold='#f6d692', cream='#f9e8f3', ink='#453856';
function egg(g,cat,has) {
  const profile=[];
  for(let i=0;i<=26;i++){
    const a=pi*i/26;
    profile.push(new Vector2(.61*Math.sin(a)*(1+.16*Math.cos(a)),.75-.75*Math.cos(a)));
  }
  solid(g,new LatheGeometry(profile,40),cat?'#c4b9e3':'#d4b6d8',0,0,0);
  const skin=(a,y,offset=0)=>{
    const t=(.75-y)/.75,r=.61*Math.sqrt(1-t*t)*(1+.16*t)+offset;
    return [Math.sin(a)*r,y,Math.cos(a)*r];
  };
  const ribbon=new LatheGeometry(Array.from({length:5},(_,i)=>new Vector2(.61,i/4)),72);
  for(let k=0;k<=72;k++)for(let i=0;i<5;i++){
    const a=tau*k/72;
    ribbon.attributes.position.setXYZ(k*5+i,...skin(a,.414+i*.043-.066*Math.cos(5*a),.009));
  }
  ribbon.computeVertexNormals();
  solid(g,ribbon,cat?'#b2dbe0':'#94bcb4',0,0,0);
  oval(g,'#eee5f5',...skin(-.52,1.19),.1,.207,.025).rotation.set(-.5,-.51,-.33);
  diamond(g,'#f0d4a2',...skin(0,.78,.017),.095,.135,.046);
  for(const d of sides)oval(g,cream,...skin(.64*d,.23),.046,.047,.036);
  if(has('crack')){
    const points=[];
    for(let i=0;i<31;i++){
      const y=.94+.15*Math.abs((i%10)/5-1);
      points.push(skin((i-15)*.078,y,.008));
    }
    tube(g,flat('#786f9a'),.023,points,47);
    spark(g,-.72,1.14,0,.14);
    spark(g,.66,1.4,0,.12);
  }
}
function eyes(head,cat,baby,blink) {
  for(const d of sides){
    const eye=group(head,d*.211,0,.373,true);
    blink.push(eye);
    eye.rotation.y=d*.34;
    if(baby){
      const r=cat?.095:.133;
      oval(eye,cat?'#ebce85':'#51436f',0,0,0,r,r*1.28,.047);
      if(!cat)oval(eye,'#c69c6a',0,-.016,.027,.089,.119,.037);
      oval(eye,ink,0,0,.054,r*.43,r*.84,.024);
      oval(eye,flat('#ffffff'),-.037,.055,.08,.036,.036,.018,8);
      if(!cat)oval(eye,flat('#fff6ff'),.035,-.06,.08,.018,.018,.01,8);
    } else {
      relief(eye,ink,0,0,0,[[-.155,0],[0,.144,.155,0],[0,-.129,-.155,0]],.027,.01);
      relief(eye,cat?'#f0cf87':'#ebc982',0,0,.026,[[-.141,0],[0,.112,.141,0],[0,-.1,-.141,0]],.02,.005);
      oval(eye,'#303854',0,0,.046,.033,.065,.015);
      oval(eye,flat('#ffffff'),-.02,.032,.065,.014,.014,.008,8);
      if(!cat)tube(eye,ink,.013,[[-.14*d,.005,.016],[0,.072,.018],[.145*d,.01,0],[.197*d,.062,-.01]],9);
    }
  }
}
function face(head,cat,baby,c,has,blink) {
  const skin=oval(head,c,0,0,0,.556,baby?.458:.386,.41,24);
  if(cat) {
    // Narrow the cheeks into a feline jaw, without distorting the ears.
    skin.geometry=skin.geometry.clone();
    const coords=skin.geometry.attributes.position;
    for(let i=0;i<coords.count;i++)coords.setX(i,coords.getX(i)*(1+.32*Math.min(0,coords.getY(i))));
    skin.geometry.computeVertexNormals();
    for(const d of sides){
      const ear=group(head,d*.356,.22,0);
      ear.rotation.z=-d*.2;
      relief(ear,c,0,0,0,[[-.195,-.066],[0,.412],[.202,-.07]],.2,.036);
      relief(ear,'#e7aeca',0,.042,.126,[[-.12,-.025],[0,.275],[.12,-.025]],.02,.011);
      oval(head,cream,d*.079,-.174,.375,.127,.089,.068);
      if(!baby)for(let i=0;i<2;i++)tube(head,'#7385a5',.009,[[.164*d,-.162-i*.04,.42],[.324*d,-.15-i*.061,.424],[.53*d,-.118-i*.11,.395]],6);
    }
    relief(head,'#876e95',0,-.14,.463,[[-.058,0],[0,-.055],[.058,0]],.016,.01);
  }else{
    for(const d of sides){
      sweep(head,baby?'#f1d8a8':'#f1dfc6',[[d*.297,.267,-.052],[d*.352,.477,-.093],[d*.34,.64,-.19],[d*.411,.76,-.237]],[.122,.087,.042,.001]);
      const fin=group(head,d*.435,.068,-.033);
      fin.rotation.y=d*.45;
      relief(fin,baby?'#e9b2d6':'#efb7d6',0,0,0,[[0,.023],[.266*d,.241,.358*d,.087],[.282*d,-.092,.011*d,-.134]],.054,.026);
      if(!baby)oval(fin,'#efb7d6',d*.144,-.107,-.021,.182,.065,.047).rotation.z=-d*.31;
      if(has('earLines'))tube(fin,'#fff2e1',.019,[[d*.072,-.056,.059],[d*.18,-.034,.06],[d*.304,.055,.058]]);
      if(baby)oval(head,'#eaa4cc',d*.32,-.156,.33,.105,.059,.041);
    }
    if(has('tuft'))sweep(head,'#f1b7d8',[[0,.37,0],[-.012,.52,0],[0,.621,-.15]],[.121,.085,0]);
    const len=baby?.46:.696;
    oval(head,baby?'#f9dbea':c,0,-.15,len-.12,baby?.27:.25,.142,baby?.185:.321);
    if(!baby)oval(head,cream,0,-.211,len-.095,.244,.098,.258);
    for(const d of sides)oval(head,'#795675',d*.081,-.113,len+(baby?.052:.18),.023,.019,.016,8);
  }
  eyes(head,cat,baby,blink);
  const mouth=cat?.449:baby?.502:.862;
  for(const d of sides)tube(head,'#755478',.011,[[0,-.195,mouth],[d*.061,-.22,mouth-.009],[d*.119,-.188,mouth-.034]],7);
  if(has('kittenGem')||has('catFinery')||has('catStar')||has('dragonStar')||has('hatchling')){
    diamond(head,gold,0,.211,.342,.082,.128,.061);
  }
}
function wings(g,cat,baby,adult,has) {
  const joints=[];
  for(const d of sides){
    if(has('budWing')&&d===1)continue;
    const joint=group(g,d*(adult?.258:.187),adult?.85:.67,-.17,true);
    joints.push({joint,d});
    const k=has('shortFeathers')?.61:has('foldedFans')?.72:has('budWing')?.56:baby?.52:1;
    joint.scale.set(k*(adult&&d===-1?1.29:1),k,k);
    const wing=group(joint);
    if(d<0)wing.rotation.y=pi;
    const vein=cat?'#f0eaff':'#f5deec';
    if(cat){
      const feathers=baby?2:3;
      for(let i=feathers-1;i>=0;i--){
        const x=1.39-i*i*.11,y=1.39-i*.48;
        const z=d*i*.036;
        relief(wing,['#bac2ed','#aab3de','#9da6da'][i],0,0,z,
          [[0,.035],[x*.58,y+.004,x,y],[x+.06,y-.444,x-.341,y-.534],[.24,-.124,0,-.095]],.064,.023);
        if(!baby)tube(wing,vein,.014,[[.06,.043,z+d*.056],[x*.53,y*.56,z+d*.056],[x*.95,y-.073,z+d*.056]]);
      }
    }else{
      relief(wing,baby?'#e5b2d6':'#e0a4ce',0,0,0,
        [[0,0],[.48,1.14,1.377,1.437],[1.14,1.12,1.197,.819],
          [.89,.927,.821,.485],[.58,.642,.462,.213],[.159,.342,0,-.084]],.054,.02);
      const end=baby||has('budWing')?1:3;
      for(const [x,y] of [[1.377,1.437],[1.197,.819],[.821,.485]].slice(0,end))
        tube(wing,vein,.017,[[.037,.029,.062*d],[.52,y*.72,.062*d],[x,y,.062*d]]);
      if(end===3)tube(wing,'#ffd8ed',.024,[[0,.047,0],[.596,.939,0],[1.383,1.455,0]]);
    }
  }
  return joints;
}
export function createCreature(parent,student,progress) {
  const ids=inventory(student,progress),has=id=>ids.has(id);
  const cat=student==='beginner',baby=has('hatchling')||has('kitten'),adult=has('lynx')||has('dragon');
  const root=group(parent,0,0,0,true),body=group(root,0,0,0,true),head=group(body,0,0,0,true);
  const shade=group(root,0,0,0,true),shadowMesh=shadow(shade,0,0,adult?1.55:1.06,.72);
  const blink=[],legs=[];
  let tail,neckJoint,joints=[];
  const size=has('egg')?1.965:has('bellyLines')?1.936:baby?1.76:has('budWing')?1.322:adult?1.514:1.642;
  if(has('egg'))egg(body,cat,has);
  else {
    const c=cat?'#aab5dc':baby?'#e58abb':'#d67fb7';
    if(has('catFinery')||has('catStar')||has('dragonStar'))glow(body,'#ffd478',0,1.06,-.49,3.38,.273);
    tail=group(body,adult?.603:.231,adult?.56:.335,-.21,true);
    const path=[[0,0,0],[.45,-.08,-.085],[.812,-.012,-.12],[1.007,.25,-.08],[.929,.46,.016],[.726,.436,.083]];
    sweep(tail,c,path,[.18,.111,.097,.083,.073,.036]);
    if(cat && !baby)sweep(tail,'#f1d7ed',[path[4],path[5],[.635,.336,.10]],[.08,.079,0]);
    if(!cat){
      const plume=group(tail,1.027,.379,.045);
      relief(plume,baby?'#eab5de':'#eab5d2',0,0,0,[[0,0],[.047,.286,.342,.316],[.304,.051,0,0]],.065,.018);
      if(!baby)tube(plume,'#f5d8df',.013,[[.035,.027,.058],[.128,.136,.058],[.299,.276,.058]]);
      if(has('earLines')||has('dragonStar'))spark(plume,.296,.38,.045,.112);
    }
    if(baby)tail.scale.setScalar(.88);
    joints=wings(body,cat,baby,adult,has);
    if(adult){
      oval(body,c,0,.635,0,.91,.373,.381,20);
      oval(body,cat?'#ebd9e9':'#f7e4eb',0,.531,.021,.82,.303,.387);
      const neck=cat?[[-.37,.68,0],[-.554,.89,.065],[-.588,1.19,.072]]:
        [[-.37,.673,0],[-.696,.946,.03],[-.795,1.425,.035],[-.918,1.887,.049]];
      neckJoint=group(body,-.37,.68,0,true);
      const arch=group(neckJoint,.37,-.68,0);
      arch.add(head);
      sweep(arch,c,neck,cat?[.34,.249,.216]:[.334,.244,.177,.16]);
      if(!cat)sweep(arch,'#f7d3e4',neck.map(([x,y,z],i)=>[x-.17,y-.055,z+.063]),[.151,.121,.079,.061]);
      head.position.set(...neck.at(-1));
      head.position.y+=.115;
      head.rotation.y=cat?-.15:-.64;
      if(!cat)head.scale.set(.87,.81,.88);
      if(has('mane'))for(let i=0;i<4;i++)oval(arch,'#e8a4cd',-.647+i*.066,1.683-i*.181,-.08,.276,.142,.069).rotation.z=-.74;
      if(has('stripes'))for(let i=0;i<3;i++){
        const x=-.131+i*.237;
        tube(body,'#e4d5f3',.023,[[x,.954,.18],[x+.027,.777,.364],[x+.148,.686,.392]]);
      }
      if(has('scales'))for(let i=0;i<6;i++){
        const x=-.354+(i%3)*.282+(i>=3?.029:0), y=i<3?.802:.645;
        tube(body,'#ffe1f0',.018,[[x,y,.36],[x+.126,y+.063,.351],[x+.228,y+.046,.363]]);
      }
    } else {
      oval(body,c,0,.491,0,cat?.398:.458,.446,.379);
      oval(body,cat?'#f3dfec':'#f6e4f2',0,.394,.276,.272,.305,.128);
      head.position.set(0,1.073,.139);
      if(!baby)head.position.y+=.082;
      if(has('bellyLines'))for(let i=0;i<3;i++){
        const y=.484-i*.075;
        tube(body,'#f4c3dc',.015,[[-.153,y,.385],[0,y+.03,.411],[.153,y,.385]]);
      }
    }
    face(head,cat,baby,c,has,blink);
    if(has('collar')||has('catFinery')){
      const x=adult?-.57:0,y=adult?1.004:.73;
      ring(body,'#8173b5',x,y,.064,.275,.042,1,true);
      diamond(body,gold,x-.014,y-.103,.411,.079,.115,.041);
    }
    for(const d of sides){
      for(const front of (adult?[-1,1]:[1])){
        const leg=group(body,adult?.52*d+.135*front:.218*d,adult?.541:.211,adult?.187*front:.192,true);
        legs.push({leg,phase:d*front,d});
        if(adult)sweep(leg,c,[[0,0,0],[.013,-.214,0],[-.077,-.414,.016]],[.152,.098,.085]);
        oval(leg,c,adult?-.119:0,adult?-.438:-.095,.051,adult?.177:.191,.105,.152);
        if(!cat&&adult)for(let i=0;i<2;i++)sweep(leg,'#f7e4eb',[[-.223,-.47,.057+i*.07],[-.321,-.51,.07+i*.07]],[.033,.001],6);
      }
      if(baby&&!cat)oval(body,c,d*.368,.396,.227,.129,.195,.128).rotation.z=d*.246;
    }
    if(has('hatchling')||has('catFinery')||has('dragonStar')||has('catStar')||has('kittenGem')){

      if(has('catStar'))spark(tail,.978,.647,.094,.119);
      else if(has('dragonStar'))spark(body,1.11,2.131,.018,.12);
      else spark(head,.738,.561,.261,.104);
      if(!has('kittenGem'))spark(head,-.742,.501,.215,.108);
      if(has('catFinery')) spark(body,1.328,.88,.177,.109);
    }
    if(has('shell'))for(const d of sides){
      relief(body,cat?'#e7d9f2':'#ead7ee',d*.69,.023,.126,
        [[-.152,.027],[-.13,.205],[0,.112],[.108,.166],[.176,.01],[0,-.031,-.152,.027]],.114,.014);
    }
  }
  batch(body);
  function update(t,{walk=0,fly=false,rest='',altitude=0,inside=false,hop=0}={}){
    const sleep=rest==='sleep',sit=sleep||rest==='sit', stride=Math.sin(t*10)*walk;
    const breath=Math.sin(t*2.4);
    const scale=size*(inside?.536:1)*(sleep?.714:1);
    body.scale.set(scale,scale*(1+breath*.013-(sleep?.077:0)),scale);
    if(neckJoint)neckJoint.rotation.z=sleep?(cat?.713:.914):sit?.144:breath*.017;
    body.position.y=altitude+hop+.024-(adult&&sit?scale*(sleep?.266:.139):0)+Math.abs(stride)*.079+(fly?.119*breath:0);
    body.rotation.z=(has('egg')?.216:.043)*stride+(sleep?.024:sit&&adult?-.242:breath*.019);
    head.rotation.z=breath*.055+(sleep&&adult?-.312:0);
    head.rotation.x=sleep?.035:-.139+Math.sin(t*1.7)*.042;
    if(tail)tail.rotation.y=Math.sin(t*1.94)*.227;
    for(const {leg,phase,d} of legs){
      leg.rotation.x=stride*phase*.65;
      leg.rotation.z=sit&&adult?(sleep?-d*1.278:d===1?-1.41:.238):0;
    }
    for(const {joint,d} of joints){
      joint.rotation.y=d*(sit?.81:inside?.665:.26+Math.sin(t*(fly?10:2.7))*(fly?.85:.18));
      joint.rotation.z=d*((sleep?-1.062:sit?-.489:fly?.05:has('budWing')?-.429:-.069)+Math.sin(t*(fly?10:2.7))*(fly?.502:.053));
    }
    for(const e of blink)e.scale.y=sleep?.058:((t+1.31)%4.1<.098?.09:1);
    shadowMesh.material.opacity=rest?0:.5/(1+altitude+hop);
    shade.scale.setScalar(scale);
  }
  update(0);
  return {root,update,canFly:has('fans')||has('sails'),egg:has('egg')};
}
