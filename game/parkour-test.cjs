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
