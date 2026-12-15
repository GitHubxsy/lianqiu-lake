const test=require('node:test'),assert=require('node:assert/strict');
const L=require('./course.js');
function simulate(input=L.replay,stop=r=>r.done){
 const r=new L.Run();
 while(!stop(r)&&!r.done&&r.time<60)r.step(input(r));
 return r
}
test('Recorded inputs reproduce the winning run through normal physics',()=>{
 const a=simulate(),b=simulate(r=>a.history[r.history.length]);
 assert.ok(a.win);assert.equal(a.time,b.time);
 assert.deepEqual(a.line,b.line);assert.deepEqual(a.p,b.p);
 assert.deepEqual(a.events,['break','rail','drop','catch']);
 assert.ok(L.length-a.ghost.s>0&&L.length-a.ghost.s<4)
});
test('First lap steering changes both the ghost and the rail',()=>{
 const stop=r=>r.rail&&r.time>r.first+1;
 const a=simulate(L.replay,stop);
 const b=simulate(r=>{
  const k=L.replay(r);if(!r.rail&&r.s>29&&r.s<37)k.side=-1;return k
 },stop);
 assert.ok(a.rail&&b.rail);
 assert.notEqual(a.end,b.end);
 assert.notDeepEqual(L.sample(a.line,35),L.sample(b.line,35));
 assert.notDeepEqual(L.sample(a.line,1.1,'t'),L.sample(b.line,1.1,'t'));
 assert.deepEqual(a.ghost,L.sample(a.line,(a.time-a.first)*1.198+.34,'t'))
});
test('Missing the first turn and the first gap both fail',()=>{
 assert.match(simulate(()=>({})).reason,/挡板/);
 assert.match(simulate(r=>({...L.replay(r),jump:false})).reason,/断桥/)
});
test('Inversion is necessary at the fans',()=>{
 assert.match(simulate(r=>({...L.replay(r),flip:false})).reason,/风轮/)
});
test('Rail crossings stay locked unless the rider releases',()=>{
 const a=simulate(r=>({...L.replay(r),jump:!r.rail&&L.replay(r).jump}));
 assert.ok(!a.cut&&!a.win);assert.equal(a.s,L.length);assert.match(a.reason,/先到/)
});
test('Mistimed releases miss the lower rail',()=>{
 for(const delay of [-6,-5,4,6]){
  const a=simulate(r=>L.replay(r,delay));
  assert.match(a.reason,/错过/);assert.ok(!a.cut)
 }
});
test('Practice rewind preserves the recorded strand',()=>{
 const a=simulate(L.replay,r=>r.time>=32);
 const b=new L.Run();for(const k of a.history)b.step(k);
 assert.deepEqual([b.p,b.flip,b.ghost],[a.p,a.flip,a.ghost]);
 while(!b.done)b.step(L.replay(b));assert.ok(b.win)
});
test('Gate launch aims from either edge at the actual first-lap line',()=>{
 for(const gas of [-1,0,1])for(const side of [-1,1]){
  const r=simulate(r=>({...L.replay(r),gas,...(r.s>L.length-25||r.rail?{side}:{})}),r=>r.events.includes('rail'));
  assert.deepEqual(r.events,['break','rail'],gas+' / '+side)
 }
});
test('Contact projects to a segment and rejects a backwards approach',()=>{
 const line=[{x:20,y:1,z:2,d:10,s:10},{x:21,y:1,z:2,d:11,s:11}];
 const f={origin:0,vx:28,vz:0},p={x:20.35,y:1.1,z:2};
 assert.ok(Math.abs(L.contact(line,p,f).s-10.35)<1e-8);
 assert.equal(L.contact(line,p,{...f,vx:-28}),null);
 assert.equal(L.contact(line,p,{...f,origin:9}),null)
});
test('A regular rail jump can land or miss according to steering',()=>{
 const jump=side=>simulate(r=>{
  if(!r.rail||r.s<130)return L.replay(r);
  return {jump:true,side}
 },r=>r.events.includes('land'));
 assert.ok(jump(0).events.includes('land'));
 assert.match(jump(1).reason,/脱轨/)
});
test('Practice selects the last sector in the player’s own recording',()=>{
 const r=simulate(L.replay,r=>r.time>=33);
 const tick=L.previousSector(r),b=new L.Run();
 for(const k of r.history.slice(0,tick))b.step(k);
 assert.ok(b.rail&&b.flip>.9);
 assert.ok(Math.abs(b.s-(L.release-32))<.5);
 assert.deepEqual(b.line,r.line);
 for(const k of r.history.slice(tick))b.step(k);
 assert.deepEqual(b.p,r.p)
});
function relaxed(input){
 const r=new L.Run(true);
 while(!r.done&&r.time<60)r.step(input(r));
 return r
}
test('Easy mode halves speed and allows a win with steering alone',()=>{
 const r=relaxed(r=>({side:L.replay(r).side}));
 assert.equal(r.rate,.5);
 assert.ok(r.win&&!r.cut);
 assert.equal(r.penalty,0);
 assert.equal(r.seconds,2*r.time)
});
test('Easy mode forgives missed obstacles and lets the player finish',()=>{
 const r=relaxed(()=>({}));
 assert.equal(r.s,L.length);
 assert.equal(r.penalty,L.barriers.length+L.hazards.filter(h=>h.side).length);
 assert.equal(r.seconds,2*r.time+r.penalty);
 assert.equal(r.win,false)
});
test('Assisted release can catch the lower rail early or late',()=>{
 for(const offset of [-12,0,12]){
  const r=relaxed(r=>({side:L.replay(r).side,jump:r.rail&&r.s>=L.release+offset}));
  assert.ok(r.cut&&r.win);
  assert.equal(r.penalty,0)
 }
});
