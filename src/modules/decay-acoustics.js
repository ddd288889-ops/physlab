modules["decay-acoustics.js"]=(()=>{
// A single decay has a 1% chance of producing one audible detector pulse.
// Sample every detector decision before playback, regardless of the current frame rate.
const detectionProbability=.01;
const lookahead=.20;
const noop=()=>{};

function scheduleDecayCounts({
  initial,halfLife,from=0,speed=1,emit,now,random=Math.random,
  schedule=(callback,ms)=>setTimeout(callback,ms),cancel=handle=>clearTimeout(handle)
}){
  if(!Number.isInteger(initial)||initial<1||initial>2000||!Number.isFinite(halfLife)||halfLife<=0
    ||!Number.isFinite(from)||from<0||!Number.isFinite(speed)||speed<=0||typeof now!=='function'||typeof emit!=='function')return noop;
  const origin=now(),meanLife=halfLife/Math.LN2,deadlines=[];
  // Undetected nuclei can be integrated out. For the detected subset T ~ Exp(ln 2 / halfLife).
  // A restarted seed consumes precisely the same draws, including nuclei that decayed before 'from'.
  for(let i=0;i<initial;i++){
    if(random()>=detectionProbability)continue;
    const lifetime=-meanLife*Math.log1p(-random());
    if(Number.isFinite(lifetime)&&lifetime>=from)deadlines.push(origin+(lifetime-from)/speed);
  }
  if(!deadlines.length)return noop;
  deadlines.sort((a,b)=>a-b);

  let next=0,timer=null,stopped=false,queued=[];
  function pump(){
    timer=null;
    if(stopped)return;
    const current=now();
    queued=queued.filter(pulse=>pulse.at>current);
    while(next<deadlines.length&&deadlines[next]<=current+lookahead){
      const at=deadlines[next++];
      // A delayed browser timer may uncover several counts at once. Preserve every count.
      const revoke=emit(Math.max(0,at-now()));
      if(typeof revoke==='function'&&at>current)queued.push({at,revoke});
    }
    if(next<deadlines.length){
      // Sleep across gaps. No polling loop remains after the final pulse.
      const wait=deadlines[next]-now()-lookahead*.7;
      timer=schedule(pump,Math.min(2147483647,Math.max(1,Math.ceil(1000*wait))));
    }
  }
  pump();
  return ()=>{
    if(stopped)return;
    stopped=true;
    if(timer!==null)cancel(timer);
    const current=now();
    for(const pulse of queued)if(pulse.at>current)pulse.revoke();
    queued=[];
  };
}

return {scheduleDecayCounts};
})();
