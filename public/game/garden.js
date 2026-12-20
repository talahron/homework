import {box,cone,diamond,flat,glow,group,oval,pi,ring,shadow,spark,tau,tube} from './shape.js';
import {flowerColor} from './catalog.js';

function flower(g,c){
  tube(g,'#79a594',.033,[[0,0,0],[-.023,.411,0],[.052,.721,0]],8);
  for(const d of [-1,1])oval(g,'#91b9aa',d*.142,.31+d*.063,0,.191,.079,.066,9).rotation.z=d*.638;
  const petals=group(g,.052,.733,0);
  petals.rotation.x=-.34;
  for(let i=0;i<5;i++){
    const a=tau*i/5;
    oval(petals,c,.139*Math.sin(a),.139*Math.cos(a),0,.127,.183,.081,10).rotation.z=-a;
  }
  oval(petals,'#ffe1a3',0,0,.083,.117,.117,.081,10);
}
function fir(g,space){
  cone(g,'#9b8f91',0,.529,0,.148,.194,1.06,9);
  for(let k=0;k<3;k++){
    const crown=cone(g,space?'#8e87c1':'#648b85',0,1.031+.718*k,0,.012,1.222-k*.16,1.618,10);
    crown.rotation.y=k*.257;
  }
  for(const [x,y,z,c] of [[-.517,.857,.604,'#e8d3a5'],[.422,1.532,.518,'#e8d3a5'],[.151,.488,.983,'#dbe4d5']])
    oval(g,c,x,y,z,.095,.095,.095,9);
}
function crystals(g,c){
  for(const d of [-1,1]){
    const gem=group(g,d*.24,0,0);
    gem.rotation.z=-d*.183;
    const h=d>0?.886:.549;
    cone(g,c,0,h/2,0,.258,.192,h,6);
    cone(g,c,0,h+.235,0,.003,.258,.471,6);
    diamond(g,'#e0f0f7',.103,h*.667,.177,.039,h*.474,.084);
  }
  spark(g,.491,1.44,0,.119);
  glow(g,c,.333,.836,.21,1.573,.44);
}
function mushroom(g,space,d){
  const x=.273*d,y=d>0?.697:.462;
  const c=space?(d>0?'#8ecbd4':'#bda4e3'):(d>0?'#d7bc95':'#d79bb0');
  box(g,d>0?'#eadce8':'#e8dfdc',x,y/2,0,.143,y,.144,.07);
  oval(g,c,x,y,0,.391,.249,.367,16);
  oval(g,'#f7edcc',x-.09,y+.171,.242,.054,.052,.046,8);
  if(d>0)oval(g,'#f7edcc',x+.117,y+.137,.274,.045,.042,.041,8);
}
function butterfly(g,space,animations,spot) {
  for(const d of [-1,1]){
    const side=group(g,0,0,0,true), c=space?'#c6aff3':'#efc9a4';
    oval(side,c,.269*d,.162,0,.333,.183,.048).rotation.z=d*.664;
    oval(side,c,.235*d,-.131,0,.206,.144,.046).rotation.z=-d*.552;
    oval(side,'#fff5da',.274*d,.1,.054,.056,.057,.022,9);
    tube(g,'#7f7895',.016,[[0,.102,0],[.035*d,.256,0],[d*.133,.318,0]],7);
    animations.push(t=>{side.rotation.y=d*Math.sin(t*9)*.93;});
  }
  oval(g,'#7f7895',0,-.051,0,.045,.219,.04);
  animations.push((t,player)=>{
    const follow=t-spot.last<6;
    g.position.x+=( (follow?player.x+.913:spot.x+Math.sin(t)*.441)-g.position.x)*.082;
    g.position.z+=( (follow?player.z-.382:spot.z)-g.position.z)*.082;
    g.position.y=(follow?2.26:3.25)+Math.cos(t*1.924)*.213;
  });
}
export function buildGarden({world,has,space,spots,animations}) {
  function plant(id,x,z,scale,label,kind='chime',height=.55,radius=.41) {
    const spot={id,x,z,label,kind,height,radius,y:0,floor:0,last:-20};
    const g=group(world,x,0,z,true);
    g.scale.setScalar(scale);
    spots.push(spot);
    if(kind!=='butterfly'&&kind!=='splash')shadow(world,x,z,scale*.645,scale*.387);
    if(kind==='chime'||kind==='shake')animations.push(t=>{
      const active=t-spot.last<1;
      g.rotation.z=Math.sin(t*(active?16:1.76)+x)*(active?.247:.027);
    });
    return {g,spot};
  }
  if(has('sprout')){
    const {g}=plant('sprout',6.045,1.191,1.13,'ללטף');
    oval(g,space?'#8b7db7':'#8fae8a',0,.054,0,.492,.069,.298);
    tube(g,'#678e89',.043,[[0,0,0],[-.036,.451,0],[.013,.837,0]]);
    oval(g,space?'#acb3d6':'#78b79b',-.203,.492,0,.286,.155,.096).rotation.z=-.663;
    oval(g,space?'#d7a9d3':'#a0c8a1',.216,.693,0,.304,.152,.091).rotation.z=.342;
  }
  const flowers=[['bloom',6.045,1.191,.75],['rose',4.66,1.79,.73],['violet',5.271,1.434,.54],['tall',7.61,1.435,1.01],
    ...Array.from({length:7},(_,i)=>['border'+i,-7.141+i*1.128,2.466+Math.sin(i*.406)*1.086-(i%2)*.417,.67])];
  for(const [id,x,z,s] of flowers)if(has(id)){
    const {g,spot}=plant(id,x,z,s*1.154,'לנגן');
    spot.note=id.startsWith('border')?Number(id.slice(6)):flowers.findIndex(row=>row[0]===id);
    flower(g,flowerColor(id,space));
  }
  if(has('mushrooms')){
    const {g}=plant('mushrooms',3.322,2.863,.937,'לקפוץ','bounce',.518,.618);
    mushroom(g,space,-1);
    mushroom(g,space,1);
  }
  for(const [id,x,z,s] of [['firEast',8.097,-.691,.58],['firWest',-.17,-1.673,.51],['firBack',5.188,-2.417,.66]]){
    if(has(id))fir(plant(id,x,z,s*1.413,'לנער','shake',1.182,.676).g,space);
  }
  for(const [id,x,z,s,c] of [['crystals',8.143,.67,.92,space?'#91dcd6':'#9abbdc'],['geodes',-.21,2.541,.65,'#d0b9df']])
    if(has(id))crystals(plant(id,x,z,s,'לנגן').g,c);
  if(has('pond')){
    const {g,spot}=plant('pond',6.17,2.862,1,'להשפריץ','splash',.116,.875);
    oval(g,space?'#8b81b9':'#7da6a0',0,.058,0,1.147,.097,.687,32);
    oval(g,space?'#8ebbd1':'#8cc5c7',0,.121,0,1.032,.071,.582,32);
    oval(g,'#c0e1e2',0,.184,-.107,.654,.025,.195,20);
    for(const d of [-1,1]){
      const z=.216+d*.084;
      tube(g,flat('#d4f1e9'),.019,[[d*.367-.127,.211,z],[.367*d,.211,z-.046],[d*.367+.137,.211,z]],6);
    }
    oval(g,'#aac6ad',.442,.197,-.211,.236,.031,.147);
    const lily=group(g,.442,.214,-.211);
    lily.scale.setScalar(.433);
    flower(lily,'#ecc7d1');
    const ripple=ring(g,flat('#edfeff',.67),0,.217,0,.829,.018,.625,true);
    animations.push(t=>{ripple.visible=t-spot.last<1;ripple.scale.setScalar(.129+(t-spot.last)%1);ripple.scale.y*=.625;});
  }
  if(has('arch')){
    const {g}=plant('arch',6.439,-1.092,1,'לעבור','pass',1.16,.877);
    const pts=[[-.931,0,0]];
    for(let i=0;i<7;i++){
      const a=pi*i/6,x=-.931*Math.cos(a), y=1.157+.931*Math.sin(a);
      pts.push([x,y,0]);
      oval(g,['#ebaacb','#e6d69f','#b8a9e3'][i%3],x,y,.044,.171,.171,.132);
      oval(g,'#fff1bf',x,y,.169,.063,.063,.045,9);
    }
    pts.push([.931,0,0]);
    tube(g,space?'#91bdc5':'#81a68c',.103,pts,32,10);
  }
  if(has('butterfly')){
    const {g,spot}=plant('butterfly',6.714,-1.121,.946,'בואי איתי','butterfly',3.21,.54);
    butterfly(g,space,animations,spot);
  }
  if(has('falls')){
    const {g}=plant('falls',7.138,2.988,1,'להשפריץ','splash',0,.643);
    const pts=[[0,.046,0],[.117,.065,.26],[.171,-.307,.624],[.119,-1.205,.827],[-.188,-2.194,1.124]];
    tube(g,space?'#b4a1ef':'#83c8d4',.214,pts,28,10);
    tube(g,'#d6f1ee',.052,pts.map(([x,y,z])=>[x-.069,y+.092,z+.169]),28);
    for(let i=0;i<6;i++){
      const drop=oval(g,flat('#d6f1ee'),0,0,0,.035,.081,.034,8);
      animations.push(t=>{
        const f=(t+i/6)%1;
        drop.position.set(.43*Math.sin(i*6.7)-f*.161,-f*2.253,.576+.641*f);
      });
    }
  }
  if(has('glints'))for(const [x,y,z,s] of [[7.64,3.693,-.7,.183],[5.51,3.941,-2,.15],[8.139,1.77,.689,.218],[8.672,1.359,.433,.136]])
    spark(world,x,y,z,s);
}
