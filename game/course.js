// Lake circuit. Metres, seconds, Y up. The deck crosses the double arch at z=0.
const LakeLine=(()=>{
 const dt=1/120,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
 const points=[
 [-30,2.2,0],[-12,2.2,0],[12,2.2,0],[30,3,0],[40,5,-11],
 [40,7,-37],[40,14,-67],[40,12,-96],[40,6,-134],[40,6,-158],
 [35,9,-173],[17,14,-178],[-15,14,-178],[-35,11,-172],[-40,12,-157],
 [-40,20,-135],[-40,21,-125],[-40,21,-115],[-39,21,-104],
 [-31,20,-91],[-14,18,-83],[3,15,-89],[9,12,-104],[2,10,-120],
 [-15,8,-125],[-32,6,-119],[-40,5,-104],[-40,5,-89],[-40,5,-72],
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
 const shortcut=(s)=>s>exit-2.3&&s<exit+2.3;
 class Run{
  constructor(){
   this.lap=1;this.s=this.u=this.v=this.time=this.air=this.flip=this.target=0;
   this.speed=speed;this.events=[];this.p=pose(0);this.line=[{...this.p,t:0,d:0}];
   this.history=[];this.reason='';this.done=false;this.cut=false;this.jumpHeld=this.flipHeld=false
  }
  fail(reason){this.reason=reason;this.done=true}
  get rail(){return this.lap===2}
  get ghost(){return sample(this.line,Math.min(this.first,(this.time-this.first)*1.198+.34),'t')}
  get end(){return this.line.at(-1).d}
  step(k={}){
   if(this.done)return;
   const jump=k.jump&&!this.jumpHeld,flip=k.flip&&!this.flipHeld;
   this.jumpHeld=!!k.jump;this.flipHeld=!!k.flip;
   this.history.push({...k});
   this.time=this.history.length*dt;
   this.speed+=(speed*(1+.12*(k.gas||0))-this.speed)*dt*4;
   const goal=(k.side||0)*(this.rail?.66:2.1);
   this.v+=((goal-this.u)*105-this.v*17)*dt;
   this.u+=this.v*dt;
   const old=this.s;
   if(!this.rail){
    this.s=Math.min(length,this.s+this.speed*dt);
    if(jump&&!this.air)this.air=dt;
    const lift=this.air?Math.max(0,this.air*(10.5-15*this.air)):0;
    if(this.air){this.air+=dt;if(this.air>.7)this.air=0}
    this.p=pose(this.s,this.u,lift);
    for(const g of gaps)if(this.s>=g&&this.s<g+11&&lift<.08)return this.fail('断桥失足 · 在金色箭头尽头起跳');
    for(const b of barriers)if(old<b.s&&this.s>=b.s&&this.u*b.side<.92)return this.fail(b.side>0?'撞上挡板 · 向右避让':'撞上挡板 · 向左避让');
    this.line.push({...this.p,t:this.time,d:this.end+dist(this.p,this.line.at(-1))});
    if(this.s===length){
     this.first=this.time;this.lap=2;this.s=this.d=this.u=this.v=0;
     this.air=0;this.p=this.line[0];this.events.push('break')
    }
    return
   }
   if(flip&&!this.flight)this.target=1-this.target;
   this.flip+=clamp(this.target-this.flip,-dt*3.7,dt*3.7);
   if(jump&&!this.flight){
    if(this.flip>.9){
     const a=sample(this.line,this.d-1,'d'),b=sample(this.line,this.d+1,'d');
     const yaw=Math.atan2(b.x-a.x,b.z-a.z);
     this.flight={...this.p,age:0,vx:Math.sin(yaw)*this.speed,vz:Math.cos(yaw)*this.speed};
     this.target=0;this.events.push('drop')
    }else this.air=dt
   }
   if(this.flight){
    const f=this.flight,t=f.age+=dt;
    this.p={...f,x:f.x+f.vx*t-this.u,y:f.y-3*t-17*t*t,z:f.z+f.vz*t,roll:Math.PI*this.flip};
    // Search only after detaching. A crossing alone cannot switch strands.
    if(t>.55){
     let best=1.05,hit;
     for(let i=this.line.length-1;i>0;i--){
      const p=this.line[i];if(p.s<=this.s+12)break;
      if(!shortcut(p.s))continue;
      const q=this.line[i-1];
      const dot=(p.x-q.x)*f.vx+(p.z-q.z)*f.vz;
      if(dot<.94*Math.hypot(p.x-q.x,p.z-q.z)*this.speed)continue;
      const delta=dist(this.p,p);
      if(delta<best){best=delta;hit=p}
     }
     if(hit){
      this.d=hit.d;this.p=hit;this.s=hit.s;this.flight=null;
      this.cut=true;this.events.push('catch')
     }else if(this.p.y<3)this.fail('错过下层光轨 · 在青色标记处松板')
    }
    return
   }
   this.d=Math.min(this.end,this.d+this.speed*.948*dt);
   const rail=sample(this.line,this.d,'d');
   this.s=rail.s;
   const a=sample(this.line,this.d-.5,'d'),b=sample(this.line,this.d+.5,'d');
   const yaw=Math.atan2(b.x-a.x,b.z-a.z);
   const lift=this.air?Math.max(0,this.air*(9-14*this.air)):0;
   if(this.air){this.air+=dt;if(this.air>.65)this.air=0}
   const since=this.time-this.first;
   const settle=since<.45?1.45*Math.sin(Math.PI*since/.45):0;
   if(since>=.45&&this.events.at(-1)==='break')this.events.push('rail');
   const angle=rail.roll+this.flip*Math.PI,offset=this.u*Math.cos(angle)-(.22+lift)*Math.sin(angle);
   this.p={...rail,x:rail.x-offset*Math.cos(yaw),y:rail.y+settle+this.u*Math.sin(angle)+(.22+lift)*Math.cos(angle),z:rail.z+offset*Math.sin(yaw),roll:angle};
   for(const h of hazards)if(old<h.s&&this.s>=h.s){
    if(!h.side&&this.flip<.9)return this.fail('撞上风轮 · 按 F 翻到轨下');
    if(h.side&&this.u*h.side<.27&&this.flip<.85&&lift<1.1)return this.fail(h.side>0?'向右压轨避开红灯':'向左压轨避开红灯')
   }
   if(this.s>=length-.001){
    this.done=true;this.win=this.ghost.s<length-.01;
    if(!this.win)this.reason='残影先到 · 试试西岸落环捷径'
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
 return {Run,pose,sample,dt,speed,length,release,exit,barriers,hazards,gaps,replay,marks}
})();
if(typeof module!=='undefined')module.exports=LakeLine;
