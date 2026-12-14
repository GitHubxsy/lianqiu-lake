const tier=2,aerial=false;
bike.visible=car.visible=cat.visible=feet.visible=false;
for(const n of npc)n.h.o.visible=false;

(()=>{
 const L=LakeLine,vec=p=>V(p.x,p.y,p.z),aqua=0x38ffe4,gold=0xffc541,red=0xff3150,deep=0x102638;
 const road=group(scene),risk=group(scene),fans=[],blocks=[],keys=new Set();
 let r=new L.Run(),state='menu',demo=false,practice=false,last=0,acc=0,anim=0;
 const materials=new Map();
 function panel(g,x,y,z,w,h,d,color){
  if(!materials.has(color))materials.set(color,basic(color));
  return part(g,x,y,z,w,h,d,materials.get(color))
 }
 function orient(o,p,q){
  o.position.copy(vec(p));const f=vec(q).sub(vec(p)).normalize(),x=V().crossVectors(unit,f).normalize();
  o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,V().crossVectors(f,x),f));
  o.rotateZ(-p.roll)
 }
 function anchor(root,s){
  const o=group(root);
  orient(o,L.pose(s),L.pose(s+.1));return o
 }
 // Strips share the simulation's banking and the same holes as the collision surface.
 function ribbon(parent,start,end,left,right,h,color,alpha=1){
  const pos=[],idx=[],n=Math.ceil((end-start)*2);
  for(let i=0;i<=n;i++){
   const s=start+(end-start)*i/n;
   for(const u of [left,right])pos.push(...vec(L.pose(s,u,h)).toArray());
   const j=i*2;if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  return mesh(parent,g,basic(color,{side:T.DoubleSide,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1}))
 }
 const [g1,g2]=L.gaps;
 for(const [a,b] of [[0,g1],[g1+11,g2],[g2+11,L.length]]){
  ribbon(road,a,b,-3.4,3.4,-.13,deep,.94);
  for(const side of [-1,1]){
   ribbon(road,a,b,side*3.22,side*3.38,-.09,aqua);
   ribbon(road,a,b,side*2.84,side*2.88,-.08,0x7298b3)
  }
 }
 for(let s=4;s<L.length;s+=5){
  if(L.gaps.some(g=>s>g-1&&s<g+12))continue;
  const o=anchor(road,s);
  for(const side of [-1,1])panel(o,side*2.28,-.06,0,.06,.03,1.5,0x7598a7)
 }
 for(const g of L.gaps)for(let i=0;i<5;i++){
  const o=anchor(road,g-1.4-i*2.1);
  for(const side of [-1,1])panel(o,side*1.23,-.04,0,2.94,.05,.32,gold).rotation.y=side*.48
 }
 function gate(root,s,width,height,color){
  const o=anchor(root,s);
  for(const sign of [-1,1]){
   panel(o,sign*width,height/2,0,.23,height,.3,color);
   panel(o,sign*(width+.22),height/2,0,.18,height,.38,deep)
  }
  panel(o,0,height,0,width*2+.24,.22,.3,color);
  return o
 }
 gate(scene,0,3.6,4,gold);
 for(const b of L.barriers){
  const o=anchor(road,b.s),x=b.side*1.23;
  blocks.push([o,b.s]);
  panel(o,x,1.35,0,4.34,2.87,.37,0x450e2b);
  for(let i=0;i<4;i++)panel(o,x,.28+i*.7,0,4.36,.21,.44,red);
  panel(o,-b.side*1,1.32,0,.14,2.91,.45,red);
  for(const side of [-1,1])panel(o,-b.side*2.12,1.05+side*.28,0,.16,.84,.15,aqua).rotation.z=side*b.side*.77
 }
 for(const b of L.hazards){
  const o=anchor(risk,b.s);
  o.userData.s=b.s;
  blocks.push([o,b.s]);
  if(b.side){
   panel(o,b.side*.94,1,0,2.43,2.5,.25,0x771738);
   for(let j=0;j<4;j++)panel(o,b.side*.94,j*.7,0,2.45,.19,.35,red);
   panel(o,-b.side*.82,.35,0,.33,.12,.52,aqua)
  }else{
   const fan=group(o,0,1.75,0);fans.push(fan);
   mesh(fan,new T.TorusGeometry(1.81,.085,8,48),basic(red));
   for(let i=0;i<4;i++)panel(fan,0,0,0,.24,3.55,.19,i%2?red:0x881c3b).rotation.z=i*pi/4
  }
 }
 const ring=anchor(risk,L.release);
 mesh(ring,new T.TorusGeometry(2.8,.13,8,64),basic(aqua));
 const catchGate=anchor(risk,L.exit);
 mesh(catchGate,new T.TorusGeometry(2.25,.09,8,56),basic(gold));
 // The campus avatar keeps its original joint rig; the board and stance are new.
 const rider=group(scene),deck=group(rider,0,.17,0);
 const body=avatar.o;deck.add(body);body.position.y=.09;
 function board(root){
  const hull=group(root);
  panel(hull,0,0,0,.52,.15,1.85,0x386174);
  for(const sign of [-1,1]){
   panel(hull,.255*sign,0,0,.05,.09,1.88,aqua);
   panel(hull,0,.055,sign*.98,.48,.14,.28,gold).rotation.x=-sign*.42
  }
  for(let i=-1;i<2;i++)panel(hull,i*.16,.01,-1.15,.095,.075,.3,aqua);
  return hull
 }
 board(deck);
 stance(avatar.armature,0,0);
 const ghost=rider.clone(true);scene.add(ghost);
 const phantom=basic(0xffcb62,{transparent:true,opacity:.46,depthWrite:false});
 ghost.traverse(o=>{if(o.isMesh)o.material=phantom});
 function stance(root,lean,tilt){
  const {upper,pelvis,joints,head}=root;
  pelvis.position.set(0,.622,0);pelvis.rotation.y=.86;
  upper.rotation.set(.42+tilt,-.57,lean*.47);
  head.rotation.set(-.32,-.27,0);
  for(const j of joints){
   const a=j.sign;
   j.leg.rotation.set(-.61+a*.45,0,.24*a);
   j.calf.rotation.x=1.2;j.foot.quaternion.copy(j.leg.quaternion).multiply(j.calf.quaternion).invert();j.foot.rotateY(-.4);
   j.arm.rotation.set(-.2+a*.56,0,a*(.87+tilt)+lean*.4);j.fore.rotation.x=-.52
  }
 }
 stance(avatar.armature,0,0);
 // A dynamic tube is written once per first-lap sample. Never reconnect at crossings.
 const sides=6,capacity=5000,coords=new Float32Array(capacity*sides*3),indices=[];
 for(let i=1;i<capacity;i++)for(let j=0;j<sides;j++){
  const a=i*sides+j,b=i*sides+(j+1)%sides;indices.push(a-sides,b-sides,a,b-sides,b,a)
 }
 const geo=new T.BufferGeometry(),attr=new T.BufferAttribute(coords,3);
 geo.setAttribute('position',attr);geo.setIndex(indices);
 const rail=mesh(scene,geo,basic(aqua,{side:T.DoubleSide}));rail.frustumCulled=false;
 let built=0,lastLine=-1;
 function updateRail(){
  const line=r.line;
  if(built===line.length)return;
  for(let i=built;i<line.length;i++){
   const p=vec(line[i]),d=vec(line[min(i+1,line.length-1)]).sub(vec(line[max(0,i-1)])).normalize();
   const a=V().crossVectors(d,unit).normalize(),b=V().crossVectors(d,a);
   for(let j=0;j<sides;j++){
    const angle=j*2*pi/sides;
    p.clone().addScaledVector(a,.086*cos(angle)).addScaledVector(b,.086*sin(angle)).toArray(coords,3*(i*sides+j))
   }
  }
  built=line.length;attr.needsUpdate=true;geo.setDrawRange(0,(built-1)*sides*6)
 }
 const sparks=Array.from({length:38},()=>panel(scene,0,0,0,.045,.045,.26,gold));
 let sparkAt=-1,sparkPos=V(),eventCount=0;
 const audio={};
 function audioOn(){
  if(!audio.ctx){
   const c=audio.ctx=new AudioContext(),gain=audio.gain=c.createGain(),motor=audio.motor=c.createOscillator();
   gain.gain.value=0;motor.type='triangle';motor.connect(gain).connect(c.destination);motor.start()
  }
  audio.ctx.resume()
 }
 function impact(){
  const c=audio.ctx;if(!c)return;
  const n=c.createBuffer(1,Math.floor(c.sampleRate*.29),c.sampleRate),samples=n.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-6*i/samples.length)*.2;
  const sound=c.createBufferSource();sound.buffer=n;sound.connect(c.destination);sound.start()
 }
 function chime(f){
  const c=audio.ctx;if(!c)return;
  const t=c.currentTime,o=c.createOscillator(),g=c.createGain();
  o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*2,t+.15);
  g.gain.value=.065;g.gain.exponentialRampToValueAtTime(.0001,t+.38);
  o.connect(g).connect(c.destination);o.start();o.stop(t+.4)
 }
 function display(mode){
  state=mode;$('menu').hidden=mode==='run';$('hud').hidden=mode!=='run';
  $('demo').hidden=!demo;
  if(mode!=='run'&&audio.gain)audio.gain.gain.value=0;
  if(mode==='menu'){
   $('title').innerHTML='练秋湖<em>逐光</em>';
   $('description').textContent='首圈踩着悬浮板画出光轨。次圈路面消失，沿自己的轨迹超越残影。';
   $('go').textContent='开始竞速　Enter';$('tip').textContent='起跑时按住 D 向右闪避，再按 A 向左。'
  }
 }
 function begin(mode='play'){
  audioOn();
  const prior=r.history;
  r=new L.Run();demo=mode==='demo';practice=mode==='knot'||mode==='back';
  if(mode==='knot')while(!r.done&&(!r.rail||r.s<L.release-32))r.step(L.replay(r));
  if(mode==='back')for(const k of prior.slice(0,max(0,prior.length-360)))r.step(k);
  built=acc=0;lastLine=-1;sparkAt=-1;eventCount=r.events.length;last=performance.now();
  display('run');chime(340)
 }
 function finish(){
  display('end');chime(r.win?620:120);
  $('title').innerHTML=r.win?'超越<em>残影</em>':'轨迹<em>中断</em>';
  $('description').textContent=(demo?'回放':practice?'练习':'竞速')+'　·　'+r.time.toFixed(2)+' 秒　·　'+(r.win?'领先 '+(L.length-r.ghost.s).toFixed(2)+' 米':r.reason);
  $('go').textContent='重新出发　R';$('tip').textContent='B 回退三秒练习　·　K 直达落环　·　Esc 主菜单'
 }
 $('go').onclick=()=>begin();$('demoBtn').onclick=()=>begin('demo');
 addEventListener('keydown',e=>{
  const k=e.code;
  if(k.startsWith('Arrow')||k==='Space'||k==='Enter')e.preventDefault();
  keys.add(k);if(e.repeat)return;
  if(k==='Escape'){display('menu');r=new L.Run();built=0;return}
  if(k==='KeyP')begin('demo');
  if(k==='KeyT'&&demo&&state==='run'){demo=false;practice=true;$('demo').hidden=true}
  if(k==='KeyR'||(k==='Enter'&&state!=='run'))begin();
  if(k==='KeyB')begin('back');
  if(k==='KeyK')begin('knot')
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 addEventListener('blur',()=>keys.clear());
 function input(){
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  return {side:held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),gas:held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),
   jump:keys.has('Space'),flip:held('KeyF','ShiftLeft')}
 }
 function advice(){
  const s=r.s;
  if(r.flight)return '对准下层金环';
  if(r.rail&&s>L.release-64&&s<L.release+8){
   if(r.flip<.5)return 'F　翻到轨下';
   return s<L.release-8?'保持倒挂　·　穿青环时按空格': '空格　松板下落'
  }
  if(!r.rail&&L.gaps.some(g=>s>g-26&&s<g))return '金色箭头尽头　·　空格起跳';
  const b=(r.rail?L.hazards:L.barriers).find(b=>b.s>s&&b.s-s<29);
  if(b&&b.side)return b.side>0?'D　向右':'A　向左';
  return r.rail?'F 翻轨　·　空格跳跃':'A / D 转向　·　W 加速　·　S 减速'
 }
 function hud(){
  $('status').textContent=r.rail?'02　光轨追影':'01　绘制轨迹';
  $('clock').textContent=r.time.toFixed(2)+' s';
  $('progress').style.width=((r.lap-1+r.s/L.length)*50)+'%';
  $('hint').textContent=advice();$('hint').hidden=demo
 }
 function resize(){
  cam.aspect=innerWidth/innerHeight;cam.fov=71;cam.updateProjectionMatrix();
  renderer.setPixelRatio(min(devicePixelRatio,1.4,Math.sqrt(1450000/(innerWidth*innerHeight))));
  renderer.setSize(innerWidth,innerHeight,false)
 }
 function drawRun(){
  const phase=r.rail?r.time-r.first:0;
  road.visible=!r.rail||phase<.68;
  road.position.y=-38*phase*phase;
  road.rotation.z=-.17*phase;
  risk.visible=ghost.visible=r.rail;updateRail();
  for(const [o,s] of blocks)o.visible=r.s<s+.25||r.s>s+12;
  if(r.rail&&built!==lastLine){
   for(const o of risk.children)if(o.userData.s){
    const s=o.userData.s;
    orient(o,L.sample(r.line,s),L.sample(r.line,s+.3))
   }
   lastLine=built
  }
  for(const fan of fans)fan.rotation.z=anim*4;
  const p=r.p,s=r.s;
  const here=vec(p),forward=vec(L.pose(s+2)).sub(vec(L.pose(s-2))).normalize();
  if(r.flight)forward.set(r.flight.vx,0,r.flight.vz).normalize();
  orient(rider,p,here.clone().add(forward));
  deck.rotation.z=clamp(r.v*.031,-.38,.38);
  stance(avatar.armature,deck.rotation.z,(r.air||r.flight) ? .32 : .05*sin(anim*3));
  if(r.rail){
   const g=r.ghost;
   orient(ghost,g,vec(g).add(vec(L.pose(g.s+1)).sub(vec(L.pose(g.s-1)))));
  }
  if(eventCount!==r.events.length){
   eventCount=r.events.length;sparkAt=anim;sparkPos.copy(here);chime(r.flight?170:570);if(!r.flight)impact()
  }
  const age=anim-sparkAt;
  sparks.forEach((o,i)=>{
   o.visible=age<.55;
   if(o.visible)o.position.copy(sparkPos).add(V(sin(i*7)*age*5,age*(i%8)-age*age*12,cos(i*7)*age*5))
  });
  if(state==='menu'){
   cam.position.set(-33.5,3.85,1.55);cam.lookAt(-14,1.25,-17)
  }else{
   const wide=r.rail?clamp((s-L.release+28)/21,0,1)*clamp((L.exit+24-s)/22,0,1):0;
   const back=forward.clone();back.y=0;back.normalize();
   const right=V(-back.z,0,back.x);
   cam.position.copy(here).addScaledVector(back,-5.3-wide*4).addScaledVector(right,wide*8);
   cam.position.y+=2.06+wide*3;
   const focus=here.clone().addScaledVector(forward,3.45);
   focus.y+=.64-wide*3.4;
   cam.lookAt(focus)
  }
  cam.updateMatrixWorld();
  runTrain(90+anim);switchTiles(cam.position,false);streamWorld();
  if(cam.position.distanceTo(sun.target.position)>56){
   sun.target.position.copy(cam.position);sun.position.copy(cam.position).add(V(-54,80,45));renderer.shadowMap.needsUpdate=true
  }
  sky.position.copy(cam.position);water.material.uniforms.hazeLevel.value=scene.fog.density;
  renderer.render(scene,cam)
 }
 function frame(now){
  const delta=clamp((now-last)/1000,0,.15);last=now;anim+=delta;time.value=anim;
  if(state==='run'){
   acc+=delta;
   while(acc>=L.dt&&!r.done){
    r.step(demo?L.replay(r):input());acc-=L.dt
   }
   audio.motor.frequency.value=49+r.speed*1.8+abs(r.v)*2;
   audio.gain.gain.setTargetAtTime(r.flight||r.events.at(-1)==='break' ? .001 : .032,audio.ctx.currentTime,.05);
   hud();if(r.done)finish()
  }
  drawRun();requestAnimationFrame(frame)
 }
 addEventListener('resize',resize);resize();renderer.shadowMap.needsUpdate=true;
 drawRun();$('loading').hidden=true;requestAnimationFrame(frame)
})();
