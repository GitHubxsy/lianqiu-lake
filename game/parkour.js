(()=>{
 const M=RushMap,W=RushWorld,p=person.position,keys=new Set(),v=V();
 const vec=n=>V(n.x,n.y,n.z),dist=n=>Math.hypot(n.x-p.x,n.z-p.z),bearing=n=>Math.atan2(n.x-p.x,n.z-p.z);
 const angle=a=>Math.atan2(sin(a),cos(a)),blend=(a,b,k)=>a+angle(b-a)*k;
 const touch=matchMedia('(pointer:coarse)').matches,visible=(id,on)=>$(id).hidden=!on;
 const two=n=>String(Math.floor(n)).padStart(2,'0'),clock=t=>two(t/60)+':'+two(t%60);
 const get=k=>{try{return JSON.parse(localStorage.getItem('rush2.'+k))}catch{return null}};
 const save=(k,val)=>{try{localStorage.setItem('rush2.'+k,JSON.stringify(val))}catch{}};
 const rope=part(scene,0,0,0,.035,1,.035,basic(0xff304b));rope.visible=false;
 const ghost=person.clone(),glow=basic(0x66faff,{opacity:.32,transparent:true,depthWrite:false});
 ghost.traverse(o=>{if(o.isMesh){o.material=glow;o.castShadow=false}});
 scene.add(ghost);ghost.visible=false;
 // The ghost uses its own joints. Interpolate the recorded cadence with the path.
 const copies=new Map();
 function pair(a,b){copies.set(a,b);a.children.forEach((child,i)=>pair(child,b.children[i]))}
 pair(person,ghost);
 const ghostRig=avatar.armature.joints.map(j=>({sign:j.sign,leg:copies.get(j.leg),arm:copies.get(j.arm),calf:copies.get(j.calf)}));
 const lights=Array.from({length:12},()=>part(scene,0,0,0,.15,.055,.46,basic(0x359bff)));
 const hideLights=()=>lights.forEach(o=>o.visible=false);
 let state='menu',mode=0,game=M.modes[0],route=[],index=1,elapsed=0,intro=0,phase=0;
 let yaw=0,pitch=.29,manual=0,joystick=[0,0],grounded=true,jumps=0,energy=100,boost=0,wall=0,coyote=0,hook=null,carrier=null;
 let count=0,combo=0,lastMove=-10,toastTime=0,record=[],replay=[],safe=V(),savedView,screenShot=false,assist=get('assist')??true;
 let ctx,sound=true,beat=0,chosen=false;
 function note(hz=600,duration=.13,amp=.05){
  if(!sound||!ctx)return;
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;
  o.type='triangle';o.frequency.value=hz;g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g).connect(ctx.destination);o.start();o.stop(t+duration)
 }
 function unlock(){if(!ctx&&window.AudioContext)ctx=new AudioContext();ctx?.resume()}
 // Drive audio, camera and animation from the same measured motion.
 const gentle=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let wind,noiseBuffer,pace=0,surge=0,bank=0,drop=0,landing=0,lastHeading=0,travelled=0;
 function airSound(amount){
  if(!ctx)return;
  if(!wind){
   noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
   const data=noiseBuffer.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
   source.buffer=noiseBuffer;source.loop=true;filter.type='bandpass';filter.Q.value=.7;gain.gain.value=0;
   source.connect(filter).connect(gain).connect(ctx.destination);source.start();wind={filter,gain}
  }
  wind.gain.gain.setTargetAtTime(sound?.13*amount**1.6:0,ctx.currentTime,.055);
  wind.filter.frequency.setTargetAtTime(230+920*amount,ctx.currentTime,.075)
 }
 function stepSound(weight,cutoff,duration){
  if(!ctx||!sound||!noiseBuffer)return;
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),t=ctx.currentTime;
  src.buffer=noiseBuffer;filter.type='lowpass';filter.frequency.value=cutoff;
  filter.frequency.exponentialRampToValueAtTime(100,t+duration);
  gain.gain.setValueAtTime(weight,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.connect(filter).connect(gain).connect(ctx.destination);src.start(t,Math.random(),duration)
 }
 function resetMotion(){
  W.resetRunner();pace=surge=bank=drop=landing=travelled=0;lastHeading=person.rotation.y;
  rushFX.value.set(0,0);fov(57)
 }
 function animate(dt){
  const speed=Math.hypot(v.x,v.z),actual=dt>0?travelled/dt:0;
  travelled=0;
  const rapid=boost>0||!!hook;
  const blend=(rate)=>1-Math.exp(-rate*dt);
  const turn=clamp(angle(person.rotation.y-lastHeading)/max(.001,dt*5),-1,1);
  lastHeading=person.rotation.y;
  bank+=(turn-bank)*blend(9);
  const desired=rapid?1:clamp(speed/12,0,.8);
  surge+=(desired-surge)*blend(desired>surge?14:6);
  pace+=(min(40,actual)-pace)*blend(13);
  const rail=grounded&&abs(p.z-58)<.9&&abs(p.x)<10&&abs(p.y-3.9)<.25;
  const step=W.pose(speed,phase,!grounded,dt,rapid,false,wall>0,{
   rise:v.y,pull:hook?1:0,dash:boost>0?1:0,turn:bank,landing,rail
  });
  if(hook){
   const hand=avatar.armature.joints[0].fore.localToWorld(V(0,-.22,0));
   const anchor=vec(hook.n).add(V(0,2,0));
   rope.position.lerpVectors(hand,anchor,.5);rope.scale.y=hand.distanceTo(anchor);
   rope.quaternion.setFromUnitVectors(unit,anchor.sub(hand).normalize())
  }
  const rush=clamp((surge-.28)/.72,0,1);
  rushFX.value.set(gentle?0:rush,boost>0?rush:0);
  airSound(surge);
  if(landing){
   drop=landing;stepSound(.55*landing,1550,.24);note(76,.17,.08*landing)
  }else if(step&&!rail)stepSound(.19,carrier?2850:1150,.115);
  landing=0;drop*=Math.exp(-dt*11);
  fov(57+(gentle?3:16)*surge);
  visible('velocity',pace>.9);
  $('kmh').textContent=Math.round(pace*3.6);
  $('velocity').classList.toggle('hot',rapid||pace>7);
  $('velocity').style.setProperty('--speed',clamp(100*pace/16,1,100)+'%')
 }
 function message(s){$('toast').textContent=s;toastTime=1.35;visible('toast',true)}
 function move(){
  combo=elapsed-lastMove<3?combo+1:1;lastMove=elapsed;
  if(combo>1)message(M.jokes[min(combo-2,6)]+' ×'+combo)
 }
 function env(l,w){
  $('light').selectedIndex=l;$('weather').selectedIndex=w;W.environment(l,w)
 }
 $('light').onchange=$('weather').onchange=()=>{chosen=state==='menu';env($('light').selectedIndex,$('weather').selectedIndex)};
 $('audio').onclick=()=>{sound=!sound;unlock();note();$('audio').textContent=sound?'声音 开':'静音'};
 function change(s){
  if(s!=='run'){
   rushFX.value.set(0,0);airSound(0);W.resetRunner()
  }
  state=s;keys.clear();joystick=[0,0];$('knob').style.transform='';
  for(const id of ['home','foot','brand'])visible(id,s==='menu');
  visible('shade',['menu','pause','end','list'].includes(s));
  visible('env',['menu','run','photo'].includes(s));visible('pause',s==='run');
  visible('panel',['pause','list','end'].includes(s));visible('photo',s==='photo');
  visible('film',s==='intro');visible('skip',s==='intro');visible('hud',s==='run');
  visible('tag',false);visible('toast',false);visible('touch',touch&&s==='run');
  hideLights();W.fragments.visible=s==='run';W.gate.visible=false;ghost.visible=rope.visible=false;
  person.visible=!['list','menu'].includes(s)
 }
 function menu(){
  W.resetTrain();change('menu');fov(57);photoLens.value.y=0
 }
 function best(i){const t=get('best'+i);return t?t.toFixed(2)+' s':'—'}
 function list(levels){
  change('list');
  $('panel').innerHTML='<div class="row"><button id="close">‹ 返回</button><button id="tab0">游戏模式</button><button id="tab1">八个关卡</button></div><div id="options"></div>';
  $('tab'+(+levels)).className='active';$('tab0').onclick=()=>list(false);$('tab1').onclick=()=>list(true);$('close').onclick=menu;
  M.modes.forEach((g,i)=>{
   if((i>=6)!==levels)return;
   const b=document.createElement('button');
   b.innerHTML='<small>'+two(i-(levels?5:-1))+(g.route.length>1?'　PB '+best(i):'')+'</small><br>'+g.title+'<span>'+g.detail+'</span>';
   b.onclick=()=>start(i);$('options').append(b)
  })
 }
 function target(){return route[index]}
 function aim(){if(target())yaw=bearing(target());person.rotation.y=yaw;manual=0}
 function place(n){
  p.copy(vec(n));v.set(0,0,0);grounded=true;jumps=boost=wall=0;hook=null;carrier=n.car!=null?n:null;rope.visible=false;
  aim();resetMotion()
 }
 function start(i,film=i===0){
  unlock();mode=i;game=M.modes[i];route=game.route;index=1;energy=100;
  count=combo=elapsed=phase=intro=beat=0;lastMove=-10;pitch=.29;yaw=pi;record=[];replay=i===2?get('replay')||[]:[];
  W.resetTrain(i===7?139:50);W.scatter(route,i===3);place(route[0]);safe.copy(p);
  if(!chosen||i>=6||film)env(game.light,game.weather);chosen=false;fov(57);change(film?'intro':'run');
  $('kind').textContent=game.title+'　/　'+(game.limit?game.limit+' s':'LAKE RUSH');
  if(i===4){note(770,.7);note(1155,.8)}
  follow();if(i===5)photo()
 }
 function skip(){intro=15;place(route[0]);W.resetTrain(50);change('run');follow()}
 function pause(){
  if(state!=='run')return;
  change('pause');$('panel').innerHTML='<small>LAKE RUSH　/　PAUSE</small><h3>'+game.title+'</h3><p>WASD 移动，拖动或左右方向键转向，Shift 加速。空格二段跳，贴墙跳跃可墙跑。E 抓钩，Q 冲刺，R 返回检查点，P 摄影。</p><div class="row"><button id="resume" class="primary">继续</button><button id="assist"></button><button id="snap">摄影</button><button id="reset">重来</button><button id="homeBtn">首页</button></div>';
  const label=()=>$('assist').textContent='辅助转向 '+(assist?'开':'关');
  label();$('assist').onclick=()=>{assist=!assist;save('assist',assist);label()};
  $('resume').onclick=()=>change('run');$('snap').onclick=photo;$('reset').onclick=()=>start(mode,false);$('homeBtn').onclick=menu
 }
 function finish(win){
  const prev=get('best'+mode),pb=win&&(!prev||elapsed<prev);
  if(pb){save('best'+mode,elapsed);if(mode===2)save('replay',record)}
  change('end');note(win?880:140,.75);
  const title=!win?'时间到了':mode===0?'打卡成功！':mode===3?'宝藏集齐！':mode===4?'准时下班！':'挑战完成！';
  $('panel').innerHTML='<small>'+game.title+(pb?'　/　个人新纪录':'')+'</small><h3>'+title+'</h3><p>'+(mode===0?'打卡时钟 '+officeTime()+'　':'')+'用时 '+elapsed.toFixed(2)+' 秒　收集 '+count+' / '+W.items.length+'<br>个人最佳 '+best(mode)+'</p><div class="row"><button id="again" class="primary">再跑一次</button><button id="next">下一关</button><button id="homeBtn">首页</button></div>';
  $('again').onclick=()=>start(mode,false);$('next').onclick=()=>start(mode>=6&&mode<13?mode+1:6);$('homeBtn').onclick=menu
 }
 function officeTime(){const t=8*3600+57*60+Math.floor(elapsed);return two(t/3600)+':'+clock(t%3600)}
 function restore(){
  const n=route[index-1];
  if(n.car!=null)W.resetTrain(n===M.cab?167:157);
  place(route.length===1?safe:n);energy=100;message('回到安全落点')
 }
 function hookable(){
  const n=target();
  if(n&&dist(n)<36&&(n.y>1.6||p.y>1.65||n.car!=null||M.moon.includes(n)||M.spectrum.includes(n)))return n;
  if(n)return null;
  const options=[...W.cars,...W.pads,...M.moon,...W.supports];
  let best=30,result;
  for(const a of options){
   const d=dist(a),da=abs(angle(bearing(a)-yaw)),score=d+da*10;
   if(da<1.03&&d>1.8&&score<best){best=score;result=a}
  }
  return result
 }
 function action(k){
  if(state!=='run')return;
  if(k==='KeyR'){restore();return}
  if(hook)return;
  if(k==='Space'&&(jumps<2||wall)){
   if(!grounded&&!coyote&&!jumps)jumps=1;
   jumps++;v.y=9.6;grounded=false;coyote=0;carrier=null;wall=0;move();note(380+jumps*120)
  }
  if(k==='KeyQ'&&energy>=22&&boost<=0){
   boost=.36;stepSound(.42,3600,.48);if(mode!==4)energy-=22;v.y=max(v.y,2);grounded=false;carrier=null;move();note(220)
  }
  if(k==='KeyE'){
   const n=hookable();if(!n){message('面向近处的高台或车顶');return}
   stepSound(.34,4250,.38);hook={n,from:p.clone(),t:0,duration:clamp(p.distanceTo(vec(n))/21,.54,1.65)};
   carrier=null;grounded=false;v.set(0,0,0);person.rotation.y=bearing(n);move();note(740)
  }
 }
 const held=(...codes)=>+codes.some(c=>keys.has(c));
 function axes(){
  const x=held('KeyD')-held('KeyA')+joystick[0],z=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')+joystick[1];
  return [clamp(x,-1,1),clamp(z,-1,1)]
 }
 function walk(dt){
  const n=target(),[x,f]=axes(),turn=held('ArrowLeft')-held('ArrowRight');
  if(turn){yaw+=turn*dt*2;manual=2}
  manual=max(0,manual-dt);boost=max(0,boost-dt);wall=max(0,wall-dt);
  const guided=n&&assist&&!manual&&f>0&&abs(x)<.12;
  if(guided)yaw=blend(yaw,bearing(n),1-Math.exp(-dt*6));
  const running=held('ShiftLeft','ShiftRight')&&energy>0;
  energy=mode===4?100:clamp(energy+dt*(running&&f?-3:14),0,100);
  const rail=grounded&&abs(p.z-58)<.9&&abs(p.x)<10&&abs(p.y-3.9)<.25;
  const arch=abs(p.z+50.88)<1.15&&abs(p.x)<22;
  const speed=boost?16:rail?10:running?8.8:arch?6.5:4.65;
  let dir=guided?bearing(n):yaw-Math.atan2(x,f);
  if(rail&&!boost&&f>0)dir=Math.sign(sin(dir))*pi/2;
  const mag=boost?1:min(1,Math.hypot(x,f)),k=1-Math.exp(-dt*($('weather').selectedIndex===1?4.6:15));
  v.x+=(sin(dir)*mag*speed-v.x)*k;v.z+=(cos(dir)*mag*speed-v.z)*k;
  if(mag)person.rotation.y=blend(person.rotation.y,dir,min(1,dt*15));
  if(carrier){
   const a=carrier,rx=p.x-a.x+a.dx,rz=p.z-a.z+a.dz;
   p.x=a.x+rx*cos(a.da)+rz*sin(a.da);p.z=a.z+rz*cos(a.da)-rx*sin(a.da);p.y=a.y;yaw+=a.da
  }
  // At assisted edges, wait for a jump or hook instead of walking into water.
  if(guided&&grounded&&!boost&&!rail&&hookable()){
   const ahead=W.surface(p.x+sin(dir)*.68,p.z+cos(dir)*.68,p.y);
   if(ahead.y<p.y-1.4||n.y>p.y+3&&dist(n)<7){v.x=v.z=0}
  }
  const old=p.clone();
  let floor,blocked=false;
  for(const axis of ['x','z']){
   p[axis]=clamp(p[axis]+dt*v[axis],axis==='x'?-315:-521,axis==='x'?315:521);
   floor=W.surface(p.x,p.z,p.y);
   if(floor.y>p.y+(grounded?1.24:.42)){
    p[axis]=old[axis];blocked=true;v[axis]=0
   }
  }
  floor=W.surface(p.x,p.z,p.y);
  if(blocked&&!grounded&&mag&&jumps&&v.y<1&&wall<=0&&jumps<=2){wall=.58;jumps=3;move()}
  if(wall&&blocked)v.y=max(0,v.y);else v.y-=dt*22;
  p.y+=v.y*dt;
  if(p.y<=floor.y||grounded&&p.y-floor.y<.44){
   if(floor.y-old.y>.46&&grounded){move();v.y=3.4}
   else v.y=0;
   p.y=floor.y;grounded=true;coyote=.13;jumps=wall=0;carrier=floor.car;
   if(!carrier&&floor.y>1&&route.length===1&&abs(p.x)>25)safe.copy(p)
  }else{grounded=false;carrier=null;coyote=max(0,coyote-dt)}
  if(p.y<.15)restore();
  phase+=dt*Math.hypot(v.x,v.z)*2.46
 }
 function fly(dt){
  const h=hook,n=h.n,end=vec(n),u=min(1,h.t+=dt/h.duration);
  if(assist&&dist(n)>1)yaw=blend(yaw,bearing(n),1-Math.exp(-dt*7));
  const climb=end.y-h.from.y;
  // Lift before crossing the facade, or clear the roof edge before descending.
  const travel=climb>4?u*u:climb< -4?1-(1-u)**2:u;
  p.lerpVectors(h.from,end,travel);
  p.y=h.from.y+climb*(climb>4?1-(1-u)**4:climb< -4?u**4:u)+sin(pi*u)*3;
  rope.visible=true;
  if(u===1){hook=null;rope.visible=false;grounded=true;carrier=W.cars.includes(n)?n:null;jumps=0}
 }
 function step(dt){
  elapsed+=dt;
  if(game.limit&&elapsed>=game.limit){elapsed=game.limit;finish(false);return}
  const trainIndex=route.indexOf(M.train);
  W.ride(dt,trainIndex<0?0:index<=trainIndex?1:index<=trainIndex+2?2:0);
  const oldX=p.x,oldZ=p.z,wasGrounded=grounded,fall=v.y,pulling=!!hook;
  if(hook)fly(dt);else walk(dt);
  const distance=Math.hypot(p.x-oldX,p.z-oldZ);
  if(distance<2)travelled+=distance;
  if(!wasGrounded&&grounded)landing=pulling?.84:clamp(-fall/10,.2,1);
  if(mode===2&&record.length<12000&&elapsed>=record.length*.1)record.push([p.x,p.y,p.z,person.rotation.y,phase,grounded?0:1].map(n=>+n.toFixed(3)));
  for(const {o,n,i} of W.items)if(o.visible&&dist(n)<2.65&&abs(n.y-p.y)<2.45){
   o.visible=false;count++;energy=100;note(988);message(mode===3?n.name:M.names[i]);
   if(mode===3&&count===6){finish(true);return}
  }
  const n=target();
  if(!hook&&n&&dist(n)<(n.car!=null?1.65:2.18)&&abs(p.y-n.y)<1.65&&(n.car==null||carrier===n)){
   index++;note(625);
   if(!target()){finish(true);return}
   if(assist){
    manual=0;
    // Carry speed through aligned checkpoints. Brake only into sharp turns.
    const alignment=cos(angle(bearing(target())-Math.atan2(v.x,v.z)));
    const carry=.2+.8*clamp(alignment,0,1);
    v.x*=carry;v.z*=carry
   }
  }
 }
 function follow(){
  const dir=V(sin(yaw),0,cos(yaw)),look=p.clone().add(V(0,1.27,0));
  const dynamic=gentle?0:surge;
  const reach=clamp(5.45/cam.aspect**.24,4.4,7.1)-.96*dynamic;
  const lift=hook?.65:0;
  if(!gentle){
   // Allow a little vertical travel in frame instead of welding the
   // camera to the runner's centre throughout takeoff and touchdown.
   look.y-=.16*drop+clamp(v.y*.027,-.18,.22)
  }
  const arch=abs(p.z+50.88)<2&&abs(p.x)<23;
  const tilt=arch?max(pitch,.94):pitch-.135*dynamic;
  const end=look.clone().addScaledVector(dir,-reach*cos(tilt));end.y+=reach*sin(tilt)+.64+lift;
  if(arch)end.z+=2.8;
  // Shorten the boom if a campus building would hide the runner.
  for(let i=2;i<=10;i++){
   const q=look.clone().lerp(end,i/10);
   if(W.supports.some(r=>q.y<r.y&&abs(q.x-r.x)<r.w&&abs(q.z-r.z)<r.d)){
    end.lerp(look,1-(i-1)/10);break
   }
  }
  cam.position.copy(end);cam.position.y=max(cam.position.y,1.1);
  cam.lookAt(look.addScaledVector(dir,1.32+dynamic*.55));
  if(!gentle)cam.rotateZ(-bank*.047);
  cam.updateMatrixWorld()
 }
 function hud(){
  const n=target(),t=game.limit?Math.ceil(game.limit-elapsed):elapsed;
  $('watch').textContent=mode===0?officeTime()+'  /  '+clock(t):clock(t);
  $('score').textContent='收集 '+count+' / '+W.items.length+'　'+(n?'检查点 '+(index-1)+' / '+(route.length-1):districtAt(p.x,p.z).name+'区');
  $('power').firstElementChild.style.width=energy+'%';
  $('goal').textContent=n?n.name+'　'+Math.ceil(dist(n))+' m':mode===3?'寻找散落在两岸的六件宝藏':'自由探索 · P 摄影';
  const can=hookable();
  if(mode===3){
   const nearest=W.items.filter(item=>item.o.visible).sort((a,b)=>dist(a.n)-dist(b.n))[0]?.n;
   if(nearest){
    const delta=angle(bearing(nearest)-yaw);
    $('goal').textContent='宝藏信号　'+(abs(delta)<.38?'↑':delta>0?'◀':'▶')+' '+Math.ceil(dist(nearest))+' m'+(nearest.y>p.y+3?' · 高处':'')
   }
  }
  $('tip').textContent=can?'E 抓钩　/　空格二段跳　/　Q 冲刺':n?.hint||'WASD 移动　/　拖动转向　/　Shift 加速　/　R 回到检查点';
  if(n){
   const dir=bearing(n);
   lights.forEach((o,i)=>{
    const d=2+i*1.8+(time.value*3)%1.8;
    o.visible=!!worldNight.value&&d<dist(n);
    if(o.visible){
     o.position.lerpVectors(p,vec(n),d/dist(n));o.position.y+=.14;o.rotation.y=dir
    }
   });
   W.gate.visible=true;W.gate.position.copy(vec(n));W.gate.rotation.y=yaw;
   W.gateMat.color.set(index===route.length-1?0xffc339:worldNight.value?0x219dff:0x50ffec);W.halo.color.copy(W.gateMat.color);
   const a=vec(n).add(V(0,5,0)).project(cam),delta=angle(bearing(n)-yaw);
   visible('tag',true);
   $('tag').textContent=(abs(delta)>1?(delta>0?'◀ ':'▶ '):'')+(can?'E · ':'')+Math.ceil(dist(n))+' m';
   $('tag').style.left=clamp(a.z>1?delta>0?0:100:50+50*a.x,9,91)+'%';
   $('tag').style.top=clamp(a.z>1?46:50-50*a.y,19,78)+'%'
  }
  for(const {o,n,i} of W.items){
   o.position.y=n.y+1.18+.17*sin(time.value*3+i);o.rotation.y=time.value*1.65+i
  }
  if(mode===2&&replay.length){
   const k=elapsed*10,i=Math.floor(k),a=replay[i],b=replay[i+1];ghost.visible=!!b;
   if(b){ghost.position.fromArray(a).lerp(V().fromArray(b),k-i);ghost.rotation.y=blend(a[3],b[3],k-i);
    const stride=sin(a[4]+(b[4]-a[4])*(k-i));
    for(const j of ghostRig){
     const s=j.sign*(a[5]?.68:.57*stride);
     j.leg.rotation.x=s;j.arm.rotation.x=-s;j.calf.rotation.x=(a[5]?.83:max(0,s))
    }
   }
  }
 }
 function cinema(dt){
  intro+=dt;
  if(intro>=15){skip();return}
  const t=intro,u=t%3/3;
  if(t>=beat){note([110,165,220,247,330,294,220,165][Math.floor(t*4)%8],.42,.06);beat+=t>12?.125:.375}
  W.ride(dt,0);person.visible=t>=9;
  const roof=V(-56,23.1,-13),view=(x,y,z,a,b,c)=>{cam.position.set(x,y,z);cam.lookAt(a,b,c)};
  if(t<3)view(-6+u*10,1.04+u,23-u*16,3,5,-25);
  else if(t<6){const {x,y,z}=train.position;view(x-10,y+5,z+16-u*6,x,y+2,z)}
  else if(t<9)view(20+u*54,42+u*93,73+u*18,0,1,0);
  else{
   p.copy(roof);person.rotation.y=1.1;
   if(t<12)view(-60+u*2,28-u,-16+u,-43,21,-8);
   else if(t<13.5)view(-54.98,24.6,-12.45,-56,24.44,-13);
   else{
    const j=(t-13.5)/1.5;
    p.lerp(vec(route[0]),j);p.y+=sin(pi*j)*6;person.rotation.y=blend(1.1,yaw,j);
    follow();cam.position.lerp(V(-60,26,-16),1-j);cam.lookAt(p.clone().add(V(0,1.27,0)).addScaledVector(V(sin(yaw),0,cos(yaw)),1.64*j))
   }
   W.pose(0,0,t>=13.5,dt,t>=13.5,t>=12&&t<13.5,false)
  }
  const shot=t<12?'':t<13.5?'<strong style="font:700 9vw monospace">08:57:00</strong><h3>距离上班还有 3 分钟！</h3>':'<h1 style="font-size:12vw">LAKE <b>RUSH</b></h1><h2>练秋湖疾驰</h2>';
  if($('film').dataset.shot!==shot){$('film').dataset.shot=shot;$('film').innerHTML=shot}
 }
 function fov(value){
  cam.fov=value;cam.updateProjectionMatrix();mirror.projectionMatrix.copy(cam.projectionMatrix)
 }
 function photo(){
  savedView={yaw,pitch};const a=cam.getWorldDirection(V());yaw=Math.atan2(a.x,a.z);pitch=-Math.asin(a.y);
  change('photo');fov(+$('fov').value)
 }
 function leavePhoto(){
  yaw=savedView.yaw;pitch=savedView.pitch;photoLens.value.y=0;fov(57);
  if(mode===5)menu();else{change('run');follow()}
 }
 function lens(dt){
  const [x,z]=axes(),d=dt*(held('ShiftLeft')?29:9);
  cam.rotation.set(-pitch,yaw+pi,0,'YXZ');
  cam.translateX(x*d);cam.translateZ(-z*d);cam.position.y=max(.4,cam.position.y+(held('KeyQ')-held('KeyE'))*d);
  photoLens.value.set(+$('focus').value,+$('depth').value);fov(+$('fov').value)
 }
 for(const b of document.querySelectorAll('[data-camera]')){
  const k=b.dataset.camera;
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(k)};
  b.onlostpointercapture=()=>keys.delete(k)
 }
 $('shoot').onclick=()=>screenShot=true;$('back').onclick=leavePhoto;
 $('start').onclick=()=>start(0);$('modes').onclick=()=>list(false);$('levels').onclick=()=>list(true);$('skip').onclick=skip;$('pause').onclick=pause;
 addEventListener('keydown',e=>{
  if(e.target.tagName==='SELECT'||e.target.tagName==='INPUT')return;
  if(e.repeat)return;
  const k=e.code;
  if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
  if(state==='intro'&&['Escape','Space','Enter'].includes(k))return skip();
  if(state==='menu'&&k==='Enter')return start(0);
  if(state==='photo'&&(k==='KeyP'||k==='Escape'))return leavePhoto();
  if(state==='pause'&&k==='Escape')return change('run');
  if(state==='list'&&k==='Escape')return menu();
  if(state==='run'&&k==='Escape')return pause();
  if(state==='run'&&k==='KeyP')return photo();
  keys.add(k);action(k)
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 addEventListener('blur',()=>{keys.clear();pause()});
 for(const id of ['light','weather'])$(id).addEventListener('change',()=>$(id).blur());
 document.addEventListener('click',e=>{if(e.target.closest('button'))e.target.closest('button').blur()});
 let drag;
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onpointermove=e=>{
  if(!drag||!['photo','run'].includes(state))return;
  yaw-=(e.clientX-drag[0])*.005;pitch=clamp(pitch+(e.clientY-drag[1])*.004,state==='photo'?-1.5:-.21,1.35);
  drag=[e.clientX,e.clientY];manual=3
 };
 canvas.onwheel=e=>{if(state==='photo')$('fov').value=cam.fov+Math.sign(e.deltaY)*3};
 for(const b of document.querySelectorAll('[data-k]')){
  const k=b.dataset.k;
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(k);action(k)};
  b.onlostpointercapture=()=>keys.delete(k)
 }
 const stick=$('stick');
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)};
 stick.onpointermove=e=>{
  if(!stick.hasPointerCapture(e.pointerId))return;
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-55,y=e.clientY-r.top-55,d=max(34,Math.hypot(x,y));
  joystick=[x/d,-y/d];$('knob').style.transform='translate('+34*x/d+'px,'+34*y/d+'px)'
 };
 stick.onlostpointercapture=()=>{joystick=[0,0];$('knob').style.transform=''};
 function resize(){
  const w=innerWidth,h=innerHeight;
  cam.aspect=w/h;fov(cam.fov);renderer.setPixelRatio(min(devicePixelRatio,1.4,Math.sqrt(1420000/(w*h))));
  renderer.setSize(w,h,false);tex.setSize(512,Math.ceil(512/cam.aspect));renderer.shadowMap.needsUpdate=true
 }
 let last;
 function frame(now){
  const real=last?max(0,(now-last)/1000):0,dt=min(.25,real);last=now;
  if(state==='run'&&real>dt)elapsed+=real-dt;
  if(!['pause','photo','end'].includes(state))time.value+=dt;
  if(state==='menu'||state==='list'){
   W.ride(dt,0);cam.position.set(-15+sin(time.value*.1)*3,7,37);cam.lookAt(2,5,-22)
  }else if(state==='intro')cinema(real);
  else if(state==='photo')lens(dt);
  else if(state==='run'){
   for(let left=dt;left>0&&state==='run';left-=1/90)step(min(left,1/90));
   if(state==='run'){
    if(assist&&target()&&!manual&&!hook&&!axes().some(Boolean))yaw=blend(yaw,bearing(target()),1-Math.exp(-dt*3.5));
    animate(dt);follow();hud()
   }
  }
  if((toastTime-=dt)<=0)visible('toast',false);
  W.draw(state==='photo'?$('exposure').value/100:1,screenShot);
  if(screenShot){
   screenShot=false;const a=document.createElement('a');a.download='Lake-Rush.png';a.href=canvas.toDataURL();a.click()
  }
  requestAnimationFrame(frame)
 }
 addEventListener('resize',resize);resize();env(1,0);menu();requestAnimationFrame(frame)
})();
