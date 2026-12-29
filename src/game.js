const RUSH_QUOTA=60, BONUS_LIMIT=30;
const RUSH_THEMES=[3,1,2,9,4,7,0,8,5,6,10,11,12,16,13,14,19,18,15,20,21,22,23,24,17];
const CHAIN_XP={11:20,16:35,21:50};
let bonusEarned=0,runXp=0,rivalHudNext=0;
let resultTimer,lastT=0,perfT=0,perfN=0,miniT=0,frameStats={},perfDelay=0;
let queuedConfirm=false,playFrozen=0,scoreShown=0,goalMilestone=0,lastCountdownSec=99,pulseHintShown=false,firstMoveDone=false;
let lastHudScore=-1,chainTierPrev='';
let dailyRun=false,dailyBaseSeed=0;
const _projV=new THREE.Vector3();
function dateKey(d=new Date()){return d.getUTCFullYear()*10000+(d.getUTCMonth()+1)*100+d.getUTCDate();}
function dailySeed(){return dateKey(new Date());}
function dailyCfg(r=1){
  const seed=dailyBaseSeed||dailySeed();
  return {num:0,name:'Daily Challenge',theme:(seed+r-1)%THEMES.length,N:4,seed:seed*17+3319*r,time:60,goal:Infinity,sizeMul:1,daily:true};
}
function nextRush(){
  if(dailyRun)return dailyCfg(round);
  return {num:0,name:'Score Rush',theme:RUSH_THEMES[(round-1)%RUSH_THEMES.length],N:4,seed:26873+3319*round,time:60,goal:Infinity,sizeMul:1};
}
function startLevel(n){
  dailyRun=false;
  currentLevel=clamp(n|0,1,LEVEL_COUNT);mode='campaign';launch(LEVELS[currentLevel-1]);
}
function startRush(){dailyRun=false;bonusEarned=0;round=1;mode='rush';launch(nextRush())}
function startDaily(){
  bonusEarned=0;round=1;mode='rush';dailyRun=true;dailyBaseSeed=dailySeed();
  // keep the day's seed stable while practicing: same city every run today
  launch(dailyCfg(1));
}
function restart(){
  clearTimeout(resultTimer);
  if(mode==='chaos')startChaos();
  else if(mode==='rival')startRival();
  else if(mode==='rush'){if(dailyRun)startDaily();else startRush();}
  else startLevel(currentLevel);
}
function launch(cfg){
  discardFilm();
  riffs.clear();
  clearTimeout(resultTimer);clearTimeout(callTimer);clearTimeout(tipTimer);
  $('callout').textContent='';$('tip').textContent='';$('floaters').replaceChildren();
  const sp=$('speech');if(sp)sp.replaceChildren();
  unlockAudio();maxChain=0;bonusEarned=0;runXp=0;rivalResolved=false;rivalHudNext=0;sceneMode='game';
  queuedConfirm=false;scoreShown=0;goalMilestone=0;lastCountdownSec=99;pulseHintShown=false;firstMoveDone=false;
  lastHudScore=-1;chainTierPrev='';hitStop=0;camKick=0;clockHold=false;
  updateXPUI();
  if(mode==='campaign')save.lastPlay={mode:'campaign',level:currentLevel};
  persistSoon();
  setScreen('playing');transition();
  if(viewMode==='3d')requestMouseLock();
  buildScene(cfg);
  startFilm();
  syncHUD();drawRadar();sfx.go();
  playFrozen=save.reduced?.04:.46;
  lastT=0;miniT=perfN=perfT=0;perfDelay=1;
  if(mode==='chaos'){
    hint('Eat 5 objects. Circle a block to strip the boss’s armor.',4900);
  }else if(mode==='campaign'){
    const par=cfg.par||Math.max(1,cfg.time*.62);
    if(currentLevel===1)hint(device==='pad'?'Move with the left stick. Swallow the glowing objects to grow. Reach '+cfg.goal.toFixed(2)+' m before 0:00.':device==='touch'?'Drag to move. Swallow the glowing objects to grow. Reach '+cfg.goal.toFixed(2)+' m before 0:00.':'Move with WASD or arrows. Swallow the glowing objects to grow. Reach '+cfg.goal.toFixed(2)+' m before 0:00.',6400);
    else if(currentLevel===2)hint('Chain bites within 2.1 seconds for up to double points. 3★ pace: beat '+fmtTime(par)+'.',6000);
    else if(currentLevel===3)hint('3★ pace: beat '+fmtTime(par)+'. Finish within 33% more time for 2★.',5200);
    else if(currentLevel===LEVEL_COUNT)hint('Final level. Reach '+cfg.goal.toFixed(2)+' m before 0:00. 3★ pace: beat '+fmtTime(par)+'.',5600);
    else hint('3★ pace · beat '+fmtTime(par),3400);
  }else if(mode==='rush'){
    hint(curCfg.daily?'Daily Challenge · same city all day. Cabs +2s, every 8th bite +1s.':'Catch yellow cabs for +2s. Chain 8 bites for +1s.',4200);
  }
  else if(mode==='rival'){
    const f=rivalCfg.format;
    hint(f==='race'?`First to ${cfg.goal.toFixed(2)} m wins. Use your pulse to break away.`:f==='feast'?'Swallow more objects than every rival before time runs out.':'Out-score every rival. Cabs and chains are worth the most.',5600);
    callout(`${rivalCfg.count+1} WELLS  ·  ${cfg.N}×${cfg.N} CITY  ·  ${RIVAL_FORMATS[f].short}`,2200);
  }
}
function advanceRound(){
  timeLeft+=2;
  const carry={score,totalEaten,buildingsEaten,timeLeft,elapsed,streak,lastEatAt};
  round++;archiveDistrict();buildScene(nextRush());startFilm(true);
  ({score,totalEaten,buildingsEaten,timeLeft,elapsed,streak,lastEatAt}=carry);
  transition();
  callout((curCfg.daily?'Daily district ':'District ')+round+'  /  '+curTheme.name+'  +2s',1850);
  sfx.unlock();sfx.chainMilestone(2);vibrate(30);
  shockwave(hole.x,hole.z,'#ffd45a',hole.r*2.6,1.1);
  camKick=Math.min(.09,camKick+.06);
  if(round>1&&(round-1)%5===0){addXP(60,{silent:true});spawnFloater(hole.x,1.6,hole.z,'+60 XP <small>DISTRICT '+round+'</small>','xp-fly');}
  save.rushDepth=Math.max(save.rushDepth||0,round);
  playFrozen=save.reduced?.04:.4;
  lastT=0;
}
function xpCardHTML(parts){
  const p=profileFromXp(save.xp||0),rank=rankForLevel(p.level);
  const next=nextSkinUnlock(p,totalStars(),masteredWorlds());
  const items=parts&&parts.length?`<div class="xpParts">${parts.map(([l,a])=>`<span>${l} <b>+${number(a)}</b></span>`).join('')}</div>`:'';
  return `<div class="xpCard">
    <div class="xpCardTop"><span>+${number(runXp)} XP this run</span><b>Lv ${p.level} · ${rank.name}</b></div>
    ${items}
    <div class="xpBar"><i style="width:${(p.pct*100).toFixed(1)}%"></i></div>
    <small>${number(p.xp)} / ${number(p.need)} XP to level ${p.level+1}${next?' · '+next.text:''}</small>
  </div>`;
}
function finishBeat(){
  callout('CLEAR!',1100);
  if(typeof burst==='function')burst({kind:'building',r:1.4});
  shockwave(hole.x,hole.z,'#ffd45a',hole.r*3.1,1.2);
  camKick=Math.min(.16,camKick+.10);
  shake=Math.min(.6,shake+.18);
  sfx.win();vibrate(40);
}
function onLevelWon(){
  if(state!=='playing'||mode!=='campaign')return;
  const n=currentLevel,cfg=curCfg;
  const par=cfg.par||Math.max(1,cfg.time*.62);
  const stars=elapsed<=par+.02?3:elapsed<=par*1.33+.02?2:1;
  const prevStars=save.stars[n]||0;
  const first=prevStars===0;
  const prevBest=save.best[n]||0;
  const prevLeft=save.bestLeft[n]||0;
  save.stars[n]=Math.max(stars,prevStars);
  save.best[n]=Math.max(prevBest,score);
  save.bestLeft[n]=Math.max(prevLeft,Math.ceil(timeLeft*10)/10);
  save.unlocked=Math.max(save.unlocked,Math.min(LEVEL_COUNT,n+1));
  if(save.fails)delete save.fails[n];
  const newBest=prevBest>0&&score>prevBest;
  const parts=[];let clearBonus=0;
  const addPart=(label,amt)=>{amt=Math.round(amt);if(amt>0){clearBonus+=amt;parts.push([label,amt]);}};
  addPart('Clear '+(stars===3?'★★★':stars===2?'★★':'★'),30+stars*28);
  addPart('Time left',timeLeft*.55);
  if(first)addPart('First clear',70);
  if(n>50)addPart('Deep city',20);
  if(newBest)addPart('New best',Math.max(20,Math.round((score-prevBest)/150)));
  addXP(clearBonus,{silent:true});
  persist();
  const done=n===LEVEL_COUNT;
  const next=done?null:LEVELS[n];
  const worldComplete=done||next.world!==cfg.world;
  const nextNewWorld=!!next&&worldComplete&&next.world>=BASE_WORLD_COUNT;
  let storyLine='';
  const wl=WORLD_LEVELS[cfg.world],cleared=wl.filter(l=>(save.stars[l.num]||0)>0).length;
  const chapIdx=cleared===wl.length?2:(wl.length<=5?cleared===2:cleared===4)?1:-1;
  if(chapIdx>=0){
    const ch=WORLD_STORIES[cfg.world].chapters[chapIdx];
    storyLine=`<p class="storyUnlock">${icon('book')} New chapter unlocked · <b>${ch.title}</b></p>`;
  }
  // Fold the next world's opening chapter into this panel so it never gates play.
  let nextChapter='';
  if(nextNewWorld){
    const ch=WORLD_STORIES[next.world].chapters[0],th=THEMES[next.world];
    nextChapter=`<p class="nextChapter"><b>${th.name} · Chapter 1 · ${ch.title}</b><br>${ch.text}</p>`;
  }
  let nearLine='';
  if(stars<3)nearLine=`<p class="nearMiss"><b>Finish in ${fmtTime(par)} for ★★★</b> · ${fmtTime(Math.max(1,Math.ceil(par*1.33)))} for ★★</p>`;
  else nearLine='<p class="nearMiss gold">★★★ Perfect pace!</p>';
  const bestLine=newBest?`<p class="newBest">New best score · +${number(score-prevBest)} over ${number(prevBest)}</p>`:'';
  finishBeat();
  const shownStars=save.stars[n]||stars;
  closeRun(()=>{
    panel('won',done?'Heart of the Hum':'Level clear',
      `${starRow(shownStars,true)}
      <p>Level ${padded(n)} / ${LEVEL_COUNT} · ${cfg.name} · ${THEMES[cfg.world].name}</p>
      ${nearLine}${bestLine}
      <div class="statline">${stat('Score',number(score))}${stat('Time left',fmtTime(timeLeft))}${stat('3★ pace',fmtTime(par))}</div>
      ${xpCardHTML(parts)}
      ${storyLine}
      ${nextChapter}
      <p>${done?'Campaign complete. '+totalStars()+' of '+TOTAL_STARS+' stars collected. Every world is singing.':'Next up · '+next.name+' · '+THEMES[next.world].name}</p>`,
      [choice('nextBtn','play',done?'Level select':nextNewWorld?'Next chapter':'Next level',()=>{
          if(nextNewWorld){save.storySeen[next.world]=true;persist();}
          done?openLevels():playLevel(n+1);
        }),
       ...(worldComplete?[choice('challengeWorldBoss','chaos','Boss · '+BOSS_BOOK[cfg.world].name,()=>openChaos(cfg.world))]:[]),
       ...(!done?[choice('winLevelsBtn','levels','Level select',openLevels)]:[]),
       choice('winHomeBtn','home','Main menu',()=>goHome())],()=>goHome());
    for(let i=0;i<shownStars;i++)setTimeout(()=>sfx.star(i),160+i*170);
    if(newBest)setTimeout(()=>sfx.newBest(),120);
  });
}
function onTimeUp(){
  if(state!=='playing')return;
  if(mode==='chaos'){finishChaos(false);return}
  vibrate(40);
  if(mode==='rush'){
    const best=score>save.rushBest;
    save.rushBest=Math.max(save.rushBest,score);
    save.rushDepth=Math.max(save.rushDepth||0,round);
    addXP(Math.round(score/50)+(round-1)*30,{silent:true});
    let dailyLine='';
    if(curCfg.daily){
      const today=dateKey();
      if(save.dailyLast!==today){
        const y=new Date();y.setUTCDate(y.getUTCDate()-1);
        save.dailyStreak=save.dailyLast===dateKey(y)?(save.dailyStreak||0)+1:1;
        save.dailyLast=today;save.dailyBest=score;
        dailyLine=`<p class="dailyLine">Daily streak · <b>${save.dailyStreak} day${save.dailyStreak===1?'':'s'}</b> · Today's best ${number(save.dailyBest)}</p>`;
      }else{
        save.dailyBest=Math.max(save.dailyBest||0,score);
        dailyLine=`<p class="dailyLine">Daily streak · <b>${save.dailyStreak||1} day${(save.dailyStreak||1)===1?'':'s'}</b> · Today's best ${number(save.dailyBest)}</p>`;
      }
    }
    persist();
    if(best)sfx.win();else sfx.unlock();
    const daily=curCfg.daily;
    closeRun(()=>panel('report',daily?'Daily Challenge':best?'New record':'Run complete',
      `<p>${daily?'Daily Challenge':'Score Rush'} · District ${round} · ${curTheme.name}</p>
       <div class="statline">${daily
         ? stat('Score',number(score))+stat("Today's best",number(Math.max(save.dailyBest||0,score)))+stat('Streak',(save.dailyStreak||1)+'d')
         : stat('Score',number(score))+stat('Best',number(save.rushBest))}</div>
       ${dailyLine}
       ${xpCardHTML()}
       <p>${totalEaten} swallowed · Longest chain ${maxChain}</p>`,
      [choice('rushRetry','retry','Run again',daily?startDaily:startRush),choice('rushExit','home','Main menu',()=>goHome(4))],()=>goHome(4)));
  }else if(mode==='campaign'){
    const n=currentLevel;
    const pct=clamp((hole.rTarget-START_R)/(levelInfo.goal-START_R),0,1);
    const gap=Math.max(0,levelInfo.goal-hole.rTarget);
    const prevR=save.bestRadius[n]||0;
    const newBest=hole.rTarget>prevR+.005;
    save.bestRadius[n]=Math.round(Math.max(prevR,hole.rTarget)*100)/100;
    save.fails=save.fails||{};save.fails[n]=(save.fails[n]||0)+1;
    persist();sfx.lose();
    const snacks=Math.max(1,Math.round(gap/.085));
    const tip=pct>=.85?'One big swallow away — herd buildings together and fire Gravity Pulse into the cluster.':pct>=.6?'Fire Gravity Pulse beside a group of small targets, then keep biting to reach double points at 11.':'Chain bites within 2.1 seconds for up to double points. Yellow Sky Cabs are worth big points.';
    const stuck=(save.fails[n]||0)>=2;
    closeRun(()=>panel('lost','Time’s up',
      `<p>Level ${padded(n)} / ${LEVEL_COUNT} · ${curCfg.name} · ${curTheme.name}</p>
       <p class="nearMiss"><b>${Math.round(pct*100)}% to goal</b> · ${gap.toFixed(2)} m short — about ${snacks} snack${snacks>1?'s':''}${newBest?' · <span class="gold">New best size!</span>':prevR?` · Best ${prevR.toFixed(2)} m`:''}</p>
       <div class="statline">${stat('Size',hole.rTarget.toFixed(2)+' m')}${stat('Goal',levelInfo.goal.toFixed(2)+' m')}${stat('Swallowed',totalEaten)}</div>
       ${xpCardHTML()}
       <p>${tip}</p>`,
      [choice('retryBtn','retry','Try again',restart),
       ...(stuck?[choice('loseRushBtn','bolt','Change it up · Score Rush',startRush),choice('loseRivalBtn','rivals','Change it up · Rival Arena',()=>startRival())]:[]),
       choice('loseLevelsBtn','levels','Level select',openLevels),
       choice('loseHomeBtn','home','Main menu',()=>goHome())],()=>goHome()));
  }
}
function closeRun(fn,delay=420){
  if(film)sampleFilm(0,true);
  setScreen('closing');botOn=false;clearTimeout(resultTimer);
  const wait=save.reduced&&mode!=='chaos'?60:delay;
  resultTimer=setTimeout(()=>{
    if(state!=='closing')return;
    finishFilm();fn();
    if(queuedConfirm){queuedConfirm=false;if(options[index])confirmOption();}
  },wait);
}
function spawnFloater(x,y,z,html,cls='',color=''){
  const v=_projV.set(x,y,z).project(camera);
  if(v.z>1||Math.abs(v.x)>1.2||Math.abs(v.y)>1.25)return;
  const el=document.createElement('div');
  el.className='floater '+cls;
  el.style.left=((v.x+1)*50)+'%';el.style.top=((1-v.y)*50)+'%';
  el.innerHTML=html;if(color)el.style.color=color;
  if($('floaters').childElementCount>=14)$('floaters').firstElementChild.remove();
  $('floaters').append(el);setTimeout(()=>el.remove(),940);
}
function spawnScreamBubble(x,z,text,cls=''){
  const box=$('speech');if(!box||liveBubbles>=8)return;
  const v=_projV.set(x,.95,z).project(camera);
  const px=(v.x+1)*50,py=(1-v.y)*50;
  if(v.z>1||px<2||px>98||py<12.5||py>88)return;
  liveBubbles++;
  const el=document.createElement('div');
  el.className='screamBubble'+(cls?' '+cls:'');el.textContent=text;
  el.style.left=px+'%';el.style.top=py+'%';
  box.append(el);
  setTimeout(()=>{el.remove();liveBubbles=Math.max(0,liveBubbles-1)},1000);
}
function onEatFX(o,pts,mult,base,count,xpGain=0){
  const big=o.kind==='building'||o.r>=.8||o.type==='taxi';
  const tier=Math.min(4,Math.floor((count-1)/5));
  const multTxt=mult>1.051?` <small>×${mult.toFixed(1)}</small>`:'';
  spawnFloater(o.x,Math.min(o.h*.65,2.5),o.z,'+'+number(pts)+multTxt+(xpGain?` <small>+${xpGain} XP</small>`:''),'tier'+tier+(big?' big':''),o.type==='taxi'?'#ffe054':'');
  if(mode!=='rush'&&mode!=='chaos'){
    if(count===5){callout('On a roll!',820);sfx.chainTier();vibrate(10);}
    else if(count===8){callout('Feeding frenzy!',900);sfx.chainTier();vibrate(14);}
    else if(count===11)callout('Double points!');
    else if(count===16)callout('Unstoppable!');
    else if(count===21)callout('City Eater!');
    else if(count>21&&count%5===0)callout('Chain ×'+count+'!',900);
  }
  let milestone=CHAIN_XP[count]||0;
  if(!milestone&&count>21&&count%5===0)milestone=50+Math.round((count-21)/5)*15;
  if(milestone>0&&mode!=='rival'){
    addXP(milestone,{silent:true});
    spawnFloater(o.x,Math.min(o.h*.65,2.5)+.5,o.z,`+${milestone} XP <small>CHAIN</small>`,'xp-fly');
    sfx.chainMilestone(Math.min(4,Math.floor((count-1)/6)+1));vibrate(22);
  }
  if(o.type==='taxi'){tone(878,.21,'sine',.13,0,1466);vibrate(18)}
  if(big)sfx.eatBig(o.r,count);else sfx.eatSmall(o.r,count);
}
const setText=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t};
function bumpEl(el){
  if(!el||save.reduced)return;
  el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump');
}
function syncHUD(){
  const rush=mode==='rush',rival=mode==='rival';
  setText('hudLevel',mode==='chaos'?curTheme.name:rival?`Rival Arena  /  ${RIVAL_FORMATS[rivalCfg.format].short}`:rush?((curCfg.daily?'Daily Challenge  /  ':'Score Rush  /  ')+padded2(round)):'Level '+padded(currentLevel)+' / '+LEVEL_COUNT+'  /  '+curTheme.name);
  setText('hudName',rival?`${rivalCfg.count+1} wells · ${curTheme.name}`:rush?curTheme.name:curCfg.name);
  let ratio,goal;
  if(mode==='chaos'){
    [ratio,goal]=chaosHUD();
  }else if(rival){
    const f=rivalCfg.format;
    if(f==='race'){
      ratio=(hole.rTarget-START_R)/(levelInfo.goal-START_R);
      goal=[hole.rTarget.toFixed(2)+' m','Target '+levelInfo.goal.toFixed(2)+' m'];
    }else{
      const mine=rivalPlayerMetric(),lead=Math.max(1,rivalLeaderMetric());
      ratio=mine/Math.max(1,lead);
      goal=f==='feast'?[totalEaten+' eaten','Leader '+Math.max(totalEaten,...rivals.map(r=>r.eaten))+' eaten']:[number(score)+' pts','Leader '+number(Math.max(score,...rivals.map(r=>r.score)))+' pts'];
    }
  }else if(rush){
    ratio=roundEaten/RUSH_QUOTA;
    goal=[roundEaten+' / '+RUSH_QUOTA,'District ×'+(1+(round-1)*.25).toFixed(2)];
  }else{
    ratio=(hole.rTarget-START_R)/(levelInfo.goal-START_R);
    goal=['Size '+hole.rTarget.toFixed(2)+' m','Goal '+levelInfo.goal.toFixed(2)+' m'];
  }
  $('goalFill').style.transform='scaleX('+clamp(ratio,0,1)+')';
  const g=$('hudGoal'),label=goal.join('|');
  if(g.dataset.label!==label){g.dataset.label=label;g.innerHTML=`<span>${goal[0]}</span><span>${goal[1]}</span>`}
  // Goal milestones in campaign play
  if(mode==='campaign'&&state==='playing'){
    if(goalMilestone<1&&ratio>=.5){goalMilestone=1;callout('Halfway there!',900);bumpEl($('goalFill').parentElement);}
    else if(goalMilestone<2&&ratio>=.8){goalMilestone=2;callout('Almost there!',900);bumpEl($('goalFill').parentElement);}
    else if(goalMilestone<3&&ratio>=.95){goalMilestone=3;callout('One bite to go!',900);bumpEl($('goalFill').parentElement);}
  }
  // Score rolls up instead of snapping
  if(scoreShown<score)scoreShown=Math.min(score,scoreShown+Math.max(1,(score-scoreShown)*.24));
  else if(scoreShown>score)scoreShown=score;
  const shown=Math.round(scoreShown);
  if(shown!==lastHudScore){
    if(lastHudScore>=0&&shown>lastHudScore)bumpEl($('score'));
    lastHudScore=shown;setText('score',number(shown));
  }
  setText('clock',fmtTime(Math.max(0,timeLeft)));
  const urgent=timeLeft<=10;
  $('clock').parentElement.classList.toggle('urgent',urgent);
  // Final ten seconds: one tick per second, heartbeat under five
  if(mode!=='rival'&&state==='playing'&&urgent&&timeLeft>0){
    const sec=Math.ceil(timeLeft);
    if(sec!==lastCountdownSec&&sec<=10){
      lastCountdownSec=sec;
      sfx.countdown(sec<=3);
      if(sec<=5)sfx.heartbeat();
      vibrate(sec<=3?12:6);
    }
  }
  // Live star pace: stars dim as their thresholds pass
  const paceEl=$('pace');
  if(paceEl){
    if(mode==='campaign'&&state==='playing'&&curCfg.par){
      const par=curCfg.par;
      const n=elapsed<=par+.02?3:elapsed<=par*1.33+.02?2:1;
      const key=String(n);
      if(paceEl.dataset.n!==key){
        paceEl.dataset.n=key;
        paceEl.innerHTML=[0,1,2].map(i=>icon('star',i<n?'on':'')).join('');
        paceEl.title=n===3?'On ★★★ pace':n===2?'On ★★ pace':'Finish before the clock for ★';
        if(n<3&&lastCountdownSec!==-1&&elapsed>par)bumpEl(paceEl);
      }
    }else if(paceEl.dataset.n){
      paceEl.dataset.n='';paceEl.innerHTML='';
    }
  }
  // Chain readout with escalating tiers
  const chaining=streak>1&&elapsed-lastEatAt<2.1;
  const chainEl=$('chain');
  if(chaining){
    const tier=streak>=11?'t3':streak>=8?'t2':streak>=5?'t1':'';
    const text=`${streak} chain  ·  ×${(1+.1*Math.min(10,streak-1)).toFixed(1)}`;
    if(chainEl.textContent!==text)chainEl.textContent=text;
    if(chainTierPrev!==tier){chainEl.dataset.tier=tier;if(tier)bumpEl(chainEl);chainTierPrev=tier;}
    chainEl.style.setProperty('--time',(1-(elapsed-lastEatAt)/2.1).toFixed(3));
  }else if(chainEl.textContent){
    chainEl.textContent='';chainEl.dataset.tier='';chainTierPrev='';
  }
  const pulse=$('pulseBtn');
  pulse.classList.toggle('ready',pulseCooldown<=0);
  pulse.classList.toggle('cooling',pulseCooldown>0);
  pulse.style.setProperty('--charge',((1-pulseCooldown/7)*100).toFixed(1)+'%');
  setText('pulseKey',pulseCooldown>0?pulseCooldown.toFixed(1)+' s':device==='pad'?padNames()[0]+(padStyle==='ps'?' / R2':' / RT'):device==='touch'?'Tap':'Space');
  if(rival&&elapsed>=rivalHudNext){updateRivalHud();rivalHudNext=elapsed+.09}
}
const radar=$('radar').getContext('2d');
function drawRadar(){
  // Top-down minimap rotates with the camera so "up" is always away from the camera.
  const c=radar,B=levelInfo.roadHalf,scale=150/(B*(Math.abs(CY)+Math.abs(SY)));
  const mx=(x,z)=>(x*CY-z*SY)*scale,my=(x,z)=>(x*SY+z*CY)*scale;
  c.clearRect(0,0,360,360);c.save();c.translate(180,180);
  function disk(x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()}
  disk(0,0,175,'#110a23dc');c.lineWidth=3;c.strokeStyle='#c8baff66';c.stroke();
  c.beginPath();
  for(let [x,z] of [[-B,-B],[B,-B],[B,B],[-B,B]])c.lineTo(mx(x,z),my(x,z));
  c.closePath();c.fillStyle='#53436b';c.fill();c.strokeStyle='#9580b5';c.stroke();
  c.lineWidth=2;c.strokeStyle='#9480ae';c.beginPath();
  for(let j=0;j<=levelInfo.N;j++){
    const u=(j-levelInfo.N/2)*PITCH;
    for(const [x,z,x2,z2] of [[u,-B,u,B],[-B,u,B,u]]){
      c.moveTo(mx(x,z),my(x,z));c.lineTo(mx(x2,z2),my(x2,z2));
    }
  }
  c.stroke();
  for(const o of objects){
    const eligible=o.r<=edibleLimit();
    const cab=o.type==='taxi';
    disk(mx(o.x,o.z),my(o.x,o.z),cab?6.7:eligible?4.85:3.6,cab?'#ffce2b':eligible?'#f5fdff':'#2f2540');
  }
  if(mode==='rival'){
    for(const r of rivals){
      const rx=mx(r.x,r.z),rz=my(r.x,r.z),rr=Math.max(8,r.r*scale);
      disk(rx,rz,rr+4,r.color);disk(rx,rz,rr,'#140b26');
    }
  }
  if(chaos)drawChaosRadar(c,mx,my,disk);
  const hx=mx(hole.x,hole.z),hz=my(hole.x,hole.z);
  disk(hx,hz,Math.max(9,hole.r*scale),'#1c0734');c.strokeStyle='#ec9aff';c.lineWidth=5;c.beginPath();c.arc(hx,hz,Math.max(9,hole.r*scale),0,TAU);c.stroke();c.restore();
}
function botDrive(){
  let best=null,d=1e8;
  for(const o of objects){
    if(o.r>hole.rTarget*.96)continue;
    const dist=Math.hypot(o.x-hole.x,o.z-hole.z);
    if(dist<d){best=o;d=dist}
  }
  input.x=best?(best.x-hole.x)/(d||1):0;
  input.y=best?(best.z-hole.z)/(d||1):0;
}
function step(dt){
  if(state==='playing'){
    if(botOn)botDrive();else pollInput();
    const frozenNow=playFrozen>0;
    if(playFrozen>0)playFrozen=Math.max(0,playFrozen-dt);
    clockHold=frozenNow;
    if(((mode==='campaign'&&currentLevel===1)||mode==='chaos')&&!firstMoveDone){
      if(Math.hypot(input.x,input.y)>.08)firstMoveDone=true;else clockHold=true;
    }
    if(mode==='campaign'&&currentLevel===1&&!pulseHintShown&&totalEaten>=3&&!clockHold&&$('tip').textContent===''){
      pulseHintShown=true;
      hint(device==='pad'?'Press A or RT to fire Gravity Pulse and pull in a feast.':device==='touch'?'Tap Gravity pulse to pull in a feast.':'Press Space to fire Gravity Pulse and pull in a feast.',5600);
    }
    const sim=hitStop>0?.16:1;
    if(hitStop>0)hitStop=Math.max(0,hitStop-dt);
    updatePlaying(dt*sim);
    if((miniT-=dt)<=0){drawRadar();miniT=.078}
    syncHUD();
  }
  if(state!=='playing'&&state!=='closing')return;
  swirlTime+=dt*(save.reduced?.35:1);
  updateFalling(dt);
  for(const sp of spinners)if(sp.mesh.parent.visible&&!save.reduced)sp.mesh.rotation.z+=sp.speed*dt;
  updateCrowd(dt);
  if(chaos)animateEncounter(dt);
  updateWell(dt);updateGameCamera(dt);
  if(chaos)chaosGuide();
  sampleFilm(dt);
  if(mode==='rival'&&rivalTags.length)updateRivalTags();
}
function frame(now){
  requestAnimationFrame(frame);
  pollPad(now);
  updateScore();
  const raw=lastT?Math.max(.0001,(now-lastT)*.001):.001;lastT=now;
  if(document.hidden)return;
  if(state==='replay'){playFilm(now);return}
  if(sceneMode!=='game'){renderShowcase(now);return}
  const dt=Math.min(raw,.12);
  if(state==='playing'||state==='closing'){
    const substeps=Math.ceil(dt/.03334);
    for(let j=0;j<substeps;j++)step(dt/substeps);
    renderScene();
    frameStats={calls:renderer.info.render.calls,tris:renderer.info.render.triangles};
    if(save.quality==='Auto'&&state==='playing'&&(perfDelay-=dt)<=0){
      perfN++;perfT+=raw;
      if(perfT>2.25){
        const fps=perfN/perfT;
        const prev=adaptive;
        if(fps<44)adaptive=Math.max(.69,adaptive-.16);
        else if(fps>57&&adaptive>.74)adaptive=Math.min(1,adaptive+.06);
        if(adaptive!==prev)refreshSize();
        perfT=perfN=0;
      }
    }
  }else if(needsRepaint){updateGameCamera(0);renderScene();needsRepaint=false}
}
let needsRepaint=true;
window.addEventListener('resize',()=>needsRepaint=true);
window.addEventListener('beforeunload',()=>{if(progressSaveTimer)persist()});
window.addEventListener('pagehide',()=>{if(progressSaveTimer)persist()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&progressSaveTimer)persist()});

// Keep the original tuning surface available for local playtests.
function simulateGreedy(cfg){
  if(sceneMode==='game')throw Error('Return to the main menu before simulating levels');
  mode='campaign';buildScene(cfg);
  let r=START_R,t=0,x=hole.x,z=hole.z,buildings=0,eaten=0,reachedAt=null;
  const targets=objects.slice(),n=targets.length;
  while(targets.length){
    let best=-1,dist=Infinity;
    targets.forEach((o,i)=>{
      const d=Math.hypot(o.x-x,o.z-z);
      if(o.r<=r*.96&&d<dist){dist=d;best=i}
    });
    if(best<0)break;
    const o=targets.splice(best,1)[0];
    t+=Math.max(0,dist-r*.66)/(5.3+r*1.4)+.13;
    x=o.x;z=o.z;r=Math.sqrt(r*r+GROW_K*o.r*o.r);eaten++;
    if(o.kind==='building')buildings++;
    if(reachedAt===null&&r>=cfg.goal)reachedAt=+t.toFixed(1);
  }
  clearLevel();
  return {num:cfg.num,goal:cfg.goal,theme:curTheme.id,N:cfg.N,time:cfg.time,reachedAt,ratio:reachedAt===null?null:+(reachedAt/cfg.time).toFixed(2),finalR:+r.toFixed(2),eaten,buildings,total:n};
}
window.__HC={
  startLevel,playLevel,startRush,startDaily,startChaos,openChaos,openHaven,startRival,rivalSetup,goHome,openLevels,pauseGame,resumeGame,openJournal,
  setViewMode,toggleViewMode,
  simulate(n){return simulateGreedy(LEVELS[n-1])},
  simulateAll(){return LEVELS.map(simulateGreedy)},
  dumpLevel(n){
    if(sceneMode==='game')throw Error('Return to the main menu first');
    mode='campaign';buildScene(LEVELS[n-1]);
    const items=objects.map(({x,z,r,kind,type})=>({x,z,r,kind,type}));clearLevel();
    return {num:n,N:levelInfo.N,startX:levelInfo.startX,startZ:levelInfo.startZ,items};
  },
  restoreMenu:goHome,
  setHole(x,z,r){Object.assign(hole,{x,z,r,rTarget:r});updateGameCamera(0,true)},
  forceUnlock(n){save.unlocked=clamp(n|0,1,LEVEL_COUNT);persist();if(state==='home')goHome()},
  auto(on){botOn=!!on},
  addXp(amount){return addXP(amount||0)},
  setRivalCfg(cfg){if(cfg&&cfg.count!==undefined)rivalCfg.count=clamp(cfg.count|0,1,7);if(cfg&&RIVAL_FORMATS[cfg.format])rivalCfg.format=cfg.format;if(cfg&&RIVAL_DIFFS[cfg.difficulty])rivalCfg.difficulty=cfg.difficulty;saveRivalPrefs();persist()},
  get info(){return {state,mode,chaos:chaos?{boss:chaos.def.name,hp:chaos.hp,bites:chaos.bites,drops:chaos.drops,trail:chaos.trail.length,power:chaos.power,attack:chaos.threat?.kind,guards:chaos.guards,hits:chaos.hits}:null,sceneMode,view:viewMode,currentLevel,hole:{x:hole.x,z:hole.z,r:hole.r,rt:hole.rTarget},goal:levelInfo.goal,time:levelInfo.time,timeLeft,elapsed,score,streak,round,roundEaten,bonusEarned,magnet,pulseCooldown,objects:objects.length,falling:falling.length,frame:renderer.info.render.frame,scale:dprCur,post:usePost(),xp:save.xp||0,level:profileFromXp(save.xp||0).level,runXp,crowd:humans.length,rivals:rivals.map(r=>({name:r.name,x:r.x,z:r.z,r:r.r,rt:r.rTarget,score:r.score,eaten:r.eaten})),rivalCfg:{...rivalCfg},crowdPanics,rivalResolved,cameraType:camera.type,fov:+camera.fov.toFixed(1),camPitch:+camPitch.toFixed(3),worldHeight:+worldHeight.toFixed(2),arenaN:levelInfo.N||0,levelCount:LEVEL_COUNT,worldCount:WORLD_COUNT,yaw:+yaw.toFixed(3),tilt:+camTiltTarget.toFixed(3),zoom:+camZoom.toFixed(3),locked:pointerLocked,...frameStats}},
  save
};
// TEST_HOOK
function boot(){
  try{initViewPreference();initScene()}catch(e){$('graphicsError').hidden=false;console.error(e);return}
  restoreRivalPrefs();applyHoleSkin(save.skin);updateXPUI();
  bindUI();goHome();requestAnimationFrame(frame);
}
function initViewPreference(){
  viewMode=save.view==='3d'?'3d':'2.5d';
  camYawTarget=CAM_YAW;camTiltTarget=VIEW_3D.pitch;setYaw(CAM_YAW);
  camPitch=viewMode==='3d'?VIEW_3D.pitch:VIEW_25D.pitch;
}
boot();
