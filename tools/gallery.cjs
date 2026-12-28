// Render the world select artwork using the game's own camera and models.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
process.chdir(path.resolve(__dirname,'..'));
execFileSync(process.execPath,['tools/build.cjs','--gallery']);
const html='.impeccable/gallery.html';
fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace('// TEST_HOOK',`
window.previewWorld=n=>{
  save.quality='Cinematic';refreshSize();
  mode='campaign';buildScene(LEVELS[n-1]);
  well.visible=markers.visible=shards.visible=false;
  field.value.set(0,0,0,0);
  camFocus.x=hole.x=0;camFocus.z=hole.z=0;
  camFocus.r=hole.r=2;updateGameCamera(0,true);
  renderScene(); return canvas.toDataURL('image/png').split(',')[1];
}`));
(async()=>{
const browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:896,height:416}});
 let errors=[];
 p.on('pageerror',e=>{console.error(e);errors.push(e)});
 p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,1500));errors.push(m.text())}});
 await p.goto(pathToFileURL(path.resolve(html)).href);
 console.log(await p.evaluate(()=>window.__HC?.info));
 let i=0;
 for(const n of [4,10,14,18,23,29,35,39,44,50]){
   const data=await p.evaluate(n=>previewWorld(n),n);
   if(errors.length)throw Error('Preview did not render');
   fs.writeFileSync('.impeccable/review/district-'+i+'.png',Buffer.from(data,'base64'));
   console.log('World',++i,'level',n);
 }
 execFileSync('ffmpeg',['-y','-hide_banner','-loglevel','error','-i','.impeccable/review/district-%d.png','-vf','scale=768:356:flags=lanczos,tile=2x5','-frames:v','1','-c:v','libwebp','-quality','90','assets/worlds.webp']);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
