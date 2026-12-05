modules["sound.js"]=(()=>{
// Laboratory acoustics. Decode only a requested sound, after a user gesture.
const {sampleRate, samples, ensureSamples}=modules["sound-samples.js"];
const {scheduleDecayCounts}=modules["decay-acoustics.js"];

let ctx=null,master=null,enabled=false,volume=.55,timerVoice=null,timerHz=0,samplesRequested=false;
const buffers=new Map(),voices=new Set(),recent=new Map();
function primeSamples(){
  if(samplesRequested||typeof ensureSamples!=='function')return;
  samplesRequested=true;
  ensureSamples().then(loaded=>{if(loaded)buffers.clear();}).catch(()=>{samplesRequested=false;});
}
try {
  const preference=localStorage.getItem('physlab:sound:v1');
  enabled=preference==='1';
  const saved=localStorage.getItem('physlab:volume:v1');
  if(saved!==null&&saved.trim()!==''&&Number.isFinite(Number(saved))){
    volume=Math.min(1,Math.max(0,Number(saved)));
    // Before the silent default, changing only the volume left the sound switch unset.
    if(preference===null)enabled=true;
  }
}catch{}
function isSoundEnabled(){return enabled;}
function soundVolume(){return volume;}
function save(key,val){try{localStorage.setItem(key,String(val));}catch{}}
function wakeSound(){
  if(!enabled||!volume||typeof window==='undefined'||document.hidden)return null;
  primeSamples();
  const Ctor=window.AudioContext||window.webkitAudioContext;
  if(!Ctor)return null;
  try{
    if(!ctx){ctx=new Ctor();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination);}
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
    return ctx;
  }catch{return null;}
}
function stopVoice(source){if(source){try{source.stop();}catch{}}}
function stopLabSounds(){
  stopAcousticSequence();stopDecaySound();
  for(const voice of voices)stopVoice(voice);
  timerVoice=null;timerHz=0;
}
function setSoundEnabled(next){
  enabled=Boolean(next);save('physlab:sound:v1',enabled?'1':'0');
  if(!enabled){stopLabSounds();if(master)master.gain.value=0;}
  else{primeSamples();if(master)master.gain.value=volume;}
}
function setSoundVolume(next){
  if(!Number.isFinite(next))return;
  volume=Math.min(1,Math.max(0,next));save('physlab:volume:v1',volume);
  save('physlab:sound:v1',enabled?'1':'0');
  if(master)master.gain.value=enabled?volume:0;
  if(!volume)stopLabSounds();
}
function bufferFor(c,key){
  if(buffers.has(key))return buffers.get(key);
  let buffer;
  if(Object.hasOwn(samples,key)){
    const raw=atob(samples[key]),n=raw.length/2;
    buffer=c.createBuffer(1,n,sampleRate);
    const a=buffer.getChannelData(0);
    for(let i=0;i<n;i++){
      const word=raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8);
      a[i]=(word>=32768?word-65536:word)/32768;
    }
  }else{
    const hz=key==='tape25'?25:key==='tape50'?50:0;
    const seconds=hz?1/hz:key==='slide'?.17:.006;
    buffer=c.createBuffer(1,Math.round(seconds*sampleRate),sampleRate);
    const a=buffer.getChannelData(0);
    let low=0;
    for(let i=0;i<a.length;i++){
      const t=i/sampleRate,noise=Math.random()*2-1;low+=.16*(noise-low);
      if(hz){
        const ring=Math.sin(2*Math.PI*640*t)+.36*Math.sin(2*Math.PI*1320*t);
        a[i]=Math.min(1,8000*t)*Math.exp(-t*440)*(.44*ring+.24*noise);
      }else if(key==='slide'){
        a[i]=1.3*low*Math.sin(Math.PI*i/a.length)**1.4*(.78+.22*Math.cos(t*155));
      }else a[i]=noise*Math.exp(-t*1150)*Math.min(1,11000*t);
    }
    a[a.length-1]=0;
  }
  buffers.set(key,buffer);return buffer;
}
function voice(key,level=.5,options={}){
  const c=wakeSound();if(!c)return null;
  const source=c.createBufferSource(),gain=c.createGain();
  source.buffer=bufferFor(c,key);source.loop=Boolean(options.loop);
  source.playbackRate.value=options.rate??1;gain.gain.value=level;
  source.connect(gain);gain.connect(master);voices.add(source);
  source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();};
  source.start(c.currentTime+(options.delay??0));
  if(options.duration)source.stop(c.currentTime+options.duration);
  return source;
}
function setTapeSound(hz){
  if(hz!==25&&hz!==50)hz=0;
  if(timerHz===hz&&(!hz||timerVoice))return;
  stopVoice(timerVoice);timerVoice=null;timerHz=0;
  if(hz){timerVoice=voice('tape'+hz,.31,{loop:true});if(timerVoice)timerHz=hz;}
}
const levels={clasp:.42,switchOn:.52,switchOff:.48,drop:.48,metal:.35,roll:.42,strike:.62,slide:.48,geiger:.32};
function soundCue(key,{amount=1,count=1,limit=0}={}){
  if(!enabled||!volume||!Object.hasOwn(levels,key))return;
  const now=performance.now();
  if(limit&&now-(recent.get(key)??-Infinity)<limit)return;
  recent.set(key,now);
  for(let i=0;i<Math.min(5,count);i++)voice(key,levels[key]*Math.max(.12,Math.min(1,amount)),{delay:i*.19});
}
function playCollision(strength=.7){soundCue('strike',{amount:strength});}
let cancelCounts=null;
function stopDecaySound(){
  cancelCounts?.();cancelCounts=null;
}
function startDecaySound(params,from,speed,seed){
  stopDecaySound();
  const c=wakeSound();if(!c)return;
  // Restarting at a different speed reuses the same sample of nuclear lifetimes.
  let state=seed>>>0;
  const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return (state+.5)/4294967296;};
  cancelCounts=scheduleDecayCounts({initial:params.initial,halfLife:params.halfLife,from,speed,random,
    now:()=>c.currentTime,
    emit(delay){const src=voice('geiger',levels.geiger,{delay});return ()=>stopVoice(src);}
  });
}
function previewTape(hz){voice('tape'+(hz===25?25:50),.31,{loop:true,duration:.55});}
if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopLabSounds();});
  window.addEventListener('pagehide',stopLabSounds);
}

// Sub-second echoes share a single audio clock, independent of animation frame rate.
let sequence=null;
function stopAcousticSequence(){
  if(!sequence)return;
  const old=sequence;sequence=null;
  for(const src of old.sources)stopVoice(src);
  old.button.textContent=old.label;old.button.removeAttribute('aria-pressed');
}
function playAcousticSequence(button,x){
  const same=sequence?.button===button;stopAcousticSequence();
  if(same||!Number.isFinite(x))return;
  const c=wakeSound();if(!c)return;
  const which=button.dataset.listen,sources=[],time=c.currentTime+.025;
  function play(buffer,offset,gain){
    const src=c.createBufferSource(),amp=c.createGain();
    src.buffer=buffer;amp.gain.value=gain;
    src.connect(amp);amp.connect(master);sources.push(src);voices.add(src);
    src.onended=()=>{
      voices.delete(src);src.disconnect();amp.disconnect();
      if(sequence?.sources===sources&&src===sources.at(-1))stopAcousticSequence();
    };
    src.start(time+offset);
  }
  const pulse=(dt,level)=>play(bufferFor(c,'geiger'),dt,level);
  function tones(pairs){
    const n=Math.round(sampleRate*.85),b=c.createBuffer(1,n,sampleRate),a=b.getChannelData(0);
    for(let i=0;i<n;i++){
      const t=i/sampleRate,env=Math.min(1,t/.018,(n-1-i)/(.055*sampleRate));
      let v=0;for(const [frequency,amplitude,phase] of pairs)v+=amplitude*Math.sin(2*Math.PI*frequency*t+phase);
      a[i]=v*Math.max(0,env);
    }
    play(b,0,.37);
  }
  if(which==='wallEcho'){pulse(0,.7);pulse(1,.39);pulse(x,.29);}
  else if(which==='cloudEcho'){pulse(0,.66);pulse(x,.36);}
  else if(which==='pulseEcho'){pulse(0,.7);pulse(Math.max(0,x-.012),.45);}
  else if(which==='railBeats'){for(let i=0;i<16;i++)play(bufferFor(c,'metal'),x*i/15,.27);}
  else if(which==='pitch')tones([[x,1,0]]);
  else if(which==='soundIntensity')tones([[68,Math.cos(2*Math.PI*x/5),0]]);
  else if(which==='superposition'){
    // The diagram gives particle displacement ξ. Pressure is −ρc² ∂ξ/∂x.
    tones([[680,2/3,Math.PI-4*Math.PI*x],[340,1/3,Math.PI-2*Math.PI*x]]);
  }
  else return;
  sequence={button,label:button.textContent,sources};
  button.textContent='Stop Preview';button.setAttribute('aria-pressed','true');
}

return {isSoundEnabled, soundVolume, wakeSound, stopLabSounds, setSoundEnabled, setSoundVolume, setTapeSound, soundCue, playCollision, stopDecaySound, startDecaySound, previewTape, stopAcousticSequence, playAcousticSequence};
})();
