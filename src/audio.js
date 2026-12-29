/* ---------------- audio (100% synthesised, no files) ---------------- */
let actx = null, master = null;
function initAudio() {
  if (actx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();
    master = actx.createGain();
    master.gain.value = save.muted ? 0.0001 : 0.55 * (save.volume == null ? 1 : save.volume);
    const comp = actx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 20; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
    master.connect(comp); comp.connect(actx.destination);
  } catch (e) { actx = null; }
}
function resumeAudio() { if (actx && actx.state === 'suspended') actx.resume().catch(() => {}); }
function unlockAudio() { initAudio(); resumeAudio(); }
function setMute(m) {
  save.muted = m; persist();
  if (master) master.gain.value = m ? 0.0001 : 0.55 * (save.volume == null ? 1 : save.volume);
  updateSoundUI();
}
function setVolume(v) {
  save.volume = clamp(v, 0, 1); persist();
  if (master && !save.muted) master.gain.setTargetAtTime(0.55 * save.volume, actx.currentTime, .04);
}
let noiseBuf = null;
function getNoise() {
  if (noiseBuf || !actx) return noiseBuf;
  const len = Math.floor(actx.sampleRate * 0.35);
  noiseBuf = actx.createBuffer(1, len, actx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
function tone(freq, dur, type = 'sine', vol = 0.25, when = 0, slideTo = null) {
  if (!actx || actx.state !== 'running' || save.muted) return;
  const t0 = actx.currentTime + when;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, freq), t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + Math.min(0.025, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.04);
}
function noiseBurst(dur = 0.15, vol = 0.2, freq = 500, when = 0, q = 0.8) {
  if (!actx || actx.state !== 'running' || save.muted) return;
  const buf = getNoise(); if (!buf) return;
  const t0 = actx.currentTime + when;
  const src = actx.createBufferSource(); src.buffer = buf;
  const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q;
  const g = actx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0); src.stop(t0 + dur + 0.03);
}
/* Soft cartoon voices: warm triangle "eek / aah / whoa / yip" vowels with a gentle
   formant blend and a hint of breath. Far friendlier than the old buzzy saw/square yelp. */
let lastScreamAt = -9;
function synthScream(vol = 0.16, variant = 0, pitch = 1) {
  if (!actx || actx.state !== 'running' || save.muted) return;
  if (actx.currentTime - lastScreamAt < 0.12) return;
  lastScreamAt = actx.currentTime;
  vol = Math.max(0.02, Math.min(0.26, vol)); pitch = Math.max(0.7, Math.min(1.6, pitch));
  const kind = ((variant % 4) + 4) % 4;
  const t0 = actx.currentTime + 0.008;
  const dur = [0.2, 0.28, 0.24, 0.16][kind] * (0.9 + Math.random() * 0.22);
  const out = actx.createGain();
  out.gain.setValueAtTime(0.0001, t0);
  out.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
  out.gain.setValueAtTime(vol * 0.82, t0 + dur * 0.55);
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  out.connect(master);
  const base = [640, 480, 420, 700][kind] * pitch;
  const osc = actx.createOscillator();
  osc.type = 'triangle';
  const f = osc.frequency;
  if (kind === 0) {        // "eek!" — quick upward chirp
    f.setValueAtTime(base * 0.8, t0);
    f.exponentialRampToValueAtTime(base * 1.75, t0 + dur * 0.32);
    f.exponentialRampToValueAtTime(base * 1.2, t0 + dur);
  } else if (kind === 1) { // "aah!" — starts bright, sags away
    f.setValueAtTime(base * 1.25, t0);
    f.exponentialRampToValueAtTime(base * 1.45, t0 + dur * 0.16);
    f.exponentialRampToValueAtTime(base * 0.74, t0 + dur);
  } else if (kind === 2) { // "whoa!" — rises then settles
    f.setValueAtTime(base * 0.82, t0);
    f.exponentialRampToValueAtTime(base * 1.55, t0 + dur * 0.5);
    f.exponentialRampToValueAtTime(base * 1.05, t0 + dur);
  } else {                 // "yip!" — short startled hop
    f.setValueAtTime(base * 1.05, t0);
    f.exponentialRampToValueAtTime(base * 1.85, t0 + dur * 0.3);
    f.exponentialRampToValueAtTime(base * 0.95, t0 + dur);
  }
  // gentle natural vibrato (not a buzzy ring-mod)
  const lfo = actx.createOscillator(), lg = actx.createGain();
  lfo.type = 'sine'; lfo.frequency.value = 5.2 + Math.random() * 2.6;
  lg.gain.value = base * (0.02 + Math.random() * 0.012);
  lfo.connect(lg); lg.connect(f); lfo.start(t0); lfo.stop(t0 + dur + 0.03);
  // vowel formants, rolled off softly so the voice stays round and cute
  const vowels = [
    [[650, 5, .9], [1250, 7, .6], [2600, 9, .25]],
    [[880, 5, .85], [1450, 6, .5], [2700, 9, .18]],
    [[540, 4, .95], [980, 5, .5], [2450, 8, .16]],
    [[720, 6, .9], [1750, 8, .45], [2600, 9, .16]]
  ][kind];
  for (const [hz, q, g] of vowels) {
    const bp = actx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = hz * pitch; bp.Q.value = q;
    const fg = actx.createGain(); fg.gain.value = g;
    osc.connect(bp); bp.connect(fg); fg.connect(out);
  }
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.value = 1700 * pitch; lp.Q.value = 0.4;
  const dg = actx.createGain(); dg.gain.value = 0.28;
  osc.connect(lp); lp.connect(dg); dg.connect(out);
  osc.start(t0); osc.stop(t0 + dur + 0.04);
  // a little breath on top so it reads as a voice, not a synth beep
  const buf = getNoise();
  if (buf) {
    const src = actx.createBufferSource(); src.buffer = buf;
    const nf = actx.createBiquadFilter(); nf.type = 'bandpass';
    nf.frequency.value = 1500 * pitch; nf.Q.value = 0.7;
    const ng = actx.createGain();
    ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.linearRampToValueAtTime(vol * 0.14, t0 + 0.035);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.8);
    src.connect(nf); nf.connect(ng); ng.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.03);
  }
}
const sfx = {
  click() { tone(540, 0.055, 'triangle', 0.13); tone(810, 0.07, 'triangle', 0.1, 0.025); },
  eatSmall(r, streak) {
    const base = 1 + Math.max(0, 0.42 - r) * 0.7;
    const step = Math.min(streak - 1, 20) * 0.055;
    const f = (420 + r * 260) * base * (1 + step);
    const vol = 0.16 + Math.min(.06, streak * 0.005);
    tone(f, 0.085, 'sine', vol, 0, f * 1.9);
    if (streak >= 2) tone(f * 1.5, 0.06, 'triangle', vol * .45, 0.045);
    if (streak >= 4) tone(f * 2, 0.07, 'sine', vol * .28, 0.085);
    if (streak >= 8) tone(f * 2.5, 0.08, 'triangle', vol * .22, 0.12);
  },
  eatBig(r, streak) {
    const f = 68 + 46 / Math.max(0.8, r);
    const step = Math.min(streak - 1, 20) * 0.022;
    tone(f * 1.5, 0.24, 'sine', 0.36, 0, f * 0.5);
    noiseBurst(0.18, 0.24, 420);
    tone(620 * (1 + step), 0.13, 'triangle', 0.13, 0.06, 900 * (1 + step));
    if (streak >= 4) tone(1240 * (1 + step), 0.1, 'sine', 0.07, 0.1);
  },
  star(i) { tone(700 + i * 210, 0.2, 'triangle', 0.2, 0, 980 + i * 230); tone((700 + i * 210) * 2, 0.14, 'sine', 0.06, 0.02); },
  newBest() { [1046.5, 1318.5, 1568].forEach((n, i) => tone(n, 0.18, 'triangle', 0.14, i * 0.07)); },
  chainBreak() { tone(420, 0.26, 'triangle', 0.09, 0, 140); noiseBurst(0.18, 0.05, 700); },
  chainMilestone(tier = 1) {
    const base = [880, 1046.5, 1174.7, 1318.5][Math.min(3, tier - 1)];
    [1, 1.25, 1.5, 2].forEach((m, i) => tone(base * m, 0.15, 'triangle', 0.13 - i * 0.015, i * 0.055));
  },
  chainTier() { tone(1318.5, 0.1, 'sine', 0.09); tone(1760, 0.12, 'sine', 0.07, 0.05); },
  pulseReady() { tone(880, 0.09, 'sine', 0.08); tone(1320, 0.13, 'sine', 0.07, 0.07); },
  heartbeat() { tone(68, 0.11, 'sine', 0.24, 0, 46); tone(58, 0.1, 'sine', 0.16, 0.16, 40); },
  rivalEat(big = false) { tone(big ? 190 : 300, big ? .16 : .07, 'triangle', big ? .11 : .055, 0, big ? 90 : 420); },
  rivalLead(up = true) {
    if (up) { tone(784, .13, 'triangle', .15); tone(1046.5, .2, 'triangle', .15, .1); }
    else { tone(523, .13, 'triangle', .11); tone(392, .2, 'triangle', .11, .1); }
  },
  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => { tone(n, 0.26, 'triangle', 0.24, i * 0.105); tone(n * 2, 0.18, 'sine', 0.08, i * 0.105); });
    tone(1318.5, 0.55, 'sine', 0.16, 0.46);
    noiseBurst(0.5, 0.06, 5000, 0.4, 0.5);
  },
  lose() {
    tone(330, 0.28, 'triangle', 0.16, 0, 250); tone(247, 0.34, 'triangle', 0.16, 0.2, 185); tone(165, 0.52, 'sine', 0.2, 0.42, 110);
  },
  unlock() { tone(660, 0.12, 'triangle', 0.16); tone(990, 0.18, 'triangle', 0.14, 0.09); },
  deny() { tone(180, 0.12, 'square', 0.06, 0, 140); },
  scream(vol=0.18, variant=Math.floor(Math.random()*6), pitch=1) { synthScream(vol, variant, pitch); },
  pulse() {
    if (!actx || actx.state !== 'running' || save.muted) return;
    noiseBurst(0.42, 0.15, 1900, 0, 1.2); noiseBurst(0.3, 0.1, 380, 0.04, 0.6);
    tone(180, 0.36, 'sawtooth', 0.07, 0, 58);
  },
  xpTick() { tone(920, 0.045, 'triangle', 0.045); tone(1380, 0.05, 'sine', 0.03, 0.018); },
  levelUp(level=2) {
    const notes=[523.25,659.25,783.99,1046.5,1318.5];
    notes.forEach((n,i)=>{ tone(n,0.28,'triangle',0.18,i*.075, n*1.004); tone(n*2,0.18,'sine',0.055,i*.075); });
    tone(261.6+Math.min(220,(level||2)*22),0.6,'triangle',0.09,0.2);
    noiseBurst(0.45,0.045,6500,0.32,0.5);
  },
  skinUnlock() { [1568,1976,2637].forEach((f,i)=>tone(f,0.22,'sine',0.07,i*.055)); },
  story() { tone(392,0.36,'sine',0.11); tone(523.25,0.46,'triangle',0.08,0.12); tone(659.25,0.62,'sine',0.06,0.24); },
  tumble() { tone(640,0.3,'triangle',0.09,0,210); noiseBurst(0.2,0.08,1400,0,1); },
  horn(vol=0.07, kind=0) {
    if (!actx || actx.state !== 'running' || save.muted) return;
    const t0=actx.currentTime, fs=kind?[311.1,370]:[349.2,440];
    for(const f of fs){
      const osc=actx.createOscillator(), g=actx.createGain(), lp=actx.createBiquadFilter();
      osc.type='sawtooth'; osc.frequency.value=f; lp.type='lowpass'; lp.frequency.value=1350;
      const d=kind?0.42:0.26;
      g.gain.setValueAtTime(0.0001,t0); g.gain.linearRampToValueAtTime(vol,t0+0.025); g.gain.setValueAtTime(vol,t0+d*0.7); g.gain.exponentialRampToValueAtTime(0.0001,t0+d);
      osc.connect(lp); lp.connect(g); g.connect(master); osc.start(t0); osc.stop(t0+d+0.04);
    }
  },
  birds(vol=0.045) {
    if (!actx || actx.state !== 'running' || save.muted) return;
    const t0=actx.currentTime;
    for(let i=0;i<3;i++){
      const b=3600+Math.random()*1500, w=i*0.11+Math.random()*0.04, o=actx.createOscillator(), g=actx.createGain();
      o.type='sine'; o.frequency.setValueAtTime(b,t0+w); o.frequency.exponentialRampToValueAtTime(b*1.38,t0+w+0.045); o.frequency.exponentialRampToValueAtTime(b*0.86,t0+w+0.11);
      g.gain.setValueAtTime(0.0001,t0+w); g.gain.linearRampToValueAtTime(vol,t0+w+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t0+w+0.13);
      o.connect(g); g.connect(master); o.start(t0+w); o.stop(t0+w+0.16);
    }
  },
  radio(vol=0.045) {
    if (!actx || actx.state !== 'running' || save.muted) return;
    const steps=[0,3,7,12,7,3];
    steps.forEach((s,i)=>tone(523.25*2**(s/12),0.075,'sine',vol,i*0.075));
  },
  siren(vol=0.055) {
    if (!actx || actx.state !== 'running' || save.muted) return;
    const t0=actx.currentTime;
    for(let i=0;i<2;i++){ const o=actx.createOscillator(), g=actx.createGain(); o.type='sine'; o.frequency.setValueAtTime(620,t0+i*.47); o.frequency.linearRampToValueAtTime(860,t0+i*.47+.34); g.gain.setValueAtTime(0.0001,t0+i*.47); g.gain.linearRampToValueAtTime(vol,t0+i*.47+.09); g.gain.exponentialRampToValueAtTime(0.0001,t0+i*.47+.42); o.connect(g); g.connect(master); o.start(t0+i*.47); o.stop(t0+i*.47+.46); }
  },
  uiTick() { tone(470, 0.04, 'triangle', 0.07); },
  go() { tone(784,0.16,'triangle',0.2); tone(1046.5,0.3,'triangle',0.18,0.12); },
  countdown(final) { tone(final?880:523.25, final?0.32:0.11, 'triangle', 0.17); }
};
/* Sparse, distance-softened ambience so the city never feels like a diorama. */
let ambientNext=0;
function ambientCue(){
  if(!actx||save.muted||!curTheme)return;
  const r=Math.random(), th=curTheme;
  if(isNightTheme(th)){
    if(r<.32)sfx.siren(.045); else if(r<.68)sfx.horn(.045,1); else sfx.radio(.035);
  }else if(isWaterTheme(th)){
    if(r<.5)sfx.birds(.055); else sfx.horn(.045,1);
  }else if(['desert','west','dino'].includes(th.id)){
    if(r<.42)sfx.horn(.038,1); else sfx.birds(.032);
  }else if(['alpine','aurora','lunar','cloud','olympus'].includes(th.id)){
    if(r<.5)sfx.radio(.03); else sfx.birds(.035);
  }else{
    if(r<.5)sfx.birds(.045); else if(r<.82)sfx.horn(.045); else sfx.radio(.03);
  }
}
function vibrate(ms) {
  if(!save.rumble)return;
  try {
    const motor=activePad?.vibrationActuator;
    if(motor?.playEffect){
      motor.playEffect('dual-rumble',{duration:ms*2,strongMagnitude:Math.min(.7,ms/50),weakMagnitude:Math.min(.42,.16+ms/140)}).catch(()=>{try{if(motor.pulse)motor.pulse(ms*2)}catch(e){}});
    }else if(device==='touch')navigator.vibrate?.(ms);
  }catch(e){}
}

// Original procedural score. Schedule in audio time so a slow graphics frame
// never stretches a note. The bass and percussion join as a chain builds.
let scoreBus=null,scoreFilter=null,beatTime=0,eighth=0,scoreVolume=-1,lastScoreTier=0;
function buildScore(){
  scoreBus=actx.createGain();
  scoreBus.gain.value=0;
  scoreFilter=actx.createBiquadFilter();
  scoreFilter.type='lowpass';scoreFilter.frequency.value=1200;scoreFilter.Q.value=.55;
  scoreFilter.connect(scoreBus);scoreBus.connect(master);
  const tap=actx.createDelay(1),wet=actx.createGain();
  tap.delayTime.value=.394;wet.gain.value=.155;
  scoreFilter.connect(tap);tap.connect(wet);wet.connect(scoreBus);
  beatTime=actx.currentTime+.04;
}
function voice(key,when,life,gain,type='triangle',attack=.018,detune=0){
  const osc=actx.createOscillator(),amp=actx.createGain(),hz=440*2**((key-69)/12);
  osc.type=type;osc.frequency.value=hz;osc.detune.value=detune;
  amp.gain.setValueAtTime(.0001,when);
  amp.gain.linearRampToValueAtTime(gain,when+attack);
  amp.gain.exponentialRampToValueAtTime(.0001,when+life);
  osc.connect(amp);amp.connect(scoreFilter);osc.start(when);osc.stop(when+life+.05);
}
function percussion(when,hit){
  const amp=actx.createGain();
  amp.gain.setValueAtTime(.0001,when);
  amp.gain.linearRampToValueAtTime(hit?.14:.044,when+.004);
  amp.gain.exponentialRampToValueAtTime(.0001,when+(hit?.245:.115));
  if(hit){
    const osc=actx.createOscillator();
    osc.type='sine';osc.frequency.setValueAtTime(130,when);osc.frequency.exponentialRampToValueAtTime(42,when+.138);
    osc.connect(amp);amp.connect(scoreBus);osc.start(when);osc.stop(when+.27);
  }else{
    const noise=actx.createBufferSource(),filter=actx.createBiquadFilter();
    noise.buffer=getNoise();filter.type='bandpass';filter.frequency.value=5100;
    noise.connect(filter);filter.connect(amp);amp.connect(scoreBus);noise.start(when);noise.stop(when+.124);
  }
}
// Collapse simultaneous bites by instrument. Each group plays on the next
// subdivision of the existing score, with a short tail if the player keeps moving.
const riffs=new Map();
let scoreDip=0;
function scoreBite(o){
  if(!save.music||save.muted||mode!=='chaos')return;
  const key=mutationType(o)||'tick';
  riffs.set(key,Math.min(4,(riffs.get(key)||0)+1));
}
function playBites(notes,when,step){
  for(const [key,count] of riffs){
    const intensity=.075+count*.021;
    if(key==='turbo')voice(notes[0]-5,when,.55,intensity*1.52,'triangle',.009);
    else if(key==='tornado')percussion(when,step%2===0);
    else if(key==='void'){
      for(let k=1;k<4;k++)voice(notes[k]-12,when,1.11,intensity*.8,'triangle',.039);
    }else if(key==='magnet'){
      voice(notes[2]+12,when,.32,intensity,'sine',.003,4);
      voice(notes[4]+12,when+.074,.26,intensity*.66,'sine',.01);
    }else if(key==='sugar'){
      voice(notes[1+step%4]+12,when,.42,intensity,'triangle',.006);
      voice(notes[1+step%4]+24,when+.03,.23,intensity*.38,'sine',.012);
    }else voice(notes[1+(step+count)%4],when,.18,.062,'sine',.008);
  }
  riffs.clear();
}
function playDropSound(){
  if(!actx||save.muted)return;
  scoreDip=actx.currentTime+.17;
  noiseBurst(.19,.12,7200);noiseBurst(.31,.23,360,.13);
  tone(148,.81,'sine',.48,.14,32);
  tone(295,.39,'triangle',.18,.14,66);
}
function updateScore(){
  if(!actx||actx.state!=='running')return;
  if(!scoreBus)buildScore();
  const now=actx.currentTime;
  const active=state==='playing',chaining=active&&elapsed-lastEatAt<2.1;
  const hot=chaining&&streak>=5,blaze=chaining&&streak>=11;
  const urgent=active&&timeLeft<=10&&mode!=='rival';
  const tier=blaze?3:hot?2:1;
  if(!active||!save.music||save.muted)riffs.clear();
  const level=save.muted||!save.music||document.hidden||now<scoreDip?0:(save.volume==null?1:save.volume)*(active?.63:sceneMode==='menu'?.32:.13);
  if(level!==scoreVolume||lastScoreTier!==tier){
    scoreBus.gain.setTargetAtTime(level,now,now<scoreDip?.016:.13);scoreVolume=level;lastScoreTier=tier;
    scoreFilter.frequency.setTargetAtTime(active?(blaze?3300:hot?2650:2350)+(urgent?250:0):920,now,.21);
  }
  if(!level)return;
  if(active&&sceneMode==='game'&&now>ambientNext){
    ambientNext=now+3.4+Math.random()*4.6;
    ambientCue();
  }
  if(beatTime<now-.04)beatTime=now+.055;
  const duration=60/(mode==='rush'&&active?128:112)/2;
  const harmony=[[38,53,60,64,69],[34,53,57,62,65],[41,55,60,64,69],[36,55,62,64,67],
                 [38,53,57,64,72],[31,53,58,62,69],[34,53,60,65,69],[36,55,60,62,69]];
  while(beatTime<now+.135){
    const bar=Math.floor(eighth/8),step=eighth%8;
    const notes=harmony[bar%8];
    if(active&&riffs.size)playBites(notes,beatTime,step);
    if(step===0){
      for(let i=1;i<5;i++){
        voice(notes[i],beatTime,3.85,.055,'triangle',.29);
        voice(notes[i],beatTime,3.12,.029,'sine',.39,i%2?-7:6);
      }
    }
    if(active){
      if([0,3,4,7].includes(step))voice(notes[0]+(step===7?12:0),beatTime,.58,.155,'triangle',.012);
      if(step===0||step===4||(hot&&step%2===0))percussion(beatTime,true);
      if(step===2||step===6||(hot&&step%2===1))percussion(beatTime,false);
    }
    if(step===3||step===6||(hot&&[1,4,7].includes(step))){
      const degree=1+((step*3+bar+Math.floor(eighth/32))%4);
      voice(notes[degree]+12,beatTime,.75,active?.054:.038,'sine',.017);
    }
    if(blaze&&step%2===1)voice(notes[4]+24,beatTime,.34,active?.032:.0,'square',.008);
    if(urgent&&step%2===0)percussion(beatTime,true);
    eighth++;beatTime+=duration;
  }
}
