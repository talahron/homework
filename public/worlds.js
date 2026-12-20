// Original vector worlds adapted from the approved cutaway sketches.
const C=(x,y,r,f,a='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" '+a+'/>';
const E=(x,y,rx,ry,f,a='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" '+a+'/>';
const P=(d,f,a='')=>'<path d="'+d+'" fill="'+f+'" '+a+'/>';
const R=(x,y,w,h,f,a='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'" '+a+'/>';
const G=(x,y,s,v)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+v+'</g>';
const sparkle=(x,y,s,f='#fff1b5')=>G(x,y,s,P('M0 -9 Q1 -2 9 0 Q1 2 0 9 Q-2 2 -9 0 Q-2 -2 0 -9Z',f));

function defs(id,space){return '<defs><linearGradient id="sky'+id+'" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="'+(space?'#11172d':'#26345c')+'"/><stop offset=".52" stop-color="'+(space?'#383268':'#6675a2')+'"/><stop offset="1" stop-color="'+(space?'#ca8ba9':'#f0b9a7')+'"/></linearGradient><linearGradient id="ground'+id+'" x2="0" y2="1"><stop stop-color="'+(space?'#9f87c5':'#788fa2')+'"/><stop offset="1" stop-color="'+(space?'#49416e':'#38495d')+'"/></linearGradient><linearGradient id="wing'+id+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+(space?'#e6e4ff':'#6aa8a9')+'"/><stop offset=".55" stop-color="'+(space?'#9da6da':'#3e777e')+'"/><stop offset="1" stop-color="'+(space?'#645994':'#253c62')+'"/></linearGradient><linearGradient id="body'+id+'" x1="0" y1="0" x2="1" y2=".8"><stop stop-color="'+(space?'#f1e2ec':'#83c9b7')+'"/><stop offset=".6" stop-color="'+(space?'#aab5dc':'#3c8e88')+'"/><stop offset="1" stop-color="'+(space?'#717eb2':'#25505e')+'"/></linearGradient><linearGradient id="stone'+id+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+(space?'#d5dbeb':'#aab8c9')+'"/><stop offset="1" stop-color="'+(space?'#637ca5':'#586c8b')+'"/></linearGradient><radialGradient id="halo'+id+'"><stop stop-color="#f8d888" stop-opacity=".6"/><stop offset="1" stop-color="#f8d888" stop-opacity="0"/></radialGradient></defs>'}

function starfield(id,space,late){
 let s='';for(let i=0;i<48;i++){const x=12+(i*97)%618,y=9+(i*53)%158,r=i%7===0?1.6:.65;s+=C(x,y,r,i%4===0?'#f9dca8':'#fff','opacity="'+(i%4===0?.9:.38)+'"')}
 if(late)s+=sparkle(560,48,1.1,'#fff4c5')+sparkle(330,28,.75,'#f8d99a')+sparkle(68,71,.6,'#fcf1dc');
 return s
}

function pathFlag(x,y){return P('M'+x+' '+y+' v-13','none','stroke="#f4d89f" stroke-width="1.5"')+P('M'+x+' '+(y-13)+' l18 4 l-18 5Z','#b38bc3')}

function flower(x,y,s,c){
 return G(x,y,s,P('M0 8 Q0 -9 2 -20 M0 -1 Q-15 -8 -12 -14 Q0 -15 0 -1 M1 -4 Q14 -15 15 -6 Q7 3 1 -4','none','stroke="#91b9aa" stroke-width="2.3" stroke-linecap="round"')+P('M2 -20 C-12 -29 -7 -38 2 -32 C9 -43 19 -31 12 -23 C20 -14 8 -11 2 -20Z',c,'stroke="#f2d9ed77" stroke-width="1"')+C(3,-25,3,'#ffe1a3'))
}

function gems(x,y,s,c){return G(x,y,s,E(0,9,20,5,'#35465b40')+P('M-15 6 L-22 -13 L-11 -31 L1 -13 L-3 7Z',c,'stroke="#d2e5f177" stroke-width="1"')+P('M-11 -31 L-9 -7 L-3 7 L1 -13Z','#ffffff30')+P('M4 7 L0 -20 L12 -45 L24 -16 L18 7Z',c,'stroke="#e0f0f777" stroke-width="1"')+P('M12 -45 L14 -13 L18 7 L24 -16Z','#ffffff3b')+sparkle(14,-48,.54,'#faf5dd'))}

function cat(x,y,s,late,id){
 let p=E(0,26,70,14,'#342c5a46');
 if(late)p+=C(0,-62,100,'url(#halo'+id+')');
 // two tapered feathered wings rather than cartoon rounded wings
 function wing(dir){
 let w=P('M-18 -35 Q-36 -94 -112 -129 Q-119 -100 -90 -83 Q-112 -92 -107 -69 Q-90 -48 -66 -48 Q-87 -56 -80 -36 Q-56 -19 -35 -22 L-23 -11Z','url(#wing'+id+')','stroke="#7485b9" stroke-width="2.2" stroke-linejoin="round"')+
  P('M-23 -16 Q-58 -66 -107 -118 M-36 -30 Q-69 -68 -93 -83 M-49 -43 Q-70 -55 -90 -58','none','stroke="#f0eaff" stroke-width="1.7" opacity=".73" stroke-linecap="round"');
 return '<g transform="scale('+dir+' 1)">'+w+'</g>'
 }
 p+=late?wing(1)+wing(-1):G(0,-19,.61,wing(1)+wing(-1));
 p+=P('M31 15 Q88 32 101 -7 Q108 -29 88 -38 Q69 -46 62 -29 Q82 -36 86 -18 Q90 6 36 -1Z','url(#body'+id+')','stroke="#7788b5" stroke-width="2.1"')+
 P('M89 -38 Q76 -48 68 -42 Q58 -34 62 -29 Q82 -35 84 -24Z','#f2d8ed')+
 P('M-24 -26 Q-40 -7 -29 14 Q-18 31 21 23 Q41 17 32 -5 Q23 -28 13 -36Z','url(#body'+id+')','stroke="#7889b9" stroke-width="2.5"')+P('M-17 -29 Q-12 2 -6 13 Q11 22 20 9 Q18 -5 12 -28Z','#f0e1ec','opacity=".88"')+
 P('M-22 4 Q-30 20 -23 25 H-9 Q-6 16 -10 6 M17 6 Q28 18 19 25 H5 Q3 15 7 6','url(#body'+id+')','stroke="#798ab7" stroke-width="1.8"')+
 // feline tapered jaw and deliberately adult almond-shaped eyes
 P('M-40 -49 L-45 -101 Q-23 -91 -14 -73 Q0 -81 14 -73 Q23 -91 45 -101 L40 -49 Q31 -27 0 -22 Q-31 -27 -40 -49Z','url(#body'+id+')','stroke="#7586b4" stroke-width="2.6" stroke-linejoin="round"')+
 P('M-39 -91 L-22 -73 L-36 -65Z','#e7afcb')+P('M39 -91 L22 -73 L36 -65Z','#e7afcb')+
 P('M-31 -55 Q-18 -66 -8 -53 Q-21 -45 -31 -55Z','#e7c785','stroke="#455a88" stroke-width="1.6"')+P('M31 -55 Q18 -66 8 -53 Q21 -45 31 -55Z','#e7c785','stroke="#455a88" stroke-width="1.6"')+E(-19,-55,2.1,6,'#303957')+E(19,-55,2.1,6,'#303957')+C(-21,-57,1.3,'#fff')+C(17,-57,1.3,'#fff')+
 P('M-19 -38 Q-6 -45 0 -38 Q6 -45 19 -38 Q13 -26 0 -26 Q-13 -26 -19 -38Z','#f7e9f2')+P('M-5 -38 Q0 -41 5 -38 L0 -34Z','#876e95')+
 P('M0 -34 q-4 6 -9 3 M0 -34 q4 6 9 3 M-20 -38 l-15 -3 m15 7 l-16 1 m56 -5 l15 -3 m-15 7 l16 1','none','stroke="#7885a3" stroke-width="1.35" stroke-linecap="round"');
 if(late){
  p+=P('M0 -78 L6 -69 L0 -60 L-6 -69Z','#f4ce8e','stroke="#b29bc1" stroke-width="1.3"')+P('M-19 -23 Q0 -11 19 -23 L18 -17 Q0 -7 -18 -17Z','#7d6eaf')+P('M0 -14 l6 7 l-6 7 l-6 -7Z','#f6d88f','stroke="#ae93c2" stroke-width="1"')+sparkle(-55,-96,.7,'#fff3c3')+sparkle(75,-98,.75,'#fff3c3')+sparkle(101,-43,.8,'#fff6d9');
 }
 return G(x,y,s,p)
}

function room(x,y,w,h,space,id){
 const wall=space?'#b8c2df':'#d9c7b3',side=space?'#7b8db7':'#9d94a1',floor=space?'#8e9ac5':'#b59980';
 let q=R(0,0,w,h,wall,'rx="3" stroke="#69788e" stroke-width="1.5"')+P('M0 0 L-17 13 V'+(h+9)+' L0 '+h+'Z',side,'stroke="#66798f" stroke-width="1.5"')+
 P('M0 '+h+' H'+w+' l19 14 H-17 Z',floor,'stroke="#66798f" stroke-width="1.5"');
 for(let k=0;k<5;k++)q+=P('M'+(k*w/5)+' '+h+' l3 14','none','stroke="#e1d5c8" stroke-width=".8" opacity=".6"');
 q+=R(0,0,w,6,space?'#8b9bc1':'#bba594','rx="2"')+R(0,h-5,w,5,space?'#7786ab':'#aa947e');
 return G(x,y,1,q)
}

function windowArt(x,y,s,space){
 let q=R(-15,-21,30,42,space?'#5b6899':'#7893ad','rx="'+(space?12:3)+'" stroke="#65738c" stroke-width="2"')+C(2,-10,6,space?'#e8bed7':'#f8dcaa')+P('M-12 10 L-2 -1 L6 11 L12 4 V17H-12Z',space?'#9ba4d0':'#b0bfbd')+P('M0 -19 V19 M-13 0H13','none','stroke="#d8e3ed" stroke-width="1.5"')+R(-20,20,40,4,'#7c829d','rx="1"');
 return G(x,y,s,q)
}

function rug(x,y,s,c){return G(x,y,s,E(0,0,48,14,c,'stroke="#efe2d0" stroke-width="2"')+E(0,0,36,9,'none','stroke="#f0dfcda1" stroke-width="1.5"')+P('M-12 0 L0 -5 L12 0 L0 5Z','#eaebd899'))}

function sofa(x,y,s,c){return G(x,y,s,E(0,8,48,8,'#494d7830')+R(-42,-22,84,32,'#687087','rx="7"')+R(-39,-39,78,31,c,'rx="10" stroke="#6d7896" stroke-width="1.7"')+R(-36,-16,35,17,c,'rx="5"')+R(1,-16,35,17,c,'rx="5"')+R(-47,-24,13,30,c,'rx="6" stroke="#6d7896" stroke-width="1.4"')+R(34,-24,13,30,c,'rx="6" stroke="#6d7896" stroke-width="1.4"')+R(-35,9,5,8,'#79665f')+R(30,9,5,8,'#79665f')+R(-29,-31,18,15,'#e3b9a9','rx="5" transform="rotate(-9 -20 -24)"')+R(10,-30,18,15,'#e8d7a7','rx="5" transform="rotate(7 20 -23)"'))}

function chair(x,y,s,c){return G(x,y,s,E(0,6,20,5,'#414b742e')+R(-17,-30,34,28,c,'rx="7" stroke="#6d7896" stroke-width="1.4"')+R(-20,-11,40,18,c,'rx="5"')+R(-23,-15,9,22,c,'rx="4" stroke="#6d7896" stroke-width="1"')+R(14,-15,9,22,c,'rx="4" stroke="#6d7896" stroke-width="1"')+R(-16,7,4,7,'#79665f')+R(12,7,4,7,'#79665f'))}

function table(x,y,s,c){return G(x,y,s,E(0,11,30,6,'#414b742e')+P('M-24 -6 v18 h4 v-18 M20 -6 v18 h4 v-18','#856c62')+E(0,-8,31,9,c,'stroke="#87758b" stroke-width="1.4"')+E(0,-10,24,5,'#ffffff23')+R(-9,-15,18,6,'#e6d4b6','rx="1"')+R(-2,-19,9,4,'#bc8fa9','rx="1"'))}

function bed(x,y,s,space){let q=E(0,7,50,7,'#414b742e')+R(-44,-30,88,39,space?'#778fb4':'#8e766f','rx="5"')+R(-44,-41,15,44,space?'#879bc0':'#a08475','rx="5"')+R(-29,-23,73,25,'#f1e7e3','rx="5"')+R(-23,-22,19,16,'#fff8f0','rx="5"')+R(0,-22,44,24,space?'#a9b2db':'#bda6ca','rx="4"')+P('M7 -22 v24 M23 -22 v24','none','stroke="#eae1ea" stroke-width="1.5"')+R(-43,8,5,7,'#645e80')+R(36,8,5,7,'#645e80');return G(x,y,s,q)}

function dresser(x,y,s,space){return G(x,y,s,R(-21,-43,42,44,space?'#8495bc':'#b99980','rx="3" stroke="#767b93" stroke-width="1.3"')+R(-24,-46,48,6,space?'#95a9ce':'#c9aa85','rx="2"')+[0,1,2].map(k=>R(-17,-38+k*12,34,10,space?'#adb9d7':'#e1c2a5','rx="2"')+C(0,-33+k*12,1.6,'#6f7088')).join('')+R(-18,-1,5,6,'#756d75')+R(13,-1,5,6,'#756d75'))}

function lamp(x,y,s){return G(x,y,s,E(0,3,10,3,'#827587')+R(-1,-29,2,32,'#927f83')+P('M-9 -43 H9 L14 -27 H-14Z','#f3d799','stroke="#c8a477" stroke-width="1"')+E(0,-27,14,3,'#eac689')+C(0,-29,20,'#fff2b72a'))}

function shelf(x,y,s,space){let q=R(-18,-55,36,57,space?'#788bb4':'#aa8f83','rx="3" stroke="#757b8d" stroke-width="1.5"')+R(-14,-51,28,14,'#c8d1dc')+R(-14,-33,28,14,'#c8d1dc')+R(-14,-15,28,14,'#c8d1dc');for(let j=0;j<3;j++)for(let i=0;i<5;i++)q+=R(-12+i*5,-49+j*18,4,10-(i%3),['#cc8b9d','#d5b47e','#7f9ab7','#a998bc','#8eac9b'][i],'rx=".6"');return G(x,y,s,q)}

function wallArt(x,y,s,space){return G(x,y,s,R(-16,-12,32,24,'#f9e8d5','rx="2" stroke="#a69898" stroke-width="2"')+C(6,-4,4,'#edc783')+P('M-13 7 L-5 -4 L3 6 L8 1 L13 7Z',space?'#9c9cc7':'#87a9a1'))}

function babyCat(x,y,id){
 const body='url(#body'+id+')',wing='url(#wing'+id+')',edge='stroke="#7887b5" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
 const plume='stroke="#ede8ff" stroke-width="1.2" stroke-linecap="round"';
 // A little seated kitten: slim chest, long paws, soft cheeks and bright eyes.
 const smallWing=P('M-10 -16 C-22 -48 -45 -54 -57 -51 Q-56 -37 -46 -31 Q-52 -23 -37 -20 Q-39 -12 -23 -12 L-10 -7Z',wing,edge)+
  P('M-15 -14 Q-35 -37 -53 -47 M-25 -16 Q-39 -28 -46 -31 M-34 -20 L-43 -23','none',plume);
 let q=E(0,22,35,7,'#45395930')+
  P('M16 10 C35 18 56 7 56 -12 Q57 -21 49 -23 Q41 -24 42 -16 Q45 -8 48 -7 Q45 5 17 2Z',body,edge)+
  P('M49 -23 Q41 -25 42 -16 Q44 -11 49 -10 Q54 -16 49 -23Z','#eed9ef')+
  smallWing+'<g transform="scale(-1 1)">'+smallWing+'</g>'+
  P('M-10 -31 Q-19 -22 -16 -5 C-23 6 -22 19 -11 22 Q0 25 11 22 C22 20 23 7 16 -5 Q19 -22 10 -31Z',body,edge)+
  P('M-9 -27 Q0 -21 9 -27 Q12 -11 6 4 Q3 12 -2 13 Q-10 7 -9 -27Z','#f6e8f2')+
  P('M-11 -3 Q-11 8 -13 19 Q-19 22 -15 26 Q-8 28 -4 24 Q-2 11 -3 2 M11 -3 Q11 8 13 19 Q19 22 15 26 Q8 28 4 24 Q2 11 3 2',body,edge)+
  P('M-13 24 l3 -1 M13 24 l-3 -1','none','stroke="#8491b8" stroke-width=".9" stroke-linecap="round"')+
  // Rounded, tapered face with softly folded ear tips and a little tuft.
  P('M-26 -50 Q-30 -62 -29 -79 Q-29 -83 -25 -80 Q-15 -74 -10 -65 Q0 -69 10 -65 Q15 -74 25 -80 Q29 -83 29 -79 Q30 -62 26 -50 Q32 -39 22 -29 Q11 -20 0 -20 Q-12 -20 -22 -29 Q-32 -39 -26 -50Z',body,edge)+
  P('M-25 -75 Q-18 -70 -14 -64 L-24 -56Z M25 -75 Q18 -70 14 -64 L24 -56Z','#efb9d3')+
  P('M-5 -64 Q-1 -70 4 -70 Q1 -66 8 -64','none','stroke="#f9e6f2" stroke-width="1.6" stroke-linecap="round"')+
  E(-12,-44,8,10,'#56638a')+E(12,-44,8,10,'#56638a')+
  E(-12,-43,5.5,7.3,'#e7be76')+E(12,-43,5.5,7.3,'#e7be76')+
  E(-12,-44,3.5,6,'#333c62')+E(12,-44,3.5,6,'#333c62')+
  C(-15,-48,2.7,'#fff')+C(9,-48,2.7,'#fff')+C(-10,-41,1,'#fff')+C(14,-41,1,'#fff')+
  P('M-20 -50 Q-13 -55 -6 -50 M20 -50 Q13 -55 6 -50','none','stroke="#6a719c" stroke-width="1.3" stroke-linecap="round"')+
  E(-18,-32,5.5,3,'#eab1c9')+E(18,-32,5.5,3,'#eab1c9')+
  P('M-12 -32 Q-5 -37 0 -32 Q5 -37 12 -32 Q10 -23 0 -23 Q-10 -23 -12 -32Z','#f8edf3')+
  P('M-3.5 -33 Q0 -35 3.5 -33 L0 -30Z','#a5749d')+
  P('M0 -30 Q-3 -25 -6 -28 M0 -30 Q3 -25 6 -28 M-20 -33 l-8 -3 m8 7 l-9 1 M20 -33 l8 -3 m-8 7 l9 1','none','stroke="#776c97" stroke-width="1.1" stroke-linecap="round"');
 return G(x,y,1,q);
}

function matureCat(x,y,id,level=10){
 let q=E(0,10,90,12,'#45395942')+(level >= 10 ? C(10,-62,100,'url(#halo'+id+')') : '');
 let wings=
 P('M-4 -33 Q-52 -118 -120 -131 Q-131 -101 -104 -85 Q-124 -90 -110 -65 Q-90 -42 -65 -46 Q-79 -54 -66 -30 Q-42 -18 -13 -13Z','url(#wing'+id+')','stroke="#7586b4" stroke-width="2.6"')+P('M-13 -13 Q-59 -86 -120 -131 M-37 -30 Q-82 -73 -104 -85 M-65 -46 Q-84 -57 -106 -62','none','stroke="#eee7fd" stroke-width="2"')+
 P('M12 -35 Q52 -123 116 -133 Q129 -106 102 -83 Q123 -90 108 -62 Q90 -41 66 -44 Q80 -53 66 -29 Q40 -17 21 -12Z','url(#wing'+id+')','stroke="#7586b4" stroke-width="2.6"')+P('M21 -12 Q60 -91 116 -133 M43 -32 Q82 -73 102 -83 M66 -44 Q86 -54 108 -62','none','stroke="#f0eaff" stroke-width="2"')+
 '';
 q+=level >= 7 ? wings : '<g transform="translate(0 -10) scale(.72)">'+wings+'</g>';
 q+=P('M31 -13 C95 12 124 -25 109 -54 C101 -71 78 -70 76 -52 Q91 -57 97 -45 Q109 -25 37 -31Z','url(#body'+id+')','stroke="#7486b7" stroke-width="2.4"')+P('M109 -54 Q98 -70 87 -67 Q78 -63 76 -52 Q94 -58 99 -46Z','#f1d7ed')+
 // lean adult feline stance, chest and four long legs
 P('M-41 -37 Q-7 -54 27 -42 Q62 -32 62 -13 Q53 3 15 -3 L-28 -4 Q-49 -8 -41 -37Z','url(#body'+id+')','stroke="#7586b4" stroke-width="2.7"')+
 P('M-36 -15 Q-2 -7 49 -15 Q31 4 12 0 L-28 -1Z','#ebd9e9')+
 P('M-43 -28 Q-52 -43 -50 -66 L-34 -73 Q-17 -55 -19 -31 L-7 -19 L-26 -17Z','url(#body'+id+')','stroke="#7586b4" stroke-width="2.2"')+
 P('M-43 -11 L-49 12 H-66 Q-70 8 -59 4 L-55 -17 M-19 -7 L-25 13 H-40 Q-44 9 -33 5 L-31 -11 M44 -8 Q54 1 49 13 H30 Q26 7 38 4 L34 -8 M22 -5 L12 13 H-4 Q-9 8 4 4 L8 -8Z','url(#body'+id+')','stroke="#7586b4" stroke-width="2.1"')+
 P('M-72 -65 L-79 -111 Q-52 -99 -44 -85 Q-30 -92 -14 -85 Q-6 -99 20 -111 L15 -65 Q8 -42 -30 -37 Q-65 -43 -72 -65Z','url(#body'+id+')','stroke="#7586b4" stroke-width="2.6" stroke-linejoin="round"')+
 P('M-73 -103 L-50 -84 L-68 -75 M14 -103 L-7 -84 L10 -75Z','#e7aeca')+
 P('M-62 -70 Q-50 -80 -37 -67 Q-50 -60 -62 -70Z','#f0cf87','stroke="#4f658e" stroke-width="1.4"')+P('M2 -70 Q-10 -80 -23 -67 Q-10 -60 2 -70Z','#f0cf87','stroke="#4f658e" stroke-width="1.4"')+E(-49,-69,2.1,5,'#303854')+E(-11,-69,2.1,5,'#303854')+
 P('M-49 -52 Q-33 -59 -30 -52 Q-25 -59 -11 -52 Q-18 -39 -30 -39 Q-44 -39 -49 -52Z','#f9e8f3')+P('M-35 -52 Q-30 -55 -25 -52 L-30 -48Z','#886c98')+P('M-30 -48 q-6 5 -10 1 M-30 -48 q6 5 10 1 M-48 -52 l-15 -5 m15 10 l-16 0 m52 -5 l15 -5 m-15 10 l16 0','none','stroke="#7385a5" stroke-width="1.4" stroke-linecap="round"');
 if(level >= 10) q+=P('M-30 -91 L-23 -81 L-30 -71 L-37 -81Z','#f8d58d','stroke="#ac94c1" stroke-width="1.2"');
 if(level >= 9) q+=P('M-48 -38 Q-34 -25 -21 -31 L-17 -25 Q-32 -19 -46 -29Z','#8173b5')+P('M-32 -24 l6 8 l-6 8 l-6 -8Z','#f6d692');
 if(level >= 8) q+=P('M-5 -38 q-2 12 10 19 M14 -43 q-2 13 11 21 M33 -39 q0 12 12 17','none','stroke="#e4d5f3" stroke-width="3" stroke-linecap="round"');
 if(level >= 10) q+=sparkle(116,-64,.75)+sparkle(-83,-114,.6);
 return G(x,y,.88,q)
}

function arch(x,y,s,space){
 let q=P('M-28 3 V-25 Q-28 -55 0 -55 Q28 -55 28 -25 V3','none','stroke="'+(space?'#91bdc5':'#81a68c')+'" stroke-width="6" stroke-linecap="round"');
 for(let k=0;k<7;k++){let a=Math.PI*k/6;let fx=28*Math.cos(a),fy=-25-28*Math.sin(a);q+=C(fx,fy,5,['#ebaacb','#e6d69f','#b8a9e3'][k%3])+C(fx,fy,1.7,'#fff1bf')}
 return G(x,y,s,q)
}

function treeNew(x,y,s,space){
 let c=space?'#8e87c1':'#648b85';return G(x,y,s,E(0,5,24,7,'#39436128')+P('M-3 4 L-5 -39 L6 -39 L5 4Z','#9b8f91')+P('M0 -101 L-31 -57 L-19 -58 L-42 -28 L-23 -29 L-40 -7 Q0 9 40 -7 L23 -29 L42 -28 L19 -58 L31 -57Z',c,'stroke="#667891" stroke-width="1.4"')+P('M0 -101 L0 -6 L40 -7 L23 -29 L42 -28 L19 -58 L31 -57Z','#ffffff13')+C(-20,-27,3,'#e8d3a5')+C(15,-44,3,'#e8d3a5')+C(5,-15,3,'#dbe4d5'))
}

function pondNew(x,y,s,space){
 return G(x,y,s,E(0,0,55,18,space?'#8b81b9':'#7da6a0')+E(0,0,48,13,space?'#8ebbd1':'#8cc5c7')+E(0,-3,36,5,'#c0e1e2')+P('M-23 3 q7 -3 14 0 M8 7 q7 -3 14 0','none','stroke="#d4f1e9" stroke-width="2" stroke-linecap="round"')+E(20,-6,10,4,'#aac6ad')+flower(19,-5,.42,'#ecc7d1'))
}

function magicDragon(x,y,id,level=10){
 // Smooth sweeping curves, champagne horns, rose-gold membranes, elegant quadruped.
 const g='<defs><linearGradient id="dragbody'+id+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f3c3df"/><stop offset=".48" stop-color="#d67fb7"/><stop offset="1" stop-color="#995581"/></linearGradient><linearGradient id="dragwing'+id+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe2ef"/><stop offset=".48" stop-color="#e0a4ce"/><stop offset="1" stop-color="#b66aaf"/></linearGradient><linearGradient id="dragbelly'+id+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f7e4eb"/><stop offset="1" stop-color="#e8b5d6"/></linearGradient></defs>';
 let q=g+E(0,13,104,12,'#35435f38')+(level >= 10 ? C(3,-87,102,'url(#halo'+id+')') : '');
 const body='url(#dragbody'+id+')',wing='url(#dragwing'+id+')',belly='url(#dragbelly'+id+')',outline='stroke="#985b86" stroke-width="2.2" stroke-linejoin="round"';
 // tail curls up and blooms into a distinctive leaf-shaped plume
 q+=P('M33 -16 C71 3 121 -5 130 -31 C144 -70 113 -83 106 -62 C103 -52 119 -52 117 -42 C113 -25 72 -23 39 -37Z',body,outline)+P('M127 -69 Q142 -91 157 -83 Q151 -60 132 -56 Q125 -57 127 -69Z','#eab5d2','stroke="#8793b5" stroke-width="1.5"')+P('M130 -65 Q142 -76 151 -79','none','stroke="#f5d8df" stroke-width="1.7"');
 // back wing has a long graceful taper and a scalloped trailing edge
 if(level >= 7) q+=P('M13 -41 C13 -99 45 -143 109 -165 Q78 -127 90 -100 Q68 -107 62 -77 Q46 -89 36 -51 Q25 -64 20 -36Z',wing,outline)+P('M13 -41 Q47 -124 109 -165 M20 -36 Q46 -102 90 -100 M36 -51 Q62 -112 83 -132','none','stroke="#d7bedf" stroke-width="1.8" stroke-linecap="round"');
 // front wing sweeps into the sky, then curves into the shoulder
 if(level >= 7) q+=P('M-14 -36 C-36 -92 -92 -139 -134 -144 Q-109 -117 -117 -91 Q-91 -95 -87 -67 Q-65 -79 -57 -45 Q-41 -59 -36 -20Z',wing,'stroke="#9b618e" stroke-width="2.5" stroke-linejoin="round"')+P('M-14 -36 Q-68 -126 -134 -144 M-36 -20 Q-62 -88 -117 -91 M-57 -45 Q-83 -96 -117 -120','none','stroke="#e4cbe3" stroke-width="1.9" stroke-linecap="round"')+P('M-122 -137 Q-77 -117 -48 -91','none','stroke="#f5deec" stroke-width="2.1" opacity=".65" stroke-linecap="round"');
 if(level < 7) q+=P('M-22 -34 Q-34 -76 -79 -91 Q-64 -64 -67 -47 Q-49 -63 -37 -29Z',wing,outline);
 // long arched body and chest
 q+=P('M-58 -23 C-39 -48 -5 -56 33 -45 Q74 -38 72 -12 Q67 7 24 5 L-35 2 Q-64 -2 -58 -23Z',body,outline)+P('M-49 -15 Q-4 8 64 -14 Q53 8 16 6 L-35 3Z',belly);
 q+=P('M-52 -24 C-85 -50 -77 -75 -91 -94 Q-101 -115 -77 -133 L-53 -115 Q-64 -95 -60 -77 Q-56 -49 -26 -31 L-12 -27 Q-29 -8 -52 -24Z',body,outline)+P('M-91 -94 Q-79 -83 -79 -66 Q-69 -37 -44 -20 L-51 -14 Q-82 -31 -89 -63 Q-94 -81 -91 -94Z',belly,'opacity=".88"');
 // narrow, curved snout and graceful head; gold eye with subtle curved lashes
 q+=P('M-78 -124 Q-89 -127 -103 -121 Q-118 -119 -124 -127 Q-125 -135 -111 -140 Q-92 -158 -72 -156 Q-54 -158 -42 -144 Q-32 -130 -43 -118 Q-58 -109 -78 -124Z',body,outline)+P('M-124 -127 Q-116 -123 -104 -127 Q-89 -132 -82 -124 Q-101 -118 -112 -120Z',belly)+P('M-121 -127 Q-107 -124 -98 -130','none','stroke="#6b4c84" stroke-width="1.7" stroke-linecap="round"')+C(-114,-133,1.8,'#4d6382')+
 P('M-101 -141 Q-87 -152 -75 -141 Q-88 -128 -101 -141Z','#ebc982','stroke="#70568b" stroke-width="1.5"')+E(-88,-141,2.3,5.8,'#3b4a6b')+C(-90,-144,1.35,'#fff')+
 P('M-103 -143 Q-90 -153 -76 -143 Q-73 -145 -70 -149','none','stroke="#59446f" stroke-width="2.2" stroke-linecap="round"');
 // two tapered swept horns and petal-like crest
 q+=P('M-76 -155 Q-95 -183 -78 -193 Q-69 -173 -59 -154Z','#edddc1','stroke="#9b9cba" stroke-width="1.6"')+P('M-59 -154 Q-58 -183 -37 -185 Q-47 -170 -40 -151Z','#f1dfc6','stroke="#9b9cba" stroke-width="1.6"')+
 P('M-46 -143 Q-23 -150 -27 -127 Q-19 -134 -16 -121 Q-25 -106 -41 -116Z','#efb7d6','stroke="#788aab" stroke-width="1.7"');
 if(level >= 8) q+=P('M-48 -116 Q-30 -126 -20 -114 Q-24 -104 -12 -98 Q-2 -87 -12 -77 Q3 -73 1 -58 Q-6 -49 -17 -45Z','#e8a4cd','stroke="#8497af" stroke-width="1.3"');
 // lifted chest, slim limbs and curved talons
 q+=P('M-47 -13 Q-52 4 -63 11 H-76 Q-80 7 -67 1 L-58 -23 M-21 -8 Q-22 4 -32 12 H-43 Q-47 7 -35 1 L-31 -13 M44 -12 Q55 -2 49 12 H29 Q24 7 37 2 L33 -18 M20 -5 Q18 5 9 12 H-5 Q-9 7 2 2 L6 -13Z',body,outline)+P('M-76 10 l-3 4 m10 -4 l-3 4 m29 -3 l-3 4 m91 -3 l-3 4 m-9 -4 l-3 4','none','stroke="#f7e4eb" stroke-width="1.6" stroke-linecap="round"');
 // curved scale motifs and a small magical forehead jewel
 if(level >= 9) q+=P('M-26 -37 q12 -12 24 -6 M1 -36 q12 -12 24 -6 M27 -31 q12 -10 24 -5 M-20 -24 q11 -10 22 -5 M5 -22 q11 -10 22 -5 M30 -18 q11 -10 20 -5','none','stroke="#ffe1f0" stroke-width="2.2" stroke-linecap="round"');
 if(level >= 10) q+=P('M-65 -151 l5 7 l-5 7 l-5 -7Z','#edc98d','stroke="#978cac" stroke-width="1.1"')+sparkle(-125,-159,.7,'#fce6ba')+sparkle(151,-84,.8,'#fce6ba')+sparkle(73,-144,.6,'#fff0d1');
 return G(x,y,level === 6 ? .77 : .88,q)
}

function magicEgg(x,y,space,crack){
 let color=space?'#c4b9e3':'#d4b6d8',line=space?'#8f8ebc':'#9c85a9';
 let q=E(0,29,47,8,'#44466035')+P('M0 -68 C-26 -68 -45 -31 -45 -5 C-45 29 -14 37 0 37 C20 37 45 29 45 -5 C45 -31 27 -68 0 -68Z',color,'stroke="'+line+'" stroke-width="2.3"')+E(-13,-42,11,19,'#eee5f5','transform="rotate(19 -13 -42)" opacity=".8"')+P('M-41 4 Q-21 -10 0 4 T41 4 L38 15 Q21 5 0 17 T-38 15Z',space?'#b2dbe0':'#94bcb4')+
 P('M0 -22 l6 8 l-6 8 l-6 -8Z','#f0d4a2')+C(-20,22,3,'#f0dfec')+C(21,22,3,'#f0dfec');
 if(crack)q+=P('M-36 -19 L-23 -25 L-15 -12 L2 -25 L13 -13 L26 -25 L39 -16','none','stroke="#786f9a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"')+sparkle(-48,-37,.75,'#fde4b8')+sparkle(42,-48,.65,'#fde4b8');
 return G(x,y,1,q)
}

function emptySurface(space,id){
 let s=defs(id,space)+R(0,0,640,400,'url(#sky'+id+')')+starfield(id,space,false);
 if(space)s+=C(98,55,35,'#d7a1bd','opacity=".88"')+P('M45 70 Q98 28 157 42 Q118 71 48 83','none','stroke="#f4d0bc" stroke-width="8" opacity=".65"')+C(549,65,19,'#add3d9')+P('M0 232 Q110 161 224 225 Q365 158 478 225 Q573 170 640 218 V400H0Z','#706998','opacity=".6"');
 else s+=C(549,64,37,'#efd7a5','opacity=".86"')+P('M0 230 L111 121 L177 210 L262 62 L346 191 L440 123 L510 201 L582 83 L640 193 V400H0Z','#64779c')+P('M262 62 L292 110 L263 93 L239 107Z','#e0e3ed')+P('M582 83 L608 124 L581 111 L562 122Z','#e1e4ed')+P('M0 244 L171 162 L241 239 L377 170 L464 245 L580 174 L640 233 V400H0Z','#8297ad');
 return s+E(320,378,295,11,'#36365230')+P('M17 284 Q145 221 320 252 Q494 221 623 287 L594 329 Q320 400 47 330Z','url(#ground'+id+')','stroke="#626b8a" stroke-width="2"')+E(320,282,300,47,space?'#a293c3':'#a3bdb0','stroke="'+(space?'#c7b9dd':'#849ea4')+'" stroke-width="1.8"')+E(320,282,279,36,space?'#b6a7cf':'#b4c9b1');
}

function sproutFirst(x,y,space){
 return G(x,y,1,E(0,3,20,7,space?'#8b7db7':'#8fae8a')+P('M0 3 Q-2 -15 1 -27','none','stroke="#678e89" stroke-width="3" stroke-linecap="round"')+P('M0 -10 Q-16 -8 -16 -23 Q-1 -28 0 -10Z',space?'#acb3d6':'#78b79b')+P('M1 -18 Q18 -32 22 -17 Q14 -8 1 -18Z',space?'#d7a9d3':'#a0c8a1'));
}

function cutePurpleDragon(x,y,id,level=2){
 const g='<defs><linearGradient id="babyBody'+id+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe4ef"/><stop offset=".55" stop-color="#ec94c2"/><stop offset="1" stop-color="#b469a2"/></linearGradient><linearGradient id="babyWing'+id+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe5f0"/><stop offset="1" stop-color="#d99acb"/></linearGradient></defs>';
 const body='url(#babyBody'+id+')',wing='url(#babyWing'+id+')',outline='stroke="#a26496" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"';
 // Delicate tapered wings and a slender curled tail. The baby has a graceful
 // neck and narrow shoulders, with tiny forepaws rather than a round torso.
 const littleWing=P('M-12 -14 C-26 -47 -48 -56 -65 -58 Q-54 -43 -56 -30 Q-44 -37 -36 -20 Q-31 -28 -23 -13 L-12 -6Z',wing,outline)+
 P('M-17 -11 Q-36 -42 -65 -58 M-26 -17 Q-37 -34 -56 -30','none','stroke="#fff0f6" stroke-width="1.4" stroke-linecap="round"');
 let q=g+E(0,25,48,8,'#594b7933')+
 P('M17 10 C40 19 71 5 71 -14 Q70 -27 60 -26 Q53 -23 55 -17 Q64 -16 63 -9 Q60 4 18 2Z',body,outline)+
 P('M65 -25 Q74 -40 85 -37 Q85 -27 76 -20 Q69 -17 65 -25Z','#efb9db','stroke="#a26496" stroke-width="1.4"')+
 P('M70 -24 Q76 -31 81 -34','none','stroke="#fff1f7" stroke-width="1.3" stroke-linecap="round"')+
 littleWing+'<g transform="scale(-1 1)">'+littleWing+'</g>'+
 P('M-10 -35 Q-12 -22 -16 -12 C-21 0 -24 16 -14 22 Q0 31 14 22 C24 16 21 0 16 -12 Q12 -22 10 -35Z',body,outline)+
 P('M-8 -31 Q0 -24 8 -31 Q10 -8 11 5 Q11 17 0 21 Q-11 17 -11 5 Q-10 -8 -8 -31Z','#fce0ed')+
 P('M-13 -7 Q-17 1 -16 10 Q-20 16 -15 18 Q-11 18 -9 13 L-7 2 M13 -7 Q17 1 16 10 Q20 16 15 18 Q11 18 9 13 L7 2',body,outline)+
 P('M-12 17 Q-21 19 -22 25 Q-22 30 -11 29 Q-4 28 -5 24 L-6 20 M12 17 Q21 19 22 25 Q22 30 11 29 Q4 28 5 24 L6 20',body,outline)+
 P('M-17 26 l1 -2 M-12 27 l1 -2 M17 26 l-1 -2 M12 27 l-1 -2','none','stroke="#b47aac" stroke-width="1" stroke-linecap="round"')+
 // Soft horns, fin-like ears, and a cheek-to-chin taper instead of a ball.
 P('M-24 -53 Q-33 -72 -27 -82 Q-19 -75 -15 -60 M24 -53 Q33 -72 27 -82 Q19 -75 15 -60Z','#f4daa8','stroke="#ba94ae" stroke-width="1.3"')+
 P('M-25 -49 Q-40 -62 -47 -54 Q-43 -43 -27 -37 M25 -49 Q40 -62 47 -54 Q43 -43 27 -37Z',wing,outline)+
 P('M-31 -50 Q-24 -66 -9 -68 Q0 -72 9 -68 Q24 -66 31 -50 Q37 -36 25 -28 Q13 -19 0 -19 Q-13 -19 -25 -28 Q-37 -36 -31 -50Z',body,outline)+
 P('M-22 -37 Q-15 -42 -8 -35 Q0 -39 8 -35 Q15 -42 22 -37 Q19 -24 0 -23 Q-19 -24 -22 -37Z','#ffe4f0')+
 E(-12,-47,8.5,11,'#65476e')+E(12,-47,8.5,11,'#65476e')+
 E(-12,-46,5.5,7.5,'#e2b77c')+E(12,-46,5.5,7.5,'#e2b77c')+
 E(-12,-47,3.4,6,'#503753')+E(12,-47,3.4,6,'#503753')+
 C(-15,-51,3,'#fff')+C(9,-51,3,'#fff')+C(-10,-43,1.1,'#fff')+C(14,-43,1.1,'#fff')+
 P('M-20 -54 Q-12 -59 -5 -54 M20 -54 Q12 -59 5 -54','none','stroke="#97618e" stroke-width="1.3" stroke-linecap="round"')+
 E(-21,-34,5.5,3.1,'#efabd0')+E(21,-34,5.5,3.1,'#efabd0')+
 E(-3.4,-34,1.5,1.6,'#94688f')+E(3.4,-34,1.5,1.6,'#94688f')+
 P('M-7 -28 Q-3 -23 0 -26 Q3 -23 7 -28','none','stroke="#8e5d80" stroke-width="1.6" stroke-linecap="round"')+
 P('M0 -67 L4 -61 L0 -55 L-4 -61Z','#f5d99b','stroke="#b18eb1" stroke-width=".9"')+
 sparkle(44,-75,.55,'#fdf1c5')+sparkle(-46,-70,.48,'#fff2cd');
 // Keep every existing stage-specific unlock, relocated to the slimmer form.
 if(level === 2) q+=P('M-52 20 L-47 8 L-41 15 L-35 9 L-32 23 Q-42 26 -52 20Z','#ead7ee','stroke="#ac91b9" stroke-width="1.3"')+P('M38 25 L35 12 L45 17 L53 9 L57 24 Q48 29 38 25Z','#ead7ee','stroke="#ac91b9" stroke-width="1.3"');
 if(level >= 3) q+=P('M-4 -70 Q-7 -85 0 -89 Q6 -83 7 -70Z','#f1b7d8','stroke="#a26496" stroke-width="1.3"');
 if(level >= 4) q+=P('M-7 -2 Q0 -5 7 -2 M-7 5 Q0 2 7 5 M-5 12 Q0 9 5 12','none','stroke="#edb5d5" stroke-width="1.5" stroke-linecap="round"');
 if(level >= 5) q+=P('M-47 -44 Q-41 -29 -32 -27 M47 -44 Q41 -29 32 -27','none','stroke="#fff2e1" stroke-width="2.5" stroke-linecap="round"')+sparkle(76,-45,.7);
 return G(x,y,level >= 4 ? 1.10 : 1,q);
}

// The open-front house and garden evolve independently of the character.
function home(x,y,level,space,id){
 if (!level) return '';
 const upper=level>=7, roof=upper?-207:-101;
 const wall=space?'#879abc':'#53678c';
 let q=E(105,8,125,10,'#34365035')+room(0,-101,210,100,space,id);
 if(upper) q+=room(0,-208,210,100,space,id);
 q+=rug(108,-6,.74,space?'#c3b4da':'#d9c79c');
 if(level>=2) q+=bed(upper?55:43,upper?-118:-14,.80,space);
 if(level>=3) q+=lamp(upper?115:92,upper?-119:-13,.61);
 if(level>=4) q+=sofa(upper?52:153,-18,.78,space?'#a5a9d0':'#93b5a6');
 if(level>=5) q+=table(upper?117:116,-2,.63,space?'#a3b6d3':'#c3a68a');
 if(level>=6) q+=chair(upper?173:63,-14,.63,space?'#ba9bc8':'#c69882');
 if(level>=7) q+=dresser(158,-116,.72,space);
 if(level>=8) q+=shelf(188,-116,.67,space);
 if(level>=9) q+=windowArt(155,-69,.75,space)+windowArt(153,-176,.72,space);
 if(level>=10) q+=wallArt(46,-75,.75,space)+wallArt(65,-177,.72,space)+lamp(15,-7,.63);
 if(space){
   q+=P('M-20 '+roof+' Q0 '+(roof-45)+' 105 '+(roof-47)+' Q211 '+(roof-45)+' 231 '+roof+'Z',wall,'stroke="#64779f" stroke-width="2.2"')+
      P('M-13 '+(roof-1)+' Q25 '+(roof-37)+' 105 '+(roof-37)+' Q189 '+(roof-37)+' 224 '+(roof-1),'none','stroke="#ccd9ef" stroke-width="3"')+R(-18,11,246,8,'#687ea7','rx="4"')+R(60,13,45,4,'#a7ede8','rx="2"');
   if(level>=10) q+=R(158,13,35,4,'#a7ede8','rx="2"')+P('M105 '+(roof-47)+' v-12','none','stroke="#b7d3ec" stroke-width="3"')+C(105,roof-61,4,'#f6da97');
 }else{
   q+=P('M-18 '+roof+' L14 '+(roof-33)+' L56 '+(roof-10)+' L105 '+(roof-48)+' L155 '+(roof-10)+' L198 '+(roof-33)+' L229 '+roof+'Z',wall,'stroke="#3e5378" stroke-width="2"')+R(-14,roof,8,-roof+11,'#8191a5')+R(209,roof,8,-roof+11,'#8191a5');
   if(level>=10) q+=pathFlag(105,roof-48)+pathFlag(198,roof-33);
 }
 return G(x,y,1,q);
}
function creature(space,level,id){
 if (level < 2) return magicEgg(430,274,space,level === 1);
 if(!space) return level < 6 ? cutePurpleDragon(434,278,id,level) : magicDragon(441,278,id,level);
 if(level===2) return babyCat(438,278,id)+P('M385 302 l6 -12 7 7 6 -4 4 12Z M475 305 l-2 -12 9 5 7 -5 3 14Z','#e7d9f2','stroke="#8f8ebc" stroke-width="1.2"');
 if(level===3) return babyCat(438,278,id)+sparkle(475,210,.7)+P('M438 214 l5 7 -5 7 -5 -7Z','#f0d4a2');
 if(level<6) return cat(437,259,.88,level===5,id);
 return matureCat(440,278,id,level);
}
function mushrooms(x,y,space){
 return G(x,y,1,E(0,3,23,7,'#5263822b')+R(-12,-13,5,17,'#e8dfdc','rx="2"')+R(5,-21,6,25,'#eadce8','rx="2"')+P('M-22 -12 Q-10 -35 2 -12Z',space?'#bda4e3':'#d79bb0')+P('M-4 -20 Q8 -46 23 -20Z',space?'#8ecbd4':'#d7bc95')+C(7,-27,2,'#f7edcc')+C(13,-26,1.6,'#f7edcc')+C(-10,-18,2,'#fff1db'));
}
function butterfly(x,y,space){
 let c=space?'#c6aff3':'#efc9a4';
 return G(x,y,1,P('M0 2 C-24 -35 -36 -5 -10 6 C-27 17 -10 28 0 8 C10 28 27 17 10 6 C36 -5 24 -35 0 2Z',c,'stroke="#9797b1" stroke-width="1.4"')+P('M0 -2 v16 M0 -2 q-3 -6 -6 -7 M0 -2 q3 -6 6 -7','none','stroke="#7f7895" stroke-width="1.5" stroke-linecap="round"')+C(-10,0,2.3,'#fff5da')+C(10,0,2.3,'#fff5da'));
}
function waterfall(space){
 return P('M575 313 Q576 338 543 369 L529 382 L545 387 Q592 347 587 315Z',space?'#b4a1ef':'#83c8d4','opacity=".9"')+P('M581 314 Q584 341 550 369','none','stroke="#d6f1ee" stroke-width="3"');
}
function garden(space,level){
 if(!level) return {back:'',front:''};
 let back='',front=level===1?sproutFirst(539,309,space):flower(539,309,.75,space?'#e9acd4':'#efd187');
 if(level>=3) front+=flower(486,318,.73,'#e8a9c2')+flower(508,315,.54,'#b6a0dd');
 if(level>=4) front+=mushrooms(426,324,space);
 if(level>=5) back+=treeNew(605,280,.58,space);
 if(level>=6) front+=gems(590,309,.60,space?'#91dcd6':'#9abbdc');
 if(level>=7) front+=pondNew(546,325,.62,space);
 if(level>=8) back+=arch(567,276,.82,space);
 if(level>=9) back+=butterfly(575,199,space)+treeNew(292,284,.51,space);
 if(level>=10) {
   back+=treeNew(542,264,.66,space)+sparkle(572,160,.72)+sparkle(510,145,.56);
   front+=waterfall(space)+flower(588,313,1.01,space?'#dda2fa':'#ffd5a8')+
     sparkle(591,272,1.03)+sparkle(605,288,.64)+gems(299,317,.42,'#d0b9df');
   for(let k=0;k<7;k++) front+=flower(35+k*48,326-(k%2)*6,.67,
     ['#e9b1c8','#f2d49e','#c2b0e9','#c3e0d2'][k%4]);
 }
 return {back,front};
}
const levelOf=value=>Number.isFinite(value)?Math.max(0,Math.min(10,Math.floor(value))):0;
const layer=(part,content)=>content?'<g class="world-layer world-layer--'+part+'" data-world-part="'+part+'">'+content+'</g>':'';

/** Return a same-origin, dependency-free SVG illustration. Only fixed local artwork is emitted. */
export function renderWorld(student, levels={}){
 const space=student!=='advanced';
 const m=levelOf(levels?.math), e=levelOf(levels?.english), r=levelOf(levels?.reading);
 const id=(space?'u':'s')+'-'+m+'-'+e+'-'+r;
 const g=garden(space,r);
 const art=emptySurface(space,id)+
   (e>=4?P('M79 292 Q175 279 303 302 Q392 318 487 285','none','stroke="#dfd5c9" stroke-width="12" stroke-linecap="round" opacity=".83"'):'')+
   layer('garden-back',g.back)+layer('home',home(60,281,e,space,id))+
   layer('character',m?creature(space,m,id):magicEgg(320,274,space,false))+
   layer('garden',g.front);
 return '<svg class="world-scene" viewBox="0 0 640 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+
   (space?'עולם החלל של החתול המכונף':'ממלכת ההרים של הדרקונית הסגולה')+'">'+art+'</svg>';
}
