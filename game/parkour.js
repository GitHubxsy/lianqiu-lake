// Standalone race renderer. All positions and collision surfaces come from the same course.
const tier=2,aerial=false,mode='foot',person=avatar.o;
bike.visible=car.visible=cat.visible=false;
for(const n of npc)n.h.o.visible=false;

(()=>{
 const race=new LakeRace(),keys=new Set(),moving=[],markers=[],arches=[],lowGates=[];
 const lime=0xdfff39,orange=0xff6630,ink=0x142e38,creamWhite=0xfff5dc;
 const materials=new Map();
 function piece(parent,x,y,z,w,h,d,c,bright=false){
  const key=c+'-'+bright;
  if(!materials.has(key))materials.set(key,bright?basic(c):new T.MeshLambertMaterial({color:c}));
  const o=part(parent,x,y,z,w,h,d,materials.get(key));
  o.receiveShadow=true;o.castShadow=!bright;return o
 }
 function label(parent,text,w,h,y,fill=lime){
  const map=texture(512,128,(c)=>{
   c.fillStyle='#10232e';c.fillRect(0,0,512,128);
   c.fillStyle='#'+fill.toString(16).padStart(6,'0');c.textAlign='center';
   c.font='900 74px Arial, sans-serif';c.fillText(text,256,91)
  });
  const sign=mesh(parent,new T.PlaneGeometry(w,h),basic(0xffffff,{map}),0,y,-.16);
  sign.rotation.y=pi
 }
 function arrow(parent,y,angle,color,length=.86){
  const a=group(parent,0,y,0);a.rotation.y=angle;
  for(const s of [-1,1]){
   const o=piece(a,s*length*.35,0,0,length,.022,.2,color,true);
   o.rotation.y=s*.65
  }
 }
 for(const p of race.tiles){
  const o=group(scene,p.x,G+p.y+.075,p.z),w=p.w,d=p.d;
  if(p.sway)moving.push([o,p]);
  else o.userData.course=true;
  if(p.y>0){
   piece(o,0,-.23,0,w,.38,d,ink);
   piece(o,0,-.11,0,w+.03,.095,d+.03,orange,true);
   if(p.kind==='float'){
    for(const s of [-1,1])piece(o,s*w*.34,-.47,0,.68,.59,d*.91,0xed793c)
   }else if(p.kind!=='roof'&&abs(p.x)>24&&p.y>.6&&abs(p.x-40)>4){
    for(const s of [-1,1])piece(o,s*(w/2-.42),-p.y/2,0,.24,p.y,.5,ink)
   }
  }
  piece(o,0,-.035,0,w,.07,d,p.kind==='float'?0x439d98:0x365461);
  for(const s of [-1,1]){
   piece(o,s*(w/2-.09),.008,0,.16,.015,d,orange,true);
   piece(o,0,.009,s*(d/2-.09),w,.014,.16,orange,true)
  }
  if(p.kind==='road'){
   for(let i=-d/2+3;i<d/2;i+=6)arrow(group(o,0,0,i),.023,p.dir,creamWhite)
  }else arrow(o,.025,p.dir,p.kind==='turn'?lime:creamWhite,1.15);
  if(p.check!==undefined){
   const arch=group(scene,p.x,G+p.y+.075,p.z);arches.push([arch,p]);arch.rotation.y=p.check?p.incoming:p.dir;
   const color=p.check===7?orange:lime;
   for(const s of [-1,1]){
    piece(arch,s*2.67,1.95,0,.24,3.9,.24,ink);
    piece(arch,s*2.52,1.91,0,.085,3.8,.18,color,true)
   }
   piece(arch,0,3.85,0,5.56,.16,.24,color,true);
   label(arch,p.check===7?'FINISH':p.check?'CP  0'+p.check:'START',3.25,.81,3.84,color);
   for(let i=-5;i<=5;i++)piece(arch,i*.47,.021,(i%2===0?1:-1)*.23,.47,.015,.46,creamWhite,true)
  }
  if(p.id){
   const m=group(scene,p.x,G+p.y+1.12,p.z);
   for(const s of [-1,1])piece(m,s*.24,0,0,.64,.145,.12,lime,true).rotation.z=s*.66;
   markers[p.id]=m
  }
 }
 for(const b of race.bars){
  const o=group(scene,b.x,G+.08,b.z);o.rotation.y=b.z>0||b.x>0?pi:0;
  if(b.kind==='slide')lowGates.push([o,b]);
  else o.userData.course=true;
  if(b.kind==='slide'){
   for(const s of [-1,1])piece(o,s*2.66,1.44,0,.23,2.88,.65,ink);
   piece(o,0,2.02,0,5.5,1.76,.65,orange);
   piece(o,0,1.15,0,5.55,.09,.68,lime,true);
   const plate=group(o,0,0,-.2);label(plate,'CTRL   滑铲',3.3,.83,2.03)
  }else if(b.kind==='bench'){
   for(const s of [-1,1])piece(o,s*2,.23,0,.24,.46,.63,ink);
   for(let i=-1;i<=1;i++)piece(o,0,.49,i*.22,5.6,.12,.21,0xce8c4c)
  }else{
   const wall=b.kind==='wall';
   piece(o,0,wall?.56:.29,0,5.6,wall?1.12:.58,.65,0xb3ac94);
   if(!wall)for(let i=-8;i<=8;i++)piece(o,i*.32,.71,0,.33,.3,.49,i%2?0x568953:0x779637);
   piece(o,0,wall?1.15:.57,0,5.62,.065,.69,orange,true)
  }
 }
 // Batch the static obstacle meshes; moving islands and target chevrons remain independent.
 const batches=new Map();
 for(const child of [...scene.children]){
  if(!child.userData.course)continue;
  child.updateMatrixWorld();
  child.traverse(o=>{
   if(!o.isMesh||o.geometry!==cube)return;
   if(!batches.has(o.material))batches.set(o.material,[]);
   batches.get(o.material).push(o)
  })
 }
 for(const [mat,items] of batches){
  const m=new T.InstancedMesh(cube,mat,items.length);
  items.forEach((o,i)=>{m.setMatrixAt(i,o.matrixWorld);o.removeFromParent()});
  m.receiveShadow=true;m.castShadow=!mat.isMeshBasicMaterial;scene.add(m)
 }
 let state='menu',previous='run',countdown=0,last=performance.now(),pitch=.41,stride=0,focusY=0;
 let best=0,flash='',until=0,drag=false,elapsedWorld=0;
 const key='lakebound.parkour.01';
 try{best=Number(localStorage.getItem(key))||0}catch{}
 const format=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+(Math.floor(t*100)%6000/100).toFixed(2).padStart(5,'0');
 const bestLabel=()=>best?'个人最佳　'+format(best):'个人最佳　--:--.--';
 $('best').textContent=bestLabel();
 $('progress').innerHTML='<i></i>'.repeat(6);
 function show(s){
  state=s;keys.clear();drag=false;
  $('menu').hidden=s==='run'||s==='count';
  $('hud').hidden=!$('menu').hidden;
  $('again').hidden=s!=='pause';
  $('best').textContent=bestLabel();
  last=performance.now()
 }
 function start(){
  race.reset();countdown=3;focusY=race.y;pitch=.41;until=0;show('count')
 }
 function pause(){
  if(state==='pause'){show(previous);return}
  if(state!=='run'&&state!=='count')return;
  previous=state;show('pause');
  $('title').innerHTML='比赛<em>暂停</em>';
  $('intro').textContent='用时 '+format(race.elapsed)+'　·　已通过 '+race.check+' / 6 个检查点';
  $('go').textContent='继续比赛　↗'
 }
 function finish(){
  const t=race.elapsed,record=!best||t<best;
  if(record){best=t;try{localStorage.setItem(key,best)}catch{}}
  show('finish');
  $('title').innerHTML='<em>'+format(t)+'</em>';
  $('intro').textContent=(t<=90?'金牌':t<=120?'银牌':'铜牌')+'　·　6 / 6 检查点　·　复位 '+race.falls+' 次'+(record?'　·　新纪录！':'');
  $('go').textContent='再跑一次　↗'
 }
 $('go').onclick=()=>state==='pause'?pause():start();
 $('again').onclick=start;
 addEventListener('keydown',e=>{
  const k=e.code;
  if(k==='Escape'&&!e.repeat)return pause();
  if(state!=='run'&&state!=='count'){
   if(k==='Enter'&&!e.repeat){e.preventDefault();$('go').click()}
   return
  }
  if(['Space','ControlLeft','ControlRight','KeyR','KeyW','KeyA','KeyS','KeyD'].includes(k))e.preventDefault();
  keys.add(k);
  if(e.repeat||state!=='run')return;
  if(k==='Space')race.jump();
  if(k==='KeyC'||k.startsWith('Control'))race.crouch();
  if(k==='KeyR')race.recover()
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 addEventListener('blur',()=>{if(state==='run'||state==='count')pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(state==='run'||state==='count'))pause()});
 canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId)};
 canvas.onlostpointercapture=()=>drag=false;
 canvas.onpointermove=e=>{
  if(!drag||state!=='run')return;
  race.yaw-=e.movementX*.005;pitch=clamp(pitch+e.movementY*.004,.12,.91);race.manual=1.4
 };
 function advance(dt){
  if(state==='count'){
   countdown-=dt;
   if(countdown<=0){state='run';flash='出发！';until=.7}
   return
  }
  if(state!=='run')return;
  const old=race.check;
  const f=+keys.has('KeyW')-keys.has('KeyS'),s=+keys.has('KeyD')-keys.has('KeyA');
  const sprint=keys.has('ShiftLeft')||keys.has('ShiftRight');
  const n=Math.ceil(dt*120);
  for(let i=0;i<n;i++)race.step(dt/n,f,s,sprint);
  if(race.done)return finish();
  if(old!==race.check){flash='✓　'+race.gates[race.check].name;until=race.elapsed+1.3}
 }
 function hud(){
  $('timer').textContent=format(race.elapsed);
  $('record').textContent=bestLabel();
  $('stage').textContent='检查点　'+race.check+' / 6';
  $('next').textContent='下一站 · '+race.gates[race.check+1].name;
  [...$('progress').children].forEach((o,i)=>o.classList.toggle('on',i<race.check));
  $('count').textContent=state==='count'?Math.ceil(countdown):'';
  $('notice').textContent=race.recovery>0?'已回到检查点':race.elapsed<until?flash:'';
  const q=race.tiles[race.index+1];
  const b=race.bars.find(b=>abs(b.x-race.x)<3&&abs(b.z-race.z)<9&&(b.z-race.z)*cos(race.yaw)>0);
  $('tip').textContent=b?(b.kind==='slide'?'C 或 Ctrl　滑铲穿过横杆':'空格　跳过障碍'):race.turnTime>0?'跟随箭头转向':
   race.index<2?'WASD 移动　·　Shift 加速　·　空格 跳跃':q.kind==='turn'&&race.tiles[race.index].kind!=='road'?'落到箭头中心　·　自动转向':
   race.tiles[race.index].kind==='road'?'沿箭头前进　·　到达路口自动转向':
   q.sway?'看准移动平台　·　空格起跳':'在橙色边缘起跳　·　R 返回检查点';
 }
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.fov=62;cam.updateProjectionMatrix();
  mirror.projectionMatrix.copy(cam.projectionMatrix);
  renderer.setPixelRatio(min(devicePixelRatio,1.4,Math.sqrt(1500000/(innerWidth*innerHeight))));
  renderer.setSize(innerWidth,innerHeight,false);
  tex.setSize(480,300)
 }
 function camera(dt){
  if(state==='menu'){
   cam.position.set(-48,10,14);cam.lookAt(-9,4,-8)
  }else{
   const p=person.position;
   focusY+=(race.y-focusY)*(1-Math.exp(-dt*12));
   const y=G+focusY+1.23,dx=-sin(race.yaw)*cos(pitch),dz=-cos(race.yaw)*cos(pitch);
   let distance=5.5;
   for(let d=.4;d<distance;d+=.17){
    const x=p.x+d*dx,z=p.z+d*dz,h=y+d*sin(pitch)-G;
    if(solids.some(([a,b,w,l,H])=>abs(x-a)<w+.1&&abs(z-b)<l+.1&&h<H+.15)||
       race.tiles.some(t=>t.y>h-.18&&t.y<h+.6&&race.contains(t,x,z,.1))){
     distance=max(.7,d-.3);break
    }
   }
   cam.position.set(p.x+dx*distance,y+sin(pitch)*distance,p.z+dz*distance);
   cam.lookAt(p.x-dx*1.5,y+.25,p.z-dz*1.5)
  }
  cam.updateMatrixWorld()
 }
 function drawRace(dt){
  const speed=Math.hypot(race.vx,race.vz);
  person.position.set(race.x,G+race.y+.085,race.z);person.rotation.y=race.heading;
  stride+=dt*speed*2.3;
  avatar.pose(stride,speed,!race.floor,false,dt);
  if(race.slide){
   const r=avatar.armature;
   r.pelvis.position.y=.31;r.upper.rotation.x=.88;
   for(const j of r.joints){j.leg.rotation.x=-1.42;j.calf.rotation.x=.43}
  }
  feet.visible=!!race.floor;
  for(const [o,p] of moving)o.position.x=p.x;
  markers.forEach((m,i)=>{
   m.visible=i===race.index+1&&state!=='menu';
   if(m.visible){
    m.position.x=race.tiles[i].x;m.position.y=G+race.tiles[i].y+1.18+.13*sin(elapsedWorld*4);
    m.rotation.y=race.yaw
   }
  });
  camera(dt);
  // A cleared gate must not sit between the chase camera and the runner.
  for(const [o,p] of arches)o.visible=state==='menu'||p.kind==='roof'||p.id>race.index||Math.hypot(p.x-race.x,p.z-race.z)>8;
  for(const [o,b] of lowGates){
   const along=(b.z-race.z)*cos(race.yaw);
   o.visible=state==='menu'||abs(b.x-race.x)>5||along>1||along< -7
  }
  runTrain(elapsedWorld+90);switchTiles(cam.position,false);streamWorld();
  water.material.uniforms.hazeLevel.value=scene.fog.density;
  sky.position.copy(cam.position);renderer.render(scene,cam)
 }

 function frame(now){
  const dt=clamp((now-last)*.001,0,.25);last=now;
  if(state!=='pause'&&state!=='finish'){
   elapsedWorld+=dt;time.value+=dt;advance(dt);
   if(!$('hud').hidden)hud();
   drawRace(dt)
  }
  requestAnimationFrame(frame)
 }
 addEventListener('resize',resize);resize();
 renderer.shadowMap.needsUpdate=true;
 drawRace(0);$('loading').hidden=true;
 last=performance.now();requestAnimationFrame(frame)
})();
