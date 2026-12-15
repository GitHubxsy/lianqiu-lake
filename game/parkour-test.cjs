// Run after python3 build.py, with Playwright and Chrome installed.
// Inject the harness into an in-memory copy only. Exercise the actual physics loop.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1080,height:640}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))});
  const html=fs.readFileSync(path.join(__dirname,'dist/index.html'),'utf8').replace("resize();env(1,0);menu();requestAnimationFrame(frame)",`resize();env(1,0);menu();
   window.test={
    draw(i,k=1){
     start(i,false);if(i===5)lens(.1);
     if(i!==5){if(k>1){index=k;place(route[k-1]);for(const {o,n} of W.items)if(dist(n)<3)o.visible=false}W.pose(0,0,false,.1,false,false,false);follow();hud()}
     W.draw(1,true)
    },
    movie(t){start(0,true);for(let j=0;j<t*10;j++)cinema(.1);W.draw(1,true)},
    run(i){
     start(i,false);keys.add('KeyW');if(i===12||i===13)keys.add('ShiftLeft');
     let old=index,stamp=0,rides=0;
     for(let j=0;j<350*90&&state==='run';j++){
      if(j%99===90&&!hook&&hookable()&&target()&&dist(target())<35)action('KeyE');
      step(1/90);
      if(carrier)rides++;
      if(old!==index){old=index;stamp=elapsed}
      if(elapsed-stamp>50)break
     }
     return [i,index,route.length,Math.round(elapsed),rides,state==='end'&&index===route.length?'pass':[p.toArray(),target()?.name,dist(target()||p)]]
    },
    motion(){
     const sample=(frames)=>{
      for(let i=0;i<frames;i++){
       const dt=1/90;time.value+=dt;step(dt);animate(dt);follow();
       if(!Number.isFinite(cam.position.length()+avatar.armature.pelvis.position.y))throw Error('non-finite pose')
      }
      return cam.fov
     };
     start(1,false);keys.add('KeyW');const run=sample(62);
     if(Math.abs(v.length()-4.65)>.01)throw Error('default speed');
     keys.add('ShiftLeft');const sprint=sample(48);
     action('KeyQ');const dash=sample(13);
     if(!(dash>sprint&&sprint>run))throw Error('camera response');
     sample(42);action('Space');sample(24);
     const up=avatar.armature.joints.map(j=>j.leg.rotation.x);sample(36);
     if(!avatar.armature.joints.some((j,i)=>Math.abs(j.leg.rotation.x-up[i])>.1))throw Error('frozen jump');
     sample(24);if(!grounded||drop<=0)throw Error('landing');
     keys.clear();sample(90);if(cam.fov>57.2)throw Error('camera reset');
     start(8,false);action('KeyE');sample(15);
     if(!rope.visible||avatar.armature.joints[0].arm.rotation.x> -1)throw Error('grapple reach');
     pause();if(rushFX.value.x||rushFX.value.y)throw Error('pause effects')
    },
    checks(){
     start(8,false);action('Space');step(.1);action('Space');if(jumps!==2)throw Error('double jump');
     action('KeyQ');if(!boost||energy>=100)throw Error('boost');
     p.set(0,-1,-16);step(.01);if(dist(route[0])>1)throw Error('reset');
     start(0,false);elapsed=179.999;step(.01);if(state!=='end'||elapsed!==180)throw Error('timeout');
     start(2,false);if(!replay.length)throw Error('ghost');
     start(3,false);for(const item of W.items){place(item.n);step(.01)}if(count!==6||state!=='end')throw Error('hunt');
     start(1,false);photo();lens(.1);leavePhoto();pause();if(state!=='pause')throw Error('photo');
     menu()
    }
   }`);
  await page.route('http://rush.local/',r=>r.fulfill({body:html,contentType:'text/html'}));await page.goto('http://rush.local/');
  if(process.argv.includes('--images')){
   for(const [name,i,k] of [['bridge',0,1],['water',8,3],['roof',9,3],['train',7,2],['night',10,2],['rain',11,1],['intro',-1,11]]){
    await page.evaluate(([i,k])=>i<0?test.movie(k):test.draw(i,k),[i,k]);await page.screenshot({path:'tmp/'+name+'.jpg',quality:92})
   }
  }
  const results=await page.evaluate(()=>[0,2,4,6,7,8,9,10,11,12,13].map(i=>test.run(i)));
  console.log(JSON.stringify(results));await page.evaluate(()=>{test.motion();test.checks()});
  assert.deepEqual(errors,[]);assert(results.every(r=>r[5]==='pass'));assert(results[0][4]>0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
