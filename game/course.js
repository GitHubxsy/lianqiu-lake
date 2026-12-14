// Coordinates are in campus metres. y is relative to the road surface.
function lakeCourse(){
 const tiles=[],gates=[],bars=[];
 function pad(x,z,y,w,d,kind='deck',sway=0){
  const p={x,z,y,w,d,kind,sway,home:x,id:tiles.length};
  tiles.push(p);
  return p
 }
 function gate(p,name){
  p.check=gates.length;p.name=name;gates.push(p);
 }
 function turn(x,z,y=0,name){
  const p=pad(x,z,y,6,6,'turn');
  if(name)gate(p,name);
  return p
 }
 function road(x,z,w,d){return pad(x,z,0,w,d,'road')}
 function bar(x,z,across,kind){
  bars.push({x,z,across,kind,w:across?5.6:.65,d:across?.65:5.6})
 }
 // Link two 6 m landings with raised islands and measured take-off gaps.
 function islands(x,z,levels,gap=1.65,water=false){
  const a=tiles.at(-1),n=levels.length,dx=x-a.x,dz=z-a.z;
  const len=(Math.hypot(dx,dz)-6-(n+1)*gap)/n;
  for(let i=0;i<n;i++){
   const t=3+gap+len/2+i*(len+gap),side=water?0:Math.sin(i*1.6)*.62;
   const w=water?3.8:4.35;
   pad(a.x+(dx?Math.sign(dx)*t:side),a.z+(dz?Math.sign(dz)*t:side),levels[i],
       dx?len:w,dz?len:w,water?'float':'deck',water&&dz&&i%2===1?1.18:0)
  }
 }
 turn(-40,46,0,'湖西起点');
 road(-40,23,5.6,40);
 bar(-40,36,true,'bench');bar(-40,24,true,'planter');bar(-40,12,true,'slide');
 turn(-40,0,0,'双拱桥');
 islands(40,0,[.45,1.1,1.9,2.6,3.2,3.2,2.5,1.8,1.2,.5]);
 turn(40,0,0,'湖东大道');
 road(40,-29,5.6,52);
 bar(40,-22,true,'wall');bar(40,-34,true,'slide');bar(40,-46,true,'planter');
 turn(40,-58,0,'月桥折返');
 islands(-40,-58,[.6,1.3,2,1.45,.8,1.4,2.1,1.55,.8],2.05);
 turn(-40,-58,0,'西岸栈道');
 road(-40,-35.5,5.6,39);
 bar(-40,-47,true,'slide');bar(-40,-35,true,'bench');bar(-40,-24,true,'wall');
 turn(-40,-13);
 islands(-6,-13,[.8,1.65,1.2,.6],1.5);
 turn(-6,-13,.35,'浮岛入口');
 islands(-6,-46,[.1,.48,.15,.35],1.8,true);
 turn(-6,-46,.4);
 pad(0,-46,.73,3,4,'float');
 turn(6,-46,.4);
 islands(6,-13,[.6,.15,.46,.65],1.8,true);
 turn(6,-13,1,'屋顶冲刺');
 islands(50,-13,[1.8,2.6,3.4,4.15,4.9,5.55],1.55);
 turn(50,-13,5.75);
 pad(50,-6.5,5.95,4.4,3.8);
 turn(50,0,6);
 pad(62,0,5.72,15,6,'roof');
 gate(tiles.at(-1),'湖畔咖啡');
 for(let i=0;i<tiles.length;i++){
  const p=tiles[i],q=tiles[i+1]||p,r=tiles[i-1]||p;
  p.dir=Math.round(Math.atan2(q.x-p.x,q.z-p.z)/(Math.PI/2))*Math.PI/2;
  p.incoming=Math.atan2(p.x-r.x,p.z-r.z);
 }
 return {tiles,gates,bars}
}

class LakeRace {
 constructor(){
  Object.assign(this,lakeCourse());
  this.reset()
 }
 reset(){
  for(const p of this.tiles)p.x=p.home;
  this.elapsed=this.falls=this.check=0;this.done=false;
  this.spawn()
 }
 spawn(){
  const p=this.gates[this.check];
  this.x=p.x;this.z=p.z;this.y=p.y;this.index=p.id;this.floor=p;
  this.vx=this.vy=this.vz=this.buffer=this.slide=this.turnTime=this.recovery=0;
  this.yaw=this.heading=p.dir;this.coyote=.1;this.manual=0
 }
 recover(){
  this.spawn();this.falls++;this.recovery=.65
 }
 jump(){this.buffer=.15}
 crouch(){if(this.floor&&!this.slide)this.slide=.82}
 contains(p,x,z,r=0){
  return Math.abs(x-p.x)<=p.w/2+r&&Math.abs(z-p.z)<=p.d/2+r
 }
 step(dt,forward,side,sprint){
  if(this.done)return;
  this.elapsed+=dt;
  for(const p of this.tiles)if(p.sway){
   const x=p.home+p.sway*Math.sin(this.elapsed*1.65+p.id);
   if(this.floor===p)this.x+=x-p.x;
   p.x=x
  }
  if(this.recovery>0){this.recovery-=dt;return}
  const p=this.tiles[this.index],q=this.tiles[this.index+1];
  this.manual-=dt;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  if(this.turnTime>0){
   this.turnTime-=dt;
   this.x+=(p.x-this.x)*(1-Math.exp(-dt*7));
   this.z+=(p.z-this.z)*(1-Math.exp(-dt*7));
   this.yaw+=wrap(p.dir-this.yaw)*(1-Math.exp(-dt*11));
   this.heading=this.yaw;
   if(this.turnTime<=0)this.yaw=p.dir;
   return
  }
  if(this.manual<=0&&forward>0&&q){
   this.yaw+=wrap(p.dir-this.yaw)*(1-Math.exp(-dt*3))
  }
  this.coyote=this.floor ? .11 : this.coyote-dt;
  this.slide=Math.max(0,this.slide-dt);
  if(this.buffer>0&&this.coyote>0){
   this.vy=7.35;this.floor=null;this.coyote=this.slide=this.buffer=0
  }
  this.buffer-=dt;
  const speed=(this.slide?7.4:sprint?6.6:4.5)/Math.max(1,Math.hypot(forward,side));
  const smooth=1-Math.exp(-dt*(this.floor?17:7));
  const sx=Math.sin(this.yaw),sz=Math.cos(this.yaw);
  this.vx+=((forward*sx-side*sz)*speed-this.vx)*smooth;
  this.vz+=((forward*sz+side*sx)*speed-this.vz)*smooth;
  if(forward||side)this.heading+=wrap(Math.atan2(this.vx,this.vz)-this.heading)*(1-Math.exp(-dt*16));
  const oldY=this.y;
  this.vy-=18*dt;
  this.y+=this.vy*dt;
  let x=this.x+this.vx*dt,z=this.z+this.vz*dt;
  this.floor=null;
  for(const b of this.bars){
   if(!this.contains(b,x,z,.21))continue;
   if(b.kind==='slide'){
    if(this.slide){this.slide=Math.max(.08,this.slide);continue}
   }else{
    const high=b.kind==='bench'?.55:b.kind==='wall'?1.18:.88;
    if(this.y>=high)continue;
    if(oldY>=high-.001&&this.vy<=0){
     this.y=high;this.vy=0;this.floor=p;continue
    }
   }
   x=this.x;z=this.z;
   this.vx=this.vz=0
  }
  // Only adjacent landings count, including the high crossing above the east road.
  for(const tile of this.tiles.slice(Math.max(0,this.index-1),this.index+2)){
   if(!this.contains(tile,x,z,.12))continue;
   if(this.vy<=0&&oldY>=tile.y-.035&&this.y<=tile.y){
    this.y=tile.y;this.vy=0;this.floor=tile
   }else if(this.y<tile.y-.035&&oldY<tile.y-.035&&tile===q&&this.y>tile.y-.35){
    x=this.x;z=this.z
   }
  }
  this.x=x;this.z=z;
  if(this.floor===q){
   // A corner is a line across the whole pad, even after a sideways ferry ride.
   const remaining=(q.x-x)*Math.sin(p.dir)+(q.z-z)*Math.cos(p.dir);
   if(q.kind==='turn'?remaining<1.15:q.kind!=='roof'||remaining<=0){
    this.index=q.id;
    if(q.check===this.check+1){
     if(q===this.gates.at(-1)){this.done=true;return}
     this.check++
    }
    if(q.kind==='turn'&&Math.abs(wrap(q.dir-q.incoming))>.9){
     this.turnTime=.36;this.manual=this.vx=this.vz=0
    }
   }
  }
  if(this.y<Math.max(-1.2,p.y-1.65))this.recover()
 }
}
if(typeof module!=='undefined')module.exports=LakeRace;
