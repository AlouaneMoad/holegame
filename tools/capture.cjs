const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
const file=pathToFileURL(path.resolve('index.html')).href;
const out='.impeccable/review/';
const notes={};
(async()=>{
const browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader']});
try{
for(const [name,width,height] of [['desktop',1920,1080],['mobile',390,844],['laptop',1366,768],['wide',1920,820],['compact',844,390]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:['mobile','compact'].includes(name)});
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,1400))});
 p.on('pageerror',e=>console.log('ERROR',e.message));
 await p.goto(file);
 await p.waitForFunction(()=>document.fonts.status==='loaded'&&document.querySelector('#art').complete&&window.__HC);
 const key=k=>p.keyboard.press(k);
 const capture=async(suffix,wait=230)=>{
  await p.waitForTimeout(wait);
  const label=name+(suffix?'-'+suffix:'');
  notes[label]=await p.evaluate(()=>{
   const list=Array.from(document.querySelectorAll('h1,h2,button,.choice,.wordmark,.postcard,#prompts,#homeStatus,.mission,.timer,.score,#radar,#tip,#contents,#heading,.panelShell,.titleMenu,nav,.utilities,#stageInfo,.mapShell'));
   return list.filter(e=>e.offsetWidth>0).map(e=>{
    const r=e.getBoundingClientRect(),l=r.left,t=r.top,w=r.width,h=r.height;
    return [e.id||e.className.baseVal||e.className||e.tagName,e.innerText?.trim().replaceAll('\n',' ').slice(0,34),...[l,t,w,h].map(Math.round),getComputedStyle(e).fontSize,Math.max(0,e.scrollWidth-e.clientWidth),Math.max(0,e.scrollHeight-e.clientHeight)];
   })
  });
  const flaws=notes[label].filter(([id,text,l,t,w,h,size,dx,dy])=>l< -1||t< -1||l+w>width+1||t+h>height+1||dx>6||dy>4);
  console.log(label,JSON.stringify(flaws).slice(0,300));
  if(['desktop','mobile'].includes(name)||!suffix)await p.screenshot({path:out+label+'.png'});
 };
 await capture('');
 if(name==='wide'){await p.close();continue}
 await p.click('#levelsBtn');await capture('map');
 await key('Escape');await p.click('#settingsBtn');await capture('settings');
 await key('Escape');await p.click('#howBtn');await capture('guide');
 await key('Escape');await p.click('#rushBtn');await capture('rush');
 await key('Escape');await p.click('#playBtn');await capture('game',1050);
 console.log(await p.evaluate(()=>__HC.info));
 await key('Escape');await capture('pause');
 if(name==='desktop'){
  await p.evaluate(()=>__HC.startRush());await capture('run',900);
  await p.evaluate(()=>__HC.startLevel(50));await capture('final',900);
  await p.evaluate(()=>{__HC.startLevel(1);__HC.auto(true)});
  await p.waitForFunction(()=>__HC.info.state==='won',null,{timeout:40000});await capture('won',920);
 }
 await p.close();
}
}finally{fs.writeFileSync(out+'layouts.json',JSON.stringify(notes,null,2));await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
