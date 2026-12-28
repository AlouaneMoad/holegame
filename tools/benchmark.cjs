// Measure settled game frames under Chromium, excluding level construction.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1920,height:1080}});
  p.on('pageerror',console.error);
  await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  console.log(await p.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}));
  for(const [quality,n] of [['Auto',1],['Auto',50],['Cinematic',1],['Cinematic',50],['Performance',50]]){
    const stats=await p.evaluate(async ([quality,n])=>{
      __HC.save.quality=quality;window.dispatchEvent(new Event('resize'));__HC.startLevel(n);
      let deltas=[],previous=0,start=0;
      await new Promise(resolve=>requestAnimationFrame(function frame(now){
        if(!start)start=now;
        if(now-start>3700&&previous)deltas.push(now-previous);
        previous=now;
        if(now-start>7450)resolve();else requestAnimationFrame(frame);
      }));
      const {post,calls,tris,scale}=__HC.info;
      return {quality,n,scale,post,calls,tris,fps:+(1000*deltas.length/deltas.reduce((a,b)=>a+b)).toFixed(1),p95ms:+deltas.sort((a,b)=>a-b)[Math.floor(.95*deltas.length)].toFixed(1)};
    },[quality,n]);
    console.log(JSON.stringify(stats));
  }
 }finally{await browser.close()}
})();
