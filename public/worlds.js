// The two worlds as storybook pictures. Every shape is a fixed local vector:
// no images, scripts, filters or outside addresses. The picture and the 3D game
// share one design, so a change here belongs in public/game as well.
const n1=v=>Math.round(v*10)/10;
const C=(x,y,r,f,a='')=>'<circle cx="'+n1(x)+'" cy="'+n1(y)+'" r="'+r+'" fill="'+f+'"'+(a&&' '+a)+'/>';
const E=(x,y,rx,ry,f,a='')=>'<ellipse cx="'+n1(x)+'" cy="'+n1(y)+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'"'+(a&&' '+a)+'/>';
const P=(d,f,a='')=>'<path d="'+d+'" fill="'+f+'"'+(a&&' '+a)+'/>';
const R=(x,y,w,h,f,a='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'"'+(a&&' '+a)+'/>';
// Round caps and joins are set once on the picture itself.
const L=(d,c,w,a='')=>P(d,'none','stroke="'+c+'" stroke-width="'+w+'" '+a);
const G=(x,y,s,v)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+v+'</g>';
const flip=v=>'<g transform="scale(-1 1)">'+v+'</g>';
const url=(name,id)=>'url(#'+name+id+')';
const sparkle=(x,y,s,f='#fff1b5')=>G(x,y,s,P('M0 -10 Q1 -1.6 9 0 Q1 1.6 0 10 Q-1 1.6 -9 0 Q-1 -1.6 0 -10Z',f));
const dice=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const {PI,sin,cos,abs,min,max}=Math;

// ---- Colour ---------------------------------------------------------------
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const hex=v=>'#'+v.map(x=>Math.round(max(0,min(255,x))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,k)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*k))};
// Pastel source colours are painted a little richer, as in the game.
const vivid=c=>{const v=rgb(c),g=(v[0]+v[1]+v[2])/3;return hex(v.map(x=>x+(x-g)*.7))};
const stops=list=>list.map((c,i)=>{const [hue,at=i/(list.length-1),o]=[].concat(c);return '<stop offset="'+n1(at*100)/100+'" stop-color="'+hue+'"'+(o===undefined?'':' stop-opacity="'+o+'"')+'/>'}).join('');
const lin=(name,id,list,x1=0,y1=0,x2=0,y2=1)=>'<linearGradient id="'+name+id+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'">'+stops(list)+'</linearGradient>';
const rad=(name,id,list,cx=.5,cy=.5,r=.5)=>'<radialGradient id="'+name+id+'" cx="'+cx+'" cy="'+cy+'" r="'+r+'">'+stops(list)+'</radialGradient>';

// ---- Palettes: an alpine dawn and a violet nebula ---------------------------
const tones={
 s:{sky:['#223a7a',['#4a63ad',.3],['#9a90cf',.56],['#eeb3c4',.8],'#ffdcb4'],sea:[['#f3d6e2',0,0],['#e6cfe6',.3],['#a9b6e2',.7],'#7f93d0'],
  ground:['#d0eca6',['#97d59a',.45],['#5fb48f',.82],'#429a86'],rim:'#2f7f74',cliff:['#a98f97','#8b7899','#6b6097','#53508c','#424681'],
  blades:['#e6f7b0','#b4e39a','#57ac7f'],stone:['#8f8fb8','#ece1dc'],cloud:['#ffffff','#c9c4ea'],cap:'#6ab98f',
  wall:['#ffeeda','#f6cdb9'],trim:'#fff4e6',dado:'#f3bfa8',floor:['#d49a78','#f0c69d'],plank:'#b97a62',frame:['#dcd6ea','#9b96be'],
  leaf:['#3f9a7c','#a5e39a'],glow:'#ffd98a',gold:['#ffe39a','#d9974f']},
 u:{sky:['#0f1038',['#2a1f66',.3],['#5b3a97',.56],['#a95aa8',.8],'#f09bb5'],sea:[['#6b46ab',0,0],['#4c328f',.35],['#33257a',.7],'#241a5e'],
  ground:['#d3bcf6',['#a98ae2',.45],['#8166ca',.82],'#6650b0'],rim:'#4b3894',cliff:['#8c69c8','#7351b4','#5a3fa0','#48338c','#352777'],
  blades:['#f0d2ff','#c9a9f7','#79cdea'],stone:['#8f79d2','#e6d6fb'],cloud:['#d9a8e4','#7c66cf'],cap:'#8a6fd2',
  wall:['#cdc4ff','#a89bf0'],trim:'#e6e0ff',dado:'#8d80dc',floor:['#6a5cc4','#8d80de'],plank:'#a9e8f6',frame:['#eef0ff','#a7a9e6'],
  leaf:['#3f9a7c','#a5e39a'],glow:'#ffd98a',gold:['#ffe39a','#d9974f']}
};

function defs(id,space){
 const k=tones[space?'u':'s'];
 return '<defs>'+lin('sky',id,k.sky,.3,0,.62,.8)+lin('sea',id,k.sea)+rad('ground',id,k.ground,.47,.4,.62)+
  rad('halo',id,[[space?'#ffd6f4':'#ffeeb0',0,.75],[space?'#f3b8ee':'#ffe08e',.45,.3],['#ffd98a',1,0]])+
  rad('star',id,[['#ffffff',0,.5],['#ffffff',.35,.16],['#ffffff',1,0]])+rad('puff',id,[[k.cloud[0],0,.95],[k.cloud[0],.45,.7],[k.cloud[1],1,0]])+
  rad('lamp',id,[['#fff1b8',0,.85],['#ffd98a',.4,.32],['#ffd98a',1,0]])+
  rad('shade',id,[['#2a2052',0,.42],['#2a2052',.5,.24],['#2a2052',1,0]])+
  lin('wall',id,k.wall)+lin('floor',id,k.floor)+lin('frame',id,k.frame,0,0,1,0)+lin('gold',id,k.gold)+
  lin('leaf',id,[k.leaf[1],k.leaf[0]])+
  (space?rad('rose',id,['#ffd9e0',['#f29cc0',.5],'#8f4d9c'],.34,.3,.78)+rad('aqua',id,['#eafff9',['#9fe0e4',.5],'#3f6fae'],.36,.32,.76)+rad('mist',id,[['#c14f9f',0,.6],['#7a3fc0',.55,.28],['#7a3fc0',1,0]])
   +lin('dune',id,['#a17fd6','#5a3f9c'])+rad('iceA',id,[['#8ff2ff',0,.75],['#6fe3f7',.35,.3],['#6fe3f7',1,0]])+rad('iceB',id,[['#ffb8ec',0,.75],['#ff9ede',.35,.3],['#ff9ede',1,0]])
   :rad('sun',id,['#fffbe6',['#ffeab4',.6],'#ffcb86'],.42,.38,.62)+rad('dawn',id,[['#ffd9a0',0,.8],['#ffc48a',.4,.35],['#ffc48a',1,0]])+lin('aurora',id,[['#7be8c8',0,0],['#8fd4ef',.6,.3],['#c3a6f0',1,0]])+lin('haze',id,[['#f4cfd6',0,0],['#f4cfd6',.6,.4],['#f4cfd6',1,.4]]))+
  '</defs>'
}

function starfield(id,space,late){
 let s='',small='',honey='';
 for(let i=0;i<48;i++){
  const x=12+(i*97)%618,y=9+(i*53)%158;
  if(i%7===0)s+=C(x,y,7,url('star',id))+sparkle(x,y,.42,i%4?'#ffffff':'#ffe9b8');
  else if(i%4===0)honey+='M'+x+' '+y+'h.1';
  else small+='M'+x+' '+y+'h.1';
 }
 s+=L(small,'#ffffff',1.3,'opacity="'+(space?.8:.6)+'"')+L(honey,'#ffe2a6',1.9,'opacity=".9"');
 if(late)s+=sparkle(560,48,1.1,'#fff4c5')+sparkle(330,28,.75,'#f8d99a')+sparkle(68,71,.6,'#fcf1dc');
 return s
}

// ---- Land and sky -----------------------------------------------------------
// The top of the island is a rounded slab, a little deeper towards the viewer.
// `depth` is its reach behind and in front of the road; the second chapter
// draws the same slab with more of both.
const near=[44,52];
const edge=(x,depth=near)=>288+depth[1]*(1-min(1,abs((x-320)/306))**2.6)**(1/2.6);
const rimAt=(a,depth=near)=>{const c=cos(a),s=sin(a),q=2/2.6,r=1+.007*sin(7*a+1)+.005*sin(13*a);
 return [320+306*Math.sign(c)*abs(c)**q*r,288+depth[s>0?1:0]*Math.sign(s)*abs(s)**q*(1+.02*sin(9*a))]};
const smooth=(pts,open)=>{let d='';const m=pts.length;for(let i=0;i<m;i++){const [x,y]=pts[i],[u,v]=pts[(i+1)%m];d+=(i?'':'M'+n1((pts[m-1][0]+x)/2)+' '+n1((pts[m-1][1]+y)/2))+'Q'+n1(x)+' '+n1(y)+' '+n1((x+u)/2)+' '+n1((y+v)/2)}return d+(open?'':'Z')};
function peak(x,y,w,base,c,snow,turn){
 const h=base-y,at=(f,d,j=0)=>[x+d*w*(f+j),y+h*f**1.08];
 const side=d=>[.3,.55,.8,1].map((f,i)=>at(f,d,i<3?.05*sin(turn+i*2.3+d):0));
 const to=list=>list.map(p=>n1(p[0])+' '+n1(p[1])).join('L'),a=side(-1),b=side(1),spine=[.3,.55,.8,1].map((f,i)=>[x+w*.12*sin(turn+i*1.9)*(f+.2),y+h*f**1.08]);
 let q=P('M'+x+' '+y+'L'+to(a)+'L'+to([...b].reverse())+'Z',c[0])+P('M'+x+' '+y+'L'+to(spine)+'L'+to([...b].reverse())+'Z',c[1])+
  P('M'+to([spine[0],[spine[1][0]-w*.24,spine[1][1]+h*.1],spine[2]])+'Z','#ffffff','opacity=".13"')+P('M'+to([spine[1],[spine[2][0]+w*.26,spine[2][1]+h*.06],spine[3]])+'Z','#2b3270','opacity=".14"');
 if(snow){
  const cap=(d,fill)=>{const [ex,ey]=at(snow,d);let p='M'+x+' '+y+'L'+n1(ex)+' '+n1(ey);for(let i=1;i<4;i++)p+='L'+n1(ex+(x-ex)*i/4)+' '+n1(ey+h*(i%2?.11:-.03)*(1+.3*sin(turn+i)));return P(p+'L'+n1(x+w*.02)+' '+n1(ey+h*.03)+'Z',fill)};
  q+=cap(1,'#c3c9ee')+cap(-1,'#fffaf6');
 }
 return q
}
const cloud=(id,x,y,w,o)=>'<g opacity="'+o+'">'+[[-.36,.02,.2],[-.16,-.06,.28],[.08,-.09,.3],[.3,0,.24],[0,.03,.34]].map(([dx,dy,r])=>E(x+dx*w,y+dy*w,n1(r*w),n1(r*w*.62),url('puff',id))).join('')+'</g>';
// The scenery never depends on progress, so it is composed once per world.
const land={};
// `spot` moves the ringed planet, for a wider picture.
function backdrop(space,roll,[px,py]=[98,55]){
 const id='~';
 let s='';
 if(space){
  s+='<g opacity=".8">'+[[120,190,210,58],[260,130,190,60],[400,96,200,56],[540,40,190,60],[600,190,200,70]].map(([x,y,a,b])=>E(x,y,a,b,url('mist',id),'transform="rotate(-24 '+x+' '+y+')"')).join('')+'</g>'+starfield(id,space,false);
  // The rose planet inside its rings, and the small aqua one.
  const ring=(from,sweep)=>[[60,3,'#ffd9ef',.6],[54,6.5,'#ffe7cf',.95],[46.5,3.4,'#f5b9b0',.85]].map(([r,w,c,o])=>L('M'+(-r)+' 0A'+r+' '+n1(r*.27)+' 0 0 '+sweep+' '+r+' 0',c,w,'opacity="'+o+'" stroke-linecap="butt"')).join('');
  s+=C(px,py,62,url('mist',id),'opacity=".55"')+'<g transform="translate('+px+' '+py+') rotate(-16)">'+ring(0,1)+'</g>'+C(px,py,33,url('rose',id))+
   '<g transform="translate('+px+' '+py+') rotate(-16)">'+L('M-28 -13Q-8 -8 27 -14','#fff0ea',4,'opacity=".45"')+L('M-32 -3Q0 4 32 -3','#d8709f',5,'opacity=".32"')+L('M-29 12Q0 18 28 11','#ffd9e0',3,'opacity=".4"')+E(-9,5.5,7,2.7,'#fff2e4','opacity=".65"')+ring(0,0)+'</g>'+
   C(549,65,42,url('iceA',id),'opacity=".5"')+C(549,65,20,url('aqua',id))+[[543,59,4],[556,66,3],[546,73,3.4],[557,55,1.8],[538,69,1.8]].map(([x,y,r])=>C(x,y,r,'#3f86b0','opacity=".42"')+E(x+.6,y+1,r*.8,r*.66,'#f2ffff','opacity=".32"')).join('');
  // Rolling dunes with craters and distant spires.
  for(const [x,yy,h] of [[24,211,17],[31,210,23],[372,208,20],[380,209,27],[388,210,16],[600,214,22],[608,214,15]]){const y=yy+13;s+=P('M'+(x-3)+' '+y+'l-.6 -'+n1(h*.62)+'l3.2 -'+n1(h*.38)+'l3.4 '+n1(h*.34)+'l.2 '+n1(h*.66)+'Z','#bdf3fb')+P('M'+n1(x-.4)+' '+(y-h)+'l3.4 '+n1(h*.34)+'l.2 '+n1(h*.66)+'h-3Z','#6d61cc','opacity=".6"')}
  s+=P('M0 226Q90 196 190 216T380 210T540 214T640 202V400H0Z',url('dune',id))+L('M0 226Q90 196 190 216T380 210T540 214T640 202','#ffd9f4',1.4,'opacity=".55"');
  for(const [x,y,r] of [[300,222,17],[440,221,20],[575,217,15],[20,232,16]])s+=E(x,y,r,n1(r*.24),'#4a3290','opacity=".6"')+L('M'+(x-r+1)+' '+(y+1)+'Q'+x+' '+n1(y+r*.36)+' '+(x+r-1)+' '+(y+1),'#e9c4ff',1.2,'opacity=".7"');
  s+=P('M0 250Q130 226 270 244T520 238T640 246V400H0Z','#5a3f9f')+L('M0 250Q130 226 270 244T520 238T640 246','#e9c4ff',1.1,'opacity=".4"');
 }else{
  s+=P('M0 26Q70 -6 150 34T330 22T500 34Q590 40 640 -30V-10Q600 90 480 88T330 92T150 104T0 96Z',url('aurora',id))+P('M0 74Q90 48 190 82T380 70T640 50Q540 116 400 116T190 138T0 132Z',url('aurora',id),'opacity=".8"')+starfield(id,space,false)+
   C(549,64,150,url('dawn',id))+C(549,64,55,'none','stroke="#fff3d0" stroke-width=".9" opacity=".5"')+C(549,64,46,'none','stroke="#fff3d0" stroke-width=".9" opacity=".6"')+C(549,64,37,url('sun',id))+
   [[537,49,6],[563,62,5],[546,80,8],[566,82,3],[531,70,3],[558,44,3]].map(([x,y,r])=>C(x,y,r,'#eeb071','opacity=".28"')+E(x-1,y+1.6,n1(r*.75),n1(r*.6),'#fff7d8','opacity=".5"')).join('');
  const far=['#c5bae8','#a9a2da'],near=['#98a4da','#6f7abf'];
  s+=peak(30,128,78,248,far,.24,1)+peak(150,112,82,248,far,.24,3)+peak(352,122,84,248,far,.22,5)+peak(480,118,82,248,far,.22,2)+
   R(0,150,640,110,url('haze',id))+
   peak(92,150,84,262,near,.2,4)+peak(262,62,102,262,near,.31,2)+peak(410,140,88,262,near,.2,6)+peak(582,83,98,262,near,.31,1);
  // Haze, then wooded foothills.
  let firs='M0 400V236';for(let x=0;x<=640;x+=5)firs+='L'+x+' '+n1(234+7*sin(x*.018)+4*sin(x*.05+1))+'l2.5 -'+n1(4+roll()*5);
  s+=P(firs+'V400Z','#6f94b4')+P('M0 258Q120 240 260 252T520 246T640 252V400H0Z','#a9bbdc','opacity=".55"');
 }
 s+=R(0,236,640,164,url('sea',id));
 s+=cloud(id,70,262,150,.75)+cloud(id,590,268,170,.7)+cloud(id,330,372,240,.75)+cloud(id,96,372,200,.8)+cloud(id,560,384,210,.8);
 return s
}
function island(space,roll,depth=near){
 const k=tones[space?'u':'s'],id='~',at0=a=>rimAt(a,depth);
 let s='';
 // Blocks that broke away and float beside the cliff.
 const float=(x,y,r)=>P('M'+(x-r)+' '+y+'L'+n1(x-r*.6)+' '+n1(y+r*.8)+'L'+n1(x+r*.1)+' '+n1(y+r*1.15)+'L'+n1(x+r*.75)+' '+n1(y+r*.7)+'L'+(x+r)+' '+y+'Z',k.cliff[1])+P('M'+n1(x+r*.1)+' '+n1(y+r*1.15)+'L'+n1(x+r*.2)+' '+y+'L'+(x+r)+' '+y+'L'+n1(x+r*.75)+' '+n1(y+r*.7)+'Z',k.cliff[2])+E(x,y,r*1.04,n1(r*.42),k.rim)+E(x,n1(y-r*.1),r*1.02,n1(r*.38),k.cap);
 s+=float(17,336,13)+float(626,344,11)+float(52,378,8);
 // The cliff: facets that step inwards and end in broken points.
 const bands=[[1,1],[.995,8],[.985,10],[.9,24],[.88,27],[.72,41],[.69,44],[.42,58]],cols=22,jag=Array.from({length:cols+1},()=>roll());
 const at=(i,b)=>{const a=PI*(i/cols),[x,y]=at0(a),[f,d]=bands[b],q=(.42+.58*sin(a))*(b>2?.8+jag[i]*.42:1);return [320+(x-320)*(f+(b>1?(jag[(i*7)%cols]-.5)*.05*b/4:0)),288+(y-288)*(1-(1-f)*.35)+d*q]};
 for(let b=bands.length-2;b>=0;b--){
  const face={};
  for(let i=0;i<cols;i++){
   const a=at(i,b),c=at(i+1,b),d=at(i,b+1),e=at(i+1,b+1);
   ((i+b)%2?[[a,c,e],[a,e,d]]:[[a,c,d],[c,e,d]]).forEach((t,o)=>{
    // Ledges between the steps catch the light; the right side turns away.
    const j=b/2,shade=jag[(i*3+b*5+o)%cols]*1.15-.2+(i/cols<.4?.35:0)-(b%2&&b>1?.7:0),m=max(0,min(4,j+shade)),q=min(3,Math.floor(m)),tone=mix(k.cliff[q],k.cliff[q+1],Math.round((m-q)*4)/4);
    face[tone]=(face[tone]||'')+'M'+t.map(v=>n1(v[0])+' '+n1(v[1])).join('L')+'Z'});
  }
  for(const tone in face)s+=P(face[tone],tone,'stroke="'+tone+'" stroke-width=".5"');
 }
 if(space)for(const [x,y,c,r] of [[92,338,'#6fe3f7',1],[190,356,'#ff9ede',.9],[286,362,'#6fe3f7',1.15],[372,360,'#b9a2ff',.9],[470,350,'#ff9ede',1],[556,334,'#6fe3f7',.85]])
  s+=C(x,y-2,n1(26*r),url(c==='#6fe3f7'?'iceA':'iceB',id))+G(x,y,r,P('M-7 3L-9 -4L-5 -7L-1 4Z',mix(c,'#5b3fae',.35))+P('M-3 5L-4 -6L0 -12L4 -5L3 5Z',mix(c,'#ffffff',.35))+P('M0 -12L4 -5L3 5L0 5Z',mix(c,'#5b3fae',.2))+P('M3 4L6 -5L9 -3L7 4Z',mix(c,'#ffffff',.1)));
 // The turf rolls over the edge.
 const turf=[],top=[];for(let i=0;i<72;i++){const a=i/72*2*PI,p=at0(a);top.push(p);turf.push([320+(p[0]-320)*1.004,p[1]+(sin(a)>0?3.4+2.6*abs(sin(i*1.7)):0)])}
 s+=P(smooth(turf),k.rim)+P(smooth(top),url('ground',id));
 if(!space){
  // Ivy in loose curtains.
  let stems='',leaves='';for(const [x,n] of [[62,4],[70,7],[158,6],[166,9],[232,4],[352,6],[360,9],[432,5],[508,6],[600,5]]){
   const y=edge(x,depth)+2;stems+='M'+x+' '+n1(y)+'q'+n1(2*sin(x))+' '+(n*2)+' 0 '+(n*3.6);
   for(let i=0;i<n;i++)leaves+='M'+n1(x+(i%2?2.1:-2.1))+' '+n1(y+3+i*3.5)+'l.1 .8'}
  s+=L(stems,'#4d9a7c',.9)+L(leaves,'#7cc48f',2.7);
 }
 // Light patches, craters and grass.
 for(let i=0;i<9;i++){const x=70+i*62,y=272+roll()*36;s+=E(x,y,30+roll()*30,5+roll()*3,i%2?k.ground[0]:k.ground[2][0],'opacity=".22"')}
 if(space)for(const [x,y,r] of [[352,260,17],[486,268,13],[70,300,14],[226,322,18],[402,318,12],[598,296,11],[300,274,9]])
  s+=E(x,y,r,n1(r*.36),'#6a4fc0','opacity=".28"')+L('M'+(x-r)+' '+y+'A'+r+' '+n1(r*.36)+' 0 0 1 '+(x+r)+' '+y,'#5f46b4',1.3,'opacity=".6"')+L('M'+(x-r)+' '+y+'A'+r+' '+n1(r*.36)+' 0 0 0 '+(x+r)+' '+y,'#fbe6ff',1.5,'opacity=".85"');
 const blades=['','',''];
 for(let i=0;i<150;i++){
  const rim=i%3===0,a=roll()*2*PI,f=rim?.98:Math.sqrt(roll())*.94,p=at0(a),x=320+(p[0]-320)*f,y=288+(p[1]-288)*f,h=rim?6:4.6;
  for(let j=-1;j<2;j++)blades[(i+j+3)%3]+='M'+n1(x+j*1.6)+' '+n1(y)+'q'+n1(j*.6)+' -'+n1(h*.6)+' '+n1(j*2.3)+' -'+n1(h-abs(j)*1.2);
 }
 blades.forEach((d,i)=>s+=L(d,k.blades[i],1.05,'opacity="'+(i===2?.75:.85)+'"'));
 for(let i=0;i<20;i++){
  const a=roll()*2*PI;if(abs(sin(a))<.22)continue;
  const [x,y]=at0(a),r=1.8+roll()**2*5;
  s+=P('M'+n1(x-r)+' '+n1(y+r*.3)+'L'+n1(x-r*.6)+' '+n1(y-r*.5)+'L'+n1(x+r*.2)+' '+n1(y-r*.72)+'L'+n1(x+r)+' '+n1(y-r*.1)+'L'+n1(x+r*.8)+' '+n1(y+r*.45)+'Z',k.stone[1])+P('M'+n1(x-r)+' '+n1(y+r*.3)+'L'+n1(x+r*.1)+' '+n1(y)+'L'+n1(x+r)+' '+n1(y-r*.1)+'L'+n1(x+r*.8)+' '+n1(y+r*.45)+'Z',k.stone[0],'opacity=".55"');
 }
 return s
}
const scenery=space=>{const roll=dice(space?41:23);return backdrop(space,roll)+island(space,roll)};
function emptySurface(space,id){
 const key=space?'u':'s';land[key]=land[key]||scenery(space);
 return defs(id,space)+R(0,0,640,400,url('sky',id))+land[key].split('~').join(id)
}

// ---- Garden -----------------------------------------------------------------
// Petals run from the middle outwards; the widest point sits near the tip.
const petals=(n,r,w,turn=0,x=0,y=0,q=1,inner=0)=>{let d='';for(let i=0;i<n;i++){const a=turn+i/n*2*PI,s=sin(a),c=-cos(a),p=(f,g)=>n1(x+s*f+c*g)+' '+n1(y+(c*f-s*g)*q);d+='M'+p(inner,0)+'C'+p(r*.35,w)+' '+p(r*.95,w*1.1)+' '+p(r,0)+'C'+p(r*.95,-w*1.1)+' '+p(r*.35,-w)+' '+p(inner,0)+'Z'}return d};
const points=(n,r,w,turn=0,x=0,y=0,q=1)=>{let d='';for(let i=0;i<n;i++){const a=turn+i/n*2*PI,s=sin(a),c=-cos(a),p=(f,g)=>n1(x+s*f+c*g)+' '+n1(y+(c*f-s*g)*q);d+='M'+p(0,0)+'Q'+p(r*.45,w*1.5)+' '+p(r,0)+'Q'+p(r*.45,-w*1.5)+' 0 0Z'.replace('0 0',p(0,0))}return d};
// Young blooms are only a few pixels wide: round-ended strokes are enough.
const spokes=(n,a,b,turn=0)=>{let d='';for(let i=0;i<n;i++){const t=turn+i/n*2*PI,s=sin(t),c=-cos(t);d+='M'+n1(s*a)+' '+n1(c*a)+'L'+n1(s*b)+' '+n1(c*b)}return d};
const kinds={539:'daisy',486:'rose',508:'bell',588:'star'};
function bloom(kind,c,big){
 const v=vivid(c),deep=mix(v,'#a83a86',.24),pale=mix(v,'#ffffff',.42);
 if(!big&&kind==='daisy')return L(spokes(8,4,8.4),v,4.8)+C(0,0,3.6,'#f2a24a')+C(-.7,-.8,2.4,'#ffdd7e');
 if(!big&&kind==='rose')return L(spokes(6,5,7.4,.3),deep,6.4)+L(spokes(5,3,4.6,.8),v,5.6)+L(spokes(3,1,2,.2),pale,3.4);
 if(kind==='rose')return P(petals(6,11,4.6,.3),deep)+P(petals(5,8.4,3.8,.8),v)+P(petals(4,5.4,2.8,.2),pale)+C(0,0,1.9,deep);
 if(kind==='bell')return (big?[[0,-9,.85],[-6.4,-3,1],[6.6,-2.5,1],[-2.6,5,1.15],[7.4,6.5,.85]]:[[-4,-5,1.2],[5,-1,1.3],[-3,6,1.4]]).map(([x,y,s])=>G(x,y,s,P('M-1.4 -5Q-4.4 -3.6 -4.2 1L-5.6 4.6L-2.6 3.8L0 5.4L2.6 3.8L5.6 4.6L4.2 1Q4.4 -3.6 1.4 -5Z',v)+P('M-1 -4.6Q-3.2 -2.6 -3 2.2L-1 3.2Q-1.6 -1 -.4 -4.8Z',pale)+C(0,5,1.2,'#ffe59c'))).join('');
 if(kind==='tulip')return P('M-7.6 -6Q-9.4 4 0 8.6Q9.4 4 7.6 -6L3.6 -1.6L0 -9.6L-3.6 -1.6Z',deep)+P('M-7.6 -6Q-9.4 4 0 8.6Q-1 0 -7.6 -6Z',pale)+P('M7.6 -6Q9.4 4 0 8.6Q1 0 7.6 -6Z',v)+P('M0 -9.6Q-4.8 0 0 8.6Q4.8 0 0 -9.6Z',mix(v,'#ffffff',.18));
 if(kind==='star')return P(points(6,14,3.4,PI/6),deep)+P(points(6,14.5,4,0),v)+P(points(6,9.5,2.4,0),pale)+C(0,0,3.6,'#ffdf87')+C(-.8,-.8,1.8,'#fff6cf');
 return P(petals(8,11,3.2),deep)+P(petals(8,10,2.5),v)+(big?P(petals(8,7,1.4),pale):'')+C(0,0,3.5,'#f2a24a')+C(-.7,-.8,2.4,'#ffdd7e')
}
function flower(x,y,s,c,kind=kinds[x]||'daisy'){
 // One tall bloom with two younger ones over a leafy base.
 const lily=x===19;
 if(lily)return G(x,y,s,P(points(8,12,3,.2,0,0,.55),'#ef8db6')+P(points(7,9,2.6,0,0,-2.4,.7),mix(vivid(c),'#ffffff',.45))+E(0,-4,2.4,2,'#ffe08a'));
 const k='#4b9f82',l='#8fd596';
 return G(x,y,s,E(0,8,20,4.4,'#2a2052','opacity=".2"')+
  P('M0 8Q-12 5 -20 -5Q-6 -7 0 8Q6 -7 20 -5Q12 5 0 8Z',k)+P('M0 8Q-9 -2 -12 -13Q0 -8 0 8Q0 -8 12 -13Q9 -2 0 8Z',l)+L('M0 8Q-1 -8 1.6 -21',k,2.4)+L('M-1 7Q-9 0 -12 -7M1 7Q9 0 13 -6',k,1.5)+
  G(-12.5,-8,.5,bloom(kind,mix(c,'#ffffff',.12)))+G(13.5,-7,.46,bloom(kind,mix(c,'#ffffff',.12)))+G(1.8,-26,1.08,bloom(kind,c,true)));
}
const prism=(x,y,w,h,lean,c)=>{const t=x+lean,k=.28;return P('M'+n1(x-w)+' '+y+'L'+n1(t-w*1.1)+' '+n1(y-h*(1-k))+'L'+n1(t)+' '+n1(y-h)+'L'+n1(t+w*1.1)+' '+n1(y-h*(1-k))+'L'+n1(x+w)+' '+y+'Z',c)+P('M'+n1(x-w)+' '+y+'L'+n1(t-w*1.1)+' '+n1(y-h*(1-k))+'L'+n1(t)+' '+n1(y-h)+'L'+n1(t-w*.25)+' '+n1(y-h*(.86-k))+'L'+n1(x-w*.2)+' '+y+'Z',mix(c,'#ffffff',.5))+P('M'+n1(t)+' '+n1(y-h)+'L'+n1(t+w*1.1)+' '+n1(y-h*(1-k))+'L'+n1(x+w)+' '+y+'L'+n1(x+w*.5)+' '+y+'L'+n1(t+w*.45)+' '+n1(y-h*(.88-k))+'Z',mix(c,'#4b3aa8',.34))};
function gems(x,y,s,c){
 const v=vivid(c);
 return G(x,y,s,E(0,8,27,6,'#2a2052','opacity=".24"')+prism(-13,7,5.4,30,-6,mix(v,'#6a5fd0',.15))+prism(15,7,4.6,24,7,v)+prism(2,8,7.4,50,2,v)+prism(-5,9,3.6,15,-3,mix(v,'#ffffff',.2))+prism(10,9,3.4,13,4,mix(v,'#6a5fd0',.2))+sparkle(4,-46,.9,'#ffffff'))}
function arch(x,y,s,space){
 const a=space?'#4f8fb8':'#6d9a78',b=space?'#a5e6ea':'#b9dc9c';
 let q=E(-28,4,11,3,'#2a2052','opacity=".2"')+E(28,4,11,3,'#2a2052','opacity=".2"')+
  L('M-30 3V-25Q-30 -56 0 -56Q30 -56 30 -25V3',a,3)+L('M-26 3V-25Q-26 -52 0 -52Q26 -52 26 -25V3',b,2.2)+
  L('M-30 -2L-26 -9M-30 -14L-26 -21M30 -2L26 -9M30 -14L26 -21M-20 -47L-17 -42M20 -47L17 -42',b,1.6);
 let leaves='';for(let k=0;k<13;k++){const t=PI*k/12,fx=28*cos(t),fy=-26-28*sin(t),d=k%2?1:-1;leaves+='M'+n1(fx)+' '+n1(fy)+'q'+n1(cos(t+d)*4)+' '+n1(-sin(t+d)*7-1)+' '+n1(cos(t+d)*9)+' '+n1(-sin(t+d)*7)+'q'+n1(-cos(t+d)*6)+' '+n1(sin(t+d)*1.5)+' '+n1(-cos(t+d)*9)+' '+n1(sin(t+d)*7)+'Z'}
 q+=P(leaves,'#58ad84')+P('M-28 4Q-38 1 -40 -6Q-30 -6 -28 4Q-22 -6 -17 -5Q-19 2 -28 4ZM28 4Q38 1 40 -6Q30 -6 28 4Q22 -6 17 -5Q19 2 28 4Z','#7cc48f');
 for(let k=0;k<7;k++){const t=PI*k/6;q+=G(n1(28*cos(t)),n1(-26-28*sin(t)),.62,bloom(k%2?'rose':'daisy',['#ff9cc4','#ffd873','#b79bf5'][k%3]))}
 return G(x,y,s,q)
}
function treeNew(x,y,s,space){
 const t=space?[['#5a49b4','#8f78e2'],['#6a55c4','#a78cf0'],['#7a66d4','#b8dcff']]:[['#2f7f74','#5cb088'],['#37907a','#84cc90'],['#46a184','#c6ec9f']];
 let q=E(0,6,38,8,'#2a2052','opacity=".26"')+P('M-6 6L-4 -14H4L6 6Z',space?'#7a66b4':'#a6776a');
 // Drooping boughs, light on the left and deep in the folds.
 for(const [y0,h,w,k] of [[0,42,41,0],[-24,40,34,1],[-47,38,27,1],[-69,37,19,2]]){
  let rim='',n=6;for(let i=0;i<=n;i++){const f=i/n*2-1,py=y0-5*(f*f)*1.4;rim+='L'+n1(f*w)+' '+n1(py+3)+(i<n?'L'+n1((f+1/n)*w*.93)+' '+n1(py-4):'')}
  q+=P('M0 '+(y0-h)+rim+'Z',t[k][0]);
  for(let i=0;i<n;i++){const f=i/n*2-1,g=f+1/n;q+=P('M0 '+(y0-h)+'L'+n1(f*w)+' '+n1(y0-7*f*f+3)+'L'+n1(g*w*.93)+' '+n1(y0-7*g*g-3)+'Z',mix(t[k][1],t[k][0],i<2?.05:i<4?.28:.62))}
 }
 return G(x,y,s,q+C(-20,-22,3.6,'#ffd873')+C(-21,-23,1.3,'#fff6cf')+C(14,-40,3.4,'#ffd873')+C(13,-41,1.2,'#fff6cf')+C(8,-12,3.4,'#ffe9f2')+C(-9,-58,2.8,'#ffe9f2')+sparkle(0,-106,.8,'#fff1b5'))
}
function pondNew(x,y,s,space){
 const k=tones[space?'u':'s'];let rocks='';
 for(let i=0;i<15;i++){const a=i/15*2*PI,r=6+2*sin(i*2.7),px=n1(53*cos(a)),py=n1(16.5*sin(a));rocks+=E(px,py+1.4,n1(r*1.05),n1(r*.74),k.stone[0])+E(px-.6,py-.4,n1(r*.92),n1(r*.56),k.stone[1])}
 const water=space?['#4d74d8','#8fd0ff']:['#3f97c4','#8fe6ea'];
 return G(x,y,s,E(0,3,64,20,'#2a2052','opacity=".22"')+E(0,0,52,17,water[0])+E(0,2,46,12.5,mix(water[0],water[1],.5))+E(-4,4,34,7,water[1],'opacity=".75"')+
  L('M-30 -2q7 -3 14 0M-6 8q8 -3 16 0M4 -8q6 -2 12 0','#ffffff',1.7,'opacity=".75"')+rocks+
  L('M-49 -8Q-51 -24 -48 -36M-44 -11Q-44 -22 -40 -30','#4b9f82',2)+E(-48,-37,2.4,6,space?'#d98bd8':'#b9785c')+E(-39.5,-31,2.1,5,space?'#d98bd8':'#b9785c')+
  E(20,-3,12,5,'#4fa585')+P('M20 -3L30 -7L32 -3Z',water[0])+E(19,-4,10,3.6,'#a8e6a0')+E(-18,8,7,2.8,'#7cc48f')+flower(19,-7,.62,'#ecc7d1'))
}
function sproutFirst(x,y,space){
 return G(x,y,1,E(0,4,22,6,'#2a2052','opacity=".2"')+E(0,2,17,5.4,space?'#6a55b4':'#8a6a55')+E(-1,.8,13,3.4,space?'#9b84dc':'#b9937a')+L('M0 2Q-2 -12 1 -24','#4b9f82',3)+
  P('M0 -9Q-17 -7 -20 -23Q-3 -25 0 -9Z',space?'#7fc4e8':'#6fc48e')+P('M0 -9Q-9 -13 -20 -23Q-14 -10 0 -9Z',space?'#b8ecff':'#b9ea9f')+
  P('M1 -16Q18 -12 24 -29Q5 -34 1 -16Z',space?'#e58fd8':'#8fd596')+P('M1 -16Q10 -22 24 -29Q8 -32 1 -16Z',space?'#ffc9ec':'#d6f5a8')+sparkle(14,-40,.5))}
function mushrooms(x,y,space){
 const cap=(cx,cy,w,h,a,b)=>P('M'+(cx-w)+' '+cy+'Q'+(cx-w)+' '+(cy-h*1.5)+' '+cx+' '+(cy-h*1.5)+'T'+(cx+w)+' '+cy+'Q'+cx+' '+(cy+h*.42)+' '+(cx-w)+' '+cy+'Z',a)+P('M'+n1(cx-w*.86)+' '+n1(cy-h*.3)+'Q'+n1(cx-w*.7)+' '+n1(cy-h*1.36)+' '+cx+' '+n1(cy-h*1.4)+'Q'+n1(cx+w*.4)+' '+n1(cy-h*.9)+' '+n1(cx-w*.1)+' '+n1(cy-h*.35)+'Q'+n1(cx-w*.5)+' '+n1(cy-h*.1)+' '+n1(cx-w*.86)+' '+n1(cy-h*.3)+'Z',b,'opacity=".75"');
 const a=space?['#8d66d8','#d8b8ff']:['#d9527c','#ff9db4'],b=space?['#38a5c9','#9df0f6']:['#e8933f','#ffd68c'];
 return G(x,y,1,E(0,4,25,5.4,'#2a2052','opacity=".24"')+P('M-13 4Q-10 -4 -12 -12H-6Q-7 -4 -4 4Z','#e9dcf0')+P('M5 5Q8 -8 5 -22H12Q12 -8 16 5Z','#fdf1f0')+P('M11 5Q12 -8 9 -22H12Q12 -8 16 5Z','#d9c3dc')+
  cap(-10,-10,12,10,...a)+cap(9,-19,15,12,...b)+E(-14,-19,2,1.6,'#fff6ea')+E(-7,-22,1.6,1.3,'#fff6ea')+E(-5,-14,1.5,1.2,'#fff6ea')+E(2,-29,2.4,1.9,'#fff6ea')+E(11,-33,2,1.6,'#fff6ea')+E(16,-25,2,1.6,'#fff6ea')+E(8,-23,1.6,1.3,'#fff6ea')+
  P('M-22 5Q-22 -1 -26 -4Q-19 -3 -17 5ZM20 5Q21 -1 27 -3Q26 3 24 5Z','#58ad84'))}
function butterfly(x,y,space){
 const [a,b,c]=space?['#5b46b8','#a78cf0','#d9ccff']:['#b8573a','#f09a5c','#ffdca6'];
 const wing=P('M1 3C5 -20 20 -27 29 -22C35 -14 25 2 6 6Q22 6 21 17C17 27 5 22 1 8Z',a)+P('M4 2C8 -15 20 -22 26 -19C30 -12 21 0 7 4ZM5 8Q18 8 17.6 16C15 22 7 18 4 9Z',b)+E(19,-12,4.4,5.4,c,'transform="rotate(35 19 -12)"')+C(12,14,2.6,c)+C(27,-15,1,'#fff')+C(25,-8,1,'#fff');
 return G(x,y,1,wing+flip(wing)+L('M0 -3Q-2 -12 -7 -14M0 -3Q2 -12 7 -14','#4a2f5a',1.2)+C(-7,-14,1.3,'#4a2f5a')+C(7,-14,1.3,'#4a2f5a')+E(0,5,2.1,9.4,'#4a2f5a')+E(-.6,0,.9,3,'#a98fc0'))
}
function waterfall(space){
 const a=space?'#7fa6f5':'#58c4dc',b=space?'#c4dcff':'#b8f4f4';
 return P('M546 325Q560 322 575 325Q580 334 578 352L581 392H543L547 352Q548 336 546 325Z',a,'opacity=".95"')+P('M551 325Q556 338 553 392H547Q552 344 546 327ZM564 324Q570 340 569 392H563Q566 344 560 324Z',b,'opacity=".9"')+L('M557 327Q561 344 559 388M573 328Q576 346 575 388','#ffffff',1.5,'opacity=".85"')+
  [[545,391,11],[560,394,14],[577,391,11]].map(([x,y,r])=>E(x,y,r,n1(r*.6),'#ffffff','opacity=".55"')+E(x,y+2,n1(r*.7),n1(r*.4),'#ffffff','opacity=".8"')).join('')+L('M541 380h.1M583 378h.1M536 387h.1M588 386h.1','#ffffff',2.4,'opacity=".9"')
}
// The road runs from the west shore past the front door to the east shore.
const lane='M27 294Q60 302 110 300T236 298Q318 296 380 306T500 302T614 292',spur='M380 306Q470 278 548 283Q574 286 566 299';
const stones={};
function road(space){
 const key=space?'u':'s';
 if(!stones[key]){
  const roll=dice(9),out=['','',''];
  const along=(pts,w)=>pts.slice(1).forEach((q,i)=>{const p=pts[i],len=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.round(len/7.6);for(let j=0;j<n;j++)for(const r of [-1,0,1]){if(roll()<.1)continue;const f=(j+.5+(roll()-.5)*.3+(r&1?.4:0))/n;out[Math.floor(roll()*3)]+='M'+n1(p[0]+(q[0]-p[0])*f)+' '+n1(p[1]+(q[1]-p[1])*f+r*w*.58)+'h'+n1(1.6+roll()*1.8)}});
  along([[31,295],[54,299],[110,299.6],[172,298.6],[236,297.6],[300,298.4],[340,301.6],[380,305.6],[440,305.4],[500,302],[560,295.4],[612,292.4]],4.8);
  along([[396,300],[440,290],[500,283],[545,283],[566,288],[566,297]],2.8);
  stones[key]=out;
 }
 const c=space?['#efe4ff','#c6b3f2','#c9eefb']:['#fff4e4','#ead0c0','#f6dcc8'],rim=space?'#7a60c8':'#8a8f74';
 const bed=space?'#a893e0':'#c7a78f';
 return L(lane+spur,rim,14,'opacity=".5"')+L(spur,'#dfd5c9',8.6)+L(lane,'#dfd5c9',11.6)+L(spur,bed,7)+L(lane,bed,9.8)+stones[key].map((d,i)=>L(d,c[i],2.6,'opacity=".92"')).join('')
}

// ---- Home ---------------------------------------------------------------------
// Local room: the back wall fills y 0-76, the floor runs from 76 to the front lip.
function room(x,y,w,h,space,id){
 const k=tones[space?'u':'s'];let q=R(0,0,w,h,url('wall',id));
 // Papered wall with a dado, then planks or light strips running to the front.
 let dots='';for(let r=0;r<4;r++)for(let c=0;c<12;c++)dots+='M'+n1(9+c*17.5+(r%2)*8.5)+' '+(13+r*12)+'h.1';
 q+=L(dots,space?'#eafaff':'#f0b39c',space?1.5:1.9,'opacity=".65"')+R(0,55,w,21,k.dado,'opacity=".55"')+R(0,54,w,2.4,k.trim)+R(0,73,w,4,k.trim,'opacity=".9"');
 let panels='';for(let c=0;c<7;c++)panels+='M'+(5+c*30)+' 60h20v10h-20Z';
 q+=L(panels,k.trim,.9,'opacity=".7"')+R(0,0,w,5,mix(k.trim,space?'#7a6fd6':'#d99a86',.35))+R(0,5,w,4,'#6a4470','opacity=".14"');
 q+=P('M0 77H'+w+'V'+h+'H0Z',url('floor',id));
 let lines='';if(space)for(let c=-3;c<=3;c++)lines+='M'+(105+c*28)+' 77L'+(105+c*33)+' '+h;else for(let r=0;r<4;r++){lines+='M0 '+n1(81+r*5.4)+'H'+w;for(let c=0;c<4;c++)lines+='M'+(18+c*52+(r%2)*26)+' '+n1(81+r*5.4)+'v5.4'}
 q+=L(lines,k.plank,space?1.1:.8,'opacity="'+(space?.65:.5)+'"');
 return G(x,y,1,q+R(0,9,9,h-9,'#6a4470','opacity=".08"')+R(w-7,9,7,h-9,'#6a4470','opacity=".1"'))
}
function windowArt(x,y,s,space){
 if(space)return G(x,y,s,C(0,0,22,'#f4f2ff')+C(0,0,22,'none','stroke="#a7a9e6" stroke-width="1.6"')+C(0,0,17,'#1f1a55')+C(6,-5,4.6,'#f29cc0')+P('M-15.4 7Q-4 -1 5 5T15.6 6.6A17 17 0 0 1 -15.4 7Z','#7d5fc0')+L('M-9 -8h.1M-3 -12h.1M11 3h.1','#ffffff',1.4)+L('M0 -17V17M-17 0H17','#f4f2ff',2.2)+L('M-13 -10A17 17 0 0 1 -5 -15.4','#ffffff',1.8,'opacity=".7"'));
 return G(x,y,s,R(-15,-20,30,38,'#fff4e6','rx="2"')+R(-12.5,-17.5,25,33,'#8fb4ea')+P('M-12.5 -4H12.5V15.5H-12.5Z','#ffd9c0')+C(5,-7,4.2,'#ffeab4')+P('M-12.5 9L-5 -4L1 6L6 0L12.5 8V15.5H-12.5Z','#7f93d0')+P('M-12.5 11Q0 5 12.5 11V15.5H-12.5Z','#8fd596')+L('M0 -17.5V15.5M-12.5 0H12.5','#fff4e6',2)+
  P('M-20 -21Q-8 -18 -6 -20Q-8 -2 -17 8L-20 18Z','#f58fae')+P('M20 -21Q8 -18 6 -20Q8 -2 17 8L20 18Z','#f58fae')+P('M-20 -21Q-15 -18 -13 -20Q-14 0 -20 10ZM20 -21Q15 -18 13 -20Q14 0 20 10Z','#ffc0cf')+L('M-21 -22H21','#d9974f',2.4)+C(-22,-22,2,'#ffd98a')+C(22,-22,2,'#ffd98a')+R(-17,17,34,3.4,'#fff4e6','rx="1"'))
}
function wallArt(x,y,s,space){
 return G(x,y,s,R(-18,-13,36,27,'#d9974f','rx="2"')+R(-16.6,-11.8,33.2,24.4,'#ffe39a','rx="1.5"')+R(-14,-9.4,28,19.6,space?'#2a1f66':'#a9cdf5')+C(7,-3,3.6,space?'#f29cc0':'#ffeab4')+P('M-14 10.2V5L-6 -4L1 4L6 0L14 6V10.2Z',space?'#7d5fc0':'#7f93d0')+P('M-14 10.2V8Q0 3 14 8V10.2Z',space?'#a78cf0':'#8fd596')+L('M-13 -8L-5 -8','#ffffff',1,'opacity=".5"'))}
function rug(x,y,s,c){
 let d='';for(let i=0;i<30;i++){const a=i/30*2*PI;d+='M'+n1(47*cos(a))+' '+n1(13.4*sin(a))+'h.1'}
 return G(x,y,s,L(d,mix(c,'#ffffff',.5),6)+E(0,0,48,13.6,c)+E(0,0,38,10.4,mix(c,'#ffffff',.5))+E(0,0,34,9.2,c)+E(0,0,17,4.6,mix(c,'#ffffff',.5))+E(0,0,14,3.7,mix(c,'#b0508a',.14))+
  L('M-26 0h.1M26 0h.1M0 -7h.1M0 7h.1M-18 -5h.1M18 -5h.1M-18 5h.1M18 5h.1','#ffffff',2.4,'opacity=".85"'))}
const soft=(x,y,w,h,r,a,b)=>R(x,y,w,h,mix(a,b,.25),'rx="'+r+'"')+R(x,y,w,n1(h*.6),b,'rx="'+min(r,n1(h*.3))+'"');
function bed(x,y,s,space){
 const a=space?'#8b86d8':'#a4694e',b=space?'#dcd8ff':'#d99a72',c=space?['#8f9be8','#c3ccff']:['#a684dc','#d9c4fa'];
 return G(x,y,s,E(0,9,54,6,'#2a2052','opacity=".24"')+(space?P('M-46 6V-34Q-46 -44 -36 -44Q-28 -44 -28 -34V6Z',b)+P('M-42 4V-32Q-42 -40 -36 -40Q-32 -39 -32 -32V4Z',a,'opacity=".55"'):R(-46,-40,5,48,a,'rx="2"')+R(-31,-40,5,40,a,'rx="2"')+R(-45,-37,18,30,b,'rx="2"')+L('M-40 -34V-10M-35 -34V-10',a,1.2,'opacity=".6"')+C(-43.5,-42,3,b)+C(-28.5,-42,3,b))+
  R(-34,-6,80,11,a,'rx="3"')+R(-34,-7,80,5,b,'rx="2"')+R(-32,-20,77,15,'#fff6f0','rx="5"')+P('M-6 -21H42Q46 -21 46 -16V-3H-10Q-8 -12 -6 -21Z',c[0])+P('M-6 -21H42Q46 -21 46 -16V-14H-8Z',c[1])+
  L('M5 -21Q3 -12 3 -4M17 -21Q16 -12 16 -4M29 -21V-4M40 -20V-4','#fff0fb',2.4,'opacity=".8"')+P('M-10 -23H-1Q1 -12 -3 -2H-12Q-9 -12 -10 -23Z','#ffffff')+
  R(-31,-30,20,12,'#ffffff','rx="5.5"')+R(-29,-24,17,6,'#e3d3ec','rx="3" opacity=".7"')+R(41,-14,5,22,b,'rx="2"')+R(-31,4,5,6,a)+C(43.5,-16,2.8,b))}
function lamp(x,y,s,id){
 return G(x,y,s,C(0,-34,46,url('lamp',id))+E(0,4,13,3,'#2a2052','opacity=".22"')+E(0,2,10,3.4,'#b9774a')+E(0,1,8,2.4,'#ffd98a')+P('M-1.6 1Q-4 -8 0 -13Q4 -8 1.6 1ZM-1.2 -12H1.2V-28H-1.2Z','#d9974f')+C(0,-13,2.6,'#ffe39a')+P('M-9 -47H9L16 -27Q0 -22 -16 -27Z','#ffc862')+P('M-9 -47H1L-3 -24.6Q-11 -25 -16 -27Z','#fff0b4')+E(0,-47,9,2,'#fff6d4')+L('M-15 -27Q0 -22 15 -27','#e39a4a',1.3))}
function sofa(x,y,s,c){
 const a=mix(c,'#1f5f6a',.32),b=mix(c,'#ffffff',.42),violet=rgb(c)[2]>rgb(c)[1]+20;
 return G(x,y,s,E(0,11,54,6,'#2a2052','opacity=".24"')+[-26,0,26].map(d=>E(d,-28,16,17,a)+E(d,-29.4,14.4,15.4,c)+E(d-4,-36,7,5,b,'opacity=".75"')+C(d,-24,1.4,a)).join('')+
  R(-41,-24,82,22,a,'rx="4"')+R(-39,-14,38,13,c,'rx="5"')+R(1,-14,38,13,c,'rx="5"')+R(-37,-13.4,34,5.6,b,'rx="2.8"')+R(3,-13.4,34,5.6,b,'rx="2.8"')+R(-41,-3,82,10,a,'rx="3"')+
  [-1,1].map(d=>'<g transform="scale('+d+' 1)">'+R(37,-22,14,30,c,'rx="6"')+E(44,-20,8,7.4,b)+E(44,-20,4.6,4.2,c)+R(39,7,5,5,'#a4694e','rx="1.5"')+'</g>').join('')+
  '<g transform="rotate(-9 -22 -22)">'+R(-31,-32,18,17,'#ff9fb4','rx="4.5"')+(violet?P('M-22 -29L-17.6 -23.5L-22 -18L-26.4 -23.5Z','#fff0f5'):P('M-22 -18.6C-29 -23 -26.6 -29 -22 -26C-17.4 -29 -15 -23 -22 -18.6Z','#fff0f5'))+'</g><g transform="rotate(8 22 -21)">'+R(13,-31,18,17,'#ffd06a','rx="4.5"')+C(22,-22.5,3.4,'#fff3c8')+'</g>')}
function table(x,y,s,c){
 const a=mix(c,'#5a3a6a',.36),b=mix(c,'#ffffff',.45);
 return G(x,y,s,E(0,13,33,5,'#2a2052','opacity=".24"')+P('M-23 -6L-26 13H-21.4L-17 -6ZM23 -6L26 13H21.4L17 -6ZM-8 -4L-9 10H-5.4L-4 -4ZM8 -4L9 10H5.4L4 -4Z',a)+E(0,-6,32,9.6,a)+E(0,-9,32,9.4,c)+E(-3,-10.4,25,6,b,'opacity=".7"')+
  P('M-11 -14L8 -17L14 -12L-6 -8.6Z','#d9527c')+P('M-11 -15.6L8 -18.6L14 -13.4L-6 -10.2Z','#ff9fb4')+P('M-6 -10.2L14 -13.4V-12L-6 -8.6Z','#fff6ea')+C(20,-13,3.6,'#ffd06a')+E(20,-15,2.6,1,'#fff3c8'))}
function chair(x,y,s,c){
 const a=mix(c,'#7a2f5a',.28),b=mix(c,'#ffffff',.4);
 return G(x,y,s,E(0,12,27,5,'#2a2052','opacity=".24"')+P('M-19 4V-30Q-19 -45 0 -45Q19 -45 19 -30V4Z',a)+P('M-17 2V-30Q-17 -43 0 -43Q17 -43 17 -30V2Z',c)+P('M-12 -34Q-9 -41 0 -41Q6 -41 8 -38Q-4 -38 -9 -29Z',b,'opacity=".8"')+L('M-6 -31h.1M6 -31h.1M0 -23h.1',a,2.6)+
  R(-15,-13,30,11,c,'rx="5"')+R(-13,-12.4,26,5,b,'rx="2.5"')+R(-17,-3,34,9,a,'rx="3"')+[-1,1].map(d=>'<g transform="scale('+d+' 1)">'+R(13.6,-18,11,25,c,'rx="5"')+E(19,-17,6.4,5.6,b)+E(19,-17,3.6,3.2,c)+R(15,7,4,5,'#a4694e','rx="1.2"')+'</g>').join(''))}
function dresser(x,y,s,space){
 const a=space?'#9a94e0':'#b9774f',b=space?'#e6e2ff':'#eeb98c',c=space?'#c3bcf6':'#d99a6c';
 return G(x,y,s,E(0,6,28,4,'#2a2052','opacity=".22"')+R(-22,-43,44,46,a,'rx="3"')+[0,1,2].map(k=>R(-19,-39+k*13.4,38,11.6,c,'rx="2"')+R(-19,-39+k*13.4,38,4.6,b,'rx="2"')+C(-8,-32.6+k*13.4,1.7,'#ffe39a')+C(8,-32.6+k*13.4,1.7,'#ffe39a')).join('')+R(-25,-47,50,5.4,b,'rx="2"')+R(-19,3,5,4,a)+R(14,3,5,4,a)+
  R(-14,-53,9,6.4,'#ff9fb4','rx="1.4"')+C(8,-51,4.2,'#7fd0e8')+C(6.8,-52.4,1.4,'#ffffff'))}
function shelf(x,y,s,space){
 const a=space?'#9a94e0':'#a4694e',b=space?'#e6e2ff':'#d99a72',back=space?'#6a5cc4':'#7a4a52';
 let q=E(0,4,22,3.4,'#2a2052','opacity=".2"')+R(-19,-58,38,61,a,'rx="3"')+R(-20,-60,40,5,b,'rx="2"');
 for(let j=0;j<3;j++){q+=R(-15.5,-53+j*18.4,31,15.4,back)+R(-15.5,-38+j*18.4,31,2.6,b);
  for(let i=0;i<6;i++)q+=R(-14.4+i*4.9,-50.4+j*18.4+((i*7+j*3)%4),4.1,12.6-((i*7+j*3)%4),['#ff8fa8','#ffd06a','#7fc4f0','#b79bf5','#7fd8b0','#ffb070'][(i+j*2)%6],'rx=".7"')}
 return G(x,y,s,q)}
function pathFlag(x,y){return L('M'+x+' '+y+'v-14','#d9974f',1.5)+C(x,y-14.6,1.5,'#ffe39a')+P('M'+x+' '+(y-13.6)+'q6 -2 10 1t10 0q-4 3 -3 7q-6 2 -10 -.4t-7 .4Z','#e56fae')+P('M'+x+' '+(y-13.6)+'q6 -2 10 1t10 0l-2 2.4q-6 2 -9 -.4t-9 0Z','#ffb0d8')}
// Stone towers, a tiled hip roof and three spires.
const spire=(x,y,w,h)=>P('M'+(x-w)+' '+y+'Q'+n1(x-w*.35)+' '+n1(y-h*.4)+' '+x+' '+(y-h)+'Q'+n1(x+w*.35)+' '+n1(y-h*.4)+' '+(x+w)+' '+y+'Q'+x+' '+n1(y+w*.34)+' '+(x-w)+' '+y+'Z','#5058b8')+P('M'+(x-w)+' '+y+'Q'+n1(x-w*.35)+' '+n1(y-h*.4)+' '+x+' '+(y-h)+'Q'+n1(x-w*.05)+' '+n1(y-h*.4)+' '+n1(x-w*.12)+' '+n1(y+w*.16)+'Q'+n1(x-w*.6)+' '+n1(y+w*.14)+' '+(x-w)+' '+y+'Z','#8f8df0')+C(x,y-h-1,1.7,'#ffe39a');
function towers(roof,id){
 let q='';
 for(const x of [-15,209]){
  q+=R(x,roof+1,16,11-roof,url('frame',id))+R(x-1.6,8,19.2,6,'#9b96be','rx="2"');
  let joints='';for(let y=roof+12,i=0;y<8;y+=9,i++)joints+='M'+x+' '+y+'h16M'+(x+(i%2?5:11))+' '+y+'v9';
  q+=L(joints,'#8a84b4',.8,'opacity=".6"');
 }
 return q
}
function gables(roof,id){
 let q=P('M-12 '+(roof+3)+'L6 '+(roof-30)+'H204L222 '+(roof+3)+'Z','#5058b8');
 // Courses of tiles in four blues.
 for(let r=0;r<5;r++){let one='',two='';for(let c=0;c<17;c++){const f=(5-r)/5,g=(4-r)/5,l=-11+18*(1-f),w=(210+2*(11-18*(1-f)))/17,x=l+c*w+(r%2)*w*.5,y=roof-30*(1-f)*1.02;if(x+w>221-18*(1-f))continue;const t='M'+n1(x)+' '+n1(y-6.4)+'h'+n1(w-.7)+'v5q-'+n1(w/2)+' 3 -'+n1(w-.7)+' 0Z';if((r*5+c*3)%4<2)one+=t;else two+=t}
  q+=P(one,mix('#6a70d4','#a79bf2',r/4))+P(two,mix('#7a7fe0','#bdb2fa',r/4))}
 q+=R(4,roof-32,202,3.4,'#ffe39a','rx="1.7"')+R(-13,roof+1,236,4,'#fff4e6','rx="2"')+R(-13,roof+4,236,1.8,'#8a5f9a','opacity=".25"');
 for(const [x,w,y,h] of [[44,13,-30,20],[166,13,-30,20],[105,19,-31,22]])
  q+=R(x-w*.72,roof+y-8,n1(w*1.44),16,url('frame',id))+R(x-w*.8,roof+y+6,n1(w*1.6),3,'#fff4e6','rx="1.5"')+P('M'+(x-3)+' '+(roof+y+5)+'v-6q0 -4 3 -4t3 4v6Z','#ffd06a')+P('M'+(x-1.4)+' '+(roof+y+5)+'v-6q0 -2.4 1.4 -2.4t1.4 2.4v6Z','#fff3c8')+spire(x,roof+y-6,w,h);
 return q+spire(-7,roof+2,12,24)+spire(217,roof+2,12,24)
}
const castle=(roof,id)=>towers(roof,id)+gables(roof,id);
// A glass-domed saucer resting on the house, with lamps around the brim.
function pylons(roof){
 let q=R(-12,roof+2,12,10-roof,'#7d72d2')+R(210,roof+2,12,10-roof,'#7d72d2');
 for(const x of [-14,217])q+=R(x-3,roof,7,12-roof,'#d5d3fa','rx="3"')+R(x-2,roof,2.4,12-roof,'#ffffff','rx="1.2" opacity=".8"');
 return q
}
function saucer(roof,id){
 let q=E(105,roof+3,126,8.6,'#6a62c4')+P('M-24 '+(roof-2)+'Q0 '+(roof-16)+' 30 '+(roof-20)+'H180Q210 '+(roof-16)+' 234 '+(roof-2)+'Q210 '+(roof+8)+' 105 '+(roof+8)+'T-24 '+(roof-2)+'Z','#c5c2f4')+P('M-24 '+(roof-2)+'Q0 '+(roof-16)+' 30 '+(roof-20)+'H180Q210 '+(roof-16)+' 234 '+(roof-2)+'Q160 '+(roof-10)+' 105 '+(roof-10)+'T-24 '+(roof-2)+'Z','#f3f1ff')+
  P('M20 '+(roof-15)+'Q30 '+(roof-44)+' 105 '+(roof-44)+'T190 '+(roof-15)+'Q105 '+(roof-6)+' 20 '+(roof-15)+'Z','#8f86ea')+P('M28 '+(roof-17)+'Q40 '+(roof-41)+' 105 '+(roof-41)+'Q74 '+(roof-32)+' 66 '+(roof-13)+'Q44 '+(roof-14)+' 28 '+(roof-17)+'Z','#c9c4ff','opacity=".85"')+
  L('M20 '+(roof-15)+'Q105 '+(roof-6)+' 190 '+(roof-15),'#ffd98a',2.4)+L('M60 '+(roof-12)+'Q64 '+(roof-34)+' 84 '+(roof-42)+'M150 '+(roof-12)+'Q146 '+(roof-34)+' 126 '+(roof-42),'#ffffff',1.4,'opacity=".7"')+
  E(105,roof-42,27,5,'#ffd98a')+P('M80 '+(roof-42)+'Q84 '+(roof-55)+' 105 '+(roof-55)+'T130 '+(roof-42)+'Q105 '+(roof-37)+' 80 '+(roof-42)+'Z','#4fc4e4')+P('M86 '+(roof-43)+'Q90 '+(roof-53)+' 104 '+(roof-53)+'Q96 '+(roof-48)+' 95 '+(roof-41)+'Z','#d5fbff','opacity=".9"');
 for(let i=0;i<9;i++){const x=1+i*26,y=roof+3.6-3.4*((x-105)/126)**2*1.4;q+=C(x,y,4.6,i%2?'#ffd98a':'#8ff2ff','opacity=".3"')+C(x,y,2.1,i%2?'#ffe39a':'#c9fbff')}
 return q
}
function dome(roof,level,id){
 let q=pylons(roof)+saucer(roof,id)+R(-20,11,250,8,'#8f86ea','rx="4"')+R(-20,11,250,3.4,'#e6e0ff','rx="1.7"')+R(58,15,49,2.6,'#8ff2ff','rx="1.3"');
 if(level>=10)q+=R(156,15,39,2.6,'#8ff2ff','rx="1.3"')+L('M105 '+(roof-54)+'v-6','#e6e0ff',2.4)+C(105,roof-62,15,url('lamp',id))+C(105,roof-62,3.8,'#f6da97')+C(104,roof-63,1.5,'#fffbe6');
 return q
}
// The open-front house and garden evolve independently of the character.
function home(x,y,level,space,id){
 if (!level) return '';
 const upper=level>=7, roof=upper?-207:-101;
 let q=E(105,15,136,9,'#2a2052','opacity=".26"')+room(0,-101,210,110,space,id);
 if(upper) q+=room(0,-208,210,107,space,id)+R(0,-102,210,5,space?'#e6e0ff':'#dcd6ea')+R(0,-98.4,210,1.6,'#6a4470','opacity=".25"');
 if(level>=9) q+=windowArt(155,-69,.75,space)+windowArt(153,-176,.72,space);
 if(level>=10) q+=wallArt(46,-75,.75,space)+wallArt(65,-177,.72,space);
 q+=rug(108,-6,.74,space?'#f3a6d6':'#f2d08c');
 if(level>=2) q+=bed(upper?55:43,upper?-118:-14,.80,space);
 if(level>=3) q+=lamp(upper?115:92,upper?-119:-13,.61,id);
 if(level>=4) q+=sofa(upper?52:153,-18,.78,space?'#a9a3f2':'#6fc4a8');
 if(level>=5) q+=table(upper?117:116,-2,.63,space?'#c9c4f6':'#d9a070');
 if(level>=6) q+=chair(upper?173:63,-14,.63,space?'#e09ae0':'#f0997c');
 if(level>=7) q+=dresser(158,-116,.72,space);
 if(level>=8) q+=shelf(188,-116,.67,space);
 if(level>=10) q+=lamp(15,-7,.63,id);
 q+=space?dome(roof,level,id):castle(roof,id)+R(-8,9,226,5,'#dcd6ea','rx="2"')+R(74,12,62,5,'#ece6f6','rx="2"');
 if(!space&&level>=10) q+=pathFlag(105,roof-56)+pathFlag(166,roof-55);
 return G(x,y,1,q);
}

// ---- Characters ---------------------------------------------------------------
// Each friend keeps one face from hatching to the last stage.
// Both friends have the game's almond eye. d points to the outer corner.
const catEye={line:'#37307c',under:'#8583d2',ring:'#7a4a2a',honey:'#e7a23c',pupil:'#241a4a',slim:.33,tall:.6,thin:.74};
const almond=(x,y,w,h,d,look=0,{line='#5a2352',under='#a5508f',ring='#7a3a2c',honey='#e08a35',pupil='#34163f',slim=.36,tall=.52,thin=1}={})=>{const X=k=>n1(x+d*w*k),Y=k=>n1(y+h*k),lid='M'+X(-1)+' '+Y(.42)+'C'+X(-.7)+' '+Y(-1.1)+' '+X(.45)+' '+Y(-1.35)+' '+X(1)+' '+Y(-.3),c=x+look;
 return P(lid+'C'+X(.62)+' '+Y(1.02)+' '+X(-.4)+' '+Y(1.2)+' '+X(-1)+' '+Y(.42)+'Z','#fff8fd')+E(n1(c),Y(-.03),n1(h*.84),n1(h*.93),ring)+E(n1(c),Y(-.03),n1(h*.72),n1(h*.82),honey)+E(n1(c),Y(.34),n1(h*.56),n1(h*.44),'#ffd978')+E(n1(c),Y(-.03),n1(h*slim),n1(h*tall),pupil)+C(n1(c-h*.28),Y(-.38),n1(h*.22),'#ffffff')+C(n1(c+h*.3),Y(.3),n1(h*.1),'#ffffff')+
  L(lid+'L'+X(1.4)+' '+Y(-.85),line,n1(h*.3*thin))+L('M'+X(.68)+' '+Y(-.86)+'L'+X(1.02)+' '+Y(-1.5),line,n1(h*.2*thin))+L('M'+X(-.8)+' '+Y(.62)+'C'+X(-.3)+' '+Y(1.12)+' '+X(.5)+' '+Y(1)+' '+X(.95)+' '+Y(-.1),under,n1(h*.1))};
const gem=(x,y,r,a,b,c)=>P('M'+x+' '+n1(y-r*1.3)+'L'+n1(x+r)+' '+y+'L'+x+' '+n1(y+r*1.3)+'L'+n1(x-r)+' '+y+'Z',a)+P('M'+x+' '+n1(y-r*1.3)+'L'+x+' '+n1(y+r*.2)+'L'+n1(x-r)+' '+y+'Z',b)+P('M'+n1(x+r)+' '+y+'L'+x+' '+n1(y+r*1.3)+'L'+x+' '+n1(y+r*.2)+'Z',c);

function magicEgg(x,y,space,crack,id){
 const [a,b,c]=space?['#7c69d8','#b7a4f4','#eadfff']:['#c85fb0','#f39bd0','#ffd9ee'],sash=space?['#4aa3dc','#a8ecfb']:['#3f9f9a','#9fe8cf'];
 const shell='M0 -68C-26 -68 -45 -31 -45 -5C-45 26 -22 38 0 38S45 26 45 -5C45 -31 26 -68 0 -68Z',wave='M-45 -3Q-34 12 -22 6T0 6T22 6T45 -3Q45 9 40 19Q30 26 20 20T0 21T-20 20T-40 19Q-45 9 -45 -3Z';
 let q='<defs>'+rad('egg',id,[c,[b,.55],a],.38,.24,.85)+lin('sash',id,[sash[1],sash[0]],0,0,1,.2)+rad('nest',id,[['#2a2052',0,.42],['#2a2052',.5,.24],['#2a2052',1,0]])+'</defs>'+E(0,36,70,12,url('nest',id))+P(shell,url('egg',id))+
  P('M-41 17Q-30 26 -20 20T0 21T20 20T41 17Q33 38 0 38T-41 17Z',mix(a,'#5b2f8a',.25),'opacity=".55"')+P(wave,url('sash',id))+L('M-45 -3Q-34 12 -22 6T0 6T22 6T45 -3','#ffd98a',2.2)+L('M-40 19Q-30 26 -20 20T0 21T20 20T40 19','#ffd98a',2)+
  gem(0,11,9,'#ffc24f','#ffe9a0','#d98a34')+[[-28,29,3],[-10,33.5,2.8],[10,33.5,2.8],[28,29,3]].map(([u,v,r])=>E(u,v,r,n1(r*.8),'#fff2fa')).join('')+
  '<g transform="rotate(20 -17 -37)">'+E(-17,-37,6.4,14,'#ffffff','opacity=".88"')+C(-17,-15,2.8,'#ffffff','opacity=".8"')+'</g>'+sparkle(17,-46,.34,'#ffffff')+sparkle(29,-22,.42,'#ffffff')+sparkle(-33,-14,.34,'#ffffff')+sparkle(8,-22,.3,'#ffffff')+
  P('M34 -40C44 -22 47 2 38 20Q48 -2 34 -40Z','#ffffff','opacity=".35"');
 if(crack)q+=L('M-36 -29L-25 -20L-15 -31L-3 -18L9 -30L20 -19L36 -30','#ffffff',5,'opacity=".7"')+L('M-36 -29L-25 -20L-15 -31L-3 -18L9 -30L20 -19L36 -30',space?'#5a48a8':'#8f3f84',2.6)+sparkle(-52,-40,1,'#ffe9a0')+sparkle(46,-52,.85,'#ffe9a0')+sparkle(54,-20,.5,'#ffe9a0');
 return G(x,y,1,q)
}

function cutePurpleDragon(x,y,id,level=2){
 const body=url('young',id),sail=url('kite',id),line='#a8478f';
 // Scalloped wings on slim fingers.
 const littleWing=P('M-10 -14C-24 -40 -46 -56 -72 -58Q-64 -46 -67 -30Q-56 -35 -50 -20Q-40 -26 -33 -10Q-24 -14 -10 -4Z',sail)+P('M-10 -14C-24 -40 -46 -56 -72 -58Q-46 -48 -30 -30Q-18 -18 -10 -4Z','#ec94c2','opacity=".55"')+
  L('M-11 -12Q-34 -42 -72 -58M-22 -26Q-46 -40 -67 -30M-18 -18Q-36 -28 -50 -20','#ffe4f0',1.5,'opacity=".9"')+L('M-10 -14C-24 -40 -46 -56 -72 -58','#e274b4',3);
 let q='<defs>'+rad('young',id,['#ffc0e2',['#fb93cb',.5],'#cf5fab'],.4,.25,.85)+lin('kite',id,['#ffd9b8',['#f9a6c0',.55],'#d970b4'],0,0,1,.8)+lin('horn',id,['#fff3d0','#f4daa8','#dd9f63'],.6,0,.4,1)+'</defs>'+E(0,28,66,10.8,url('shade',id))+
  // Tail with a leafy fan.
  L('M10 17C34 24 62 14 64 -6',line,14,'opacity=".25"')+L('M8 16C34 23 62 13 63 -7','#ee82bf',12)+L('M14 13C36 18 56 10 59 -5','#ffb9dc',3.4,'opacity=".8"')+
  P('M63 -4Q48 -12 50 -28Q58 -28 61 -20Q62 -34 72 -40Q80 -30 75 -19Q82 -24 90 -20Q86 -6 63 -4Z','#e274b4')+P('M63 -6Q53 -14 54 -25Q61 -20 63 -6Q62 -24 71 -34Q77 -24 63 -6Q74 -19 85 -17Q79 -7 63 -6Z','#efb9db')+L('M63 -6L56 -21M63 -6L71 -29M63 -6L81 -15','#fff0f8',1.2,'opacity=".85"')+
  littleWing+flip(littleWing)+
  // Pear-shaped seat, cream belly, folded forepaws and round feet.
  P('M-9 -28C-13 -15 -25 -2 -24.4 13C-24 26 -12 30 0 30S24 26 24.4 13C25 -2 13 -15 9 -28Z',body)+P('M-8 -24Q-10 -8 -13 6Q-13 25 0 27Q13 25 13 6Q10 -8 8 -24Z','#fce0ed')+P('M-13 8Q-13 25 0 27Q13 25 13 8Q10 20 0 21Q-10 20 -13 8Z','#f3a8cf','opacity=".55"');
 if(level >= 4) q+=L('M-7.4 -4Q0 -1 7.4 -4M-9.4 4Q0 7.4 9.4 4M-9.6 12Q0 15.4 9.6 12','#edb5d5',2.1);
 const arm=P('M-14 -14C-22 -6 -23 4 -19 12Q-15 17 -10 13Q-7 8 -10 1Q-12 -6 -9 -13Z',body)+L('M-17 13.5l.6 -2.4M-13.6 14.6l0 -2.4',line,1,'opacity=".6"')+E(-13.5,27,10.4,6.2,'#d565ae')+E(-13.8,25.6,9.6,5.2,'#ff9fd2')+L('M-18.4 28.6v-2.6M-14 29.4v-2.6M-9.6 28.6v-2.6',line,1.2,'opacity=".7"');
 q+=arm+flip(arm);
 // Folded fins and slim horns, then a tapering head on top of them.
 const ear=P('M-22 -58Q-34 -76 -54 -82Q-50 -73 -57 -67Q-48 -63 -49 -54Q-38 -50 -23 -48Z','#d565ae')+P('M-24 -57Q-35 -71 -48 -76Q-46 -69 -51 -65Q-43 -61 -44 -56Q-36 -52 -25 -51Z','#ffd3e6')+L('M-26 -55L-46 -73M-26 -54L-48 -64M-26 -53L-43 -56','#f58ac3',1,'opacity=".8"')+
  P('M-19 -76Q-31 -90 -33 -110Q-23 -98 -10 -82Z',url('horn',id))+L('M-23.6 -84L-17.4 -88M-28 -93L-23.6 -96','#c98a5a',.9,'opacity=".5"');
 q+=ear+flip(ear);
 if(level >= 3) q+=P('M-12 -78Q-19 -90 -13 -98Q-3 -90 -3 -78ZM12 -78Q19 -90 13 -98Q3 -90 3 -78Z','#d95fa8')+P('M0 -76Q-8 -90 0 -108Q8 -90 0 -76Z','#f1b7d8')+P('M0 -78Q-4 -90 0 -102Q1 -88 0 -78Z','#ffffff','opacity=".6"');
 q+=P('M0 -86C-19 -86 -30 -73 -29.6 -57C-29.4 -47 -25 -41 -18 -37C-14 -28 -8 -22 0 -22S14 -28 18 -37C25 -41 29.4 -47 29.6 -57C30 -73 19 -86 0 -86Z',body)+E(-10,-76,10.6,5,'#ffffff','transform="rotate(-18 -10 -76)" opacity=".28"')+
  P('M-14.6 -33Q-8 -36 0 -35Q8 -36 14.6 -33Q9 -22.4 0 -22Q-9 -22.4 -14.6 -33Z','#ffe4f0')+P('M-3.4 -58Q-4.6 -46 -8 -40Q0 -44 8 -40Q4.6 -46 3.4 -58Q0 -61 -3.4 -58Z','#ffffff','opacity=".2"')+E(-21.6,-43.6,5,3,'#ff6fa8','opacity=".42"')+E(21.6,-43.6,5,3,'#ff6fa8','opacity=".42"')+
  C(-14.4,-52,9,'#b64aa6','opacity=".16"')+C(14.4,-52,9,'#b64aa6','opacity=".16"')+almond(-14.4,-51,9.6,8.4,-1,.8)+almond(14.4,-51,9.6,8.4,1,-.8)+C(-14.4,-47,1.4,'#e2b77c','opacity=".6"')+C(14.4,-47,1.4,'#e2b77c','opacity=".6"')+
  L('M-22 -66.6Q-16 -71.6 -8.6 -68M22 -66.6Q16 -71.6 8.6 -68','#a8488f',1.3)+E(-3.8,-34.6,1.4,.95,'#a8478f','transform="rotate(-24 -3.8 -34.6)"')+E(3.8,-34.6,1.4,.95,'#a8478f','transform="rotate(24 3.8 -34.6)"')+L('M-10.4 -30.4Q-6 -26.4 0 -26.4T10.4 -30.4','#8f2f6a',1.4)+
  gem(0,-74,3.8,'#ffc24f','#fff0b0','#d98a34')+sparkle(44,-88,.7,'#ffe9a0')+sparkle(-48,-90,.6,'#ffe9a0');
 // Keep every existing stage-specific unlock on the redrawn hatchling.
 if(level === 2) q+=[[-50,1],[42,-1]].map(([u,d])=>G(u,27,1,E(0,2,14,3,'#2a2052','opacity=".2"')+P('M-13 1L-11 -11L-6 -5L-1 -13L4 -5L9 -11L12 1Q0 6 -13 1Z','#ead7ee')+P('M-13 1L-12.4 -3Q0 1.4 11.4 -3L12 1Q0 6 -13 1Z','#7fd3c4')+L('M-12.4 -3Q0 1.4 11.4 -3','#ffd98a',1)+P('M'+(d*4)+' -5L'+(d*9)+' -11L'+(d*11)+' -4Z','#ffffff','opacity=".5"'))).join('');
 if(level >= 5) q+=L('M-30 -58L-48.6 -76M-30 -55L-51 -65M-30 -53L-44.6 -56M30 -58L48.6 -76M30 -55L51 -65M30 -53L44.6 -56','#fff2e1',2)+sparkle(76,-52,.8);
 return G(x,y,level >= 4 ? 1.10 : 1,q);
}

function magicDragon(x,y,id,level=10){
 // The grown dragon stands in profile and still turns to look at the player.
 const body=url('dragbody',id),sail=url('dragwing',id),line='#a8478f';
 let q='<defs>'+rad('dragbody',id,['#ffc6e4',['#fb93cb',.45],'#c9559f'],.4,.2,.95)+lin('dragwing',id,['#ffd9c0',['#f7a3c2',.45],'#c45aa8'],.9,0,.1,1)+lin('horn',id,['#fff3d0','#f6d79c','#dd9f63'],.6,0,.4,1)+'</defs>'+E(8,14,132,16.2,url('shade',id))+(level >= 10 ? C(22,-78,118,url('halo',id)) : '');
 // Tail: a long taper that curls up into a ribbed fan.
 q+=P('M44 -44C80 -24 112 -20 122 -44C128 -58 124 -70 128 -78L138 -74C142 -46 138 -6 98 1C74 5 54 0 40 -8Z','#e274b4')+P('M50 -36C82 -20 114 -18 126 -44Q130 -56 129 -72Q124 -70 122 -60C120 -30 92 -26 60 -38Z','#ffb3da','opacity=".7"')+
  [[62,-31],[76,-25.6],[90,-22.8],[103,-25],[113,-32]].map(([u,v],i)=>P('M'+(u-5)+' '+v+'l'+(4+i*1.4)+' -9l5 8.6Z','#c9559f')).join('')+
  P('M131 -70Q108 -80 108 -102Q119 -104 126 -94Q124 -112 137 -124Q150 -112 145 -95Q154 -104 164 -99Q162 -78 131 -70Z','#e274b4')+P('M131 -74Q116 -82 114 -97Q124 -92 131 -74Q129 -96 137 -115Q146 -98 131 -74Q146 -94 158 -93Q152 -80 131 -74Z','#ffc4e4')+L('M131 -74L118 -92M131 -74L137 -106M131 -74L152 -89','#fff0f8',1.6,'opacity=".9"');
 // Far wing first, then the near one across the back.
 if(level >= 7) q+=P('M13 -41 C13 -99 44 -150 100 -178Q94 -156 100 -134Q84 -132 82 -106Q66 -104 60 -76Q46 -72 40 -42Z','#b8509f')+P('M20 -44C22 -98 50 -146 96 -170Q88 -150 92 -138Q76 -132 75 -110Q58 -106 53 -78Q40 -72 34 -46Z','#e38fc6')+L('M20 -46Q34 -120 98 -174M26 -50Q48 -118 94 -136M30 -52Q50 -92 76 -108','#ffd3e6',2,'opacity=".75"')+L('M15 -44C16 -100 46 -150 100 -178','#d565ae',5);
 // Far legs stay in the shade.
 q+=P('M-22 -20L-24 8Q-30 14 -20 15H-4Q0 8 -4 -14ZM36 -22L38 6Q32 13 42 14H58Q62 6 58 -20Z','#c9559f');
 // Body, haunch and neck as one flowing shape.
 q+=P('M-50 -116C-50 -94 -45 -75 -24 -65C2 -56 30 -64 54 -50C72 -38 70 -8 50 0C26 8 -18 8 -40 -2C-60 -14 -62 -34 -66 -56C-70 -78 -78 -92 -80 -108Z',body)+
  P('M-70 -96C-66 -76 -64 -60 -60 -42C-56 -22 -46 -8 -30 0C-46 -2 -60 -16 -64 -36C-70 -62 -76 -78 -80 -104Z','#fff0f3')+L('M-73 -86L-66 -88M-70 -74L-62.6 -76M-67.4 -62L-60 -64M-65 -50L-57 -52M-62 -38L-54 -41M-57 -26L-49.6 -30','#f3a8cf',2.2)+
  P('M-20 -58C6 -54 30 -60 52 -46Q30 -52 6 -48Q-12 -48 -20 -58Z','#ffffff','opacity=".28"')+P('M-34 -2C-10 8 28 8 50 0Q58 -4 62 -12Q30 2 -10 -2Z','#a8478f','opacity=".25"');
 // The neck crest grows in with the mane.
 if(level >= 8) q+='<g transform="translate(-10 0)">'+P('M-43 -112Q-28 -116 -20 -108Q-28 -102 -37 -98Q-22 -101 -13 -92Q-22 -87 -31 -84Q-15 -86 -5 -77Q-14 -72 -23 -72Q-6 -73 6 -65Q-2 -58 -16 -61Q-34 -72 -43 -112Z','#c9449a')+P('M-41 -108Q-30 -112 -24 -107Q-31 -102 -39 -100ZM-36 -95Q-25 -97 -17 -91Q-24 -87 -33 -87ZM-29 -81Q-18 -83 -9 -76Q-17 -73 -25 -74Z','#e8a4cd')+'</g>';
 // Near legs with soft claws.
 q+=P('M-46 -34C-54 -20 -52 -8 -56 4Q-64 8 -62 14H-36Q-30 6 -30 -4C-24 -16 -26 -30 -34 -38Z',body)+P('M18 -36C6 -20 14 -6 16 2Q8 8 10 14H38Q44 6 44 -2C60 -14 58 -34 42 -42Q28 -46 18 -36Z',body)+E(30,-28,11,8,'#ffffff','opacity=".2"')+
  [[-59,12],[-50,13.6],[-41,13],[13,12],[22,13.6],[31,13]].map(([u,v])=>P('M'+(u-3.6)+' '+(v-3)+'Q'+u+' '+(v-7)+' '+(u+3.6)+' '+(v-3)+'Q'+(u+1)+' '+(v+3.4)+' '+(u-2.4)+' '+(v+2.6)+'Z','#fff3d8')).join('');
 if(level >= 7) q+=P('M4 -46C22 -92 66 -118 118 -112Q106 -98 110 -80Q92 -84 84 -60Q70 -68 60 -42Q46 -50 34 -26Q16 -28 4 -46Z',sail)+P('M4 -46C22 -92 66 -118 118 -112Q78 -98 56 -72Q38 -50 34 -26Q16 -28 4 -46Z','#e274b4','opacity=".4"')+L('M12 -48Q46 -98 116 -111M20 -44Q56 -82 109 -81M26 -40Q50 -64 83 -61','#fff0f3',2.2,'opacity=".85"')+L('M5 -47C22 -92 66 -118 118 -112','#d565ae',5.4)+C(6,-46,6,'#fb93cb')+L('M52 -84h.1M74 -92h.1M64 -70h.1M90 -92h.1M48 -62h.1','#fff3d0',3.2,'opacity=".9"');
 if(level < 7) q+='<g transform="translate(-6 -6) scale(-1 1)">'+P('M-22 -34 Q-34 -76 -80 -92Q-72 -78 -74 -64Q-60 -66 -54 -48Q-44 -52 -36 -30Z',sail)+L('M-24 -36Q-44 -72 -78 -90M-28 -36Q-52 -62 -73 -64','#fff0f3',1.8,'opacity=".85"')+L('M-22 -34Q-34 -76 -80 -92','#d565ae',4)+'</g>';
 if(level >= 9) q+=[[-12,-44],[2,-48],[16,-46],[-8,-32],[8,-36],[-2,-22],[50,-24],[46,-12]].map(([u,v])=>E(u,v,4.4,3,'#ffe1f0')+E(u-.8,v-.8,2.2,1.2,'#ffffff')).join('');
 // Head, turned three quarters: swept horns, a folded fin, a slim muzzle.
 q+=P('M-84 -168C-88 -190 -80 -208 -62 -224C-66 -206 -68 -190 -68 -172Z',url('horn',id))+P('M-60 -170C-55 -192 -40 -208 -16 -219C-28 -203 -38 -186 -42 -162Z',url('horn',id))+L('M-85 -184L-70 -186M-81 -198L-71 -200M-54 -184L-42 -177M-46 -195L-36 -189','#c98a5a',1.2,'opacity=".45"')+
  P('M-42 -152C-28 -168 -10 -177 12 -177Q3 -168 2 -161Q10 -158 13 -150Q0 -149 -5 -143Q-2 -138 -4 -131Q-24 -130 -42 -138Z','#d565ae')+P('M-40 -149C-27 -163 -12 -170 3 -172Q-4 -165 -4 -158Q3 -155 6 -152Q-5 -150 -10 -144Q-8 -140 -9 -135Q-26 -134 -40 -140Z','#ffd3e6')+L('M-36 -147L-2 -169M-35 -145L1 -153M-35 -142L-11 -137','#f58ac3',1.3,'opacity=".8"')+
  P('M-62 -178C-83 -179 -95 -167 -99 -152C-104 -142 -116 -137 -122 -128C-127 -119 -121 -111 -110 -109C-96 -107 -86 -106 -74 -107C-52 -108 -36 -124 -35 -147C-35 -166 -46 -177 -62 -178Z',body)+E(-62,-169,15,5.6,'#ffffff','transform="rotate(-4 -62 -169)" opacity=".28"')+
  P('M-84 -158C-92 -146 -104 -138 -113 -131Q-100 -132 -90 -140Q-82 -148 -84 -158Z','#ffffff','opacity=".24"')+P('M-123 -119C-110 -110 -92 -112 -78 -120C-70 -116 -66 -112 -62 -108.6C-78 -105.6 -96 -106 -110 -109C-118 -110.4 -123 -114 -123 -119Z','#ffe9ee')+E(-52,-127,7.4,4.6,'#ff6fa8','opacity=".4"')+
  E(-64,-147,15,12,'#b64aa6','opacity=".16"')+almond(-94,-149,5.6,8.6,-1,-.6)+almond(-65,-146,12,10,1,-1.6)+L('M-99 -165Q-94 -169.6 -89 -166.6M-75 -164Q-63 -171 -50 -162','#a8488f',1.7)+
  E(-116.4,-128.6,1.9,1.2,'#a8478f','transform="rotate(-30 -116.4 -128.6)"')+E(-107,-129,1.9,1.2,'#a8478f','transform="rotate(20 -107 -129)"')+L('M-122.6 -119.6C-110 -111 -92 -112.6 -78 -120.6Q-74 -123 -72 -126.4','#8f2f6a',1.9);
 if(level >= 10) q+=gem(-82,-165,5.4,'#edc98d','#fff3c0','#d98a34')+sparkle(-128,-190,1,'#ffe9a0')+sparkle(156,-134,.9,'#ffe9a0')+sparkle(30,-160,.8,'#ffe9a0')+sparkle(-118,-60,.6,'#ffe9a0');
 return G(x,y,level === 6 ? .77 : .88,q)
}

// A wing as in the game: an arm bent at the wrist, long flight feathers fanning
// from it and two rows of coverts. It opens to the left; L is its size.
function plumage(id,x,y,L_,turn=0){
 const arm=t=>[x-L_*(.56*t*(1-t)+.82*t*t),y-L_*(1.06*t*(1-t)+.8*t*t)];
 const row=(n,long,less,w,fill,line)=>{let q='';for(let i=n-1;i>=0;i--){const f=i/(n-1),[u,v]=arm(1-f*.86),a=1.02-f*1.42,l=(long-f*less)*L_,W=w*L_,c=-cos(a),k=-sin(a),at=(m,o)=>n1(u+c*m*l+k*o*W)+' '+n1(v+k*m*l-c*o*W);
  q+=P('M'+at(0,0)+'C'+at(.4,1.1)+' '+at(.92,1.5)+' '+at(1,.35)+'C'+at(.96,-.7)+' '+at(.5,-1)+' '+at(0,0)+'Z',fill,'stroke="'+line+'" stroke-width=".8"')+(line==='#9aa0ec'&&i<6?L('M'+at(.42,.2)+'Q'+at(.7,.45)+' '+at(.92,.3),'#ffffff',n1(L_*.013),'opacity=".85"'):'')}return q};
 return '<g transform="rotate('+turn+' '+x+' '+y+')">'+row(10,1.08,.36,.15,url('plume',id),'#9aa0ec')+row(8,.66,.2,.13,url('covert',id),'#a9b0f2')+row(7,.4,.12,.11,'#f3efff','#c3c6f8')+
  L('M'+x+' '+y+'Q'+arm(.42).map(n1).join(' ')+' '+arm(.95).map(n1).join(' '),'#c9d2ff',n1(L_*.09))+L('M'+x+' '+(y-1)+'Q'+arm(.42).map(n1).join(' ')+' '+arm(.92).map(n1).join(' '),'#f1f2ff',n1(L_*.035))+'</g>'
}
// The cat's face around (0,0): a small heart shape under tall ears, shared by
// the kitten, the seated and the grown cat.
function face(id,big){
 const ear=P('M-26 -6C-31 -24 -33 -44 -30 -58C-18 -50 -8 -38 -5 -23Z',url('fur',id))+P('M-24.4 -13C-28 -28 -29 -40 -27.6 -50C-19 -43 -12 -34 -9 -23Z',big?'#efb9d3':'#f7a6c6')+P('M-22 -14Q-23 -26 -21.6 -35Q-17 -28 -15 -20ZM-18 -16Q-16 -25 -13.4 -30Q-11 -24 -11 -19Z','#fff6fc','opacity=".9"');
 const lock=big?'':P('M-24 4Q-30 11 -38 12Q-31 16 -23 13ZM-20 11Q-25 18 -32 20.6Q-23 22 -15 17Z','#b9c5fb');
 const whisker=L('M-9 13.6Q-22 9 -36 11M-9 15.4Q-22 14 -35 18.6M-8.6 17Q-19 19 -30 26','#ffffff',.9,'opacity=".9"');
 return ear+flip(ear)+lock+flip(lock)+
  P('M0 -27.4C-17 -27.4 -28.6 -17 -28.4 -2C-28.2 7.4 -22 12.6 -15.6 16.4C-11 22.6 -6 26 0 26S11 22.6 15.6 16.4C22 12.6 28.2 7.4 28.4 -2C28.6 -17 17 -27.4 0 -27.4Z',url('fur',id))+E(-8,-19,11,4.6,'#ffffff','transform="rotate(-16 -8 -19)" opacity=".28"')+
  // Violet round the eyes, a slim blaze, a pearl muzzle and a breath of blush.
  C(-14.4,-2.6,9.4,'#6f6bd0','opacity=".17"')+C(14.4,-2.6,9.4,'#6f6bd0','opacity=".17"')+P('M0 -14Q-2.6 -2 -5 7H5Q2.6 -2 0 -14Z','#fff3fb','opacity=".5"')+
  P('M-11.6 14.4Q-9.6 8.6 -4 8.8Q0 6.4 4 8.8Q9.6 8.6 11.6 14.4Q8.6 24.8 0 25.4Q-8.6 24.8 -11.6 14.4Z','#fff3fb')+E(-19,9.4,5,3,'#ff7fb0','opacity=".42"')+E(19,9.4,5,3,'#ff7fb0','opacity=".42"')+
  almond(-13,-1.4,10,8.8,-1,.7,catEye)+almond(13,-1.4,10,8.8,1,-.7,catEye)+L('M-20.6 -15.6Q-14.6 -20 -8 -17.4M20.6 -15.6Q14.6 -20 8 -17.4','#7577cf',1.2)+
  P('M-3.2 9.4Q0 7.8 3.2 9.4Q2.6 12.2 0 13.4Q-2.6 12.2 -3.2 9.4Z','#ee6f9e')+L('M0 13.4V15.6M0 15.6Q-2.4 19 -6.8 16.8M0 15.6Q2.4 19 6.8 16.8','#6a4a92',1.2)+whisker+flip(whisker)+
  // The forelock is swept up between the ears.
  P('M-8 -25Q-14 -33 -10.6 -41Q-6 -37 -3 -27ZM8 -25Q14 -33 10.6 -41Q6 -37 3 -27Z','#e4e0ff')+P('M-1 -23C-8 -29 -7 -40 3.4 -46C2.6 -42 8 -38 6.4 -31Q5 -26 -1 -23Z','#ffffff')
}
const fur=id=>'<defs>'+rad('fur',id,['#dfe8ff',['#aab8f6',.5],'#7a7ed8'],.4,.22,.9)+lin('plume',id,['#fbd7f0',['#dcd8ff',.45],'#a3abf4'],0,0,.9,1)+lin('covert',id,['#f2f0ff','#b3bffa'],0,0,.9,1)+lin('brush',id,['#fff2fb',['#f9b4da',.45],['#d9a9e6',.75],'#a9b6f8'])+'</defs>';
// The bib hangs in soft locks that gather to a point.
const ruff=(x,y,s)=>G(x,y,s,P('M-12 -12Q-17 -5 -14 2Q-13 6 -10 6Q-10 12 -6 13Q-4 19 0 22Q4 19 6 13Q10 12 10 6Q13 6 14 2Q17 -5 12 -12Q0 -6 -12 -12Z','#fff8fe')+L('M-10 -4Q-9 1 -10 5M-5 -2Q-4 6 -6 12M5 -2Q4 6 6 12M10 -4Q9 1 10 5M0 2V10','#dcd3f6',1));
// The tail: a dark edge, the coat and a pale upper light, then the brush.
const tail=(d,w)=>L(d,'#7f86e0',w)+L(d,'#a9b6f8',n1(w*.7))+L(d,'#cdd6ff',n1(w*.2),'opacity=".7"');
const brush=(id,x,y,s,tip='#ffffff')=>G(x,y,s,P('M-3.6 14C-10 7 -15 -4 -11 -17C-7 -29 7 -37 25 -32Q19 -29 20 -24Q15 -24 17 -17C18 -5 11 8 3.8 14Z',url('brush',id))+P('M-1 8C-9 -4 -7 -20 9 -29C2 -17 2 -4 2 9ZM5 7C5 -6 8 -17 16 -25C14 -12 12 -2 5 7Z',tip,'opacity=".55"'));
const toes=(xs,y)=>L(xs.map(x=>'M'+x+' '+y+'v-2.6').join(''),'#7a7ed8',1.1);
// Seated upright on slim forelegs, for the kitten and the seated cat.
function seated(id,chest){
 const haunch=P('M-9 -6C-23 -4 -30 11 -26 22Q-22 28.6 -4 28Z',url('fur',id))+E(-19.6,25.6,8.6,4,'#dfe2ff')+L('M-22 2Q-27 11 -24.6 20','#ffffff',1.6,'opacity=".3"');
 const leg=P('M-11.4 -16C-13 2 -9.4 10 -10.6 20Q-14.4 28 -7 28.4Q-.8 28.4 -1.2 21Q-2 4 -.4 -14Z',url('fur',id))+P('M-10.4 14Q-6 11.6 -1.3 14Q-1 18 -1.2 21Q-.8 28.4 -7 28.4Q-14.4 28 -10.6 20Q-10.2 17 -10.4 14Z','#fbf9ff');
 return haunch+flip(haunch)+P('M-7.6 -46C-7 -32 -15 -24 -14.6 -10C-14.4 4 -9 14 0 16S14.4 4 14.6 -10C15 -24 7 -32 7.6 -46Z',url('fur',id))+leg+flip(leg)+L('M0 -8V19','#8f98ea',.8,'opacity=".7"')+toes([-8.6,-5.2,5.2,8.6],27.6)+ruff(0,-20,chest)
}
function babyCat(x,y,id){
 const wing=plumage(id,-7,-14,31,4);
 return G(x,y,1,fur(id)+E(0,26,48,8.6,url('shade',id))+wing+flip(wing)+tail('M12 21C38 27 56 14 51 -6C48 -18 48 -24 51 -32',7.4)+brush(id,51,-38,.72,'#eed9ef')+
  seated(id,.86)+'<g transform="translate(0 -54) scale(.96)">'+face(id,true)+'</g>'+E(0,-56,0,0,'#e7be76')+E(0,-20,0,0,'#f6e8f2'));
}
function cat(x,y,s,late,id){
 // Seated, with short feathers first and broad fans once they have grown.
 const wing=plumage(id,-12,-22,late?68:71);
 let p=fur(id)+E(4,33,72,12.4,url('shade',id));
 if(late)p+=C(0,-56,118,url('halo',id));
 p+=late?wing+flip(wing):G(0,-19,.61,wing+flip(wing));
 p+=tail('M16 26C58 34 86 16 78 -12C73 -30 72 -38 77 -50',10.6)+brush(id,77,-59,1.08)+G(0,-2,1.24,seated(id,1));
 if(late)p+=L('M-10.4 -46Q0 -39.6 10.4 -46','#7d6eaf',4.4)+L('M-7.4 -44h.1M-3 -42.8h.1M3 -42.8h.1M7.4 -44h.1','#ffe39a',1.9);
 p+='<g transform="translate(0 -74) scale(1.08)">'+face(id)+'</g>';
 if(late)p+=gem(0,-34,5.8,'#ffc24f','#fff0b0','#d98a34')+gem(0,-94,4.4,'#ffc24f','#fff0b0','#d98a34')+sparkle(-58,-114,.9,'#fff3c3')+sparkle(58,-122,.95,'#fff3c3')+sparkle(108,-58,.8,'#fff6d9');
 return G(x,y,s,p)
}
function matureCat(x,y,id,level=10){
 // Standing side-on on slender legs, both wings raised behind the shoulders.
 let q=fur(id)+E(6,15,104,14.6,url('shade',id))+(level >= 10 ? C(6,-66,124,url('halo',id)) : '');
 const left=plumage(id,-26,-50,70,4),right='<g transform="translate(6 0) scale(-1 1)">'+plumage(id,-14,-50,68,14)+'</g>';
 q+=level >= 7 ? left+right : '<g transform="translate(0 -10) scale(.72)">'+left+right+'</g>';
 q+=tail('M56 -42C88 -24 110 -36 106 -62C104 -78 102 -84 106 -96',11)+brush(id,106,-104,1.12)+
  // Far legs in the shade, then neck, body and haunch as one line.
  P('M-34 -34C-30 -18 -31 -8 -33 4Q-39 9 -37 14H-22Q-18 9 -21 3C-20 -10 -14 -20 -14 -34ZM42 -34C46 -20 50 -10 48 3Q43 9 45 14H60Q63 9 60 2C60 -10 64 -20 62 -36Z','#7f84de')+P('M-34 5Q-39 9 -37 14H-22Q-18 9 -21 3ZM48 4Q43 9 45 14H60Q63 9 60 2Z','#cfd3fb')+
  P('M-51 -92C-52 -76 -62 -58 -58 -42C-54 -26 -38 -22 -20 -26C2 -31 20 -31 32 -24C46 -17 64 -22 66 -40C67 -56 54 -64 38 -61.6C20 -59 4 -57 -10 -59C-24 -62 -31 -76 -31 -92Z',url('fur',id))+P('M-14 -57Q14 -53 44 -60Q22 -49 -6 -52Z','#ffffff','opacity=".32"')+P('M-46 -26Q-20 -20 0 -29Q18 -32 32 -24Q12 -26 -4 -24Q-26 -18 -46 -26Z','#7a7ed8','opacity=".3"')+
  P('M-57 -44C-56 -24 -50 -12 -53 2Q-60 8 -58 14H-41Q-36 9 -39.6 2C-38 -12 -33 -22 -31 -36ZM30 -46C20 -30 32 -18 35 -8Q38 -2 34 3Q28 9 30 14H48Q52 9 49 2C48 -10 64 -20 66 -38C62 -56 38 -60 30 -46Z',url('fur',id))+
  P('M-53 -3Q-46 -5.4 -40.2 -3L-39.6 2Q-36 9 -41 14H-58Q-60 8 -53 2ZM36 -2Q42 -5 48.4 -3L49 2Q52 9 48 14H30Q28 9 34 3Q36.4 .6 36 -2Z','#fbf9ff')+toes([-53,-48.4,35,39.6],13.6)+L('M34 -48Q26 -34 34 -22','#ffffff',1.8,'opacity=".3"');
 // Stripes follow the curve of the flank, tapered at both ends.
 if(level >= 8) q+=P([-13,2,17,56].map(u=>'M'+u+' -57Q'+(u-3)+' -46 '+(u+5)+' -36Q'+(u+3)+' -47 '+u+' -57Z').join(''),'#e4d5f3','stroke="#e4d5f3" stroke-width="1.4"');
 q+=ruff(-42,-50,1.3);
 if(level >= 9) q+=L('M-53 -73.4Q-41 -66.6 -29 -73.4','#8173b5',4.8)+L('M-49.6 -71.2h.1M-45 -69.8h.1M-37 -69.8h.1M-32.4 -71.2h.1','#ffe39a',2);
 q+='<g transform="translate(-41 -98) scale(1.08)">'+face(id)+'</g>';
 if(level >= 9) q+=gem(-41,-60.4,6,'#ffc24f','#fff0b0','#d98a34');
 if(level >= 10) q+=gem(-41,-118,4.8,'#f8d58d','#fff3c0','#e2a04a')+sparkle(126,-138,.95,'#ffe9a0')+sparkle(-112,-146,.8,'#ffe9a0')+sparkle(28,-152,.7,'#ffe9a0');
 return G(x,y,.88,q)
}
function creature(space,level,id){
 if (level < 2) return magicEgg(430,274,space,level === 1,id);
 if(!space) return level < 6 ? cutePurpleDragon(434,278,id,level) : magicDragon(441,278,id,level);
 if(level===2) return babyCat(438,278,id)+[385,488].map(x=>G(x,305,1,P('M-13 1L-11 -11L-6 -5L-1 -13L4 -5L9 -11L12 1Q0 6 -13 1Z','#e7d9f2')+P('M-13 1L-12.4 -3Q0 1.4 11.4 -3L12 1Q0 6 -13 1Z','#8fdcf5')+L('M-12.4 -3Q0 1.4 11.4 -3','#ffd98a',1))).join('');
 if(level===3) return babyCat(438,278,id)+sparkle(478,196,.8)+P('M438 214 l5 -5l-5 -7l-5 7Z','#ffc24f')+P('M438 214 l-5 -5l5 -7Z','#fff0b0');
 if(level<6) return cat(437,259,.88,level===5,id);
 return matureCat(440,278,id,level);
}

function garden(space,level){
 if(!level) return {back:'',front:''};
 let firs='',back='',front=level===1?sproutFirst(539,307,space):flower(539,303,.8,space?'#e9acd4':'#efd187');
 if(level>=3) front+=flower(486,322,.78,'#e8a9c2')+flower(508,313,.6,'#b6a0dd');
 if(level>=4) front+=mushrooms(426,328,space);
 if(level>=5) firs+=treeNew(605,276,.6,space);
 if(level>=6) front+=gems(609,305,.56,space?'#91dcd6':'#9abbdc');
 if(level>=7) front+=pondNew(546,320,.6,space);
 if(level>=8) back+=arch(572,287,.8,space);
 if(level>=9) {firs+=treeNew(292,276,.56,space);back+=butterfly(575,199,space)}
 if(level>=10) {
   firs=treeNew(542,262,.62,space)+firs;
   back+=sparkle(572,160,.72)+sparkle(510,145,.56);
   front+=waterfall(space)+flower(588,322,.92,space?'#dda2fa':'#ffd5a8')+
     sparkle(609,268,.9)+sparkle(622,284,.6)+gems(299,331,.42,'#d0b9df');
   for(let k=0;k<7;k++) front+=flower(35+k*48,n1(edge(35+k*48)-6-(k%2)*5),.66,
     ['#e9b1c8','#f2d49e','#c2b0e9','#c3e0d2'][k%4],k%2?'tulip':'daisy');
 }
 return {back:firs+back,front};
}
const levelOf=value=>Number.isFinite(value)?Math.max(0,Math.min(10,Math.floor(value))):0;
const layer=(part,content)=>content?'<g class="world-layer world-layer--'+part+'" data-world-part="'+part+'">'+content+'</g>':'';

// Everything that the second chapter draws with (worlds-two.js).
const kit={n1,C,E,P,R,L,G,flip,url,sparkle,dice,mix,vivid,lin,rad,tones,defs,cloud,smooth,near,edge,rimAt,backdrop,island,petals,points,bloom,flower,prism,gems,arch,treeNew,pondNew,sproutFirst,mushrooms,butterfly,road,lane,spur,room,windowArt,wallArt,rug,soft,bed,lamp,sofa,table,chair,dresser,shelf,pathFlag,spire,towers,gables,pylons,saucer,almond,gem,magicEgg,creature,layer};

/** Return a same-origin, dependency-free SVG illustration. Only fixed local artwork is emitted.
 *  `extend` draws the stages past ten and returns nothing for all the others. */
export function renderWorld(student, levels={}, extend){
 const later=extend?.(kit,student,levels);
 if(later) return later;
 const space=student!=='advanced';
 const m=levelOf(levels?.math), e=levelOf(levels?.english), r=levelOf(levels?.reading);
 const id=(space?'u':'s')+'-'+m+'-'+e+'-'+r;
 const g=garden(space,r);
 const art=emptySurface(space,id)+(e>=4?road(space):'')+
   layer('garden-back',g.back)+layer('home',home(60,281,e,space,id))+
   layer('character',m?creature(space,m,id):magicEgg(320,274,space,false,id))+
   layer('garden',g.front);
 return '<svg class="world-scene" viewBox="0 0 640 400" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="'+
   (space?'עולם החלל של החתול המכונף':'ממלכת ההרים של הדרקונית הסגולה')+'">'+art+'</svg>';
}
