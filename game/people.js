// Shared anatomy and clothing for the street, train and cockpit. Units are metres.
// The player uses a fitted MakeHuman portrait. The original model remains
// available with ?portrait=classic and supplies the other characters.
const people=(()=>{
 const detailed=typeof mountPortrait==='function'&&typeof portraitData!=='undefined'
  &&!(typeof URLSearchParams==='function'&&new URLSearchParams(location.search).get('portrait')==='classic');
 const waiting=[];
 let headData=detailed&&portraitData.length?portraitData:null;
 async function loadPortrait(url){
  if(!detailed||headData)return;
  try{
   const data=JSON.parse(new TextDecoder().decode(await lakeBoot.bytes(url)));
   const img=document.createElement('img');
   img.src='data:image/webp;base64,'+data[1];await img.decode();
   // Preserve the same head joints, accessories and gaze targets on all existing rigs.
   const retired=new Set();
   for(const pair of waiting){
    retired.add(pair.crown.geometry);retired.add(pair.eyes.geometry);
    portrait(pair.crown.parent,0,false,pair,data,img)
   }
   headData=data;
   for(const g of retired)g.dispose();
   cache.delete('ridge0');cache.delete('ridge0eyes')
  }catch(e){console.warn('暂用基础人物模型',e)}
  finally{waiting.length=0}
 }
 const cloth=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),cache=new Map();
 // One original atlas for the player, authored directly in canvas space.
 // Reserve the white corner for surfaces with vertex colour alone.
 function fieldAtlas(){
  const page=document.createElement('canvas');page.width=page.height=512;
  const d=page.getContext('2d');
  function block(x,y,w,h,c){d.fillStyle=c;d.fillRect(x,y,w,h)}
  function ribbon(pts,c,w){
   d.strokeStyle=c;d.lineWidth=w;d.beginPath();
   for(const [x,y] of pts)d.lineTo(x,y);
   d.stroke()
  }
  function wash(x,y,w,h,color){
   d.save();d.translate(x,y);d.scale(w,h);
   const f=d.createRadialGradient(0,0,0,0,0,1);
   f.addColorStop(0,color);f.addColorStop(1,'rgba(255,255,255,0)');
   block(-1,-1,2,2,f);d.restore()
  }
  block(0,0,512,512,'white');
  // Face coordinates use 1.5 pixels/mm, with the eye line at y=74.
  for(const s of [-1,1]){
   wash(128+62*s,109,48,31,'#ff94793b');
   wash(128+45*s,66,36,14,'#87332b38');
   wash(128+45*s,82,29,11,'#c165503b');
   wash(128+13*s,119,7,17,'#92423c44');
   for(let i=0;i<14;i++){
    const a=i*14.73+3*s,r=1+15*abs(cos(i*4.78));
    wash(128+s*(55+r*cos(a)),105+sin(a)*r*.43,1.1,1.1,'#7f432a67')
   }
  }
  wash(128,140,14,9,'#9f493950');wash(128,178,25,8,'#a3484063');
  // A broken, offset twill. Fine contrast fades naturally through the mip chain.
  for(let y=0;y<256;y+=2){
   for(let x=256;x<512;x+=2){
    const n=4+Math.floor(10*(1+sin(7.21*x+18.14*y)));
    block(x,y,2,2,'rgba(21,36,43,'+n/460+')');
    block(x+(y%4?0:1),y,1,1,'#1e363920');block(x,y,2,1,'#1f344115')
   }
  }
  // Woven sunset patch on the field bag. Its hills repeat the cap embroidery.
  d.save();d.translate(10,268);
  block(0,0,238,148,'#132f34');block(5,5,228,138,'#ebb980');block(10,10,218,128,'#24555a');
  d.fillStyle='#f8b459';d.beginPath();d.arc(150,55,27,0,2*pi);d.fill();
  for(const [pts,c] of [[[[10,93],[56,49],[87,69],[116,39],[165,90],[203,62],[228,87]],'#dfdbb4'],
    [[[10,92],[54,64],[93,87],[123,52],[165,98],[201,75],[228,92]],'#639182'],
    [[[10,95],[66,76],[122,99],[163,85],[228,106]],'#194247']]){
   d.fillStyle=c;d.beginPath();d.moveTo(10,138);for(const p of pts)d.lineTo(...p);d.lineTo(228,138);d.fill()
  }
  for(let i=0;i<3;i++)ribbon([[27+i*8,110+i*8],[145-i*12,110+i*8]],'#d9e3cf',3);
  d.setLineDash([5,5]);d.strokeStyle='#fff1bf';d.lineWidth=1.9;d.strokeRect(3,3,232,142);
  d.restore();
  // Two stitched rows on warm waxed cloth, including soft wear at the corners.
  for(let i=0;i<600;i++){
   const x=270+223*(.5+.5*sin(i*16.15)),y=273+213*(.5+.5*cos(i*9.43));
   block(x,y,1.6,2.4,'#52200620')
  }
  for(let y of [451,463]){d.setLineDash([6,4]);ribbon([[276,y-8],[329,y],[432,y],[491,y-8]],'#76341680',2);ribbon([[276,y-10],[329,y-2],[432,y-2],[491,y-10]],'#ffe7bba1',1)}
  const atlas=new T.CanvasTexture(page);
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
  return new T.MeshLambertMaterial({vertexColors:true,map:atlas,side:T.DoubleSide})
 }
 const field=fieldAtlas();
 const warm=[0xf3ba9c,0xd9a17d,0xe6b093,0xd9a380,0xcca083,0xdfab8c];
 const ink=0x1f2931;
 function shape(){
  const v=[],index=[],color=[],tex=[];
  let mapping=null;
  function project(fn){mapping=fn}
  function grid(n,m,pt,c,loop=false){
   const first=v.length/3,stride=loop?n:n+1;
   for(let i=0;i<=m;i++)for(let j=0;j<stride;j++){
    const [x,y,z,light=1,hue=c]=pt(j/n,i/m,j,i),q=C(hue);
    v.push(x,y,z);color.push(q.r*light,q.g*light,q.b*light);
    if(mapping){
     if(!tex.length)for(let k=0;k<v.length/3-1;k++)tex.push(.25,.064);
     const [s,t]=mapping(x,y,z,j/n,i/m);
     tex.push(s/512,1-t/512)
    }else if(tex.length)tex.push(.25,.064);
    if(i<m&&j<n){
     let a=first+i*stride+j,b=a+(j===stride-1?1-stride:1);
     index.push(a,b,b+stride,a,b+stride,a+stride)
    }
   }
  }
  function egg(c,x,y,z,w,h,d,n=9){
   grid(n,max(4,n>>1),(u,t)=>{
    const a=u*2*pi,b=(t-.5)*3.132,k=cos(b);
    return [x+w*k*sin(a),y+h*sin(b),z+d*k*cos(a),.83+.17*t]
   },c,true)
  }
  function stroke(c,pts,r,n=5){
   const uv=[];
   for(let i=0;i<pts.length;i++){
    const dir=V(...pts[min(i+1,pts.length-1)]).sub(V(...pts[max(i-1,0)])).normalize();
    const normal=i?uv[i-1][0]:abs(dir.z)>.87?V(1,0,0):V(0,0,1);
    const bin=V().crossVectors(normal,dir).normalize();
    uv.push([V().crossVectors(dir,bin).normalize(),bin])
   }
   grid(n,pts.length-1,(u,t,j,i)=>{
    const rad=pts[i][3]??r,angle=u*2*pi;
    return V(pts[i][0],pts[i][1],pts[i][2]).addScaledVector(uv[i][0],cos(angle)*rad).addScaledVector(uv[i][1],-sin(angle)*rad).toArray()
   },c,true)
  }
  function finish(){
   const g=new T.BufferGeometry();
   if(tex.length)g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
   return g
  }
  function append(g,m){
   const offset=v.length/3,a=g.attributes,p=V();
   for(let i=0;i<a.position.count;i++){
    p.fromBufferAttribute(a.position,i).applyMatrix4(m);
    v.push(p.x,p.y,p.z);color.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i))
   }
   for(let ix of g.index.array)index.push(ix+offset)
  }
  return {grid,egg,stroke,project,append,finish,count:()=>index.length,size:()=>v.length/3}
 }
 function attach(parent,key,make){
  if(!cache.has(key)){const b=shape();make(b);cache.set(key,b.finish())}
  const g=cache.get(key),o=mesh(parent,g,g.attributes.uv?field:cloth);o.castShadow=o.receiveShadow=true;return o
 }
 // Portrait landmarks below are in millimetres, in the eye-line coordinate frame.
 // The same surface equation drives skin, lids, brows and lips to avoid floating features.
 let sharedHead,unadorned=0,tailFirst=0,equipped=false;
 const irisBands=new WeakMap();
 function wearClip(on){
  equipped=!!on;
  if(sharedHead)sharedHead.setDrawRange(0,equipped?sharedHead.index.count:unadorned);
  return equipped
 }
 function portrait(root,id,cycling=false,previous=null,data=headData,decoded=null){
  const hero=!id,soft=hero||!cycling&&(id%3===2||id%4===0);
  const style='ridge'+id+(cycling?'c':''),skin=warm[id%warm.length];
  const hair=[0x282123,0x282528,0x352426,0x231f20,0x4a3129][id%5];
  const hat=cycling?0xd78535:id===6||id===45?0x5c5248:0;
  const sx=hero?1.005:((soft?1:1.079)+.036*sin(3.71*id)),sy=hero?.989:((soft?1:1.041)+.025*cos(id*2.32));
  const jaw=hero?-4.6:3.3*sin(id*2.11),nose=hero?.94:.9+.17*cos(id*1.07);
  const exp=Math.exp,pow=Math.pow,sqr=x=>x*x,G=(x,y,w,h)=>exp(-sqr(x/w)-sqr(y/h));
  function mm({grid,egg,stroke}){
   return {
    patch:(n,m,fn,c,ring=false)=>grid(n,m,(...args)=>{
     const [x,y,z,q=1,k=c]=fn(...args);return [x*.001*sx,y*.001*sy,z*.001,q,k]
    },c,ring),
    oval:(c,x,y,z,w,h,d,n=8)=>egg(c,x*.001*sx,y*.001*sy,z*.001,w*.001*sx,h*.001*sy,d*.001,n),
    line:(c,pts,r=1,n=4)=>stroke(c,pts.map(([x,y,z,f=r])=>[x*.001*sx,y*.001*sy,z*.001,f*.001]),r*.001,n)
   }
  }
  function earClips({line,oval}){
   for(const s of [-1,1]){
    line(0xb6c5c5,[[78*s,-15,10,2.6],[85*s,-17,8,2.5],[89*s,-18,3,2.1],[90*s,-18,-5,2.1],[86*s,-16,-12,2.4],[81*s,-15,-15,3.4]],2.3,6);
    oval(0xf4f1e9,79*s,-14,10,6,6.3,6.4,9);
    oval(0xd7dddc,79*s,-13,-15,6,9.5,7.5,9);
    oval(0xfdfdfb,79*s,-12,-16,5.9,8.2,7,7)
   }
  }
  if(hero&&data){
   const fitted=mountPortrait(root,()=>{
    const kit=shape();earClips(mm(kit));return kit.finish()
   },previous,data,decoded);
   sharedHead=fitted.head;tailFirst=fitted.hairIndex;unadorned=fitted.base;
   wearClip(equipped);
   fitted.eyes.refitFace?.();
   delete fitted.eyes.refitFace;
   return fitted.eyes
  }
  // Chin, mandible, cheek, temple, orbital plane, hairline and occiput.
  const sections=[[-104,2,67,63],[-101,15,78,33],[-95,27,83,9],[-89,36,84,-6],[-81,44,83,-22],
   [-73,51,84,-43],[-65,56,86,-58],[-58,60,87,-70],[-51,64,87,-79],[-45,66,86.8,-85],
   [-42,67,86.5,-87],[-39,68,86.3,-90],[-36,69,86,-93],[-33,70,86,-96],[-29,71,86,-99],
   [-23,72,86,-103],[-16,73,87,-106],[-9,73.5,87,-109],[0,73,87,-111],[8,72,88,-112],
   [16,72,90,-112],[24,72,91,-112],[39,73,90,-109],[56,72,85,-105],[74,68,75,-97],
   [91,56,61,-85],[104,43,42,-65],[113,28,24,-47],[118,1,-9,-12]];
  function outline(y){
   let i=1;while(i<sections.length-1&&sections[i][0]<y)i++;
   const a=sections[i-1],b=sections[i],t=clamp((y-a[0])/(b[0]-a[0]),0,1);
   return [a[1]+t*(b[1]-a[1])+jaw*G(y+69,0,26,1),a[2]+t*(b[2]-a[2]),a[3]+t*(b[3]-a[3])]
  }
  function frontZ(x,y,row=outline(y)){
   const [w,d,b]=row,side=abs(x),cap=Math.sqrt(max(0,1-sqr(x/w)));
   const slope=(d-b)*.5*(1-cap)*(1-.26*cap);
   const cheek=(hero?6.7:5.25)*G(side-39,y+22,24,22),orbit=4.9*G(side-31,y,17,10);
   const bridge=nose*(10*G(x,y+14,9.2,27)+11.1*G(x,y+31.8,10.4,9.5)+5.7*G(side-10,y+36.5,6.4,5.6));
   const philtrum=.91*G(side-3.7,y+48,2.6,6.7)-.72*G(x,y+48,2.2,6.3);
   return d-slope+cap*(cheek+bridge+philtrum-orbit+2.2*G(side-31,y-15,19,7)+3.1*G(x,y+59,24,13)+2*G(x,y+88,16,11)-1.4*G(x,y+72,15,7))
  }
  const lips=x=>-59.8+(hero?3.2:1.4+1.62*sin(id*3.47))*x*x-.96*G(abs(x)-.47,0,.3,1)+x*(hero?.43:1.11*sin(id));
  const blush=C(soft?0xf6756c:0xdd8465);
  const crown=attach(root,style,kit=>{
   const {patch,line,oval}=mm(kit);
   // The cap completely covers the skull above the hairline. Keep those
   // edges around the nose, cheek and mouth where the silhouette is visible.
   const rows=hero?sections.slice(0,25):sections.filter((s,i)=>i%2===0||i===9||i===13).map(([y])=>[y,...outline(y)]);
   if(hero)kit.project((x,y,z)=>z>.02?[128+x*1500,74-y*1500]:[128,238]);
   patch(hero?54:34,rows.length-1,(u,t,j,i)=>{
    // Spend more edges on the nose and lips than the back of the cranium.
    const a=u*2*pi-(hero?.54:.42)*sin(2*pi*u),r=cos(a),[y,w,d,b]=rows[i];
    const row=hero?outline(y):[w,d,b],x=row[0]*sin(a),v=abs(x);
    const z=r>0?frontZ(x,y,row):.5*(d+b+r*(d-b)),f=max(0,r);
    const eye=G(v-31,y,21,11),socket=G(v-21,y+5,14,14);
    const flush=(hero?.18:.32)*G(v-40,y+22,22,14)+.25*G(x,y+34,15,11)+.17*G(x,y+62,26,9);
    const light=.77+.26*f-(.21*eye+.11*socket+.19*G(v-10,y+41,8,5)+.12*G(x,y+70,18,5)+.067*G(v-22,y+56,5,6))*f
     -(hat?.21:.08)*G(x,y-42,75,31)-.15*G(x,y+99,68,10);
    return [x,y,z,light,C(skin).lerp(blush,f*flush)]
   },skin,true);kit.project(null);
   for(const s of [-1,1]){
    oval(skin,73*s,-12,-2,11.7,22,14.4,9);
    oval(0xc67d67,s*82,-11,-.5,3.5,13.3,8.5);
    line(skin,[[81*s,-19,-6,1],[84*s,-8,-12,2.4],[83*s,3,-9,2.7],[79*s,5,3,2.9],[77*s,-7,5,1]]);
    if(hero){
     oval(0xe8bd80,79*s,-29,1,3,3.1,3,6);

    }
    line(0x9f5848,[[4*s,-40,frontZ(4,-40),.48],[8*s,-39.7,frontZ(8,-39.7)+.2,1.08],[11*s,-38.5,frontZ(11,-38.5),.4]]);
    // Softly arched, tapered brows. Lower crease remains fixed when blinking.
    const brow=[],lid=[],rim=[];
    for(let i=0;i<=8;i++){
     const t=i/8,x=13+42*t,y=14+4.4*sin(t*2.97)-.7*t+(hero?-.8+.7*t:0)+s*(hero?.42:.37)+(!hero?2.14*t*cos(id):0);
     brow.push([s*x,y,frontZ(x,y)+.7,(soft?1.92:2.9)*(.08+.94*pow(sin((t*.89+.11)*pi),.6))]);
     const a=16+30*t,h=-.6+2.1*t+7.8*sin(t*pi);
     lid.push([s*a,h,frontZ(a,h)+.8,.14+sin(t*pi)*.58]);
     const l=-2.2+1.8*t-5.3*sin(t*pi);
     rim.push([s*a,l,frontZ(a,l)+.36,.13+.44*sin(t*pi)])
    }
    line(hero?0x573733:hair,brow);line(hero?0xa46056:0xb57962,lid);line(0xd1836f,rim);
    if(hero){
     // The lash line curves out above the upper lid and tapers at the temple.
     line(0x36242a,[[43*s,2,frontZ(43,2)+1.3,.64],[46*s,1.2,frontZ(46,1.2)+.9,.95],[49*s,2.6,frontZ(49,2.6)+.5,.08]]);
     line(0x724a3b,brow.map(([x,y,z,r])=>[x,y+1.2,z+.7,r*.36]))
    }
    if(!hero&&(id===7||id===3||id===41)){
     const metal=0x544941;
     line(metal,[[10*s,9,96],[30*s,12,95],[55*s,11,85],[54*s,-5,86],[46*s,-14,90],[26*s,-15,96],[16*s,-12,96],[10*s,9,96]],1.2);
     line(metal,[[0,7,101],[11*s,6,97]],1.2);line(metal,[[55*s,8,85],[71*s,5,39],[76*s,2,-5]],1.6)
    }
    patch(hero?17:10,3,(u,t)=>{
     const a=(u*2-1)*s,x=a*22,k=1-a*a,y=lips(a)+s*k*t*(s>0?3.9+1.6*G(abs(a)-.32,0,.22,1):6.2);
     return [x,y,frontZ(x,y)+k*(1.03+1.82*sin(pi*t))+.34,.81+.28*sin(pi*t)]
   },s>0?(soft?0xb6625e:0xa65f51):(soft?0xe48a7c:0xc47b6d))
   }
   const seam=[];
   for(let k=-6;k<=6;k++){const a=k/6,x=a*22,y=lips(a);seam.push([x,y,frontZ(x,y)+1.4-a*a,.64+.21*(1-a*a)])}
   line(0x8b4340,seam);
   // Scalp curves into the neck and is tucked behind the helix of each ear.
   if(!hero)patch(24,9,(u,t)=>{
    const a=2*pi*u,f=max(0,cos(a)),b=max(0,-cos(a)),edge=3+49*f-72*b;
    const y=edge+(127-edge)*sin(1.562*t),r=Math.sqrt(max(.0001,1-sqr((y-11)/116)));
    const wave=sin(18*a+6*t+.7*sin(9*a));
    return [(81+1.1*wave)*sin(a)*r,y,-12+(113+wave)*cos(a)*r+max(0,-y-8)*b*.52,.91+.13*wave+.1*t]
   },hair,true);
   for(let s of [-1,1]){
    // Swept side locks and wisps over the temples.
    if(!hero)for(let i=0;i<(soft?4:3);i++){
     const x=(67-i*2)*s,z=36+5*i,f=s*(1+i%2);
     line(i%2?hair:0x392b2a,[[x*.76,69,z+9,6],[x,39,z,6.4],[x+4*s,16,z-4,5.2],[x+7*s,-6,z-11,3.9],[x+5*s,soft?-28-i*3:-15,z-12,soft?2:.3],[x+f,soft?-50-i*3:-17,z-5,.15]],2,5)
    }
    if(hero){
     // Short side locks curl in towards the jaw.
     for(let k=0;k<4;k++)line(k%2?0x49312c:0x342021,[[s*(55+3*k),31,71-8*k,5.7],[s*(63+3*k),10,55-7*k,5.2],
      [s*(69+2*k),-13,41-4*k,3.1],[s*(67+3*k),-34-4*k,42-3*k,1.6],[s*(62+4*k),-51-6*k,50-4*k,.14]],2,4)
    }
   }
   if(hat){
    const hi=hat;
    function canopy(a,t){
     const v=1.565*t,r=cos(v)*(.996+.051*sin(2*v)),d=sin(6*a)*.96;
     return [94*sin(a)*r,19+111*sin(v)+17*cos(a)*(1-t),-11+(121+d)*cos(a)*r,.83+.14*sin(pi*t)+.044*cos(6*a)]
    }
    
    patch(22,8,(u,t)=>canopy(2*pi*u,t),hat,true);
    for(let k=0;k<6;k++){
     const arc=[];
     for(let i=0;i<=7;i++)arc.push(canopy(k*pi/3,i/7).slice(0,3));
     line(hi,arc,1.28)
    }
    oval(hat,0,131,-11,8,4,8);
    const bill=(q,t)=>{
     const a=1.13*q;
     return [sin(a)*(94+8*t),19+17*cos(a)-t*(5+10*q*q),-11+cos(a)*121+t*(47+18*(1-q*q)),.82+.18*t]
    };
    patch(hero?32:22,1,(u,t)=>{
     const [x,y,z]=canopy(2*pi*u,0);return [x*(1-.31*t),y-2*t,z*(1-.31*t),.52]
    },hat,true);
    patch(21,5,(u,t)=>bill(2*u-1,t),hat);kit.project(null);
    for(let t of [1,.85]){
     const edge=[];for(let k=-10;k<=10;k++)edge.push(bill(k/10,t).slice(0,3));
     line(t===1?0x132f33:hi,edge,t===1?2.4:.8)
    }
   }else if(!hero){
    const crop=soft&&id%3===2;
    for(let j=0;j<21;j++){
     const a=j*2*pi/21,f=max(0,cos(a)),edge=2+47*f-57*max(0,-cos(a))+5*sin(5*a);
     patch(3,5,(u,t)=>{
      const q=2*u-1,b=a-.75*t+.21*q*(.07+Math.sqrt(t)),y=edge+(132-edge)*sin(1.568*t),r=Math.sqrt(max(.0001,1-sqr((y-14)/118)));
      const d=(5+9*f)*(1-.7*q*q)*sin(.26+2.83*t);
      return [(82+d)*sin(b)*r,y,-13+(115+d)*cos(b)*r,.85+.16*(1-q*q)+.074*sin(j)]
     },hair)
    }
    if(crop)for(let s of [-1,1])for(let i=0;i<6;i++){
     const a=1.33+i*.32;
     line(hair,[[s*82*sin(a),24,112*cos(a)-13,16],[s*84*sin(a),-36,112*cos(a)-13,21],[s*80*sin(a),-100,110*cos(a)-11,19],[s*91*sin(a),-132+i*3,112*cos(a)-8,7]],7,6)
    }
   }
   if(hero){
    // Asymmetric long bob. The part, crown and falling locks follow the
    // same swept surface, opening around the helix so clips stay visible.
    tailFirst=kit.count();
    function bob(a,t,wisp=0,stand=0){
     const f=cos(a),x=sin(a),s=sin(pi*t);
     const edge=-120+178*clamp((f+.075)/.82,0,1)-9*x+6*sin(4*a)
        +46*G(f-.16,0,.21,1)+1.6*sin(13*a+.38)+wisp;
     const curl=clamp((-edge-46)/81,0,1);
     const y=edge+(132-edge)*sin(1.565*t);
     const drop=clamp(-y/126,0,1),cap=clamp((y-6)/126,0,1);
     const b=a+.16*s+.074*sin(2*pi*t+3*a)+.19*drop;
     const r=Math.sqrt(max(.000001,1-cap*cap));
     const swept=sin(14*a-4*t)+.31*sin(24*a+5*t);
     const width=81+5*s+2*swept+stand+drop*(12*curl-5)-6*drop*drop*drop;
     const px=sin(b)*width*r-9*cap**3+2*drop;
     const pz=-10+cos(b)*(116+stand+1.6*swept)*r+12*drop*drop;
     return [px,y,pz,.74+.18*s+.15*sin(8*a+2*t)+.12*swept+.21*G(y-43,0,1,20)]
    }
    patch(42,11,(u,t)=>bob(u*2*pi,t),0x362426,true);
    for(let i=0;i<31;i++){
     const a=2*pi*i/31;
     patch(3,7,(u,t)=>{
      const q=2*u-1;
      const v=bob(a+.134*q*(.025+.975*Math.sqrt(t)),t,-7-5*sin(4*a),.9+2.8*(1-q*q));
      v[3]*=.74+.33*(1-q*q);
      return v
     },[0x4e3230,0x3d2a29,0x5d3a33,0x463030,0x372429][i%5])
    }
    // The sweep is side-parted above the left brow with a small brass barrette.
    for(let side of [-1,1])for(let i=0;i<7;i++){
     patch(4,10,(u,t)=>{
      const f=2*u-1, long=side<0?.73:1;
      const a=-.26+side*(.04+1.48*(1-(1-t)**1.55))+f*.158*(1-.958*t);
      const y=87+2*i-(132*long-4*i)*t+3*f+10*sin(t*4.2);
      const r=Math.sqrt(max(.001,1-((max(3,y)-6)/127)**2));
      return [sin(a)*(84+3*sin(pi*t))*r, y, -9+cos(a)*(122+6*sin(t*pi))*r+1.5*(1-f*f)+i*.84,
        .71+.28*(1-f*f)+.24*sin(4*t+.6*i)]
     },[0x42292a,0x533632,0x613e34,0x41292c][i%4])
    }
    line(0xe9b174,[[-75,34,53,1.1],[-83,29,28,2.1],[-86,25,9,1.4]],1.7,6);
    line(0xf6e1a8,[[-76,29,51,1.1],[-83,24,28,1.5],[-87,20,11,1]],1.2,6);
    // Appended last so the player can equip both clips without extra draw calls.
    unadorned=kit.count();
    earClips({line,oval})
   }
  });
  if(hero){sharedHead=crown.geometry;wearClip(equipped)}
  const bands=[];
  const eyes=attach(root,style+'eyes',kit=>{
   const {patch,line,oval}=mm(kit);
   for(let s of [-1,1]){
    const lash=[],lower=[];
    function eye(a,t,zBias=0){
     const arc=pow(max(0,1-a*a),.92),x=31+15.25*a,y=1.17*a+arc*(t-.44)*(soft?9.88:7.88);
     return [s*x,y,frontZ(x,y)+.83+2.45*arc+zBias]
    }
    patch(12,4,(u,t,j,i)=>{
     const a=(u*2-1)*s,p=eye(a,t);
     if(i===4)lash.push([...eye(a,t,.31),.39+.78*(1-a*a)+.43*a]);
     if(i===0)lower.push([...eye(a,t,.22),.31+.12*(1-a*a)]);
     return [...p,.65+.31*(1-a*a)-.24*t*t]
    },0xeee4dd);
    line(0x362329,lash);line(0x85534a,lower);
    // Iris and pupils are cut to the lid aperture rather than protruding spheres.
    const begin=kit.count();
    patch(12,5,(u,t)=>{
     const v=(t-.5)*10.3+.8,x=s*(u-.5)*2*Math.sqrt(max(.1,36-v*v));
     const a=x/15.25,arc=pow(max(.01,1-a*a),.86);
     const p=eye(a,clamp((v-1.17*a)/arc/(soft?9.88:7.88)+.44,.018,.93),.64);
     const r=x*x+v*v;
     return [...p,.75+.33*(1-t),r>27||r<12?0x1f1719:soft?0x7e4c2d:0x583b32]
    },0x241a18);
    const high=eye(-.115*s,.67,1.05);
    oval(0xfff6e7,...high,1.24,1.21,.72,6);
    if(hero)oval(0xe5d5cb,...eye(.16*s,.34,1.14),.36,.31,.21,5);
    bands.push([begin,kit.count()])
   }
  });
  eyes.castShadow=false;
  if(hero&&bands.length)irisBands.set(eyes.geometry,bands);
  if(hero&&detailed)waiting.push({crown,eyes});
  return eyes
 }
 // Garments use irregular cross-sections with vertex occlusion. Meshes are baked per
 // style and joint, so the animated rig, seat positions and draw count stay stable.
 const isStaff=id=>id===7||id===31;
 const jackets=[0xdddaca,0x365759,0xb3927e,0x3b5166,0x708186,0x8b6354,0x625948,0x354940];
 const trousers=[0x2c3a4c,0x454440,0x2c3235,0x57504a,0x2f3d4d,0x344248,0x45443e,0x363835];
 // Real weighted skeleton for the walking jacket. The waist counter-rotates
 // against the captured chest motion. The bag and hood get their own pivots
 // so the shoulder strap and the body cloth can blend across the attachment.
 function bindShell(r,source,regions){
  const geo=source.geometry,skin=new T.SkinnedMesh(geo,field);
  const bones=[];
  function branch(parent,name,x,y,z){
   const b=new T.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);bones.push(b);return b
  }
  const chest=branch(skin,'Chest',0,.361,0),waist=branch(chest,'Waist',0,-.252,0);
  const hood=branch(chest,'Hood',0,.15,-.084),satchel=branch(chest,'Satchel',.033,-.077,-.165);
  const neck=branch(chest,'Neck',0,.194,.007);
  const ids=[],weights=[],p=geo.attributes.position;
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),z=p.getZ(i);
   const bag=i>=regions.bag,strap=i>=regions.strap&&i<regions.camera;
   let b=1,w=smooth((.383-y)/.265);
   if(bag){b=3;w=1}
   else if(strap&&z<-.06){b=3;w=smooth((.38-y)/.145)}
   else if(i>=regions.hood&&i<regions.zip){b=2;w=smooth((.55-y)/.165)}
   else if(y>.57){b=4;w=smooth((y-.57)/.115)}
   else if(i>=regions.camera)w=0;
   ids.push(0,b,0,0);weights.push(1-w,w,0,0)
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  skin.bind(new T.Skeleton(bones));skin.name='Lakebound field jacket';
  skin.boundingSphere=geo.boundingSphere.clone();skin.boundingSphere.radius+=.078;
  skin.castShadow=skin.receiveShadow=true;
  source.removeFromParent();r.upper.add(skin);
  let sway=0,lift=0,twist=0;
  return (phase,effort,run,bank,dt)=>{
   const delay=1-Math.exp(-dt*15),speed=effort*(.62+.38*run);
   const up=speed*(.5+.5*cos(2*phase-.8)),turn=speed*sin(phase-.34);
   sway+=((.08*turn+.1*bank)-sway)*delay;
   lift+=(up-lift)*delay;
   twist+=(-r.upper.rotation.y-twist)*delay;
   satchel.rotation.set(.089*lift,.33*twist,.85*sway);
   satchel.position.y=-.077+.016*lift;satchel.position.z=-.165-.017*lift;
   hood.rotation.set(.084*lift,-.35*sway,.34*sway);
   waist.rotation.set(-.19*clamp(r.upper.rotation.x,-.2,.34),.54*twist,-.39*r.upper.rotation.z);
   neck.rotation.set(r.head.rotation.x*.42,r.head.rotation.y*.48,r.head.rotation.z*.51)
  }
 }
 function wardrobe(r,id,seated=false){
  const hero=id===0,staff=isStaff(id),skin=warm[id%warm.length];
  const jacketOpen=!hero&&!staff&&id%2===0;
  const coat=hero?0x28625f:staff?0x435459:jackets[id%8],pants=hero?0x35414c:trousers[id%8],collar=hero?0x343d42:0xe7e1d6;
  const seam=C(coat).multiplyScalar(.49),light=C(coat).lerp(C(0xe8e0d6),.18);
  const edges=0x263137,sole=hero?0xf3e9d4:0xd4d1c6,upper=hero?0xc6cec4:id%2?0x313337:0xb1aa95;
  const weave=hero?26:14;
  function garment(joint,key,builder){
   const o=joint.children.find(m=>m.isMesh)||new T.Mesh(undefined,cloth);
   const tag='tailored'+id+key+(seated&&key==='coat'?'-seat':seated==='wheel'&&key.startsWith('forearm')?'-grip':'');
   if(!cache.has(tag)){
    const kit=shape(),{grid,stroke}=kit,regions={};
    function cut(c,rows,n=weave,box=.95,fold=.001){
     const jacketPanel=hero&&key.includes('arm')&&c===coat;
     if(hero&&!seated&&((key==='coat'&&c===coat)||jacketPanel)){
      kit.project((x,y,z)=>[382+435*x+45*z,205-302*abs(y)-52*z])
     }
     // A clean colour block needs two separate edge loops at the panel seam.
     // The close crease in between keeps the join readable in direct sunlight.
     if(jacketPanel){
      const fore=key.startsWith('fore'),k=fore?5:13;
      const row=rows[k].slice(),rib=row.slice();
      rib[0]+=.0004;rib[1]+=.0009;rib[2]+=.0008;
      rows=rows.slice(0,k+1).concat([rib],rows.slice(k+1))
     }
     const power=a=>Math.sign(a)*Math.pow(abs(a),box);
     grid(n,rows.length-1,(u,t,j,i)=>{
      const [y,w,d,z=0,shade=1,x=0]=rows[i],a=2*pi*u;
      if(hero&&key.startsWith('thigh')&&y>=-.108){
       const s=Number(key.slice(5)),phi=Math.atan2(-cos(a),s*sin(a));
       const half=clamp(phi*.569,-pi/2,pi/2),onSeam=abs(phi)>2.92;
       const f=clamp((y+.12)/.12,0,1),fade=f*f*(3-2*f),width=.175-max(0,y)*.15;
       const tx=s*(width*max(0,cos(half))-.087-.00035)/.914;
       const tz=(onSeam?0:-(.106+.004*sin(half))*sin(half))/.94;
       return [power(sin(a))*w*(1-fade)+tx*fade,y,(power(cos(a))*d+z)*(1-fade)+tz*fade,.96-.12*max(0,-y*6)-.11*fade*Math.pow(abs(phi)/pi,6)]
      }
      const ridge=.55*sin(a*4+y*13)+.23*cos(a*7+y*23)+.22*sin(a*6-y*38);
      const pinch=(!fold||key==='shoe'||box<.83?0:1-Math.pow(abs(cos(a)),4))*(hero&&key.startsWith('fore')?clamp((y+.215)*22,0,1):1)*(key==='coat'?Math.exp(-(((y-.096)*8)**2)):Math.exp(-(((y+.27)*10)**2)));
      const bend=sin(108*y+3*sin(a*2-.53)+.92*cos(a*4));
      // Tension runs from each backpack strap into the chest, then turns
      // into slanted compression folds where the jacket catches on the hip.
      const shell=hero&&key==='coat'&&c===coat&&box===.92;
      const sleeve=jacketPanel;
      const tension=shell?Math.exp(-(((y-.295)*6.9)**2))*Math.pow(abs(cos(a)),2):0;
      const crease=sin(66*y-7*abs(sin(a))+.9*cos(a*3)+.5*sin(9*y));
      const ruckle=sleeve?Math.exp(-(((y+(key.startsWith('fore')?.135:.216))*14)**2))*sin(116*y+3*sin(a*2.2)):0;
      const e=fold*(ridge+pinch*bend*.91)*min(1,w*29)+.0032*crease*tension+.0024*ruckle;
      const shadow=shell?.135*Math.exp(-(((sin(a)+.4)*7)**2))*Math.exp(-(((y-.33)*4.5)**2)):0;
      const band=sleeve?(key.startsWith('fore')?y+.133:y+.119):-1;
      const sleeveTone=key.startsWith('fore')?band<=0?0x19464a:coat:band>.0001?0x2c6863:coat;
      const yoke=shell&&y>.418?0x2e6d65:c;
      const weaveNoise=(shell||sleeve)?.026*sin(73*j+19*i)*cos(16*i+4*j):0;
      return [x+power(sin(a))*(w+e),y+.81*e+.01*pinch*sin(2*a+3*y)+(sleeve?.013*abs(sin(a))*Math.exp(-160*band*band):0),(d+e)*power(cos(a))+z,shade*(1+e*20-.121*pinch*(1-bend)-shadow+.08*tension*(crease-1)+weaveNoise),sleeve?sleeveTone:yoke]
     },c,true);kit.project(null)
    }
    function tape(c,rows,w,side=0){
     grid(4,rows.length-1,(u,t,j,i)=>{
      const [x,y,z,weight=1]=rows[i],off=(u-.5)*w*weight;
      return [x+(side===0?off:0),y+(side===1?off:0),z+(side===2?off:0)-.002*cos(2*pi*u),.74+.24*sin(pi*u)]
     },c)
    }
    builder({...kit,cut,tape,regions});
    const attr=kit.finish();
    if(regions.bag||regions.fingers)attr.userData.regions=regions;
    if(hero&&key.startsWith('fore')){
     const p=attr.attributes.position;
     for(let i=0;i<p.count;i++){
      const t=clamp((-p.getY(i)-.248)/.035,0,1);
      p.setXYZ(i,p.getX(i)*(1+.21*t),p.getY(i)+.064*(p.getY(i)+.248)*t,p.getZ(i)*(1+.133*t))
     }
     attr.computeVertexNormals();attr.computeBoundingSphere()
    }
    // Tailor the garment and its trim in bind space. The sleeve joins the
    // shoulder and cuff at full width so rotations never expose a socket.
    if(hero&&(key==='coat'||key.startsWith('arm')||key.startsWith('fore'))){
     const p=attr.attributes.position;
     for(let i=0;i<p.count;i++){
      let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(key==='coat'){
       if(i>=regions.bag){
        x=.055+(x-.067)*.78;y=.205+(y-.192)*.78;z=-.139+(z+.148)*.82
       }else if(i<regions.camera){
        x*=1-.086*Math.exp(-(((y-.244)/.123)**2));
        if(i>=regions.hood&&i<regions.zip){
         y=.515+(y-.515)*.79;z=-.078+(z+.078)*.85
        }
       }
      }else{
       const trim=key.startsWith('arm')?clamp((.03-y)/.175,0,1):clamp((.22+y)/.135,0,1);
       x*=1-.158*trim;z*=1-.132*trim
      }
      p.setXYZ(i,x,y,z)
     }
     attr.computeVertexNormals();attr.computeBoundingSphere()
    }
    cache.set(tag,attr)
   }
   o.geometry=cache.get(tag);if(!o.parent)joint.add(o);
   if(o.geometry.attributes.uv)o.material=field;
   if(hero&&!seated&&key==='coat')r.shellPose=bindShell(r,o,o.geometry.userData.regions)
  }
  // The new field photographer wears a cropped two-tone shell over a dark
  // ribbed base layer. Place all webbing and hardware on the folded surface.
  function explorer({cut,grid,tape,stroke,egg,regions,size,project}){
   const pine=0xf4e7d0,fern=0x173f42,dark=0x163638,leather=0xb9582d,trim=0x172a32,brass=0xeab470;
   cut(pants,[[.047,.169,.104,-.004,.72],[.087,.165,.107,-.006,.95],[.104,.156,.108]],18,.85);
   if(detailed){
    // Tuck the upper neck into the underside of the jaw, clear of the ears.
    cut(0xe7b697,[[.469,.069,.066,.008,.42],[.529,.055,.053,.008,.51],[.562,.051,.052,.01,.62],
     [.579,.047,.05,.012,.73],[.599,.046,.05,.012,.75],[.625,.047,.051,.013,.63],[.677,.048,.052,.013,.52]],20);
   }else cut(skin,[[.469,.069,.066,.008,.42],[.529,.056,.055,.008,.51],[.571,.05,.053,.013,.71],[.604,.051,.054,.018,.77],[.693,.065,.071,.017,.57]],16);
   cut(0x1d3e40,[[.024,.183,.123,0,.72],[.031,.195,.128,0,.93],[.092,.187,.121,0,.82]],18,.91);
   // Curved hem, cinched waist, chest ease and shoulder cap.
   const shell=[[.085,.159,.115,-.004,.63],[.093,.187,.128,-.004,.86],[.11,.193,.136,-.004,.88],[.118,.191,.134,0,.91],[.129,.186,.134,0,.72],[.145,.191,.136],[.17,.183,.126],[.188,.176,.122],[.22,.172,.117],[.243,.178,.124,.002],[.27,.183,.13,.004],[.302,.186,.134,.008],[.321,.19,.138,.009],[.347,.196,.14,.01],[.365,.197,.136,.007],[.385,.198,.132,.002],[.419,.203,.125,-.002,.97],[.451,.21,.116,-.003],[.479,.207,.108,-.004,.98],[.51,.18,.097,-.005,.92],[.54,.116,.082,-.006,.81],[.557,.074,.059,0,.63]];
   shell.splice(16,0,[.418,.203,.125,-.002,.79]);
   cut(coat,shell,24,.92,.005);
   cut(fern,[[.063,.169,.121,-.004,.62],[.067,.197,.137,-.004,.87],[.103,.197,.141,-.004,.95],[.113,.199,.14,-.004,.63]],24,.92,.003);
   // High collar with asymmetric folds, inside storm flap and lining.
   cut(0x183b40,[[.419,.109,.11,.015,.86],[.467,.107,.119,.005,.93],[.513,.121,.113,.002,.96],[.55,.104,.099,.005],[.576,.101,.094,.007,.94],[.581,.097,.089,.006,.86],[.573,.086,.076,.006,.48],[.556,.063,.063,.005,.39]],20,.9,.003);
   regions.hood=size();
   // Fold the hood flat at the shoulders, with a darker return under the lip.
   cut(coat,[[.358,.067,.032,-.103,.39],[.38,.105,.051,-.112,.53],[.394,.127,.057,-.118,.87],[.411,.142,.056,-.117,.76],[.429,.149,.059,-.108,.88],[.469,.159,.061,-.107,.96],[.506,.14,.063,-.102,.87],[.534,.118,.047,-.091,.73],[.556,.093,.042,-.081,.85],[.566,.073,.032,-.074,.51]],20,.88,.004);
   cut(fern,[[.495,.12,.063,-.101,.64],[.509,.135,.068,-.104,.81],[.532,.13,.063,-.096],[.555,.104,.054,-.088,.86],[.565,.078,.027,-.077,.62]],18,.9,.003);
   regions.zip=size();
   const front=[[0,.069,.135],[.004,.117,.14],[0,.144,.142],[-.004,.181,.136],[0,.224,.128],[.002,.269,.143],[.001,.312,.158],[0,.355,.162],[0,.386,.154],[0,.446,.14],[.003,.516,.124],[.002,.58,.106]];
   stroke(trim,front,.0045);
   stroke(0x8f9587,front.map(([x,y,z])=>[x+.006,y,z+.001]),.0018);
   stroke(brass,[[.002,.551,.118],[.004,.538,.121]],.0046);
   stroke(0xed6839,[[.004,.538,.121],[.011,.504,.141]],.004);
   for(let s of [-1,1]){
    const flap=[[.008*s,.429,.133],[.03*s,.492,.126],[.053*s,.547,.116],[.091*s,.571,.052],[.11*s,.551,-.052],[.032*s,.56,-.117]];
    grid(5,flap.length-1,(u,t,j,i)=>{
     const [x,y,z]=flap[i],p=(u-.5)*2;
     return [x+s*(.024*p+.01*(1-t)),y-.013*abs(p)-.014*p,z+.007*(1-p*p),.79+.21*sin(u*pi)]
    },0x347a71);
    stroke(0xadc8b7,flap,.002);
    const slit=[[s*.097,.246,.118],[s*.12,.21,.1],[s*.15,.148,.103],[s*.162,.13,.088]];
    stroke(0x687874,slit,.004);stroke(pine,slit.map(([x,y,z])=>[x-.005*s,y,z+.001]),.0021);
    stroke(0x8eaa98,[[s*.091,.507,.088],[s*.153,.471,.075],[s*.177,.454,.059]],.0016);
    stroke(0x164241,[[s*.142,.454,-.137],[s*.101,.426,-.17],[s*.05,.405,-.18],[0,.402,-.184]],.0022);
    stroke(0xef9751,[[s*.094,.431,.123],[s*.145,.433,.102],[s*.186,.432,.061]],.0022);
    stroke(trim,[[s*.143,.105,.098],[s*.163,.076,.096]],.0022);
    egg(0xf1723a,s*.16,.087,.096,.006,.009,.006,6);
   }
   // Shoulder patch.
   stroke(pine,[[.064,.39,.13],[.082,.405,.127],[.091,.394,.125],[.101,.403,.12],[.117,.389,.119]],.0025);
   // Raised welts border the zip, instead of two painted lines on the shell.
   for(const s of [-1,1])stroke(0x245657,front.slice(0,10).map(([x,y,z])=>[x+s*.009,y,z-.002]),.0027);
   if(seated)return;
   // Sling across the shoulder. A small camera on the chest gives a tangible
   // reason for the game's photo mode and leaves the hands free to interact.
   regions.strap=size();
   const strap=[[-.123,.5,-.12],[-.128,.536,-.051],[-.122,.534,.03],[-.12,.496,.103],[-.099,.432,.126],[-.067,.372,.155],[-.013,.298,.162],[.073,.213,.134],[.139,.154,.114],[.181,.119,.068],[.185,.12,-.035],[.145,.173,-.131],[.051,.245,-.149],[-.046,.346,-.145],[-.064,.394,-.146],[-.09,.429,-.123],[-.115,.473,-.1],[-.123,.5,-.12]];
   // Orient the strap perpendicular to the body contour at its shoulder turn.
   grid(4,strap.length-1,(u,t,j,i)=>{
    const [x,y,z]=strap[i],v=u-.5;
    return [x+.044*v,y+.004*cos(pi*v)+(i<4?.006:0),z+.0028*cos(pi*v),.75+.25*sin(pi*u)]
   },trim);
   stroke(0x38575a,strap.map(([x,y,z],i)=>[x+.015,y+(i<4?.008:0),z+.003]),.0019);
   stroke(0x6d827a,strap.map(([x,y,z],i)=>[x-.014,y+(i<4?.008:0),z+.003]),.0014);
   stroke(brass,[[-.115,.418,.136],[-.076,.437,.127],[-.066,.411,.142],[-.107,.392,.153],[-.115,.418,.136]],.0028);
   regions.camera=size();
   // Chest-mounted compact camera and grooved lens barrel.
   cut(0x233033,[[.237,.06,.021,.178,.68],[.241,.067,.024,.178],[.31,.067,.024,.178],[.315,.059,.02,.178]],14,.27,0);
   cut(0xb0b5a9,[[.301,.068,.024,.179],[.314,.068,.024,.179],[.317,.064,.022,.179,.9]],14,.26,0);
   egg(trim,.049,.318,.182,.012,.005,.012,7);
   egg(0xd46034,-.046,.291,.203,.005,.005,.003,6);
   const lens=[[.197,.035,trim],[.21,.036,trim],[.215,.036,0x768681],[.219,.036,0x111e24],[.231,.035,trim],[.233,.032,0x50605f],[.231,.027,0x131a24],[.227,.022,0x224259],[.225,.014,0x24303e],[.225,.001,0x15131c]];
   grid(14,lens.length-1,(u,t,j,i)=>{const [z,r,c]=lens[i];return [.005+r*sin(2*pi*u),.273+r*cos(2*pi*u),z,1,c]},trim,true);
   egg(0x90aaa8,-.006,.286,.229,.005,.003,.002,6);
   // Compact ochre satchel, piping, pocket flap, clasp and pull tabs.
   regions.bag=size();
   const cx=.067;
   cut(0x753c26,[[.076,.082,.029,-.155,.47,cx],[.084,.127,.066,-.161,.86,cx],[.104,.141,.074,-.167,.98,cx],[.21,.14,.074,-.163,1,cx],[.26,.132,.067,-.158,.98,cx],[.29,.114,.052,-.158,.91,cx],[.294,.064,.03,-.153,.78,cx]],18,.45,.002);
   cut(leather,[[.09,.092,.018,-.219,.64,cx],[.097,.13,.031,-.216,.89,cx],[.13,.135,.034,-.215,1,cx],[.197,.13,.032,-.218,1,cx],[.228,.125,.027,-.22,.82,cx]],18,.39,.002);
   project((x,y)=>[385-(x-cx)*806,464-(y-.178)*1370]);
   cut(0xd9773d,[[.17,.105,.017,-.247,.62,cx],[.177,.128,.023,-.245,.79,cx],[.21,.139,.029,-.237,.96,cx],[.252,.139,.05,-.209,.99,cx],[.282,.131,.066,-.18,1,cx],[.299,.114,.05,-.163,.87,cx],[.303,.073,.024,-.162,.76,cx]],20,.44,.002);
   project((x,y,z,u,t)=>[11+236*u,414-145*t]);
   grid(6,4,(u,t)=>[cx+(.5-u)*.102,.202+.055*t,-.271+.009*t*t+.006*(u-.5)**2],0xffffff);
   project(null);
   for(let s of [-1,1]){
    const x=cx+s*.093;
    stroke(0xed9b59,[[x,.204,-.264],[x-s*.028,.193,-.27],[cx,.191,-.271]],.0016);
    stroke(trim,[[x,.297,-.201],[x,.277,-.25],[x,.222,-.267],[x,.178,-.272],[x,.118,-.253]],.009,6);
    stroke(0x9c502d,[[x,.21,-.265],[x,.213,-.269],[x,.221,-.27],[x,.224,-.264]],.011,5);
    stroke(brass,[[x-.013,.189,-.278],[x+.013,.189,-.278],[x+.013,.166,-.278],[x-.013,.166,-.278],[x-.013,.189,-.278]],.0029)
   }
   stroke(0xeeae65,[[cx-.105,.153,-.251],[cx-.062,.167,-.254],[cx,.167,-.256],[cx+.062,.167,-.254],[cx+.105,.153,-.251]],.0016);
   stroke(dark,[[cx-.037,.299,-.176],[cx-.036,.324,-.175],[cx+.032,.326,-.168],[cx+.038,.299,-.166]],.006)
  }
  r.head.position.set(0,hero?.673:.701,hero?.024:.035);
  if(hero){r.upper.scale.set(.868,1,.88);r.head.scale.set(1/.868,1,.924/.88)}
  garment(r.upper,'coat',hero?explorer:({cut,egg,stroke,grid,tape})=>{
   cut(pants,[[-.098,.042,.047],[-.073,.148,.11],[-.03,.179,.125],[.06,.173,.119]],16);
   cut(skin,[[.46,.076,.077,.008,.42],[.52,.069,.066,.008,.52],[.57,.056,.058,.007,.74],[.636,.053,.055,.008,.68],[.682,.062,.062,.009,.45]],16);
   cut(coat,[[-.06,.153,.118,-.004,.54],[-.048,.208,.144,-.005,.82],[-.025,.208,.144,-.006,.91],[-.006,.204,.141,-.006,.73],[.021,.206,.142,0,.96],[.071,.194,.138,0,.87],[.096,.192,.131,0,.81],[.112,.197,.135],[.136,.193,.135],[.154,.187,.134],[.181,.187,.131],[.21,.183,.13],[.253,.186,.131],[.276,.188,.133,.001],[.302,.191,.135,.003],[.326,.194,.137,.004],[.345,.198,.137,.004],[.362,.201,.138,.004],[.385,.206,.137,.003,.95],[.439,.22,.128,0,.91],[.473,.219,.123,-.004,.89],[.506,.197,.113,-.008,.92],[.532,.15,.095,-.012,.95],[.56,.08,.073,-.006,.62],[.544,.045,.057,-.006,.41]],weave,.92,hero?.007:.004);
   cut(collar,[[.52,.088,.085,.002,.48],[.545,.095,.084,.002,.72],[.551,.081,.075,.002,.69],[.562,.078,.07,.002,.91],[.568,.066,.064,.002,.75]],16);
   cut(coat,[[.489,.133,.111,-.002,.52],[.523,.122,.108,.001,.69],[.545,.113,.101,.003,.78],[.563,.098,.09,.001,.71],[.568,.09,.087,.001,.58],[.561,.071,.071,0,.54],[.557,.055,.057,0,.45]],18,.87,.004);
   cut(seam,[[-.053,.2,.145,-.006],[-.046,.21,.148,-.005]],weave,.92,.003);
   // Zip pulls, flap pockets and the raised collar each follow the torso's taper.
   const placket=[[0,-.045,.142],[.004,.042,.149],[0,.101,.147],[-.004,.191,.141],[.002,.267,.143],[0,.368,.15],[0,.431,.142]];
   if(jacketOpen){
    const rows=[[.004,.05,.151],[.101,.046,.149],[.237,.055,.145],[.354,.071,.156],[.432,.086,.15],[.504,.083,.126],[.546,.069,.108],[.567,.064,.098]];
    grid(7,rows.length-1,(u,t,j,i)=>{
     const [y,w,z]=rows[i],v=2*u-1;
     return [v*w,y,z+.008-.012*v*v,.93-.29*v*v+.045*sin(23*y)]
    },id%3===2?0xede5cf:0xacb8bc);
    for(let s of [-1,1]){
     const trim=rows.map(([y,w,z])=>[s*w,y,z]);
     tape(light,trim,.018);stroke(seam,trim,.004)
    }
   }else{
    tape(edges,placket,.018);
    stroke(light,placket.map(([x,y,z])=>[x+.011,y,z+.004]),.0017)
   }
   if(!jacketOpen)stroke(0xb9af9b,[[.001,.434,.144],[.004,.398,.156]],.004);
   if(hero){
    for(let k=0;k<22;k++){
     const i=k/22*(placket.length-1),m=Math.floor(i),a=placket[m],b=placket[m+1],f=i-m;
     const x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,z=a[2]+(b[2]-a[2])*f;
     stroke(0x897f6b,[[x-.003,y,z+.003],[x+.003,y+.001,z+.003]],.0011,4)
    }
   }
   for(let s of [-1,1]){
    const lapel=[[.012*s,.431,.141],[.03*s,.491,.127],[.055*s,.546,.105],[.092*s,.569,.039],[.089*s,.561,-.049],[.018*s,.554,-.099]];
    if(!jacketOpen)grid(5,lapel.length-1,(u,t,j,i)=>{
     const [x,y,z]=lapel[i],p=(u-.5)*2;
     return [x+s*(.018*p+.008*(1-t)),y-.015*abs(p)-.009*p,z+.005*(1-p*p),.69+.32*sin(u*pi)]
    },coat);
    if(!jacketOpen)stroke(seam,lapel,.002);
    stroke(seam,[[s*.106,.198,.116],[s*.13,.138,.11],[s*.153,.075,.099],[s*.17,.042,.084]],.006);
    stroke(light,[[s*.114,.199,.117],[s*.137,.14,.11],[s*.158,.076,.099]],.002);
    stroke(seam,[[s*.162,.483,-.079],[s*.114,.419,-.121],[s*.036,.412,-.142],[0,.41,-.143]],.003);
    if(!hero){
     stroke(0x29343d,[[s*.065,.549,.105],[s*.052,.439,.16],[s*.024,.334,.168],[0,.274,.17]],.004);
    }
   }
   if(!hero){
    if(staff){
     const apron=id===7?0x35403d:0x27434b;
     cut(apron,[[-.124,.186,.141,0,.8],[-.109,.215,.155],[.03,.213,.161],[.167,.202,.151],[.232,.199,.153]],16,.89);
     const bib=[[-.148,.201,.163],[-.13,.291,.157],[-.119,.394,.151],[-.114,.436,.157]];
     grid(6,3,(u,t,j,i)=>{
      const [x,y,z]=bib[i],v=2*u-1;
      return [x*v,y,z-.013*v*v,.78+.12*sin(u*5)]
     },apron);
     for(let s of [-1,1])stroke(0x9c8366,[[s*.092,.398,.146],[s*.111,.497,.112],[s*.091,.549,.075],[s*.11,.562,-.032],[s*.132,.429,-.134]],.013);
     stroke(0xc5aa74,[[-.102,.396,.156],[-.062,.396,.159]],.008)
    }else if(id%2){
     tape(0x322f2d,[[.128,.519,.099],[.091,.425,.146],[-.05,.277,.148],[-.16,.13,.115],[-.199,.083,.01],[-.17,.124,-.124],[-.011,.313,-.15],[.102,.489,-.101],[.128,.528,.012]],.044);
     cut(0x443e36,[[-.011,.121,.041,-.147],[.017,.167,.068,-.155],[.156,.169,.06,-.147],[.191,.125,.045,-.159]],14,.52);
     stroke(0x99856d,[[-.123,.127,-.215],[.105,.13,-.216]],.003);
    }
    cut(0xe5e2d8,[[.176,.037,.004,.17],[.276,.037,.004,.17]],8,.18);
    cut(0x364e59,[[.248,.035,.004,.172],[.272,.035,.004,.172]],8,.18);
    stroke(0x7f8c8c,[[-.026,.222,.175],[.022,.222,.175]],.0025);
    return
   }
  });
  for(let j of r.joints){
   const s=j.sign;
   j.arm.position.set(s*(hero?.191:.19),.459,-.003);
   if(hero){j.leg.position.x=s*.087;j.leg.scale.set(.914,1,.94);j.arm.scale.set(.98,1,1)}
   garment(j.arm,'arm'+s,({cut,egg,stroke})=>{
    cut(coat,[[-.354,.013,.014,0,.89],[-.345,.041,.042,0,.86],[-.331,.055,.055,0,.86],[-.317,.064,.065,0,.92],[-.304,.067,.068,0,.93],[-.287,.066,.067,0,.87],[-.273,.064,.064,0,.79],[-.254,.06,.064,0,.8],[-.236,.066,.069],[-.214,.063,.064],[-.192,.068,.069],[-.171,.067,.073],[-.146,.068,.074],[-.119,.07,.076],[-.085,.076,.079],[-.035,.079,.081,0,.96],[.003,.076,.076,0,.97],[.03,.062,.064,.002,.94,-s*.01],[.047,.039,.045,0,.92,-s*.017],[.054,.007,.01,0,.78,-s*.035]],hero?17:11,.95,.0032);
    if(!hero)stroke(seam,[[s*.048,.041,-.008],[s*.076,.006,-.012],[s*.081,-.077,-.017],[s*.07,-.164,-.019],[s*.065,-.226,-.014]],.002);
    if(hero)stroke(0x173b39,[[s*.042,.032,-.008],[s*.072,.004,-.012],[s*.076,-.045,-.013],[s*.071,-.079,-.017],[s*.066,-.112,-.017]],.002)
   });
   garment(j.fore,'forearm'+s,({cut,stroke,egg,regions,size})=>{
    cut(coat,[[-.249,.043,.041,0,.55],[-.224,.047,.045,.005,.66],[-.212,.059,.054,0,.94],[-.193,.054,.055],[-.182,.059,.054],[-.133,.056,.056],[-.115,.061,.063],[-.089,.063,.065],[-.073,.061,.062],[-.051,.061,.062],[-.029,.066,.069],[-.014,.067,.068,0,.95],[0,.066,.067,0,.91],[.016,.063,.061,0,.87],[.032,.05,.046,0,.74],[.048,.023,.021,0,.72]],hero?17:11,.97,.0035);
    cut(hero?0x1a3334:seam,[[-.25,.046,.048],[-.235,.049,.048],[-.215,.05,.051]],12);
    cut(skin,[[-.349,.017,.034,.005,.74],[-.331,.022,.041,.004,.97],[-.307,.025,.039,.006],[-.279,.027,.033,.003,.92],[-.235,.029,.034,0,.61]],12);
    regions.fingers=size();
    for(let i=0;i<4;i++){
     const z=.029-i*.019,len=[.063,.071,.064,.049][i];
     if(seated==='wheel'){
      // Wrap the fingertips around the rim, keeping the normal gesture mesh intact.
      const curl=.02+.42*len+.19*z;
      stroke(skin,[[0,-.327,z,.0103],[-s*.009,-.346,z,.0096],[-s*.032,-.357,z,.009],[-s*(curl-.005),-.352,z,.0083],[-s*curl,-.345,z,.0075],[-s*curl,-.341,z,.003]],.009,7)
     }else stroke(skin,[[0,-.327,z,.0103],[-s*.004,-.346,z,.0096],[-s*.012,-.334-len*.59,z+.004,.009],[-s*.025,-.334-len*.89,z+.006,.0083],[-s*.033,-.334-len*.95,z+.006,.004]],.009,7)
    }
    regions.thumb=size();
    if(seated==='wheel'){
     // Oppose the curled fingers on the driver-facing side of the rim.
     stroke(skin,[[-s*.009,-.281,.01,.018],[-s*.02,-.286,.015,.017],[-s*.033,-.287,.022,.014],[-s*.047,-.292,.027,.012],[-s*.06,-.298,.03,.0105],[-s*.065,-.301,.03,.008],[-s*.068,-.303,.03,.003]],.01,10);
     egg(0xf6c7b6,-s*.059,-.293,.036,.0075,.003,.005,8)
    }else stroke(skin,[[-s*.007,-.297,.023,.018],[-s*.018,-.31,.032,.015],[-s*.026,-.329,.041,.012],[-s*.035,-.344,.039,.01],[-s*.038,-.347,.039,.004]],.01,8);
    regions.wrist=size();
    if(s<0){cut(0x303538,[[-.27,.036,.039],[-.249,.036,.039]],12);egg(0x77776e,-.035,-.259,0,.006,.022,.023,9);egg(0x151f26,-.039,-.26,0,.005,.02,.02,9)}
   });
   garment(j.leg,'thigh'+s,({cut,stroke})=>{
    cut(pants,[[-.451,.025,.039,.01,.84],[-.438,.055,.055,.008,.89],[-.427,.066,.067,.006,.89],[-.414,.071,.076,.006,.91],[-.391,.073,.079,.008,.91],[-.371,.069,.077,.005,.84],[-.35,.076,.082,.002,.87],[-.308,.075,.078,.005,.96],[-.278,.075,.089,.002],[-.261,.078,.09],[-.242,.079,.091],[-.219,.081,.093],[-.197,.084,.099],[ -.172,.089,.102,-.003],[-.108,.092,.108,-.006,.89],[-.09,.088,.104,-.006,.8],[-.056,.083,.099,-.005,.92],[.009,.074,.082,0,.89],[.047,.055,.065,0,.77],[.068,.047,.056,0,.61]],hero?16:12,.92,.004);
    stroke(C(pants).multiplyScalar(.53),[[s*.095,-.084,0],[s*.089,-.18,-.007],[s*.082,-.245,-.006],[s*.075,-.323,-.008],[s*.071,-.386,-.009]],.002)
   });
   garment(j.calf,'shin'+s,({cut})=>{
    cut(pants,[[-.345,.048,.059,0,.54],[-.341,.063,.069,0,.91],[-.327,.063,.07],[-.312,.059,.064,0,.76],[-.294,.065,.067],[-.261,.059,.063,-.002,.95],[-.24,.06,.064,-.002],[-.14,.071,.081,-.011],[-.102,.074,.082,-.012],[-.064,.07,.071,-.007,.89],[-.039,.068,.071,0,.83],[-.015,.067,.071,0,.87],[.011,.067,.069,0,.93],[.046,.049,.055,0,.69],[.061,.016,.022,0,.58]],hero?16:12,.93,.004)
   });
   garment(j.foot,'shoe',({cut,stroke})=>{
    cut(hero?0xf6ebdd:0x636760,[[.009,.048,.051],[.087,.046,.045]],10);
    cut(0x272c2f,[[-.063,.012,.049,.044],[-.062,.059,.123,.041],[-.052,.061,.127,.043]],16,.59,0);
    cut(sole,[[-.054,.062,.128,.043,.74],[-.042,.063,.129,.043],[-.026,.061,.129,.044]],16,.56,0);
    cut(upper,[[-.029,.061,.127,.043,.79],[-.005,.06,.121,.043],[.007,.057,.115,.038],[.015,.056,.078,.009],[.037,.057,.069,-.002],[.055,.05,.062,-.008,.78],[.051,.037,.042,0,.51]],16,.68);
    if(hero){
     cut(0x244444,[[-.03,.049,.018,-.068,.89],[-.02,.056,.02,-.068],[.013,.054,.022,-.064],[.026,.031,.017,-.062]],12,.72);
     for(let s of [-1,1]){
      stroke(0x235455,[[s*.06,-.02,-.013],[s*.058,.012,.009],[s*.045,.022,.041]],.005);
      stroke(0xdb653f,[[s*.061,-.02,.008],[s*.06,-.004,.015],[s*.047,.016,.049]],.0027);
      stroke(0x86a6a3,[[s*.059,-.041,.013],[s*.059,-.045,.064],[s*.054,-.038,.111]],.003);
     }
    }
    stroke(hero?0xde6939:sole,[[-.031,.055,-.062],[0,.057,-.069],[.031,.054,-.064]],.005);
    for(let q of [-1,1]){
     stroke(hero?0x27514d:C(upper).multiplyScalar(.46),[[q*.059,-.014,-.002],[q*.058,.013,.011],[q*.036,.024,.078],[q*.055,-.019,.11]],.003);
     for(let k=0;k<4;k++)stroke(sole,[[q*.033,.041-.006*k,.056+.011*k],[-q*.033,.036-.006*k,.066+.011*k]],.002,4)
    }
   })
  }
 }

 // Blend only a ring of cloth at the player's elbow and knee. Vertices on the
 // two halves approach the same bisecting frame as the elbow closes. Keep
 // the cache immutable; seated passengers and other poses reuse its neutral mesh.
 function sleeveBend(j,knee=false){
  const q=new T.Quaternion(),identity=new T.Quaternion(),p=V(),n=V(),prior=new T.Quaternion(0,0,0,0);
  const cuffs=(knee?[j.leg,j.calf]:[j.arm,j.fore]).map((joint,side)=>{
   const obj=joint.children.find(o=>o.isMesh),base=obj.geometry;
   const g=obj.geometry=base.clone(),offset=side?0:knee?.396:.304;
   const {position,normal}=base.attributes,verts=[];
   for(let i=0;i<position.count;i++){
    const y=position.getY(i)+offset;
    if(abs(y)>.087)continue;
    const t=clamp(.5-y/.174,0,1);
    verts.push([i,t*t*(3-2*t)-side])
   }
   g.boundingSphere.radius+=.079;
   return {obj,position,normal,g,offset,verts}
  });
  function update(){
   const rot=(knee?j.calf:j.fore).quaternion;
   if(prior.equals(rot))return;
   prior.copy(rot);
   for(const {position,normal,g,offset,verts} of cuffs){
    const dst=g.attributes;
    for(const [i,weight] of verts){
     q.copy(identity).slerp(rot,weight);
     p.fromBufferAttribute(position,i);p.y+=offset;p.applyQuaternion(q);
     n.fromBufferAttribute(normal,i).applyQuaternion(q);
     dst.position.setXYZ(i,p.x,p.y-offset,p.z);
     dst.normal.setXYZ(i,n.x,n.y,n.z)
    }
    dst.position.needsUpdate=dst.normal.needsUpdate=true
   }
  }
  for(const {obj} of cuffs)obj.onBeforeRender=update;
  return update
 }
 // Keep the trouser waist in the pelvis frame as the femur swings forward.
 // Upper rows share one half-ellipse at the centre seam. Lower rows follow
 // the bone fully, with a smooth transition across the fold at the hip.
 function hipAnchor(j){
  const g=j.leg.children.find(o=>o.isMesh).geometry,a=g.attributes;
  const {position:p,normal:n}=a,weights=[],s=j.leg.scale;
  const q=new T.Quaternion(),rest=new T.Quaternion(),v=V(),prior=new T.Quaternion(0,0,0,0);
  for(let i=0;i<p.count;i++){
   const t=clamp((p.getY(i)+.161)/.184,0,1);if(!t)continue;
   weights.push([i,t*t*(3-2*t),V().fromBufferAttribute(p,i).multiply(s),V().fromBufferAttribute(n,i).divide(s)])
  }
  return ()=>{
   if(prior.equals(j.leg.quaternion))return;
   prior.copy(j.leg.quaternion);
   for(const [i,w,pt,axis] of weights){
    q.copy(rest).slerp(prior,w).invert();
    v.copy(pt).applyQuaternion(q).divide(s);p.setXYZ(i,v.x,v.y,v.z);
    v.copy(axis).applyQuaternion(q).multiply(s).normalize();n.setXYZ(i,v.x,v.y,v.z)
   }
   p.needsUpdate=n.needsUpdate=true
  }
 }
 function tailMotion(geometry){
  const {position}=geometry.attributes,weight=[];
  const start=geometry.userData.hairStart??geometry.index.array[tailFirst],end=geometry.userData.hairEnd??geometry.index.array[unadorned];
  for(let i=start;i<end;i++){
   const v=V().fromBufferAttribute(position,i);
   const t=clamp((-v.y-.012)/.13,0,1);
   if(t>.01)weight.push([i,t*t*(3-2*t),v.x,v.y,v.z])
  }
  return (phase,t,effort,run,glance)=>{
   const swing=.002*sin(2.3*t)+(.007+.011*run)*effort*sin(phase-.59)+.014*glance;
   const rise=effort*(.003+.007*run)*(.56+.44*cos(phase*2-.83));
   for(const [i,w,x,y,z] of weight){
    const trail=.006*effort*sin(phase-1.6*w+.55);
    position.setXYZ(i,x+(swing+trail)*w,y+rise*w,z-w*(2*rise+.015*run))
   }
   position.needsUpdate=true
  }
 }
 // Only the player's portrait needs the small deformations visible up close.
 // The driver and tram passenger keep the neutral shared eye mesh.
 function expression(eyes){
  const iris=[],ref=eyes.geometry,bands=irisBands.get(ref)||[];
  const eye=(eyes.geometry=ref.clone()).attributes.position;
  const skin=sharedHead.attributes.position,mouth=[],brows=[];
  for(const [a,b] of bands){
   const ix=new Set(ref.index.array.slice(a,b));
   for(const i of ix){
    const x=eye.getX(i),y=eye.getY(i),z=eye.getZ(i);
    iris.push([i,x,y,z,-.39*Math.sign(x)-15*(x-.031*Math.sign(x))])
   }
  }
  for(let i=0;i<skin.count;i++){
   const x=skin.getX(i),y=skin.getY(i),z=skin.getZ(i);
   if(z<.062||abs(x)>.054)continue;
   if(y<-.042&&y>-.078){
    const q=Math.exp(-(((abs(x)-.021)/.014)**2+((y+.058)/.01)**2));
    mouth.push([i,x,y,z,q*(x<0?.86:1)])
   }else if(y>.008&&y<.024&&abs(x)>.012&&z<.095){
    brows.push([i,y,Math.exp(-(((abs(x)-.026)/.024)**2+((y-.016)/.008)**2))*(x<0?.65:1)])
   }
  }
  let saccade=0,smile=0,raised=0;
  eye.setUsage(T.DynamicDrawUsage);skin.setUsage(T.DynamicDrawUsage);
  return (t,dt,attend,effort)=>{
   const glance=.43*Math.tanh(5*sin(t*1.27+.37))+.19*Math.tanh(6*sin(t*2.08));
   const target=clamp(attend*2.22+.53*glance,-1,1);
   saccade+=(target-saccade)*(1-Math.exp(-dt*28));
   const dx=saccade*.0025;
   // Occlude the iris behind the lids. Dividing by the eyelid scale first
   // preserves the visible pupil's roundness until the lids meet.
   for(const [i,x,y,z,slope] of iris){
    const a=(abs(x+dx)-.031)/.01525,r=.00988*max(0,1-a*a)**.92;
    const v=(y-eyes.position.y)/eyes.scale.y;
    const bounded=clamp(v,.00117*a-.407*r,.00117*a+.478*r);
    eye.setXYZ(i,x+dx,bounded,z+slope*dx)
   }
   eye.needsUpdate=true;
   const rise=.55*abs(attend)+.37*(1-effort)*max(0,cos(t*.88-.5))**5;
   smile+=(rise-smile)*(1-Math.exp(-dt*4.12));
   raised+=(.4*abs(attend)+.54*max(0,sin(1.28*t))**7-raised)*(1-Math.exp(-dt*7));
   for(const [i,x,y,z,w] of mouth)skin.setXYZ(i,x+.002*smile*w*Math.sign(x),y+.0039*smile*w,z-.0005*smile*w);
   for(const [i,y,w] of brows)skin.setY(i,y+.0026*w*raised)
  }
 }
 // Bind the shoulder cap to the torso and gradually hand the fabric to
 // the arm. The elbow uses its own, non-overlapping section further down.
 function shoulderAnchor(j){
  const mesh=j.arm.children.find(o=>o.isMesh),a=mesh.geometry.attributes,band=[];
  const p=a.position,n=a.normal,rest=new T.Quaternion(),q=new T.Quaternion(),v=V(),prev=new T.Quaternion(0,0,0,0);
  for(let i=0;i<p.count;i++){
   const y=p.getY(i);if(y<-.151)continue;
   const t=clamp((y+.151)/.194,0,1);
   band.push([i,t*t*(3-2*t)*(.78-.16*j.sign*p.getX(i)/.08),V().fromBufferAttribute(p,i),V().fromBufferAttribute(n,i)])
  }
  const old=mesh.onBeforeRender;
  const bend=()=>{
   if(prev.equals(j.arm.quaternion))return;
   prev.copy(j.arm.quaternion);
   for(const [i,w,x,axis] of band){
    q.copy(rest).slerp(prev,w).invert();
    v.copy(x).applyQuaternion(q);p.setXYZ(i,v.x,v.y,v.z);
    v.copy(axis).applyQuaternion(q);n.setXYZ(i,v.x,v.y,v.z)
   }
   p.needsUpdate=n.needsUpdate=true
  };
  mesh.onBeforeRender=()=>{old();bend()};
  return bend
 }
 // Use the walking sleeve's private geometry. Preserve the exact open-hand
 // coordinates for the door switch, work pass, coffee cup and bicycle.
 function fingerPose(j){
  const g=j.fore.children.find(m=>m.isMesh).geometry,{fingers,thumb,wrist}=g.userData.regions;
  const {position:p,normal:n}=g.attributes,rest=[];
  for(let i=fingers;i<wrist;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),opposed=i>=thumb;
   const digit=Math.floor((i-fingers)*4/(thumb-fingers));
   const pivot=opposed?-.3:-.328;
   const flex=clamp((pivot-y)/(opposed?.048:.057),0,1);
   rest.push([x,y-pivot,z,pivot,flex*(opposed?.38:.81+.09*digit),opposed,n.getX(i),n.getY(i),n.getZ(i)])
  }
  let previous=0;
  return amount=>{
   if(amount===previous)return;
   previous=amount;
   for(let i=fingers;i<wrist;i++){
    const [x,y,z,pivot,angle,opposed,nx,ny,nz]=rest[i-fingers];
    const c=cos(angle*amount),s=sin(angle*amount)*j.sign;
    if(opposed){
     p.setXYZ(i,x*c-z*s,pivot+y,z*c+x*s);
     n.setXYZ(i,nx*c-nz*s,ny,nz*c+nx*s)
    }else{
     p.setXYZ(i,x*c+y*s,pivot+y*c-x*s,z);
     n.setXYZ(i,nx*c+ny*s,ny*c-nx*s,nz)
    }
   }
   p.needsUpdate=n.needsUpdate=true
  }
 }
 // CMU 07_01 lower body, frames 52..181 sampled at 32 phases. The root
 // height is in 0.01 ASF units and tibia flexion in hundredths of a degree.
 // Average half-cycles on the pelvis so retargeting closes without a hop.
 const rise07=[1625,1621,1615,1618,1624,1633,1648,1666,1685,1698,1701,1695,1685,1676,1670,1663,1655,1646,1638,1631,1633,1639,1653,1668,1689,1705,1709,1705,1703,1703,1699,1692];
 const flex07=[1679,1649,2010,2353,2796,3042,2764,2254,1973,1451,1263,1453,1636,1467,841,0,0,0,0,0,0,1663,3706,5226,6333,6659,6780,6611,6008,5097,3794,2457];
 function legTrack(curve,u){
  const x=32*u,i=Math.floor(x),t=x-i;
  const a=curve[(i+31)&31],b=curve[i&31],c=curve[(i+1)&31],d=curve[(i+2)&31];
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
 }
 function fit(h,id,color,cycling){
  const r=h.armature,hero=id===0;
  r.head.clear();
  if(hero)h.wearClip=wearClip;
  const eyes=portrait(r.head,id,cycling);
  wardrobe(r,id);
  const bends=hero?r.joints.flatMap(j=>[sleeveBend(j),sleeveBend(j,true),hipAnchor(j),shoulderAnchor(j)]):null;
  const hands=hero?r.joints.map(fingerPose):null;
  if(hero)h.grasp=(left,right)=>{hands[0](left);hands[1](right)};
  if(hero)h.refitPose=()=>{for(const bend of bends)bend()};
  let face=hero?(eyes.express??expression(eyes)):null;
  let pony=hero?tailMotion(sharedHead):null;
  if(hero&&detailed&&!headData)eyes.refitFace=()=>{face=eyes.express;pony=tailMotion(sharedHead)};
  if(!hero&&!cycling){
   const shoulder=(id%3===2||id%4===0?.865:.939)+.029*(id%4);
   r.upper.scale.x=shoulder;r.head.scale.x=1/shoulder;
   r.upper.scale.y=.976+.018*(id%3)
  }
  const previous=h.pose,last=V(),duration=3.1+(id%7)*.328;
  let stamp=-1,cycle=.31*(id%3),gaze=0,look=0,nod=0,walking=0;
  let lastYaw=0,bank=0,brake=0,rest=.4,grounded=false,active=false;
  const ease=x=>x*x*(3-2*x);
  function glance(x,z,height,horizon){
   const dx=x-h.o.position.x,dz=z-h.o.position.z,d=Math.hypot(dx,dz);
   if(d<.39||d>horizon)return false;
   const a=Math.atan2(dx,dz)-h.o.rotation.y,local=Math.atan2(sin(a),cos(a));
   if(abs(local)>1.14)return false;
   const q=min(1,(horizon-d)*1.75);
   look=q*clamp(local,-.68,.68);nod=q*clamp(Math.atan2(1.58-height,d),-.14,.21);
   return true
  }
  h.pose=function(phase,speed=0,jump=false,mounted=false,substep){
   const t=time.value,dt=clamp(substep??(t-stamp),0,.112);
   const displacement=Math.hypot(h.o.position.x-last.x,h.o.position.z-last.z);
   const continuous=stamp>=0&&t>=stamp&&t-stamp<.27&&displacement<1.06;
   const onFoot=!jump&&!mounted,tracking=continuous&&grounded&&onFoot;
   const yaw=h.o.rotation.y,turn=Math.atan2(sin(yaw-lastYaw),cos(yaw-lastYaw));
   // A wall or a released key can stop translation while the controller is
   // still decelerating. Only measure speed against an actual physics step.
   if(hero&&tracking){
    if(substep>0)speed=min(speed,displacement/substep);
    if(displacement<.000003)speed=0
   }
   const moving=onFoot&&speed>.035;
   if(!tracking){
    cycle=(phase/(2*pi)+id*.17+10)%1;
    bank=brake=0;walking=moving?speed:0;rest=.4;
    for(const j of r.joints)j.locked=false
   }else{
    const blend=1-Math.exp(-dt*13);
    if(dt>0)bank+=(clamp(turn/(dt*4.4),-1,1)-bank)*blend;
    brake+=(clamp((speed-walking)*.34,-1,1)-brake)*blend;
    walking+=((moving?speed:0)-walking)*(1-Math.exp(-dt*(moving?20:13)));
    if(!moving&&active){
     // Finish the airborne step before recovering the supporting foot.
     const [a,b]=r.joints,flight=min(a.level,b.level)>.088;
     const first=(a.level>b.level)!==flight?a:b;
     rest=0;
     for(const j of r.joints){
      j.delay=j===first?0:flight?.048:.152;
      j.duration=flight&&j===first?.107:.19;
      j.stopX=j.strideX;j.stopZ=j.strideZ;
      j.stopY=j.level;j.stopRoll=j.roll
     }
    }
    if(moving&&!active&&rest>=.36)cycle=cycle<.5?.24:.74;
    rest=moving?.4:min(.4,rest+dt)
   }
   active=moving;grounded=onFoot;lastYaw=yaw;stamp=t;last.copy(h.o.position);
   if(onFoot)speed=walking<.005||(!moving&&rest>=.4)?0:walking;
   const effort=clamp(speed/1.28,0,1),quick=clamp((speed-1.3)/.6,0,1);
   const run=ease(clamp((speed-1.8)/1.9,0,1));
   // Cadence in steps/s. Lengthen the stride first, then introduce flight.
   const reach=effort*(.373+.022*quick-.041*run+.014*(1-run))*(hero?1:1+.038*sin(2.27*id));
   const steps=1.97+.38*quick+.19*max(0,speed-1.9);
   const duty=clamp(steps*reach/max(.01,speed),.166,.595);
   if(tracking&&moving&&reach>.004)cycle=(cycle+displacement*duty/(2*reach))%1;
   previous(mounted?phase:cycle*2*pi,speed,jump,mounted);
   const blink=(t+id*.873+.167*sin(.812*t+id))%duration;
   const close=clamp((blink-.048)/.065,0,1)*clamp((.243-blink)/.106,0,1);
   eyes.scale.y=1-.94*close*close*(3-2*close);
   eyes.position.y=-.00145*close;
   if(!mounted&&!jump){
    const swing=cos(pi*2*(cycle+.014)),sway=sin(pi*2*(cycle-.013));
    const load=cos(4*pi*(cycle-(.018+.063*run)));
    const pelvis=r.pelvis;
    const walkWeight=hero?effort*(1-run):0;
    // Ease into equal support only after the trailing foot has landed. The
    // gait's two soft reach limits otherwise add up to a permanent squat.
    // Boarding has its own bent-knee rig for reaching the door switch.
    const standing=hero?ease(1-effort)*ease(clamp((rest-.14)/.26,0,1)):0;
    let hip=.833+.005*sin(2.1*t+id)*(1-effort)-effort*(.034+(.026+.024*run)*load);
    if(walkWeight){
     const height=.5*(legTrack(rise07,cycle+.032)+legTrack(rise07,cycle+.532));
     hip+=walkWeight*(.812+.00058*(height-1664)-hip)
    }
    hip+=standing*(.8412-hip);
    pelvis.position.x=(.024-.008*run)*effort*sway+(.007-.004*standing)*(1-effort)*sin(t*.92+id)+.018*bank;
    pelvis.rotation.y=-(.098+.037*walkWeight)*swing*effort-.047*bank;
    const dx=sin(yaw),dz=cos(yaw),py=pelvis.rotation.y,cs=cos(py),sn=sin(py);
    for(const j of r.joints){
     const oldY=j.level;
     const u=(cycle+(j.sign===1?0:.5))%1,plant=u<=duty;
     const progress=plant?u/duty:(u-duty)/(1-duty);
     const p=progress,lift=plant?0:sin(pi*p),bias=.043+.017*run;
     // The heel comes up early. The toe clears the road, then the shin
     // extends before touchdown. Match the ankle travel across toe-off.
     const heel=.187-.083*run,toe=.432+.227*run;
     j.forward=reach*(plant?1-2*p:-cos(pi*p)-(.094+.079*run)*sin(2*pi*p))-bias*effort;
     j.roll=effort*(plant?-heel*ease(max(0,1-p*3.9))+toe*ease(max(0,(p-.64)/.36)):
      toe-(toe+heel)*ease(min(1,p*1.23))+(.306+.38*run)*lift*(1-p));
     j.level=.064+effort*lift*lift*(.088+.201*run)*(1.31-.62*p)+max(.16*sin(j.roll),-.079*sin(j.roll));
     if(walkWeight){
      // Keep the heel on the contact trajectory while the toe comes down.
      // The shoe then rolls about its toe, with peak knee flexion after lift.
      const heelIn=-.256*ease(max(0,1-p*4.65)),push=.509*clamp((p-.708)/.292,0,1)**1.72;
      const flex=plant?0:clamp(legTrack(flex07,.63+.37*p)*pi/18000,0,1.2);
      const swingRoll=.509-.739*ease(clamp((p-.07)/.78,0,1))+.188*sin(pi*p)-.026*p;
      const pitch=plant?heelIn+push:swingRoll;
      const flight=plant?0:lift*lift*(.021+.046*flex*flex);
      const rise=max(.163*sin(pitch),-.077*sin(pitch))-.06*(1-cos(pitch));
      j.roll+=(pitch*effort-j.roll)*(1-run);
      j.level+=(.064+(rise+flight)*effort-j.level)*(1-run);
      if(!plant){
       // Let the shin trail the lifting knee before reaching through. A
       // nonzero end tangent matches the planted foot's ground velocity.
       const advance=ease(clamp((p-.042)/.958,0,1));
       const trailing=(1-advance)*(.049+.083*sin(pi*min(1,p*1.96)));
       const target=reach*(-1+2*advance-.061*sin(2*pi*p))-.043*effort+trailing*effort;
       j.forward+=(target-j.forward)*(1-run)
      }
     }
     // Hold the ankle in world space throughout mid-stance. The hip can
     // rotate and transfer weight without dragging the planted shoe.
     const origin=h.o.position,width=j.leg.position.x+j.sign*(.016-.044*effort+.012*walkWeight);
     const anchor=moving&&plant&&effort>.16&&tracking;
     if(anchor&&!j.locked){
      j.anchorX=origin.x+width*dz+j.forward*dx;
      j.anchorZ=origin.z-width*dx+j.forward*dz
     }
     let goalX=width,goalZ=j.forward;
     if(anchor){
      const x=j.anchorX-origin.x,z=j.anchorZ-origin.z;
      const ex=x*dz-z*dx-width,ez=x*dx+z*dz-j.forward;
      const fade=clamp((1-progress)*5,0,1);
      // Release an old contact on an abrupt turn or reversal.
      const release=clamp((Math.hypot(ex,ez)-.086)/.086,0,1);
      goalX+=fade*(1-ease(release))*ex;goalZ+=fade*(1-ease(release))*ez;
      j.locked=release<1
     }else j.locked=false;
     // Rotate around the planted toe instead of rotating the shoe through the road.
     if(walkWeight&&plant){
      const q=max(0,j.roll);
      goalZ+=walkWeight*(.163*(1-cos(q))+.059*sin(q))
     }
     if(rest<.4){
      const k=clamp((rest-j.delay)/j.duration,0,1),hold=1-ease(k);
      const clearance=.053*min(1,abs(j.stopZ)*6)*clamp((.138-j.stopY)*14,0,1)*sin(pi*k)**2;
      goalX+=(j.stopX-goalX)*hold;goalZ=j.stopZ*hold;
      j.level=.064+(j.stopY-.064)*hold+clearance;j.roll=j.stopRoll*hold
     }else if(hero&&tracking&&moving&&substep>0){
      // A first step, key reversal or a transition to running can relocate
      // a contact target too quickly for the returning leg to follow.
      const strideLimit=dt*(3.68+speed*.85);
      goalZ=j.strideZ+clamp(goalZ-j.strideZ,-strideLimit,strideLimit);
      goalX=j.strideX+clamp(goalX-j.strideX,-dt*1.8,dt*1.8);
      j.level=oldY+clamp(j.level-oldY,-dt*3.1,dt*3.1)
     }
     j.strideX=goalX;j.strideZ=goalZ;
     const lateral=goalX-pelvis.position.x;
     j.sideStep=lateral*cs-goalZ*sn-j.leg.position.x;
     j.forward=goalZ*cs+lateral*sn;
     // Ease into the extension limit to avoid snapping the knee straight.
     const length=.769+.007*walkWeight+standing*(.0084-.007*walkWeight);
     const limit=j.level+Math.sqrt(max(.01,length*length-j.forward*j.forward-j.sideStep*j.sideStep));
     const soften=(.038-.022*walkWeight)*(1-standing)+.0002*standing;
     hip=min(hip,limit)-max(0,soften-abs(hip-limit))**2/(4*soften)
    }
    pelvis.position.y=hip;
    // Let the shoulders settle just after foot strike; counter the head bob instead
    // of moving the whole upper body through the same rigid arc.
    const bob=effort*cos(4*pi*(cycle-.048-.063*run));
    r.upper.position.y+=.011*bob;
    r.upper.rotation.x+=.019*bob+.009*(1-effort)*sin(t*1.84+id)+.094*brake;
    r.upper.rotation.y=(.205+.052*run)*cos(pi*2*(cycle-.048))*effort+.023*(1-effort)*sin(t*.79+id)+.139*bank;
    r.upper.rotation.z=.042*sway*effort+.007*(1-effort)*cos(t*.94+id)-bank*(.067+.104*run);
    r.head.rotation.x+=.016*effort*sin(4*pi*cycle)-.073*brake;
    r.head.rotation.y+=.205*bank;r.head.rotation.z-=.028*sway*effort-.055*bank;
    for(const j of r.joints){
     const y=hip-j.level,z=j.forward,x=j.sideStep,scale=j.leg.scale.z;
     // Solve the two-link leg in its scaled sagittal plane. The hero's
     // tapered trouser mesh carries a 0.94 Z scale into the shin transform.
     const A=.382**2*(1-scale**2),B=.792*.382,D=.396**2+(.382*scale)**2-y*y-z*z-x*x;
     const c=clamp(-2*D/(B+Math.sqrt(max(0,B*B-4*A*D))),-.985,1);
     const knee=Math.acos(c),legLength=.396+.382*c;
     const side=Math.asin(clamp(x/legLength,-.62,.62));
     j.leg.rotation.z=side;
     j.leg.rotation.x=-Math.atan2(z,y)-Math.atan2(.382*scale*sin(knee),legLength*cos(side));
     j.calf.rotation.x=knee;j.foot.rotation.x=j.roll-knee-j.leg.rotation.x;
     const armPhase=j.sign*cos(pi*2*(cycle-.027+.045*run));
     const follow=j.sign*cos(pi*2*(cycle-.114+.045*run));
     j.arm.position.y=.459+.011*effort*run*armPhase+.002*sin(t*2.1+id);
     j.arm.position.z=-.003-.024*armPhase*effort;
     j.arm.rotation.z=j.arm.rotation.z*(hero?1.04:.74)+j.sign*(.025*follow+.054*abs(bank))*effort;
     j.arm.rotation.y=j.sign*(-.047+.153*run+.06*effort*sin(pi*2*(cycle-.11)));
     j.arm.rotation.x=.12+armPhase*effort*(.377+.31*run)+run*.241+.017*sin(t*1.916+id)+j.sign*.019-.121*brake;
     j.fore.rotation.x=-.257-.221*effort-.711*run+.195*follow*effort-.029*sin(t*1.54+id+j.sign);
     j.fore.rotation.z=-j.sign*(.051+.075*run);
     j.fore.rotation.y=j.sign*(.12+.062*sway*effort+.16*run);
     j.foot.rotation.y=j.sign*(.079-.036*run)-py;
     j.foot.rotation.z=-side;
    }
    if(hero&&effort>0&&typeof captureStride==='function')captureStride(r,cycle,run,effort,bank);
    if(walkWeight){
     const chest=r.upper.rotation,h=r.head.rotation;
     chest.x-=.065*walkWeight;
     chest.y*=1-.206*walkWeight;chest.z*=1-.32*walkWeight;
     h.x+=.088*walkWeight;h.y+=.039*swing*walkWeight;
     for(const j of r.joints){
      const arm=j.arm.rotation,fore=j.fore.rotation;
      const lag=j.sign*cos(2*pi*(cycle-.037));
      // Centre the hands beneath the shoulders and soften the asymmetric
      // extremes of the capture. The elbow trails the humerus on reversal.
      arm.x+=walkWeight*(.39*(.118+.36*lag-arm.x));
      arm.z+=walkWeight*(.093*j.sign-arm.z)*.82;
      arm.y+=walkWeight*(j.sign*(.061+.033*lag)-arm.y);
      fore.x+=walkWeight*(.72*(-.322+.102*j.sign*cos(2*pi*(cycle-.116))-fore.x));
      fore.z+=walkWeight*(-.026*j.sign-fore.z);
      fore.y+=walkWeight*(.34*j.sign-fore.y)
     }
    }
   }else for(let j of r.joints){
    j.locked=false;j.foot.rotation.z=0;j.arm.position.z=-.003;
    j.fore.rotation.y=j.fore.rotation.z=0;
    j.arm.position.y=.459
   }
   if(hero&&continuous){
    const oldLook=look,oldNod=nod;
    look=nod=0;
    if(!jump&&!mounted&&speed<3.7&&!glance(-29,-44,.5,3.5)&&!glance(-59.68,-34.88,1.58,4.3)){
     for(const n of npc)if(n.h.o.visible&&glance(n.h.o.position.x,n.h.o.position.z,1.58,3.16))break
    }
    const fade=1-Math.exp(-dt*5.15);
    if(dt>0||detailed)face(t,dt,look,effort);
    look=oldLook+(look-oldLook)*fade;nod=oldNod+(nod-oldNod)*fade;
    r.head.rotation.y+=look;r.head.rotation.x+=nod;
    // Briefly adjust the camera on its strap. The coffee hand stays entirely
    // available to the service and delivery constraints later in the frame.
    if(!jump&&!mounted){
     const amount=clamp(1-speed*1.3,0,1)*max(0,1-abs(t%19.7-11.64)/1.1);
     const weight=amount*amount*(3-2*amount),right=r.joints[1];
     right.arm.rotation.x+=(-.44-right.arm.rotation.x)*weight;
     right.arm.rotation.z+=.18*weight;
     right.fore.rotation.x+=(-2.46-right.fore.rotation.x)*weight;
     right.fore.rotation.z-=.401*weight
    }
   }
   if(hero){
    if(!continuous&&detailed)face(t,dt,0,effort);
    h.refitPose();pony(cycle*pi*2,t,effort,run,look);
    r.shellPose(2*pi*cycle,effort,run,bank,dt);
    for(const fist of hands)fist(onFoot?.94*run+.41*effort*(1-run):0)
   }
   const focus=hero?0:abs(cos(t*.42+id))**16;
   gaze+=(focus-gaze)*(1-Math.exp(-dt*6.5));
   r.head.rotation.y+=gaze*(id%2?-.39:.39)+.014*sin(t*3.08+id);
   r.head.rotation.x+=.024*sin(t*1.62+id)-.013*effort
  }
 }
 // S9 and S9T share the same seat and steering assembly. All measurements
 // here are in the sprung body's local space, so bank and pitch affect both.
 function driver(body,helm){
  const o=group(body),head=group(o,helm.position.x,1.267,.156);
  const eyes=portrait(head,0);head.scale.z=.924;o.visible=false;
  const base=new T.Group(),pelvis=group(base,helm.position.x,.606,.219),upper=group(pelvis);
  upper.rotation.x=-.188;
  const joints=[];
  for(const sign of [-1,1]){
   const leg=group(pelvis,.087*sign,0,0),calf=group(leg,0,-.396,0),foot=group(calf,0,-.382,0);
   // The thigh clears the low rim, the shin slopes into the footwell.
   leg.rotation.set(-1.557,0,.141*sign);calf.rotation.x=.45;
   foot.rotation.x=.812;
   const arm=group(o),fore=group(arm,0,-.304,0);
   joints.push({sign,arm,fore,leg,calf,foot,grip:V(sign*.177,.052,.016)})
  }
  wardrobe({head:new T.Group(),upper,pelvis,joints},0,'wheel');
  base.updateMatrixWorld(true);
  // One shared draw for the torso, lap, legs and belt. The shoulders and
  // hands stay live. Avoid modifying the cached walking or passenger meshes.
  attach(o,'belted-driver',({append,grid})=>{
   for(const j of joints){
    sleeveBend(j,true)();hipAnchor(j)()
   }
   base.traverse(m=>{if(m.isMesh)append(m.geometry,m.matrixWorld)});
   const belt=[[.219,1.143,.036],[.171,1.101,.147],[.145,1.085,.199],[.101,1.055,.232],[.043,.971,.287],
    [-.02,.88,.301],[-.091,.794,.307],[-.146,.741,.314],[-.173,.676,.317],
    [-.126,.687,.36],[-.032,.68,.362],[.06,.687,.357],[.148,.686,.342],[.186,.66,.294]];
   grid(4,belt.length-1,(u,t,k,i)=>{
    const [x,y,z]=belt[i],w=(u-.5)*.041;
    return [helm.position.x+x+(i<9?w*.79:0),y+(i<9?-w*.61:w),z+.002*sin(pi*u),k===0||k===4?.55:.92]
   },0x282e33)
  });
  for(const j of joints){
   j.arm.position.applyMatrix4(upper.matrixWorld);
   j.arm.scale.set(1,1,1);
   sleeveBend(j);shoulderAnchor(j)
  }
  // Two fixed-length segments reach a point on the wheel, with each elbow
  // below and outside its shoulder. The palm sits just outside the leather.
  const down=V(0,-1,0),axis=V(),elbow=V(),toWrist=V(),target=V(),side=V(),lateral=V(),rim=V();
  const old=new T.Quaternion(0,0,0,0),turn=new T.Quaternion(),frame=new T.Matrix4();
  function pose(t){
   const q=helm.quaternion,steer=2*Math.atan2(q.z,q.w);
   const blink=(t+.167*sin(.812*t))%3.1;
   const close=clamp((blink-.048)/.065,0,1)*clamp((.243-blink)/.106,0,1);
   eyes.scale.y=1-.94*close*close*(3-2*close);
   eyes.position.y=-.00145*close;
   if(o.visible)eyes.express?.(t);
   head.rotation.set(.047+.014*sin(1.87*t),.216*steer+.043*sin(.92*t),-.029*steer);
   if(old.equals(q))return;
   old.copy(q);
   lateral.set(1,0,0).applyQuaternion(q);
   for(const {sign,arm,fore,grip} of joints){
    rim.copy(grip).applyQuaternion(q).add(helm.position);
    side.copy(lateral);
    // Refine the palm offset in the rotated wrist frame at full lock.
    for(let k=0;k<3;k++){
     target.copy(rim).addScaledVector(side,sign*.035);
     axis.subVectors(target,arm.position);
     const d=axis.length(),along=(d*d+.304**2-.321**2)/(2*d);
     axis.multiplyScalar(1/d);
     elbow.set(.21*sign,-1,-.31);
     elbow.addScaledVector(axis,-elbow.dot(axis)).setLength(Math.sqrt(max(0,.304**2-along**2)));
     elbow.addScaledVector(axis,along);
     toWrist.subVectors(target,arm.position).sub(elbow).normalize().negate();
     axis.crossVectors(lateral,toWrist).normalize();
     side.crossVectors(toWrist,axis)
    }
    arm.quaternion.setFromUnitVectors(down,elbow.normalize());
    turn.setFromRotationMatrix(frame.makeBasis(side,toWrist,axis));
    fore.quaternion.copy(arm.quaternion).invert().multiply(turn)
   }
  }
  pose(0);
  return {o,pose,armature:{head,joints}}
 }
 // Bake the walking outfit into one rigid seated mesh, leaving the rucksack
 // behind. The head and eyelids retain the walking avatar's exact portrait.
 function seated(root,driver){
  const head=group(root,0,1.233,.028);
  portrait(head,0);head.scale.z=.924;head.rotation.set(.035,driver?.046:-.166,0);
  attach(root,driver?'pilot':'rider',({append,stroke,grid})=>{
   const dummy=new T.Group(),pelvis=group(dummy,0,.545,.005),upper=group(pelvis);
   const rig={upper,pelvis,head:new T.Group(),joints:[]};
   for(let sign of [-1,1]){
    const leg=group(pelvis,.093*sign,0,0),calf=group(leg,0,-.396,0),foot=group(calf,0,-.382,0),arm=group(upper,.19*sign,.459,0),fore=group(arm,0,-.304,0);
    leg.rotation.x=-1.423;calf.rotation.x=1.21;foot.rotation.x=.21;
    arm.rotation.set(driver?-.76:-.33,0,sign*.08);
    fore.rotation.set(driver?-1.45:-1.11,0,sign*(driver?.054:-.26));
    rig.joints.push({sign,leg,calf,foot,arm,fore})
   }
   wardrobe(rig,0,true);
   for(let j of rig.joints){j.leg.children.find(o=>o.isMesh).geometry=j.leg.children.find(o=>o.isMesh).geometry.clone();hipAnchor(j)()}
   dummy.updateMatrixWorld(true);
   dummy.traverse(o=>{if(o.isMesh)append(o.geometry,o.matrixWorld)});
   if(driver){
    const rows=[[.188,1.03,-.044],[.155,1.065,.051],[.137,1.024,.116],[.078,.935,.156],[0,.839,.162],[-.088,.726,.151],[-.153,.63,.131],[-.179,.55,.083]];
    grid(3,rows.length-1,(u,t,j,i)=>{
     const [x,y,z]=rows[i];return [x+(u-.5)*.037,y-(u-.5)*.028,z,.78+.17*sin(u*pi)]
    },0x22282c)
   }else stroke(ink,[[-.12,.701,.324],[.12,.704,.324]],.009)
  })
 }
 return {fit,seated,driver,loadPortrait}
})();
