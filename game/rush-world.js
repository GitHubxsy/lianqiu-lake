const tier=2,aerial=false,person=avatar.o;
bike.visible=car.visible=cat.visible=false;
for(const n of npc)n.h.o.visible=false;

const RushWorld=(()=>{
 const M=RushMap,cyan=basic(0x48ffee),red=basic(0xff1a39),golden=basic(0xffc739);
 const vector=p=>V(p.x,p.y,p.z);
 // Match walkable roofs to the broad horizontal slabs of the original model.
 const roofs=allBuildings.map(({x,z,w,d,id})=>({x,z,w:w/2,d:d/2,y:0,id,slabs:[]}));
 for(const b of streamBatches)if(b.out.geometry===cube)for(const c of b.cells){
  const m=c.transforms;
  for(let i=0;i<m.length;i+=16){
   const w=abs(m[i]),d=abs(m[i+10]),y=m[i+13]+abs(m[i+5])*.5;
   if(w<4||d<4||y<4)continue;
   for(const r of roofs)if(abs(r.x-m[i+12])<r.w&&abs(r.z-m[i+14])<r.d&&w>r.w*.88&&d>r.d*.88){
    r.y=max(r.y,y);r.slabs.push({x:m[i+12],z:m[i+14],w:w/2,d:d/2,y})
   }
  }
 }
 const blocks=solids.filter(s=>s[4]>.35);
 const supports=roofs.filter(r=>r.y>0);
 const pads=[...M.islands,...M.spectrum.slice(1,-1)];
 for(const p of pads){
  const o=group(scene,p.x,p.y,p.z),m=M.islands.includes(p)?cyan:basic(C().setHSL((p.x+25)/60,.95,.62));
  part(o,0,-.19,0,5,.34,4.5,finish(0x193952));
  for(const s of [-1,1]){
   part(o,0,-.1,s*2.25,5,.12,.08,m);part(o,s*2.5,-.1,0,.08,.12,4.5,m);
   part(o,.15,.012,s*.45,.17,.03,1.25,m).rotation.y=-s*.75
  }
 }
 for(let i=0;i<20;i++)part(scene,i-9.5,3.8,58,1.02,.2,.4,basic(C().setHSL(i/22,.9,.58)));
 const gate=group(scene),gateMat=basic(0x66fff3),halo=basic(0x66fff3,{transparent:true,opacity:.17,depthWrite:false});
 mesh(gate,new T.TorusGeometry(1.84,.075,8,56),gateMat,0,1.7,0);
 mesh(gate,new T.TorusGeometry(1.84,.22,8,56),halo,0,1.7,0);
 for(let i=0;i<3;i++)part(gate,0,4+i*.23,0,.8-.22*i,.09,.12,gateMat);
 const fragments=group(),items=[];
 function pickup(i,secret){
  const o=group(fragments);
  if(secret&&i%3===0){
   mesh(o,new T.CylinderGeometry(.26,.18,.49,14),paint(0xfffaf0));
   mesh(o,new T.TorusGeometry(.145,.042,6,14),golden,.24,0,0);
   mesh(o,new T.CylinderGeometry(.22,.22,.02,16),paint(0x452811),0,.25,0)
  }else if(secret&&i%3===2){
   part(o,0,0,0,.86,.59,.62,paint(0xa65118));part(o,0,.1,0,.9,.09,.66,golden);
   for(const s of [-1,1])part(o,s*.28,0,0,.06,.63,.66,golden)
  }else{
   const map=texture(256,128,(ctx,w,h)=>{
    ctx.fillStyle='#0b1f32';ctx.fillRect(0,0,w,h);ctx.fillStyle='#62ffec';ctx.textAlign='center';ctx.font='bold 62px monospace';
    ctx.fillText(secret?'1024':['BUG','++','AI','⌨','1024','ID'][i%6],128,85)
   });
   part(o,0,0,0,.95,.53,.09,golden);
   part(o,0,0,0,.91,.47,.1,basic(0xffffff,{map}))
  }
  return o
 }
 const pool=Array.from({length:6},(_,i)=>[pickup(i,false),pickup(i,true)]);
 function scatter(route,hunt){
  for(const pair of pool)for(const o of pair)o.visible=false;
  items.length=0;
  const spots=hunt?M.secrets:route.length>1?route.slice(1).filter(n=>n.car==null):[M.startPoint,...M.islands,M.cafe,...M.moon];
  for(let i=0;i<min(6,spots.length);i++){
   const n=spots[Math.floor(i*spots.length/min(6,spots.length))],o=pool[i][+hunt];
   o.visible=true;o.position.copy(vector(n));items.push({n,o,i})
  }
 }
 const rig=avatar.armature,scarf=[],trail=[];
 for(let i=0;i<9;i++)scarf.push(part(rig.upper,0,.55,-.16,.113,.025,.115,red));
 for(const j of rig.joints){
  part(j.foot,0,-.058,.07,.135,.034,.28,red);
  part(j.foot,0,-.02,-.043,.137,.063,.079,chrome);
  part(j.fore,0,-.21,0,.1,.027,.108,red);
  for(let i=0;i<5;i++)trail.push(part(person,j.sign*.2,.77,-.4-i*.47,.04,.065,.54,basic(0xff1430,{transparent:true,opacity:.76-.12*i})))
 }
 const wrist=rig.joints[0];part(wrist.fore,0,-.22,.05,.096,.084,.026,cyan);
 function pose(speed,phase,air,dt,boost,watch,wall){
  avatar.pose(phase,min(speed,5.6),air,false,dt);feet.visible=!air;
  if(watch){wrist.arm.rotation.set(-1.28,0,-.35*wrist.sign);wrist.fore.rotation.set(-1.4,0,-.88*wrist.sign);rig.head.rotation.x=.43}
  if(wall)rig.upper.rotation.z=.28;
  scarf.forEach((a,i)=>{
   const u=time.value*9-i*.72,k=clamp(speed/6,0,1);
   a.position.set(.04*sin(u),.55-i*(.076-.062*k)+.055*sin(u)*i/9,-.16-i*(.059+.035*k));
   a.rotation.x=-.9+.72*k+.15*cos(u)
  });
  for(const a of trail)a.visible=boost
 }
 // Rail arc length keeps the three coaches and the rider on the same curved path.
 let leg=6,d=0,distance=0;
 const wheels=[],cars=[M.train,M.cab,{}];
 for(const {o,offset} of [{o:train,offset:0},...articulated])for(const x of [-1.18,1.18])for(const sign of [-1,1])for(const a of [-.725,.725]){
  const hub=group(o,x,.444,offset+sign*4.15+a);wheels.push(hub);
  part(hub,0,0,0,.03,.66,.042,chrome)
 }
 function ride(dt,schedule){
  // Slow the approaching train for the transfer. Resume its loop once boarded.
  const v=schedule===1?clamp((157-d)*.22,.04,7):schedule===2?clamp((183-d)*.18,.05,3):8;
  d+=dt*v;distance+=dt*v;
  while(d>=legLength(leg)){d-=legLength(leg);leg=(leg+1)%8}
  const [x,z,a,y,pitch]=railProfile.pose(leg,d);
  train.position.set(x,y,z);train.rotation.set(pitch,a,0,'YXZ');coachesAlongTrack(leg,d);
  for(const hub of wheels)hub.rotation.x=distance/.426;
  cars.forEach((p,i)=>{
   const [x,z,a,y]=railProfile.pose(leg,d+[0,12.88,-12.88][i]);
   p.dx=x-p.x||0;p.dz=z-p.z||0;p.da=a-(p.a||0);
   Object.assign(p,{x,z,a,y:y+4.09})
  })
 }
 function resetTrain(start=128){leg=6;d=start;ride(0,0)}
 function surface(x,z,alt=Infinity){
  let y=1.34+bridgeWalk.height(x,z),car=null,rail=false;
  if(!onSpan(z)&&!isOnDeck(x,z,0)&&(abs(x)<bank(Math.sign(x),z)||abs(abs(x)-channel(z))<9))y=-4;
  if(abs(z+50.88)<1.1&&abs(x)<21.98)y=max(y,Math.sqrt(22.34**2-x*x)-2.5);
  for(const [a,b,w,l,h] of blocks)if(abs(a-x)<w+.12&&abs(b-z)<l+.12)y=max(y,G+h);
  for(const r of supports)if(abs(r.x-x)<r.w&&abs(r.z-z)<r.d){
   for(const b of r.slabs)if(abs(b.x-x)<b.w&&abs(b.z-z)<b.d)y=max(y,b.y)
  }
  if(abs(z-58)<.86&&abs(x)<=10){rail=true;y=max(y,3.9)}
  for(const p of pads)if(abs(x-p.x)<2.7&&abs(z-p.z)<2.46)y=max(y,p.y);
  for(const p of cars){
   const u=x-p.x,v=z-p.z;
   if(alt>p.y-1&&abs(u*cos(p.a)-v*sin(p.a))<1.62&&abs(u*sin(p.a)+v*cos(p.a))<6.53){y=p.y;car=p}
  }
  return {y,car,rail}
 }
 const birds=Array.from({length:11},()=>{
  const g=group();for(const s of [-1,1])part(g,s*.22,0,0,.49,.046,.15,ink);return g
 });
 const drops=new T.InstancedMesh(cube,basic(0xb3e2ff,{transparent:true,opacity:.45}),740);
 const leaves=new T.InstancedMesh(leaf,paint(0xffac23),165);
 scene.add(drops,leaves);drops.frustumCulled=leaves.frustumCulled=false;
 const temp=new T.Object3D();
 for(const m of [leaflets,sprays]){
  const apply=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{
   apply.call(m,s,r);s.uniforms.windClock=time;
   s.vertexShader='uniform float windClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
    transformed.x+=.045*sin(windClock*2.+instanceMatrix[3].x*.65+instanceMatrix[3].z*.4)*position.y;
    #endif`)
  }
 }
 let light=1,weather=0,offset=V(),power=2;
 function environment(l,w){
  light=l;weather=w;worldNight.value=+(l===3);gold.value=[.44,0,1,0][l];worldRain.value=+(w===1);
  offset.set(...[[-92,31,22],[-54,80,45],[91,19,-23],[20,73,-56]][l]);sunRay.value.copy(offset).normalize();
  scene.fog.density=w===2?.023:w===1?.012:[.008,.0046,.006,.007][l];
  scene.fog.color.set(l===3?0x102445:w===1?0x8397a4:[0xffdfbf,0xc5e3f6,0xffb077][l]);
  sun.color.set([0xffddb3,0xfff0db,0xffb264,0x8cb6ff][l]);hemi.color.set(l===3?0x6899ff:0xe0edff);
  power=[2.1,2.12,2.45,.55][l]*(w===1?.32:1);
  const street=clamp(worldNight.value+.7*gold.value+.3*worldRain.value,0,1);
  beamPower.value.set(0,0,street,worldRain.value);bokeh.visible=street>.04;
  renderer.shadowMap.needsUpdate=true
 }
 let frame=0;
 function draw(exposure=1,force=false){
  const t=time.value;
  if(frame%12===0)renderer.shadowMap.needsUpdate=true;
  const bolt=weather===1&&t%9.7<.11?2.2:0;
  hemi.intensity=((light===3?.68:1.68)+bolt)*exposure;sun.intensity=(power+bolt)*exposure;
  if(sun.target.position.distanceTo(cam.position)>24||renderer.shadowMap.needsUpdate){
   sun.target.position.copy(cam.position);sun.target.position.y=1;sun.position.copy(sun.target.position).add(offset);renderer.shadowMap.needsUpdate=true
  }
  birds.forEach((b,i)=>{
   b.position.set(16*sin(t*.39+i*.2),4+i*.73+sin(t+i),-9+i*2.3+12*cos(.39*t+i*.2));
   b.rotation.y=t*.39+i*.2;
   b.children.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.21+.52*sin(t*8+i)))
  });
  drops.visible=weather===1;leaves.visible=weather===3;
  for(const obj of [drops,leaves])if(obj.visible){
   const wet=obj===drops;
   temp.scale.set(...(wet?[.013,.58,.013]:[.11,.017,.068]));
   for(let i=0;i<obj.count;i++){
    temp.position.set(cam.position.x+18*sin(i*42)+sin(t+i)*2,cam.position.y+13-(i*1.73+t*(wet?21:1.52))%21,cam.position.z+18*cos(i*51));
    temp.rotation.set(wet?0:i+t,0,wet?.2:t*3+i);temp.updateMatrix();obj.setMatrixAt(i,temp.matrix)
   }
   obj.instanceMatrix.needsUpdate=true
  }
  globalThis.scenicTick?.(t,worldNight.value,worldRain.value);
  cam.updateMatrixWorld();switchTiles(cam.position,false);streamWorld();
  water.material.uniforms.hazeLevel.value=scene.fog.density;
  if(force||frame%3===0){
   if(abs(cam.position.x)<70||abs(abs(cam.position.x)-231)<35){reflect();water.material.uniforms.liveLake.value=1}
   else water.material.uniforms.liveLake.value=0
  }
  sky.position.copy(cam.position);optics();frame++
 }
 return {pose,surface,ride,resetTrain,environment,draw,gate,gateMat,halo,fragments,items,scatter,cars,supports,pads}
})();
