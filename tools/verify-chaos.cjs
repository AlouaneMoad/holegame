const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'..'));
const lab='.impeccable/chaos-'+process.pid+'.html';
const hook=()=>{
  window.trial={
    seedSave(data){
      clearTimeout(progressSaveTimer);progressSaveTimer=0;
      if(data)localStorage.setItem(SAVE_KEY,JSON.stringify(data));
      else localStorage.removeItem(SAVE_KEY);
    },
    stats(){return {live:__HC.info,meta:save.chaos,city:save.haven,shots:film?.frames.length,highlight:highlight?.title,
      active:screening?.running,objects:renderer.info.memory.geometries,turn:showcase?.turn,zoom:showcase?.zoom,parts:chaos?.rig.joints.map(g=>g.visible),showcase:showcase?.kind||null}},
    fight(w){
      startChaos(w);
      clockHold=false;firstMoveDone=true;playFrozen=0;
      let turns=0,dt=1/40;
      function tick(x,z){
        const d=Math.hypot(x-hole.x,z-hole.z);
        input.x=(x-hole.x)/(d||1);input.y=(z-hole.z)/(d||1);
        if(chaos.threat&&pulseCooldown<=0)gravityPulse();
        updatePlaying(dt);updateFalling(dt);swirlTime+=dt;animateEncounter(dt);
        if(w===3||w===24){updateWell(dt);updateGameCamera(dt);sampleFilm(dt)}
        turns++;
      }
      function drive(x,z){
        let n=0;
        while(state==='playing'&&Math.hypot(hole.x-x,hole.z-z)>.56&&n++<310)tick(x,z);
      }
      if(pulseCooldown<=0)gravityPulse();
      let cycles=0;
      while(state==='playing'&&cycles++<16){
        if(!chaos.hp){drive(0,0);for(let i=0;i<45&&state==='playing';i++)tick(0,0);continue}
        let n=0;
        while(chaos.bites<5&&state==='playing'&&n++<800){
          const d=o=>Math.hypot(o.x-hole.x,o.z-hole.z);
          const best=objects.filter(o=>o.r<edibleLimit()).sort((a,b)=>d(a)-d(b))[0];
          if(!best)break;
          tick(best.x,best.z);
        }
        const b=closestBlock();if(!b)break;
        const {bx,bz}=b;
        drive(bx-4.3,bz-4.3);
        for(let i=0;i<6&&chaos.bites===5;i++){
          drive(bx+[4.3,4.3,-4.3,-4.3][i%4],bz+[-4.3,4.3,4.3,-4.3][i%4]);
        }
      }
      if(w===3||w===24)for(let j=0;j<42;j++){animateEncounter(dt);updateFalling(dt);updateWell(dt);sampleFilm(dt)}
      syncHUD();drawRadar();
      return {w,name:chaos.def.name,turns,win:!!chaos.fall,hp:chaos.hp,hits:chaos.hits,guards:chaos.guards,blocks:chaos.drops,
        left:+timeLeft.toFixed(2),objects:objects.length,r:+hole.r.toFixed(2),power:[...chaos.mutations],film:film.frames.length};
    },
    power(k){
      startChaos(3);
      const key=mutations[k],type=key.sample;
      let list=objects.filter(o=>k==='void'?o.kind==='building':o.type===type);
      for(let j=0;j<key.need;j++)swallow(list[j],objects.indexOf(list[j]));
      const p=chaos.power;
      const a={x:hole.x+3,z:hole.z,group:new THREE.Group()};
      pullMutation(a,.1);
      const effects={x:a.x,z:a.z,growth:chaosGrowth(),speed:chaosSpeed(),reach:edibleLimit()/hole.r};
      updateEncounter(6.2);
      return {p,after:chaos.power,effects};
    },
    hazards(){
      const checks=[];
      for(const w of [0,1,2,3,4]){
        startChaos(w);clockHold=false;
        const a=chaos;
        telegraph();const kind=a.threat.kind;
        elapsed+=2;const before=timeLeft;updateEncounter(.1);
        telegraph();gravityPulse();
        checks.push([kind,before-timeLeft,a.hits,a.guards,a.threat===null]);
      }
      return checks;
    },
    noFood(){
      startChaos(0);objects.length=0;updateEncounter(.01);return chaos.bites;
    },
    music(){
      startChaos(1);save.muted=false;save.music=true;riffs.clear();
      for(const type of ['car','tree_pine','bot','candy_small','crate','barn'])scoreBite({type,kind:type==='barn'?'building':'prop'});
      const keys=[...riffs.keys()];beatTime=actx.currentTime+.05;updateScore();
      const played=riffs.size===0;
      save.music=false;scoreBite({type:'car'});const muted=riffs.size===0;save.music=true;
      return {keys,played,muted};
    },
    timeout(){
      startChaos(10);firstMoveDone=true;playFrozen=0;clockHold=false;timeLeft=.001;step(.016);
    },
    multi(){
      startChaos(1);
      for(let i=0;i<5;i++)swallow(objects.at(-1),objects.length-1);
      const visit=(x,z)=>{hole.x=x;hole.z=z;traceLoop(chaos)};
      for(let i=0;i<60;i++)visit(i*.25-6,0);
      for(let i=0;i<60;i++)visit(9-i*.25,0);
      const empty=chaos.drops;
      const way=[[-9.2,0],[9.2,0],[9.2,9.2],[-9.2,9.2],[-9.2,0]];
      chaos.trail.length=0;
      for(let i=1;i<way.length;i++){
        const p=way[i-1],q=way[i];for(let j=0;j<=48;j++)visit(lerp(p[0],q[0],j/48),lerp(p[1],q[1],j/48));
      }
      return {empty,blocks:chaos.drops,hp:chaos.hp,charge:chaos.bites,trail:chaos.trail.length};
    },
    rush(){
      startRush();
      for(let i=0;i<150;i++){
        botDrive();updatePlaying(.025);updateFalling(.025);updateWell(.025);sampleFilm(.025);
      }
      markMoment(7000,'First district');advanceRound();timeLeft=.001;updatePlaying(.025);
    },
    fill(){
      for(const k of Object.keys(BUILDINGS))save.haven.places[k]=3;
      save.haven.people=99;openHaven();
    }
  };
};
fs.mkdirSync('.impeccable',{recursive:true});
const html=fs.readFileSync('index.html','utf8').replace('// TEST_HOOK',()=>`(${hook.toString()})();`);
fs.writeFileSync(lab,html);
const file=pathToFileURL(path.resolve(lab)).href;
(async()=>{
  const browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader']});
  const errors=[],powers=new Set(),runs=[];
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},offline:true,acceptDownloads:true});
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>{if(errors.length===0)console.error(e);errors.push(e.message)});
    page.on('console',e=>{if(e.type()==='error'){if(!errors.length)console.error(e.text());errors.push(e.text())}});
    await page.goto(file);
    const state=name=>page.waitForFunction(v=>__HC.info.state===v,name);
    // Old saves from a side mode should still have a direct path into the campaign.
    for(const mode of ['rush','rival']){
      await page.evaluate(mode=>trial.seedSave({
        unlocked:7,stars:{6:3},lastPlay:{mode},chaos:{wins:{0:1,1:1}},haven:{places:{barn:1}}
      }),mode);
      await page.reload();await state('home');
      assert.match(await page.locator('#playBtn span').textContent(),/Lv 7/);
      assert.match(await page.locator('#homeStatus strong').textContent(),/007/);
      await page.click('#playBtn');await state('playing');
      assert.equal(await page.evaluate(()=>__HC.info.currentLevel),7);
      await page.evaluate(()=>{__HC.startRush();__HC.goHome()});
      await page.click('#playBtn');await state('playing');
      assert.equal(await page.evaluate(()=>__HC.info.mode),'campaign');
      await page.evaluate(()=>{__HC.startRival();__HC.goHome()});
      await page.click('#playBtn');await state('playing');
      assert.equal(await page.evaluate(()=>__HC.info.mode),'campaign');
      await page.evaluate(()=>__HC.goHome());
      await page.click('#havenBtn');await state('haven');
      await page.click('#havenTrophy');
      assert.equal(await page.evaluate(()=>__HC.save.chaos.trophy),1);
    }
    await page.evaluate(()=>trial.seedSave(null));
    await page.reload();await state('home');
    // Main menu uses the original key art; the live boss belongs to Chaos Mode.
    assert.equal(await page.evaluate(()=>trial.stats().showcase),null);
    assert.equal(await page.locator('#scene').isHidden(),true);
    assert.equal(await page.locator('#art').evaluate(el=>getComputedStyle(el).filter),'none');
    await page.click('#chaosBtn');await state('chaosSetup');
    assert.equal(await page.evaluate(()=>trial.stats().showcase),'boss');
    assert.equal(await page.locator('#scene').isVisible(),true);
    await page.keyboard.press('Escape');await state('home');
    assert.equal(await page.evaluate(()=>trial.stats().showcase),null);
    assert.equal(await page.locator('#scene').isHidden(),true);
    await page.click('#chaosBtn');await state('chaosSetup');
    assert.equal(await page.locator('.bossSwitch strong').textContent(),'Overdrive');
    await page.keyboard.press('ArrowRight');assert.equal(await page.locator('.bossSwitch strong').textContent(),'Avalanche');
    await page.click('#bossPrev');await page.click('#fightBtn');await state('playing');
    await page.waitForTimeout(800);
    const info=await page.evaluate(()=>__HC.info);
    assert.equal(info.chaos.boss,'Overdrive');assert.equal(info.elapsed,0);
    await page.keyboard.down('w');await page.waitForTimeout(520);await page.keyboard.up('w');
    await page.keyboard.press('Space');await page.waitForTimeout(450);
    await page.keyboard.press('KeyP');await state('paused');
    const snap=await page.evaluate(()=>trial.stats());
    assert(snap.live.magnet>0||snap.live.pulseCooldown>0);
    await page.keyboard.press('KeyR');await state('playing');
    assert.equal(await page.evaluate(()=>__HC.info.chaos.hp),2);
    const musical=await page.evaluate(()=>trial.music());
    assert.deepEqual(musical.keys,['turbo','tornado','magnet','sugar','tick','void']);
    assert(musical.played&&musical.muted);
    assert.equal(await page.evaluate(()=>trial.noFood()),5);
    const multi=await page.evaluate(()=>trial.multi());console.log('Loop tests',multi);
    assert.equal(multi.empty,0);assert.equal(multi.blocks,2);assert.equal(multi.hp,0);assert.equal(multi.charge,0);
    for(const k of ['turbo','tornado','magnet','sugar','void']){
      const {p,after,effects:e}=await page.evaluate(k=>trial.power(k),k);
      assert.equal(p,k);assert.equal(after,'');
      assert(k==='turbo'?e.speed>1:k==='tornado'?e.z>9.2:k==='magnet'?e.x<3:k==='sugar'?e.growth===2:e.reach>1);
    }
    const attacks=await page.evaluate(()=>trial.hazards());
    console.log('Counters',attacks);
    assert.equal(new Set(attacks.map(a=>a[0])).size,5);
    for(const a of attacks)assert.deepEqual(a.slice(1),[3,1,1,true]);
    for(let w=0;w<25;w++){
      const run=await page.evaluate(w=>trial.fight(w),w);runs.push(run);
      for(const k of run.power)powers.add(k);
      if(!run.win||[3,10,24].includes(w))console.log('Boss',run);
      if(errors.length)throw Error(errors[0]);
    }
    assert.equal(runs.filter(r=>r.win).length,25);
    assert.equal(powers.size,5);
    assert.equal(await page.evaluate(()=>__HC.save.chaos.gold[3]),true);
    console.log('All 25 wins, min remaining',Math.min(...runs.map(r=>r.left)),'mutations seen',Array.from(powers));
    await state('won');
    const saved=await page.evaluate(()=>JSON.stringify(__HC.save));
    const resultButtons=()=>page.locator('#actions .choice').evaluateAll(els=>els.map(el=>el.id));
    const wonActions=await resultButtons();
    assert.deepEqual(wonActions,['nextBoss','watchReplay','bossSelect','visitHaven','chaosHome']);
    for(let loop=0;loop<3;loop++){
      await page.click('#watchReplay');await state('replay');
      await page.keyboard.press('ArrowLeft');
      assert.equal(await page.locator('#actions .active').getAttribute('id'),'exitFilm');
      await page.keyboard.press('Enter');await state('won');
      assert.deepEqual(await resultButtons(),wonActions);
      assert.equal(await page.locator('#actions .active').getAttribute('id'),'watchReplay');
    }
    await page.click('#watchReplay');await state('replay');
    await page.waitForFunction(()=>trial.stats().active===false);
    console.log('Highlight',await page.evaluate(()=>trial.stats().highlight));
    if(await page.locator('#saveFilm').count()){
      await page.click('#saveFilm');
      assert(await page.locator('#playFilm').isDisabled());
      assert.equal(await page.locator('#exitFilm span').textContent(),'Cancel');
      await page.keyboard.press('Escape');await state('won');
      assert.deepEqual(await resultButtons(),wonActions);
      await page.click('#watchReplay');await state('replay');
      const ready=page.waitForEvent('download',{timeout:35000});await page.click('#saveFilm');
      const dl=await ready;
      console.log('Video',dl.suggestedFilename(),fs.statSync(await dl.path()).size);
      assert(fs.statSync(await dl.path()).size>5000);
      assert(await page.locator('#saveFilm').isEnabled());
      assert.equal(await page.locator('#exitFilm span').textContent(),'Results');
      if(process.env.CHAOS_CLIP)await dl.saveAs(process.env.CHAOS_CLIP);
    }
    await page.keyboard.press('Escape');await state('won');
    assert.deepEqual(await resultButtons(),wonActions);
    assert.equal(await page.evaluate(()=>JSON.stringify(__HC.save)),saved);
    await page.click('#visitHaven');await state('haven');
    await page.click('#havenLayout');await page.click('#havenStyle');await page.click('#havenTrophy');
    await page.mouse.move(860,350);await page.mouse.down();await page.mouse.move(780,480,{steps:4});await page.mouse.up();
    await page.mouse.wheel(0,-120);await page.waitForTimeout(350);
    const town=await page.evaluate(()=>trial.stats());
    assert(town.turn!==0&&town.zoom<1);assert.equal(town.city.layout,1);assert.equal(town.city.theme,4);assert.equal(town.meta.trophy,0);
    await page.click('#havenLandmark');
    const landmark=await page.locator('#havenLandmark em').textContent();
    await page.reload();await state('home');
    assert.equal(await page.evaluate(()=>Object.keys(__HC.save.chaos.wins).length),25);
    assert.equal(await page.evaluate(()=>__HC.save.haven.layout),1);
    await page.click('#havenBtn');await state('haven');
    assert.equal(await page.locator('#havenLandmark em').textContent(),landmark);
    assert.equal(await page.evaluate(()=>__HC.save.chaos.trophy),0);
    assert.equal(await page.evaluate(()=>__HC.save.chaos.gold[3]),true);
    await page.evaluate(()=>trial.fill());await page.waitForTimeout(500);
    await page.keyboard.press('Escape');await state('home');
    assert.equal(await page.evaluate(()=>trial.stats().showcase),null);
    assert.equal(await page.locator('#scene').isHidden(),true);
    await page.evaluate(()=>trial.timeout());await state('lost');
    await page.click('#chaosRetry');await state('playing');
    await page.evaluate(()=>trial.rush());await state('report');
    await page.click('#watchReplay');await state('replay');
    assert.equal(await page.evaluate(()=>trial.stats().highlight),'First district');
    await page.waitForTimeout(500);await page.click('#exitFilm');await state('report');
    await page.click('#rushExit');await state('home');
    await page.evaluate(()=>{
      window.pad={connected:true,index:0,id:'Gamepad',mapping:'standard',
        buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0,0,0]};
      Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]});
      __HC.goHome(0);
    });
    const push=async button=>{
      for(const pressed of [true,false])await page.evaluate(async({button,pressed})=>{
        window.pad.buttons[button].pressed=pressed;
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      },{button,pressed});
    };
    await push(13);await push(0);await state('chaosSetup');
    await push(15);await push(0);await state('playing');
    assert.equal(await page.evaluate(()=>__HC.info.mode),'chaos');
    await push(9);await state('paused');await push(3);await state('playing');
    await page.evaluate(()=>__HC.openHaven());
    await push(5);assert((await page.evaluate(()=>trial.stats().zoom))<1);
    await push(1);await state('home');
    await page.setViewportSize({width:568,height:320});
    await page.evaluate(()=>__HC.goHome());
    await push(13);await push(13);await push(15);
    assert.equal(await page.locator('#mainMenu .active').getAttribute('id'),'rivalBtn');
    await push(13);await push(14);
    assert.equal(await page.locator('#mainMenu .active').getAttribute('id'),'rushBtn');
    await page.click('#howBtn');await state('guide');
    await page.keyboard.press('PageDown');
    assert(await page.evaluate(()=>document.getElementById('contents').scrollTop>0));
    await page.keyboard.press('PageUp');
    await page.evaluate(()=>{pad.axes[3]=1});
    await page.waitForFunction(()=>document.getElementById('contents').scrollTop>0);
    await page.evaluate(()=>{pad.axes[3]=0});
    await push(1);await state('home');
    const mobile=await browser.newPage({hasTouch:true,isMobile:true,offline:true,viewport:{width:390,height:844},reducedMotion:'reduce'});
    mobile.on('pageerror',e=>errors.push(e.message));
    await mobile.goto(file);await mobile.tap('#chaosBtn');await mobile.tap('#bossNext');
    await mobile.tap('#fightBtn');await mobile.waitForFunction(()=>__HC.info.state==='playing');
    assert.equal(await mobile.evaluate(()=>__HC.info.chaos.boss),'Avalanche');
    await mobile.tap('#pulseBtn');await mobile.waitForTimeout(480);
    assert((await mobile.evaluate(()=>__HC.info.pulseCooldown))>0);
    await mobile.tap('#pauseBtn');await mobile.tap('#pauseBossBtn');await mobile.tap('#toCity');
    await mobile.tap('#havenLayout');
    assert.equal(await mobile.evaluate(()=>__HC.save.haven.layout),1);
    await mobile.evaluate(()=>{window.MediaRecorder=undefined;trial.timeout()});
    await mobile.waitForFunction(()=>__HC.info.state==='lost');
    await mobile.tap('#watchReplay');
    assert.equal(await mobile.locator('#saveFilm').count(),0);
    await mobile.tap('#exitFilm');
    assert.equal(await mobile.locator('#watchReplay').count(),1);
    await mobile.tap('#chaosRetry');
    assert.equal(await mobile.evaluate(()=>__HC.info.state),'playing');
    await mobile.close();
    assert.deepEqual(errors,[]);
    console.log('Replay, export, city, trophy, save migration and district carry passed.');
  }finally{await browser.close();fs.rmSync(lab,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
