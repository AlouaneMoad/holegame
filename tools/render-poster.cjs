// Re-render the cover from the shipped in-engine boss, city illustration and wordmark.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
process.chdir(path.resolve(__dirname,'..'));
(async()=>{
  const browser=await chromium.launch({channel:'chromium',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:2560,height:1440},offline:true,reducedMotion:'reduce'});
    page.on('pageerror',e=>{throw e});
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    await page.waitForFunction(()=>window.__HC&&document.getElementById('art').naturalWidth>0);
    await page.addStyleTag({content:`
      #mainMenu,.utilities,#homeStatus,#prompts,#homeProfile,#embers{display:none!important}
      .titleMenu{top:46%;left:4.55%;width:35.2%}
      .titleMenu h1{width:100%;margin:0}
      .wordmark{filter:drop-shadow(0 25px 35px #080116bb)}
      .edition{margin-top:1.5em;margin-inline:7%;color:#85fcff;font:italic 800 3.8vh/1 Race;letter-spacing:.26em;text-align:center;text-transform:uppercase;transform:skew(-4deg)}
    `});
    await page.evaluate(async()=>{
      const tag=document.createElement('div');tag.className='edition';tag.textContent='Chaos Mode';
      document.querySelector('.titleMenu').append(tag);
      await document.fonts.ready;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    });
    const target='assets/overdrive.png';
    await page.screenshot({path:target});
    console.log(target,fs.statSync(target).size,'bytes');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
