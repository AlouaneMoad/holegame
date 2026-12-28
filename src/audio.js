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
/* Cartoon-cartoon vocal formant synth. No recordings — just vowels, pitch and panic. */
let lastScreamAt = -9;
function synthScream(vol = 0.18, variant = 0, pitch = 1) {
  if (!actx || actx.state !== 'running' || save.muted) return;
  if (actx.currentTime - lastScreamAt < 0.14) return;
  lastScreamAt = actx.currentTime;
  vol = Math.max(0.025, Math.min(0.34, vol)); pitch = Math.max(0.65, Math.min(1.75, pitch));
  const t0 = actx.currentTime + 0.005, dur = 0.36 + (variant % 3) * 0.07 + Math.random() * 0.12;
  const out = actx.createGain();
  out.gain.setValueAtTime(0.0001, t0);
  out.gain.exponentialRampToValueAtTime(vol, t0 + 0.045);
  out.gain.setValueAtTime(vol, t0 + dur * 0.56);
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  out.connect(master);
  const forms = variant % 3 === 1
    ? [[430, 1.1, 1], [2050, 1.5, 1], [2950, 1.8, .55]]
    : variant % 3 === 2
      ? [[530, 1, .85], [920, 1.1, .95], [2500, 1.4, .45]]
      : [[750, 1, 1], [1220, 1.25, .72], [2800, 1.5, .4]];
  const base = (variant % 3 === 1 ? 530 : variant % 3 === 2 ? 410 : 620) * pitch;
  const osc = actx.createOscillator(); osc.type = variant % 2 ? 'sawtooth' : 'square';
  osc.frequency.setValueAtTime(base * 0.82, t0);
  osc.frequency.exponentialRampToValueAtTime(base * 1.9, t0 + dur * 0.22);
  osc.frequency.exponentialRampToValueAtTime(base * 1.36, t0 + dur * 0.6);
  osc.frequency.exponentialRampToValueAtTime(base * 0.68, t0 + dur);
  for (const [f, q, g] of forms) {
    const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * pitch; bp.Q.value = q * 2.2;
    const fg = actx.createGain(); fg.gain.value = g * 0.9;
    osc.connect(bp); bp.connect(fg); fg.connect(out);
  }
  const lfo = actx.createOscillator(), lg = actx.createGain();
  lfo.type = 'sine'; lfo.frequency.value = 19 + pitch * 8 + Math.random() * 7; lg.gain.value = 22 * pitch;
  lfo.connect(lg); lg.connect(osc.frequency); lfo.start(t0); lfo.stop(t0 + dur + 0.03);
  osc.start(t0); osc.stop(t0 + dur + 0.03);
  const buf = getNoise();
  if (buf) {
    const src = actx.createBufferSource(); src.buffer = buf;
    const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2300 * pitch; bp.Q.value = 0.85;
    const ng = actx.createGain();
    ng.gain.setValueAtTime(0.0001, t0); ng.gain.linearRampToValueAtTime(vol * 0.32, t0 + 0.05); ng.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.85);
    src.connect(bp); bp.connect(ng); ng.connect(master); src.start(t0); src.stop(t0 + dur + 0.03);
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
function updateScore(){
  if(!actx||actx.state!=='running')return;
  if(!scoreBus)buildScore();
  const now=actx.currentTime;
  const active=state==='playing',chaining=active&&elapsed-lastEatAt<2.1;
  const hot=chaining&&streak>=5,blaze=chaining&&streak>=11;
  const urgent=active&&timeLeft<=10&&mode!=='rival';
  const tier=blaze?3:hot?2:1;
  const level=save.muted||!save.music||document.hidden?0:(save.volume==null?1:save.volume)*(active?.63:sceneMode==='menu'?.32:.13);
  if(level!==scoreVolume||lastScoreTier!==tier){
    scoreBus.gain.setTargetAtTime(level,now,.13);scoreVolume=level;lastScoreTier=tier;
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
