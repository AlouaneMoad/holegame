const SAVE_KEY='holecity_save_v2';
function loadSave(){
  const s={chaos:{selected:3,wins:{},best:{},times:{},gold:{},trophy:-1},haven:{people:0,places:{},theme:3,layout:0},unlocked:1,stars:{},best:{},bestLeft:{},bestRadius:{},fails:{},rushBest:0,rushDepth:0,muted:false,music:true,volume:1,targets:true,rumble:true,quality:'Auto',reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,
    xp:0,skin:'ion',storySeen:{},rivalsPlayed:0,rivalsWon:0,rivalBest:0,rivalCount:3,rivalFormat:'race',rivalDifficulty:'pro',
    rivalWinStreak:0,rivalWins:{},rivalNemesis:'',lastPlay:null,view:'2.5d',viewV2:true,dailyBest:0,dailyDate:'',dailyStreak:0,dailyLast:''};
  try{
    const d=JSON.parse(localStorage.getItem(SAVE_KEY));
    if(!d||typeof d!=='object')return s;
    for(let n=1;n<=LEVEL_COUNT;n++){
      if(d.stars?.[n])s.stars[n]=clamp(d.stars[n]|0,0,3);
      if(d.best?.[n])s.best[n]=Math.max(0,d.best[n]|0);
      if(d.bestLeft?.[n])s.bestLeft[n]=Math.max(0,Number(d.bestLeft[n])||0);
      if(d.bestRadius?.[n])s.bestRadius[n]=Math.max(0,Number(d.bestRadius[n])||0);
      if(d.fails?.[n])s.fails[n]=clamp(d.fails[n]|0,0,99);
    }
    loadCollection(s,d);
    s.unlocked=clamp(d.unlocked|0,1,LEVEL_COUNT);
    // Champions of the original 50-level campaign continue straight into world 11.
    if((d.stars?.[50]||0)>0&&s.unlocked===50)s.unlocked=51;
    for(const key of ['muted','music','targets','rumble','reduced'])if(typeof d[key]==='boolean')s[key]=d[key];
    s.rushBest=Math.max(0,Number(d.rushBest)||0);
    s.rushDepth=Math.max(0,Number(d.rushDepth)||0);
    if(['Auto','Cinematic','Performance'].includes(d.quality))s.quality=d.quality;
    if(typeof d.xp==='number'&&isFinite(d.xp))s.xp=Math.max(0,Math.floor(d.xp));
    else s.xp=Object.values(s.stars).reduce((a,b)=>a+b,0)*45;
    if(d.skin&&SKINS.some(k=>k.id===d.skin))s.skin=d.skin;
    if(d.storySeen&&typeof d.storySeen==='object')for(const k of Object.keys(d.storySeen))if(d.storySeen[k])s.storySeen[k|0]=true;
    s.rivalsPlayed=Math.max(0,Number(d.rivalsPlayed)||0);
    s.rivalsWon=Math.max(0,Number(d.rivalsWon)||0);
    s.rivalBest=clamp(Number(d.rivalBest)||0,0,8);
    s.rivalCount=clamp((d.rivalCount|0)||3,1,7);
    s.rivalFormat=RIVAL_FORMATS[d.rivalFormat]?d.rivalFormat:'race';
    s.rivalDifficulty=RIVAL_DIFFS[d.rivalDifficulty]?d.rivalDifficulty:'pro';
    if(typeof d.volume==='number'&&isFinite(d.volume))s.volume=clamp(d.volume,0,1);
    // Saves from the old low-angle 3D build reset once to the comfortable 2.5D default.
    if(d.viewV2===true&&(d.view==='2.5d'||d.view==='3d'))s.view=d.view;
    if(d.lastPlay?.mode==='campaign')s.lastPlay={mode:'campaign',level:clamp(d.lastPlay.level|0,1,s.unlocked)};
    s.rivalWinStreak=Math.max(0,Number(d.rivalWinStreak)||0);
    if(d.rivalWins&&typeof d.rivalWins==='object')for(const k of ['rookie','pro','legend'])if(d.rivalWins[k])s.rivalWins[k]=Math.max(0,d.rivalWins[k]|0);
    if(typeof d.rivalNemesis==='string')s.rivalNemesis=d.rivalNemesis.slice(0,20);
    s.dailyBest=Math.max(0,Number(d.dailyBest)||0);
    s.dailyDate=typeof d.dailyDate==='string'?d.dailyDate:'';
    s.dailyStreak=Math.max(0,Number(d.dailyStreak)||0);
    // dateKey() stores a numeric YYYYMMDD. Accept earlier string saves too.
    if(/^\d{8}$/.test(String(d.dailyLast)))s.dailyLast=Number(d.dailyLast);
  }catch(e){}
  return s;
}
const save=loadSave();
let storageWarned=false;
function persist(){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}
  catch(e){if(!storageWarned){storageWarned=true;notify('Storage is blocked. Records will last until you close the game.')}}
}
const totalStars=()=>Object.values(save.stars).reduce((a,b)=>a+b,0);
const clearedLevels=()=>Object.values(save.stars).filter(v=>v>0).length;
const padded=n=>String(n).padStart(3,'0');
const padded2=n=>String(n).padStart(2,'0');
const number=n=>Math.round(n).toLocaleString('en-US');
const icon=(name,cls='')=>`<svg class="ico ${cls}" aria-hidden="true"><use href="#ico-${name}"/></svg>`;
const starCount=()=>`${icon('star')} ${totalStars()} <small>/ ${TOTAL_STARS}</small>`;
const starRow=(n,stagger=false)=>`<div class="stars${stagger?' stagger':''}" aria-label="${n} of 3 stars">${[0,1,2].map(i=>stagger&&i<n?`<span class="starSlot" style="animation-delay:${(i*.16).toFixed(2)}s">${icon('star','on')}</span>`:icon('star',i<n?'on':'')).join('')}</div>`;
const stat=(label,value)=>`<div class="stat">${label}<strong>${value}</strong></div>`;
const choice=(id,symbol,label,run,value='')=>({id,symbol,label,run,value});
let options=[],index=0,device=isTouch?'touch':'keyboard',padStyle='standard';
let world=0,stage=0,mapZone='stages',backAction=null,journalWorld=0,messageTimer,callTimer,tipTimer;
const menuStates=['chaosSetup','haven','replay','home','levels','paused','settings','guide','rushIntro','rivalSetup','journal','story','chapter','won','lost','report'];
function notify(s){
  $('message').textContent=s;clearTimeout(messageTimer);
  messageTimer=setTimeout(()=>$('message').textContent='',2400);
}
function callout(s,ms=1450){
  $('callout').textContent=s;clearTimeout(callTimer);
  callTimer=setTimeout(()=>$('callout').textContent='',ms);
}
function hint(s,ms=5200){
  $('tip').textContent=s;clearTimeout(tipTimer);
  tipTimer=setTimeout(()=>$('tip').textContent='',ms);
}
function transition(){
  if(save.reduced)return;
  $('wipe').classList.remove('flash');void $('wipe').offsetWidth;$('wipe').classList.add('flash');
}
function setScreen(next){
  state=next;
  document.body.dataset.view=state;
  canvas.hidden=sceneMode!=='game'&&!['chaosSetup','haven'].includes(state);
  if(state==='chaosSetup')stageBoss(save.chaos.selected);
  else if(state!=='haven')disposeShowcase();
  if(next!=='playing')clockHold=false;
  if(next!=='playing'&&next!=='closing')releaseMouseLock();
  resetInput();
  $('panel').dataset.screen=state;
  $('panel').hidden=!menuStates.includes(state)||state==='home'||state==='levels';
  $('backdrop').hidden=sceneMode==='game';
  $('home').hidden=state!=='home';
  $('map').hidden=state!=='levels';
  $('hud').hidden=!['playing','closing'].includes(state);
  $('prompts').hidden=!menuStates.includes(state)||state==='chapter';
  $('pulseBtn').disabled=state!=='playing';
  document.body.classList.toggle('reduced',save.reduced);
  options=[];index=0;backAction=null;
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  updatePrompts();
  updateMouseLockUI();
}
const padNames=()=>padStyle==='ps'?['Cross','Circle','Options']:['A','B','Menu'];
function updatePrompts(){
  const pad=device==='pad';
  const [ok,back]=pad?padNames():['Enter','Esc'];
  const prompt=(keys,label)=>`<span class="prompt">${keys.map(k=>`<kbd class="${pad?'pad':''}">${k}</kbd>`).join('')}${label}</span>`;
  let txt=prompt(pad?['D-pad']:['↑','↓'],'Navigate')+prompt([ok],'Select');
  if(state!=='home')txt+=prompt([back],'Back');
  if(state==='levels')txt=prompt(pad?['D-pad']:['←','↑','↓','→'],'Browse')+prompt([ok],'Select')+prompt([back],'Back');
  if(state==='chaosSetup')txt=prompt(pad?['◀','▶']:['←','→'],'Boss')+prompt([ok],'Select')+prompt([back],'Back');
  if(['settings','rivalSetup','haven'].includes(state))txt=prompt(pad?['D-pad']:['↑','↓'],'Navigate')+prompt(pad?['◀','▶']:['←','→'],'Change')+prompt([back],'Back');
  if(state==='replay')txt=prompt([ok],'Select')+prompt([back],'Back');
  if(state==='paused')txt+=prompt(['R'],'Restart');
  if(['lost','report','won'].includes(state))txt=prompt([ok],'Select')+prompt([pad?'Y':'R'],'Restart');
  $('prompts').innerHTML=device==='touch'?'':txt;
  if(pad)$('prompts').style.display='flex';else $('prompts').style.display='';
}
function focusOption(n,sound=true,focus=false){
  if(!options.length)return;
  n=(n+options.length)%options.length;
  const nav=state==='home'?$('mainMenu'):$('actions');
  if(nav.children[n].disabled)return;
  if(n!==index&&sound)tone(385+n*21,.056,'sine',.074,0,292);
  index=n;
  Array.from(nav.children).forEach((btn,i)=>{
    btn.classList.toggle('active',i===index);
    if(i===index)btn.setAttribute('aria-current','true');else btn.removeAttribute('aria-current');
  });
  if(focus)nav.children[n].focus({preventScroll:true});
  if(state!=='home'&&focus)nav.children[n].scrollIntoView({block:'nearest'});
  if(state==='home')homeContext();
}
function drawList(items,selection=0){
  options=items;
  const nav=state==='home'?$('mainMenu'):$('actions');
  nav.replaceChildren();
  items.forEach((o,i)=>{
    const el=document.createElement('button');
    el.className='choice';el.id=o.id;
    el.innerHTML=(o.symbol?icon(o.symbol):'')+`<span>${o.label}</span>`+(o.value?`<em>${icon('right')} ${o.value} ${icon('right')}</em>`:icon('speed','speed'));
    el.addEventListener('click',()=>{unlockAudio();focusOption(i,false);o.run(1)});
    el.addEventListener('focus',()=>focusOption(i,false));
    el.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&index!==i)focusOption(i)});
    nav.append(el);
  });
  if(state==='home'){
    const badge=document.createElement('small');
    badge.className='bossName';badge.textContent=BOSS_BOOK[save.chaos.selected].name;
    $('chaosBtn').insertBefore(badge,$('chaosBtn').lastElementChild);
  }
  focusOption(selection,false);
}
function panel(id,title,body,items,back,selected=0){
  setScreen(id);backAction=back;
  $('heading').textContent=title;
  $('contents').innerHTML=body;
  const button=$('panel').querySelector('.back');
  button.hidden=!back;button.onclick=back;button.innerHTML=icon('arrow');
  document.querySelector('.panelShell').scrollTop=0;
  const cont=$('contents');if(cont)cont.scrollTop=0;
  // Keep the original actions intact for every return from the replay.
  const showReplay=['won','lost','report'].includes(id)&&highlight?.frames.length>1;
  const actions=showReplay?[items[0],
    choice('watchReplay','replay','Watch highlight',()=>openReplay(()=>panel(id,title,body,items,back,1))),
    ...items.slice(1)]:items;
  drawList(actions,selected);
  $('actions').scrollTop=0;
  if(selected>0)$('actions').children[selected]?.scrollIntoView({block:'nearest'});
}
function campaignDestination(){
  const last=save.lastPlay;
  if(last?.mode==='campaign'&&!save.stars[last.level])return last.level;
  return save.unlocked;
}
function homeContext(){
  const p=profileFromXp(save.xp||0), rank=rankForLevel(p.level);
  const next=LEVELS[campaignDestination()-1];
  const plan=arenaPlan(rivalCfg.count,rivalCfg.format);
  const daily=todayIsPlayed()?'done today':'not played today';
  const context=[
    [`${rank.name} · Lv ${p.level}`,`Level ${padded(next.num)} / ${LEVEL_COUNT} · ${next.name}`,'pin'],
    ['Chaos Mode',BOSS_BOOK[save.chaos.selected].name+' · '+Object.keys(save.chaos.wins).length+' / 25 bosses','chaos'],
    ['Daily Challenge',`${save.dailyStreak||0}-day streak · ${daily}`,'time'],
    [`Arena · ${rivalCfg.count} rival${rivalCfg.count>1?'s':''}`,`${RIVAL_FORMATS[rivalCfg.format].short} · ${plan.N}×${plan.N} city · ${RIVAL_DIFFS[rivalCfg.difficulty].name}`,'rivals'],
    ['Score Rush',number(save.rushBest)+' pts · district '+(save.rushDepth||1),'bolt'],
    ['City Below',Object.keys(save.haven.places).length+' landmarks · '+number(save.haven.people)+' citizens','haven'],
    ['Campaign',clearedLevels()+' / '+LEVEL_COUNT+' cleared · '+totalStars()+'★','levels'],
    ['Story Journal',totalStoriesUnlocked()+' / '+TOTAL_STORY_CHAPTERS+' chapters','book'],
    ['Controls','How to play','pad'],
    ['View & graphics',(save.view==='2.5d'?'2.5D':'3D')+' · '+save.quality,'gear']
  ][index]||['Hole City','Choose your next move','pin'];
  $('homeStatus').innerHTML=`<div><span>${context[0]}</span><strong>${context[1]}</strong></div>${icon(context[2])}`;
}
function todayIsPlayed(){return save.dailyLast===dateKey();}
function updateSoundUI(){
  $('homeSound').innerHTML=icon(save.muted?'muted':'sound');
  $('homeSound').setAttribute('aria-label',save.muted?'Enable sound':'Mute sound');
  $('homeSound').title=save.muted?'Enable sound (M)':'Mute sound (M)';
}
function updateFullscreen(){
  const on=!!document.fullscreenElement;
  $('fullBtn').hidden=!document.fullscreenEnabled;
  $('fullBtn').innerHTML=icon(on?'small':'wide');
  $('fullBtn').title=on?'Leave fullscreen (F)':'Fullscreen (F)';
  $('fullBtn').setAttribute('aria-label',on?'Leave fullscreen':'Enter fullscreen');
}
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch(e){notify('Press F or use the fullscreen button in your browser.')}
  updateFullscreen();
}
function goHome(selected=0){
  clearTimeout(resultTimer);
  save.storySeen=save.storySeen||{};
  discardFilm();
  if(levelRoot)clearLevel();
  sceneMode='menu';botOn=false;
  updateXPUI();
  setScreen('home');
  $('stars').innerHTML=starCount();updateSoundUI();updateFullscreen();
  const doneAll=!!save.stars[LEVEL_COUNT];
  const destination=campaignDestination();
  const playLabel=doneAll?'Play again':destination>1?`Continue · Lv ${destination}`:'Play campaign';
  drawList([
    choice('playBtn','play',playLabel,()=>playLevel(destination)),
    choice('chaosBtn','chaos','Chaos Mode',()=>openChaos()),
    choice('dailyBtn','time',todayIsPlayed()?'Daily · Done':'Daily Challenge',startDaily),
    choice('rivalBtn','rivals','Rival Arena',()=>rivalSetup()),
    choice('rushBtn','bolt','Score Rush',rushIntro),
    choice('havenBtn','haven','City Below',()=>openHaven()),
    choice('levelsBtn','levels','Level select',openLevels),
    choice('storyBtn','book','Story Journal',()=>openJournal(journalWorld)),
    choice('howBtn','guide','How to play',()=>guide('home')),
    choice('settingsBtn','gear','Settings',()=>settings('home'))
  ],selected);
}
/* Start a campaign level. New worlds open with a one-time chapter card. */
function playLevel(n){
  n=clamp(n|0,1,LEVEL_COUNT);
  const cfg=LEVELS[n-1];
  if(cfg.world>=BASE_WORLD_COUNT&&!(save.storySeen&&save.storySeen[cfg.world])){openChapterIntro(cfg.world,n);return}
  startLevel(n);
}
function openChapterIntro(w,n){
  unlockAudio();sfx.story();
  const th=THEMES[w],ch=WORLD_STORIES[w].chapters[0],cfg=LEVELS[n-1];
  const body=`<div class="chapterCard">
    <span class="chapterKicker">World ${padded2(w+1)} / ${WORLD_COUNT} · Chapter 1</span>
    <h3>${ch.title}</h3>
    <p>${ch.text}</p>
    <p class="chapterNote">${th.tag}. A ${cfg.N}×${cfg.N} block city · ${fmtTime(cfg.time)} on the clock.</p>
  </div>`;
  const begin=()=>{save.storySeen[w]=true;persist();startLevel(n)};
  panel('chapter',th.name,body,[
    choice('chapterBegin','play','Enter '+th.name,begin),
    choice('chapterHome','home','Main menu',()=>{save.storySeen[w]=true;persist();goHome()})
  ],()=>{save.storySeen[w]=true;persist();goHome()});
}
function rushIntro(){
  sfx.click();
  const first=!(save.rushBest>0);
  panel('rushIntro','Score Rush',
    `<p>Start with <b>60 seconds</b>. Swallow ${RUSH_QUOTA} objects to jump to the next district and raise your multiplier. Cabs add <b>+2s</b>; every eighth chained bite adds <b>+1s</b> (up to ${BONUS_LIMIT}s). Each district clear adds <b>+2s</b>.</p>`+
    (first?'<p>Your score carries over as your well resets, and every bite feeds XP.</p>':'')+
    `<div class="statline">${stat('Personal best',number(save.rushBest))}${stat('Deepest district',save.rushDepth||1)}</div>`,
    [choice('rushStart','bolt','Start run',startRush),choice('rushBack','home','Main menu',()=>goHome(4))],()=>goHome(4));
}
function guide(from){
  const back=from==='home'?()=>goHome(8):()=>showPause(2);
  sfx.click();
  panel('guide','How to play',`<div class="guide">
   <p><b>Move</b> with WASD, arrow keys, the left stick or by dragging. Swallow smaller objects to grow. Dashed rings mark locked targets; bright rotating rings (and a flash) mean it fits now. The radar shows every edible dot.</p>
   <p><b>Gravity pulse</b> (Space, controller button or the bolt) pulls in a wave of targets — it recharges in 7 seconds and pings when ready.</p>
   <p><b>Campaign</b> spans <b>${LEVEL_COUNT} levels across ${WORLD_COUNT} worlds</b>. Beat the <b>3★ pace</b> (shown in the HUD and level select) for three stars; take up to 33% longer for two. Every world opens with a story chapter in the Story Journal.</p>
   <p><b>Views</b> — the classic <b>2.5D</b> angle is default. Press <b>V</b> (or Settings → View) for <b>3D Orbit</b>: the mouse is captured so you can just move it to look around (no clicking); <b>Esc</b> releases the mouse, and clicking the city captures it again. Use the <b>mouse wheel</b> to zoom in or out, and <b>Q / E</b>, the right stick or bumpers to turn too. Steering stays on WASD/arrows; touch drags still steer. <b>P</b> pauses in 3D.</p>
   <p><b>Chaos Mode</b> · Eat five objects, circle a block and cross the purple trail. Each dropped block breaks one armor plate. Dodge red areas or use Gravity Pulse to counter. Swallow the exposed core in the center to win. Your bites add music on the beat. Cars play bass, trees add percussion and buildings play chords.</p>
   <p><b>Mutations</b> last six seconds. Eat 2 cars for speed, 3 trees or bushes for a vortex, 2 buildings to swallow larger objects, 3 sweets for double growth or 2 bots or panels for magnetic pull. The rim changes color with your power.</p>
   <p><b>City Below</b> saves the buildings and people you swallow. Defeat bosses to display their trophies. After any run, choose Watch highlight to see your best moment and save a video on supported browsers.</p>
   <p><b>Rival Arena</b> pits you against 1–7 AI wells with their own traits. Choose <b>First to Goal</b>, <b>Most Eaten</b> or <b>Top Score</b> and a skill tier; higher tiers pay more XP.</p>
   <p><b>XP &amp; levels</b> come from swallowing, chains (5, 8, 11, 16, 21+), clear bonuses and arena finishes. Unlock well styles by level, by stars (30/75/150/300★) and by 3-starring worlds. Catch tumbling citizens for bonus XP.</p>
   <p><b>Score Rush</b> and the daily <b>Daily Challenge</b> reward cabs and fast chains with extra seconds. <b>Restart</b> instantly with R; <b>Pause</b> with Esc, P or the controller menu button.</p></div>`,
   [choice('howGotIt','arrow','Back',back)],back);
}
function settings(from,selected=0){
  settingsFrom=from;
  const back=from==='home'?()=>goHome(9):()=>showPause(3);
  const setting=(id,label,values,key,value)=>({
    id,label,value,run:dir=>{
      const n=(values.indexOf(save[key])+dir+values.length)%values.length;
      save[key]=values[n];persist();
      if(key==='muted')setMute(save.muted);
      if(key==='quality'){adaptive=1;refreshSize()}
      sfx.click();
      settings(from,index);
    }
  });
  const skins=playerSkins();
  const curSkin=skinById(save.skin);
  const on=v=>v?'On':'Off';
  const vols=[1,.7,.4];
  const items=[
    {id:'view',label:'View',value:viewMode==='3d'?'3D':'2.5D',run:dir=>{
      setViewMode(viewMode==='3d'?'2.5d':'3d');sfx.click();settings(from,index);
    }},
    setting('quality','Graphics',['Auto','Cinematic','Performance'],'quality',save.quality),
    setting('audio','Sound',[true,false],'muted',on(!save.muted)),
    setting('music','Music',[true,false],'music',on(save.music)),
    {id:'volume',label:'Volume',value:Math.round((save.volume==null?1:save.volume)*100)+'%',run:dir=>{
      const at=Math.max(0,vols.findIndex(v=>Math.abs(v-(save.volume==null?1:save.volume))<.06));
      setVolume(vols[(at+dir+vols.length)%vols.length]);sfx.click();settings(from,index);
    }},
    {id:'holeStyle',label:'Hole style',value:curSkin.name,run:dir=>{
      const at=Math.max(0,skins.findIndex(s=>s.id===save.skin));
      const next=skins[(at+dir+skins.length)%skins.length];
      save.skin=next.id;persist();applyHoleSkin(next.id);sfx.skinUnlock();settings(from,index);
    }},
    setting('targets','Target markers',[true,false],'targets',on(save.targets)),
    setting('reduced','Reduce motion',[true,false],'reduced',on(save.reduced)),
    setting('rumble','Vibration',[true,false],'rumble',on(save.rumble))
  ];
  if(document.fullscreenEnabled)items.push({id:'screenMode',label:'Fullscreen',value:on(document.fullscreenElement),run:fullscreen});
  items.push(choice('settingsBack','arrow','Back',back));
  panel('settings','Settings','',items,back,selected);
}
let settingsFrom='home';
function showPause(selected=0){
  const fmt=rivalCfg&&RIVAL_FORMATS[rivalCfg.format];
  const label=mode==='chaos'?`Chaos · ${curCfg.name}`:mode==='rival'?`Rival Arena · ${fmt?fmt.name:''} · ${rivalCfg.count+1} wells`:mode==='rush'?'Score Rush · District '+round:'Level '+padded(currentLevel)+' · '+curCfg.name;
  const third=mode==='rival'?stat('Eaten',totalEaten):mode==='rush'?stat('District',round):stat('Radius',hole.rTarget.toFixed(2)+' m');
  panel('paused','Paused',`<p>${label}</p><div class="statline">${stat('Score',number(score))}${stat('Time',fmtTime(timeLeft))}${third}</div>`,
   [choice('resumeBtn','play','Resume',resumeGame),choice('restartBtn','retry',mode==='chaos'?'Restart fight':mode==='rival'?'Restart match':mode==='rush'?'Restart run':'Restart level',restart),
    choice('pauseHow','guide','How to play',()=>guide('paused')),choice('pauseSettings','gear','Settings',()=>settings('paused')),
    ...(mode==='chaos'?[choice('pauseBossBtn','chaos','Choose boss',()=>openChaos())]:[]),
    ...(mode==='campaign'?[choice('pauseLevelsBtn','levels','Level select',openLevels)]:[]),
    choice('pauseHomeBtn','home','Main menu',()=>goHome(mode==='chaos'?1:mode==='rush'?4:mode==='rival'?3:0))],resumeGame,selected);
}
function pauseGame(){
  if(state!=='playing')return;
  sfx.click();showPause();
}
function resumeGame(){
  if(state!=='paused')return;
  setScreen('playing');lastT=0;syncHUD();sfx.click();
  if(viewMode==='3d')requestMouseLock();
}
/* ---------------- Level select: 25 worlds, 5 or 10 levels each ---------------- */
function openLevels(){
  clearTimeout(resultTimer);
  const next=sceneMode==='game'&&mode==='campaign'?currentLevel:clamp(save.unlocked,1,LEVEL_COUNT);
  sceneMode='menu';clearLevel();botOn=false;setScreen('levels');
  backAction=()=>goHome(6);
  const back=$('map').querySelector('.back');back.innerHTML=icon('arrow');back.onclick=backAction;
  $('mapStars').innerHTML=starCount();
  world=LEVELS[next-1].world;
  stage=Math.max(0,WORLD_LEVELS[world].findIndex(l=>l.num===next));
  mapZone='stages';
  $('districts').replaceChildren();
  THEMES.forEach((th,i)=>{
    const wl=WORLD_LEVELS[i];
    const btn=document.createElement('button');
    btn.className='world';
    const wlStars=wl.reduce((a,l)=>a+(save.stars[l.num]||0),0),maxStars=wl.length*3;
    const full=wl.every(l=>(save.stars[l.num]||0)>=3);
    const locked=save.unlocked<wl[0].num;
    btn.innerHTML=`<small>${padded2(i+1)}</small><b>${th.name}</b>`+(locked?icon('lock'):`<span class="count${full?' full':''}">${full?'? ':''}${wlStars}/${maxStars}</span>`);
    btn.onclick=()=>{sfx.click();selectWorld(i,'stages')};
    btn.onfocus=()=>{if(i!==world)selectWorld(i,'worlds')};
    $('districts').append(btn);
  });
  paintWorld();sfx.click();
}
function selectWorld(n,zone){
  world=clamp(n,0,WORLD_LEVELS.length-1);
  const wl=WORLD_LEVELS[world];
  const nextIn=wl.findIndex(l=>l.num===save.unlocked);
  stage=clamp(nextIn>=0?nextIn:wl.length-1,0,wl.length-1);mapZone=zone;
  paintWorld();
}
function paintWorld(){
  const th=THEMES[world],wl=WORLD_LEVELS[world];
  const art=THEME_ART[world]||{index:world,filter:'none',glyph:''};
  $('worldTitle').textContent=th.name;
  $('worldTag').textContent=th.tag;
  $('worldImage').style.cssText=`--x:${art.index%2*100}%;--y:${Math.floor(art.index/2)*25}%;--filter:${art.filter||'none'}`;
  const glyph=$('worldGlyph');
  if(glyph){glyph.textContent=art.glyph||'';glyph.hidden=!art.glyph}
  const post=$('worldImage').closest('.postcard');
  if(post)post.style.setProperty('--tint',th.css[0]);
  $('stages').replaceChildren();
  $('stages').classList.toggle('ten',wl.length>5);
  for(let i=0;i<wl.length;i++){
    const n=wl[i].num,b=document.createElement('button');
    b.className='stage';b.dataset.level=n;
    b.innerHTML=`<strong>${padded(n)}</strong>`+(save.unlocked<n?icon('lock'):starRow(save.stars[n]||0));
    b.setAttribute('aria-label',`Level ${n}, ${LEVELS[n-1].name}${save.unlocked<n?', locked':''}`);
    b.onpointermove=e=>{if(e.pointerType==='mouse'){mapZone='stages';stage=i;focusMap()}};
    b.onfocus=()=>{stage=i;mapZone='stages';focusMap()};
    b.onclick=()=>{stage=i;mapZone='stages';acceptStage()};
    $('stages').append(b);
  }
  focusMap();
}
function focusMap(){
  Array.from($('districts').children).forEach((el,i)=>{
    el.classList.toggle('active',i===world&&mapZone==='worlds');
    el.classList.toggle('current',i===world);
    if(i===world)el.scrollIntoView({block:'nearest'});
  });
  Array.from($('stages').children).forEach((el,i)=>el.classList.toggle('active',i===stage&&mapZone==='stages'));
  const wl=WORLD_LEVELS[world],cfg=wl[stage];
  const locked=cfg.num>save.unlocked;
  const wlStars=wl.reduce((a,l)=>a+(save.stars[l.num]||0),0),maxStars=wl.length*3;
  const parLine=cfg.par?`<span>${icon('star')}★★★ under ${fmtTime(cfg.par)}</span>`:'';
  const pace=save.bestLeft?.[cfg.num]?`<span>Best pace ${fmtTime(save.bestLeft[cfg.num])} left</span>`:'';
  $('stageInfo').innerHTML=`<b>${cfg.name}</b>`+(locked?`<span>Clear level ${padded(cfg.num-1)} to unlock</span>`:
    `<span>${icon('time')}${fmtTime(cfg.time)}</span><span>Goal ${cfg.goal.toFixed(2)} m</span>${parLine}<span>Best ${number(save.best[cfg.num]||0)}</span>${pace}`)+
    `<span class="worldProgress">World ${padded2(world+1)} · ★ ${wlStars}/${maxStars} · ${wl.filter(l=>(save.stars[l.num]||0)>0).length}/${wl.length} cleared</span>`;
}
function acceptStage(){
  if(mapZone==='worlds'){mapZone='stages';focusMap();return}
  const cfg=WORLD_LEVELS[world][stage];
  if(cfg.num>save.unlocked){sfx.deny();notify('Clear level '+padded(cfg.num-1)+' first.');focusMap()}
  else playLevel(cfg.num);
}
/* ---------------- Story Journal ---------------- */
function openJournal(selected=0){
  clearTimeout(resultTimer);
  sceneMode='menu';clearLevel();botOn=false;
  let items=[];
  THEMES.forEach((th,w)=>{
    const un=storyUnlockedCount(w),wl=WORLD_LEVELS[w];
    const locked=save.unlocked<wl[0].num;
    items.push(choice('storyWorld'+w,'book',`${padded2(w+1)} ${th.name}`,()=>openStory(w),locked?'Locked':`${un} / 3`));
  });
  items.push(choice('journalBack','arrow','Back',()=>goHome(7)));
  const reached=LEVELS[clamp(save.unlocked,1,LEVEL_COUNT)-1].world+1;
  panel('journal','Story Journal',
    `<p>The Hum runs beneath every world. Visit each chapter you have unlocked on the road to the Heart of the Hum.</p>
     <div class="statline">${stat('Chapters',totalStoriesUnlocked()+' / '+TOTAL_STORY_CHAPTERS)}${stat('Worlds reached',reached+' / '+WORLD_COUNT)}${stat('Level',profileFromXp(save.xp||0).level)}</div>`,
    items,()=>goHome(7),clamp(selected,0,items.length-1));
  if(selected>0)journalWorld=clamp(selected,0,THEMES.length-1);
}
function openStory(w,selected=0){
  w=clamp(w|0,0,THEMES.length-1);journalWorld=w;
  const th=THEMES[w],chapters=WORLD_STORIES[w].chapters,un=storyUnlockedCount(w),wl=WORLD_LEVELS[w];
  let body=`<div class="storyIntro"><span class="chapterKicker">World ${padded2(w+1)} / ${WORLD_COUNT} · ${wl.length} levels</span><p>${th.tag}</p></div>`;
  chapters.forEach((ch,i)=>{
    const ok=i<un;
    const lockText=i===0?`Reach level ${wl[0].num} to begin this story.`:
      wl.length<=5?`Clear ${i===1?'2':'all 5'} levels in ${th.name} to unlock this chapter.`:`Clear ${i===1?'4':'all 10'} levels in ${th.name} to unlock this chapter.`;
    body+=`<div class="storyChapter${ok?'':' locked'}"><span class="chapterKicker">Chapter ${i+1}</span><h4>${ok?ch.title:(i===0?'Not yet discovered':'Sealed chapter')}</h4><p>${ok?ch.text:lockText}</p></div>`;
  });
  sfx.story();
  panel('story',th.name,body,[choice('storyBack','arrow','Story Journal',()=>openJournal(w)),choice('storyHome','home','Main menu',()=>goHome(7))],()=>openJournal(w),selected);
}
/* ---------------- Rival Arena setup ---------------- */
function rivalSetup(selected=0,silent=false){
  clearTimeout(resultTimer);
  if(sceneMode==='game'){sceneMode='menu';botOn=false;clearLevel()}
  if(!silent){sfx.click();selected=0}
  const fmt=RIVAL_FORMATS[rivalCfg.format],dif=RIVAL_DIFFS[rivalCfg.difficulty],plan=arenaPlan(rivalCfg.count,rivalCfg.format);
  const won=save.rivalsWon||0,played=save.rivalsPlayed||0,best=save.rivalBest||0;
  const medals=RIVAL_DIFF_ORDER.map(k=>{const w=(save.rivalWins&&save.rivalWins[k])||0;return `<span class="medal${w?' on':''}">${RIVAL_DIFFS[k].name} ${w?'★'+w:'–'}</span>`;}).join('');
  const traits=RIVAL_DEFS.map(d=>`<span class="traitChip"><i style="--c:${d.color}"></i>${d.name} · ${d.trait}</span>`).join('');
  const body=`<p>${fmt.desc}</p>
   <div class="arenaGrid">
     <div><small>Players</small><strong>${plan.players}</strong><span>${rivalCfg.count} rival${rivalCfg.count>1?'s':''} + you</span></div>
     <div><small>City blocks</small><strong>${plan.N}×${plan.N}</strong><span>${plan.blocks} blocks · grows with rivals</span></div>
     <div><small>Timer</small><strong>${fmtTime(plan.time)}</strong><span>${rivalCfg.format==='race'?'First to '+plan.goal.toFixed(1)+' m wins':'Most before time runs out'}</span></div>
     <div><small>Rival skill</small><strong>${dif.name}</strong><span>${rivalCfg.difficulty==='rookie'?'Forgiving pace · ×0.8 XP':rivalCfg.difficulty==='pro'?'Fair fight · ×1 XP':'Ruthless wells · ×1.3 XP'}</span></div>
   </div>
   <p class="arenaRecord">Arena record · <b>${won}W / ${played}</b> · Best #${best||'–'} · Win streak ${save.rivalWinStreak||0}${save.rivalNemesis?' · Nemesis '+save.rivalNemesis:''}</p>
   <div class="medals">${medals}</div>
   <div class="traitChips">${traits}</div>
   <p class="muted small">Every rival has a trait. More rivals enlarge the arena from 3×3 up to 6×6 blocks. Use ← → to change an option or click to cycle.</p>`;
  const items=[
    {id:'rivalCount',symbol:'rivals',label:'Rivals',value:`${rivalCfg.count} (${plan.players} players)`,run:dir=>{rivalCfg.count=clamp(rivalCfg.count+dir,1,7);afterRivalSetting(0)}},
    {id:'rivalFormat',symbol:'bolt',label:'Format',value:fmt.name,run:dir=>{const at=RIVAL_FORMAT_ORDER.indexOf(rivalCfg.format);rivalCfg.format=RIVAL_FORMAT_ORDER[(at+dir+RIVAL_FORMAT_ORDER.length)%RIVAL_FORMAT_ORDER.length];afterRivalSetting(1)}},
    {id:'rivalDiff',symbol:'gear',label:'Rival skill',value:dif.name,run:dir=>{const at=RIVAL_DIFF_ORDER.indexOf(rivalCfg.difficulty);rivalCfg.difficulty=RIVAL_DIFF_ORDER[(at+dir+RIVAL_DIFF_ORDER.length)%RIVAL_DIFF_ORDER.length];afterRivalSetting(2)}},
    choice('rivalStart','play','Start match',()=>startRival()),
    choice('rivalBack','home','Main menu',()=>goHome(3))
  ];
  panel('rivalSetup','Rival Arena',body,items,()=>goHome(3),selected);
}
function afterRivalSetting(row){
  saveRivalPrefs();persist();sfx.uiTick();rivalSetup(row,true);
}
