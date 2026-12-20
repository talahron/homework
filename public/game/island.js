import * as T from './three.js';
import {inventory} from './catalog.js';
import {buildHome} from './home.js';
import {buildGarden} from './garden.js';
import {batch,cone,flat,glow,group,oval,pi,ring,tau,tube} from './shape.js';

export const rx=9.36,rz=5.03;
function platform(world,space) {
  // Rounded shelf and three tapered stone bands. The top is a flat walkable oval.
  function layer(c,y,h,top,bottom,n=64){
    const m=cone(world,c,0,y,0,top,bottom,h,n);
    m.scale.z=rz/rx;
    return m;
  }
  layer(space?'#49416e':'#38495d',-1.419,.643,8.231,6.512,32);
  layer(space?'#786aa6':'#657c92',-.881,.664,8.973,8.224,32);
  layer(space?'#9f87c5':'#788fa2',-.472,.294,9.332,8.976);
  layer(space?'#c7b9dd':'#849ea4',-.262,.153,rx,9.332);
  layer(space?'#a293c3':'#a3bdb0',-.141,.187,rx-.061,rx);
  layer(space?'#b6a7cf':'#b4c9b1',-.062,.124,rx-.449,rx-.018);
  ring(world,space?'#c7b9dd':'#ccd5b6',0,-.013,0,rx-.394,.028,rz/rx,true);
  oval(world,flat('#363652',.19),0,-2.237,0,7.59,.051,3.408,36);
}

function skyTexture(space) {
  const c=document.createElement('canvas');
  c.width=512;
  c.height=768;
  const ctx=c.getContext('2d'), grad=ctx.createLinearGradient(129,-17,317,633);
  const palette=space?['#11172d','#383268','#ca8ba9']:['#26345c','#6675a2','#f0b9a7'];
  for(const [i,k] of [0,.52,1].entries())grad.addColorStop(k,palette[i]);
  ctx.fillStyle=grad;
  ctx.fillRect(0,0,c.width,c.height);
  // A fine dither keeps the twilight gradients soft on low bit-depth displays.
  const img=ctx.getImageData(0,0,c.width,c.height);
  for(let i=0;i<img.data.length;i+=4){
    const noise=2.3*Math.sin(i*1.5143)*Math.sin(i*6.1717);
    for(let k=0;k<3;k++)img.data[i+k]+=noise;
  }
  ctx.putImageData(img,0,0);
  const texture=new T.CanvasTexture(c);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
function distantScene(scene,camera,space) {
  scene.background=skyTexture(space);
  const sky=group(camera,0,0,-68);
  const stars=group(sky);
  for(let i=0;i<48;i++){
    const x=(12+(i*97)%618)/640-.5, y=.5-(9+(i*53)%158)/400;
    const r=i%7===0?.038:.016, c=i%4===0?'#f9dca8':'#fff';
    oval(stars,flat(c,i%4===0?.92:.57),x*10,y*10,0,r,r,.012,7);
    if(i%7===0)glow(stars,c,x*10,y*10,.014,.294,.51);
  }
  const large=group(sky,0,3.296,1);
  const small=group(sky,0,3.162,1);
  if(space){
    oval(large,'#d7a1bd',0,0,0,.819,.819,.817,28);
    const orbit=ring(large,flat('#f4d0bc',.84),0,0,0,1.391,.083,1);
    orbit.rotation.set(1.301,-.24,.343,'ZXY');
    glow(large,'#fbd1e2',0,0,-.864,4,.39);
    oval(small,'#add3d9',0,0,0,.483,.483,.483,20);
    glow(small,'#add3d9',0,0,-.541,2.238,.47);
  }else{
    oval(small,flat('#ffe2ad'),0,0,0,.874,.874,.874,36);
    glow(small,'#ffd5a4',0,0,-.991,5.663,.63);
  }
  const horizon=group(sky,0,0,3);
  if(space){
    for(const [x,y,w] of [[-8,-3.491,6.523],[-.53,-3.197,5.14],[7.434,-3.35,5.1]]){
      oval(horizon,'#706998',x,y,0,w,3.169,1.461,24);
    }
  }else{
    for(const [x,y,w,snow] of [[-9,.32,3.91],[-6.79,1.38,3.375],[-2.189,3.264,3.363,true],[3.769,1.472,4.224],[7.975,2.744,3.062,true]]){
      const h=5.01+y;
      const mountain=cone(horizon,'#64779c',x,y-h/2,0,0,w,h,7);
      mountain.rotation.y=.312;
      if(snow)cone(horizon,'#e0e3ed',x,y-.507,0,0,w*1.033/h,1.031,7).rotation.y=.312;
    }
    for(const x of [-10,-4.481,1.793,8.436])cone(horizon,'#8297ad',x,-2.754,1.646,0,5.194,6.21,8);
  }
  return (width,height,yaw)=>{
    sky.scale.setScalar(height/10);
    const aspect=width/height;
    stars.scale.x=aspect;
    large.position.x=-3.476*aspect-yaw*.34;
    small.position.x=3.536*aspect-yaw*.267;
    horizon.scale.x=Math.max(.76,aspect/1.81);
    horizon.position.x=-yaw*.831;
  };
}
export function buildIsland(scene,camera,student,progress) {
  const space=student==='beginner', ids=inventory(student,progress);
  const world=group(scene), spots=[], animations=[];
  const ctx={world,space,has:id=>ids.has(id),spots,animations};
  const resizeSky=distantScene(scene,camera,space);
  platform(world,space);
  const house=buildHome(ctx);
  buildGarden(ctx);
  batch(world);
  return {world,house,spots,animations,resizeSky,ids};
}
