// Lake circuit. Metres, seconds, Y up. The deck crosses the double arch at z=0.
const LakeLine=(()=>{
 const dt=1/120,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
 const points=[
 [-30,2.2,0],[-12,2.2,0],[12,2.2,0],[30,3,0],[40,5,-11],
 [40,7,-37],[40,14,-67],[40,12,-96],[40,6,-134],[40,6,-158],
 [35,9,-173],[17,14,-178],[-15,14,-178],[-35,11,-172],[-40,12,-157],
 [-40,20,-135],[-40,21,-125],[-40,21,-115],[-39,21,-104],
 [-31,20,-91],[-14,18,-83],[3,15,-89],[9,12,-104],[2,10,-120],
 [-15,8,-125],[-32,6,-119],[-32,5,-104],[-40,5,-89],[-32,5,-72],
 [-40,6,-52],[-40,4,-25],[-40,2.5,-10]
 ];
 const route=[],marks=[];
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 const at=i=>points[(i+points.length)%points.length];
 let length=0;
 for(let i=0;i<points.length;i++){
  for(let n=0;n<100;n++){
   const t=n/100;
   const [x,y,z]=at(i).map((b,k)=>{
    const a=at(i-1)[k],c=at(i+1)[k],d=at(i+2)[k];
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
   });
   const p={x,y,z};
   if(route.length)length+=dist(route.at(-1),p);
   if(!n)marks.push(length);
   route.push({...p,s:length})
  }
 }
 length+=dist(route.at(-1),route[0]);route.push({...route[0],s:length});
 function sample(list,s,key='s'){
  let l=0,h=list.length-1;
  while(h-l>1){const m=(l+h)>>1;if(list[m][key]<=s)l=m;else h=m}
  const a=list[l],b=list[h],t=clamp((s-a[key])/(b[key]-a[key]||1),0,1);
  const p={};
  for(const k in a)p[k]=lerp(a[k],b[k],t);
  return p
 }
 const base=s=>sample(route,(s%length+length)%length);
 const bell=(s,a,b)=>s>a&&s<b?Math.sin(Math.PI*(s-a)/(b-a))**2:0;
 function pose(s,u=0,h=0){
  const p=base(s),a=base(s-.4),b=base(s+.4);
  const yaw=Math.atan2(b.x-a.x,b.z-a.z);
  const roll=1.52*bell(s,marks[6],marks[9])-.96*bell(s,marks[10],marks[13])+1.12*bell(s,marks[19],marks[25]);
  const side=u*Math.cos(roll)-h*Math.sin(roll);
  return {x:p.x-side*Math.cos(yaw),y:p.y+u*Math.sin(roll)+h*Math.cos(roll),z:p.z+side*Math.sin(yaw),roll,s}
 }
 const gaps=[marks[5]-9,marks[12]+7],release=marks[17],exit=marks[27];
 const speed=length/20.5;
 const barriers=[
  {s:22,side:1},{s:56,side:-1},{s:marks[8],side:1},{s:marks[14],side:-1},
  {s:marks[23],side:1},{s:length-42,side:-1}
 ];
 const hazards=[{s:46,side:-1},{s:marks[7],side:1},{s:marks[10],side:-1},
  {s:release-39,side:0},{s:release-17,side:0},{s:length-44,side:1}];
 // Find a forward-facing contact on the recorded polyline, independent of course landmarks.
 function contact(line,p,f){
  let radius=f.gate?1.45:1.1,hit=null;
  const horizontal=Math.hypot(f.vx,f.vz);
  for(let i=line.length-1;i>0;i--){
   const b=line[i];
   if(b.d<f.origin+6)break;
   if(Math.abs(p.x-b.x)>2.4||Math.abs(p.z-b.z)>2.4||Math.abs(p.y-b.y)>2.4)continue;
   const a=line[i-1],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
   if(!f.gate&&!f.guided&&f.vx*dx+f.vz*dz<horizontal*Math.hypot(dx,dz)*.96)continue;
   const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy+(p.z-a.z)*dz)/((b.d-a.d)**2||1),0,1);
   const gap=Math.hypot(a.x+t*dx-p.x,a.y+t*dy-p.y,a.z+t*dz-p.z);
   if(gap>=radius)continue;
   radius=gap;hit=sample(line,a.d+t*(b.d-a.d),'d')
  }
  return hit
 }
 // Seek by recorded crossings, so boost and braking do not shift practice starts.
 const sectors=[[0,34,72,135,175,265,348,433,552],[0,106,202,release-66,release-32,exit+8]];
 function previousSector(run){
  let start=0;
  for(const i of run.checkpoints)if(i<run.history.length-60)start=i;
  return start
 }
 class Run{
  constructor(easy=false){
   // Slow the entire simulation together, preserving the length of each jump.
   this.easy=easy;this.rate=easy ? .5 : 1;
   this.penalty=0;this.noticeUntil=0;this.notice='';
   this.lap=1;this.s=this.u=this.v=this.time=this.air=this.flip=this.target=0;
   this.speed=speed;this.events=[];this.p={...pose(0),lean:0};this.line=[{...this.p,t:0,d:0}];
   this.history=[];this.checkpoints=[];this.sector=0;this.pull=null;this.reason='';this.done=false;this.cut=false;this.jumpHeld=this.flipHeld=false
  }
  get seconds(){return this.time/this.rate+this.penalty}
  assist(message,cost=0){
   this.penalty+=cost;this.notice=message+(cost?'　+'+cost+' 秒':'');
   this.noticeUntil=this.time+.62
  }
  fail(reason){this.reason=reason;this.done=true}
  get rail(){return this.lap===2}
  get ghost(){
   const elapsed=this.time-this.first+this.penalty*this.rate;
   return sample(this.line,Math.min(this.first,elapsed*(this.easy ? .86 : 1.198)+.34),'t')
  }
  get end(){return this.line.at(-1).d}
  launch(gate=false){
   const drop=!gate&&this.flip>.9;
   const pace=this.speed*(gate ? .948 : 1);
   // Launch from the actual finish position, even when the two ends of lap one differ.
   const a=gate?this.p:sample(this.line,this.d,'d');
   const b=sample(this.line,this.d+(gate?pace*.43:1),'d');
   const yaw=Math.atan2(b.x-a.x,b.z-a.z);
   this.flight={age:0,gate,drop,origin:this.d,vx:Math.sin(yaw)*pace,vz:Math.cos(yaw)*pace,
    vy:gate?8.7:drop?-3:10,roll:this.p.roll};
   if(this.easy&&drop&&Math.abs(this.s-release)<13){
    // Aim for the player's own lower strand, even on an early or late release.
    const goal=sample(this.line,exit);
    const duration=(Math.sqrt(9+68*(this.p.y-goal.y))-3)/34;
    this.flight.vx=(goal.x-this.p.x)/duration;
    this.flight.vz=(goal.z-this.p.z)/duration;
    this.flight.guided=true
   }
   this.target=0;this.pull=null;
   this.events.push(gate?'break':drop?'drop':'jump')
  }
  fly(side){
   const f=this.flight;
   f.age+=dt;
   if(f.guided)side=0;
   const yaw=Math.atan2(f.vx,f.vz);
   f.vx-=Math.cos(yaw)*side*(f.gate?2:13)*dt;
   f.vz+=Math.sin(yaw)*side*(f.gate?2:13)*dt;
   f.vy-=34*dt;
   const p=this.p;
   this.p={x:p.x+f.vx*dt,y:p.y+f.vy*dt,z:p.z+f.vz*dt,roll:f.roll*(1-clamp(f.age/.77,0,1)),s:this.s};
   if(f.vy<0&&f.age>.32){
    let hit=contact(this.line,this.p,f);
    if(this.easy&&!hit&&(f.age>(f.drop?1:.66)||this.p.y<.65)){
     hit=sample(this.line,f.guided?exit:Math.min(length-.5,this.s+16));
     this.assist('已帮你接回光轨',1)
    }
    if(hit){
     this.pull={x:this.p.x-hit.x,y:this.p.y-hit.y-.4,z:this.p.z-hit.z,t:this.time};
     this.d=hit.d;this.s=hit.s;this.flight=null;this.flip=this.target=this.u=this.v=0;
     const cut=hit.d>f.origin+75;
     this.cut||=cut;this.events.push(f.gate?'rail':cut?'catch':'land');
     return
    }
   }
   if(f.age>1.55||this.p.y<.3)this.fail(f.drop?'错过下层光轨 · 穿过青环时松板':'脱轨 · 对准光轨，落地前松开方向键')
  }
  step(k={}){
   if(this.done)return;
   const jump=k.jump&&!this.jumpHeld,flip=k.flip&&!this.flipHeld;
   this.jumpHeld=!!k.jump;this.flipHeld=!!k.flip;
   const mark=sectors[this.lap-1][this.sector];
   if(this.s>=mark&&!this.flight){
    this.checkpoints.push(this.history.length);this.sector++
   }
   this.history.push({...k});
   this.time=this.history.length*dt;
   this.speed+=(speed*(1+.12*(k.gas||0))-this.speed)*dt*4;
   const goal=(k.side||0)*(this.rail ? .66 : 2.1);
   const response=this.easy?1.55:1;
   this.v+=((goal-this.u)*105*response-this.v*17)*dt*response;
   this.u+=this.v*dt;
   const old=this.s;
   if(!this.rail){
    this.s=Math.min(length,this.s+this.speed*dt);
    if(jump&&!this.air)this.air=dt;
    let lift=this.air?Math.max(0,this.air*(10.5-15*this.air)):0;
    if(this.air){this.air+=dt;if(this.air>.7)this.air=0}
    if(this.easy)for(const edge of gaps){
     const phase=(this.s-edge+5)/21;
     if(phase>=0&&phase<1){
      if(old<edge-5&&!this.air)this.assist('辅助起跳');
      lift=Math.max(lift,1.65*Math.sin(Math.PI*phase))
     }
    }
    this.p={...pose(this.s,this.u,lift),lean:clamp(this.v*.03+this.u*.092,-.43,.43)};
    for(const g of gaps)if(this.s>=g&&this.s<g+11&&lift<.08)return this.fail('断桥失足 · 在金色箭头尽头起跳');
    for(const b of barriers)if(old<b.s&&this.s>=b.s&&this.u*b.side<(this.easy ? .55 : .92)){
     if(this.easy)this.assist('擦碰挡板',1);
     else return this.fail(b.side>0?'撞上挡板 · 向右避让':'撞上挡板 · 向左避让');
    }
    this.line.push({...this.p,t:this.time,d:this.end+dist(this.p,this.line.at(-1))});
    if(this.s===length){
     this.first=this.time;this.lap=2;this.s=this.d=this.u=this.v=0;
     this.air=this.sector=0;this.launch(true)
    }
    return
   }
   if(this.flight)return this.fly(k.side||0);
   if(flip)this.target=1-this.target;
   if(this.easy&&this.s>release-51&&this.s<release-16&&this.target===0){
    this.target=1;this.assist('辅助翻轨')
   }
   if(this.easy&&this.s>release+12&&this.s<release+13)this.target=0;
   this.flip+=clamp(this.target-this.flip,-dt*3.7,dt*3.7);
   if(jump){this.launch();return this.fly(k.side||0)}
   this.d=Math.min(this.end,this.d+this.speed*.948*dt);
   const rail=sample(this.line,this.d,'d');
   this.s=rail.s;
   const a=sample(this.line,this.d-.5,'d'),b=sample(this.line,this.d+.5,'d');
   const yaw=Math.atan2(b.x-a.x,b.z-a.z);
   const angle=rail.roll+this.flip*Math.PI-this.u*1.16;
   const offset=-.4*Math.sin(angle);
   this.p={...rail,x:rail.x-offset*Math.cos(yaw),y:rail.y+.4*Math.cos(angle),z:rail.z+offset*Math.sin(yaw),roll:angle};
   if(this.pull){
    const k=Math.exp(-26*(this.time-this.pull.t));
    for(const axis of ['x','y','z'])this.p[axis]+=this.pull[axis]*k;
    if(k<.005)this.pull=null
   }
   for(const h of hazards)if(old<h.s&&this.s>=h.s){
    if(this.easy){
     if(h.side&&this.u*h.side<.14&&this.flip<.85)this.assist('擦碰红灯',1);
     continue
    }
    if(!h.side&&this.flip<.9)return this.fail('撞上风轮 · 按 F 翻到轨下');
    if(h.side&&this.u*h.side<.27&&this.flip<.85)return this.fail(h.side>0?'向右压轨避开红灯':'向左压轨避开红灯')
   }
   if(this.s>=length-.001){
    this.done=true;this.win=this.ghost.s<length-.01;
    if(!this.win)this.reason=this.easy?'已完赛 · 少碰挡板就有机会超越残影':'残影先到 · 试试西岸落环捷径'
   }
  }
 }
 function replay(r,delay=0){
  const s=r.s;
  if(!r.rail){
   const b=barriers.find(b=>s>b.s-17&&s<b.s+1);
   return {side:b?.side||0,jump:gaps.some(g=>s>=g-4&&s<g-2)}
  }
  const h=hazards.find(h=>h.side&&s>h.s-16&&s<h.s+1);
  return {side:h?.side||0,flip:s>=release-56&&s<release-50,jump:s>=release+delay&&s<release+delay+1}
 }
 return {Run,contact,previousSector,pose,sample,dt,speed,length,release,exit,barriers,hazards,gaps,replay,marks}
})();
if(typeof module!=='undefined')module.exports=LakeLine;
