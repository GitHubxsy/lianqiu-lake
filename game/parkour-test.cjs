const Race=require('./course.js');
function input(r){
 const p=r.tiles[r.index],q=r.tiles[r.index+1],dx=Math.sin(p.dir),dz=Math.cos(p.dir);
 const dist=(x,z)=>(x-r.x)*dx+(z-r.z)*dz;
 const bar=r.bars.find(b=>Math.abs(b.x-r.x)<2.9&&dist(b.x,b.z)>0&&dist(b.x,b.z)<2.55&&p.kind==='road');
 const gap=dist(q.x,q.z)-(Math.abs(dx)*q.w+Math.abs(dz)*q.d)/2;
 const edge=dist(p.x,p.z)+(Math.abs(dx)*p.w+Math.abs(dz)*p.d)/2;
 return bar?bar.kind==='slide'?'slide':'jump':r.floor===p&&edge<1.1&&gap>edge+.5?'jump':''
}
const assert=require('node:assert/strict');
const test=require('node:test');
for(const fps of [30,60,120])for(const sprint of [false,true]){
 test('Full course at '+fps+' FPS, sprint='+sprint,()=>{
  const r=new Race(),passed=[];
  for(let f=0;f<130*fps&&!r.done;f++){
   const a=input(r),i=r.check;
   if(a==='jump')r.jump();
   if(a==='slide')r.crouch();
   for(let k=0;k<120/fps;k++)r.step(1/120,1,0,sprint);
   if(i!==r.check)passed.push(r.check)
  }
  assert.equal(r.done,true,'stopped at platform '+r.index);
  assert.deepEqual(passed,[1,2,3,4,5,6]);
  assert.equal(r.falls,0);
  assert.ok(r.elapsed<(sprint?90:120));
  const finish=r.elapsed;r.step(1/120,1,0,true);assert.equal(r.elapsed,finish);
  r.reset();
  assert.equal(r.index,0);assert.equal(r.elapsed,0);assert.equal(r.done,false)
 })
}
test('The first bench blocks walking and a standing jump clears it',()=>{
 const r=new Race();
 for(let n=0;n<360;n++)r.step(1/120,1,0,false);
 assert.ok(r.z>36&&r.z<37);
 r.jump();
 for(let n=0;n<120;n++)r.step(1/120,1,0,false);
 assert.ok(r.z<35)
});
test('A fall returns to the last checkpoint without resetting the timer',()=>{
 const r=new Race();
 for(let n=0;n<1200&&r.check===0;n++){
  const a=input(r);
  if(a==='jump')r.jump();
  if(a==='slide')r.crouch();
  r.step(1/120,1,0,true)
 }
 const t=r.elapsed;
 for(let n=0;n<300&&!r.falls;n++)r.step(1/120,0,-1,true);
 assert.equal(r.falls,1);assert.equal(r.check,1);
 assert.equal(r.index,r.gates[1].id);assert.ok(r.elapsed>t);
 r.recover();assert.equal(r.falls,2);assert.equal(r.floor,r.gates[1])
});
test('Jumping to a later checkpoint cannot bypass intermediate platforms',()=>{
 const r=new Race();
 Object.assign(r,{x:40,z:0,y:.1});
 for(let i=0;i<120;i++)r.step(1/120,0,0,false);
 assert.equal(r.check,0);assert.equal(r.index,0);assert.equal(r.falls,1)
});
