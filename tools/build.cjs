// Dependency-free offline release builder. Run with node tools/build.cjs.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
process.chdir(path.resolve(__dirname,'..'));
const read = p => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/,'');
const data = (p, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(p).toString('base64');
const parts = ['campaign','progression','models','engine','districts','scenery','gravity','physics','crowd','rivals','audio','bosses','chaos','haven','replay','interface','controls','game'];
const code = parts.map(k => '\n// '+k+'.js\n'+read('src/'+k+'.js')).join('\n');
const script = "(function(){\n'use strict';\n"+code+"\n})();";
new vm.Script(script);
const fonts=['barlow','barlow-condensed'];
const notices = fonts.map(f => read('assets/fonts/'+f+'-LICENSE.txt')).join('\n');
const css = fonts.map((f,i) => `@font-face{font-family:${i?'Race':'Body'};font-weight:${i?800:600};font-style:normal;font-display:swap;src:url(${data('assets/fonts/'+f+'.woff2','font/woff2')}) format('woff2')}`).join('\n')+'\n'+read('src/style.css');
const html=read('src/shell.html').replace('/*STYLE*/',()=>css+'\n'+read('src/chaos.css'))
 .replace('<!--WORDMARK-->',()=>read('src/wordmark.svg'))
 .replace('<!--SYMBOLS-->',()=>read('src/symbols.svg'))
 .replace('KEY_ART',()=>data('assets/key-art.webp','image/webp'))
 .replace('WORLD_ART',()=>process.argv.includes('--gallery')?'none':data('assets/worlds.webp','image/webp'))
 .replace('<!--SCRIPT-->',()=>`<!--\n${notices.replaceAll('--','- -')}\n-->\n<script>${read('src/vendor/three.min.js')}</script>\n<script>${script}</script>`);
fs.writeFileSync(process.argv.includes('--gallery')?'.impeccable/gallery.html':'index.html',html);
console.log('Hole City • standalone release • '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB');
