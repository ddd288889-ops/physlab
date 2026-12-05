modules["thermal-observer.js"]=(()=>{
const {thermalEnsemble, gasMacro, phaseState, wallSample, thermalSnapshotValid}=modules["thermal-microphysics.js"];
const {thermalChamber, thermalGraph}=modules["thermal-figures.js"];

const experiments={
  gas:'At constant volume, if a sealed gas at 300 K is heated to 600 K, how does its equilibrium pressure change?',
  phase:'Starting at the melting point, if 1 kg of crystal absorbs 40 kJ, how does its temperature change?'
};
const btn=(id,label)=>'<button type="button" data-thermal-action="'+id+'">'+label+'</button>';
const slider=(key,label,unit,min,max,step)=>'<label class="tm-control"><span>'+label+'</span><output data-out="'+key+'"></output><input type="range" data-slider="'+key+'" aria-label="'+label+', unit '+unit+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
const cell=(key,label,value,unit)=>({key,label,value:typeof value==='number'?Number(value.toPrecision(7)):value,unit});
const initial=()=>({mode:'gas',T:300,V:400,h:-30,time:0,win:.5,sampleEnd:null});

function mountThermalObserver(root,api){
  root.innerHTML='<div class="tm-tabs" role="group" aria-label="Molecular observation mode">'+btn('gas','Thermal Motion & Pressure')+btn('phase','Phases & Transitions')+'</div>'+
    '<div class="tm-layout"><div class="tm-figures"><figure><figcaption><strong data-tm="vesselName"></strong><span>Copper ring marks one tracked particle</span></figcaption><canvas data-tm="vessel" role="img"></canvas></figure>'+
    '<figure><figcaption><strong data-tm="graphName"></strong><span data-tm="axis"></span></figcaption><canvas data-tm="plot" role="img"></canvas><p data-tm="legend"></p></figure></div>'+
    '<div class="tm-instruments"><div data-tm="gasPanel">'+slider('T','Thermodynamic Temperature','K',150,900,.01)+slider('V','Gas Volume','mL',100,1100,1)+
    '<label class="tm-window">Wall Sampling Window<select data-tm="window"><option value="0.05">0.05 ms</option><option value="0.5">0.50 ms</option><option value="5">5.00 ms</option></select></label><div class="tm-actions">'+btn('import','Sync Main Bench')+btn('measure','Sample Wall Hits')+'</div></div>'+
    '<div data-tm="phasePanel" hidden>'+slider('h','Net Heat Absorbed per Mass','kJ/kg',-50,650,1)+'<div class="tm-actions">'+btn('cool','Release 20 kJ/kg')+btn('heat','Absorb 20 kJ/kg')+'</div></div>'+
    '<dl class="tm-meters" data-tm="meters"></dl><div class="tm-actions">'+btn('play','Observe Motion')+btn('record','Save Measurement')+btn('reset','Reset')+'</div>'+
    '<p data-tm="notice" class="tm-notice" role="status"></p></div></div>'+
    '<details class="tm-inquiry"><summary>Predict Before Testing</summary><p data-tm="question"></p><div class="tm-actions" role="group" aria-label="Choose prediction">'+btn('less','Decreases')+btn('equal','Stays the same')+btn('higher','Increases')+'</div>'+btn('compare','Run Control Test')+'<p data-tm="comparison" role="status"></p></details>'+
    '<p class="tm-boundary" data-tm="scope"></p>';
  const el=key=>root.querySelector('[data-tm="'+key+'"]');
  const action=key=>root.querySelector('[data-thermal-action="'+key+'"]');
  const out=key=>root.querySelector('[data-out="'+key+'"]');
  const control=key=>root.querySelector('[data-slider="'+key+'"]');
  const panel=root.closest('details'),gas=thermalEnsemble();
  let state=initial(),handle=0,last=null,running=false,measured=null,prediction='',lastPaint=-1;
  const values={
    gas:[['P','Equilibrium Pressure'],['impact','Wall-Impact Pressure'],['speed','RMS Speed'],['hits','Sample Wall Hits']],
    phase:[['temp','Sample Temperature'],['phase','Phase'],['liquid','Liquid Mass Fraction'],['vapour','Vapor Mass Fraction']]
  };
  function fillMeter(key,text){root.querySelector('[data-meter="'+key+'"]').textContent=text;}
  function setNotice(text){el('notice').textContent=text;}
  function paint(){if(panel.open&&!panel.hidden){thermalChamber(el('vessel'),state,gas);thermalGraph(el('plot'),state,gas);}}
  function seen(){return panel.open&&!panel.hidden&&!document.hidden&&!panel.closest('[hidden]')&&(!document.body.classList.contains('lectern-open')||panel.parentElement.id==='stage');}
  function pause(){
    running=false;last=null;if(handle)cancelAnimationFrame(handle);handle=0;
    action('play').textContent='Observe Motion';action('play').setAttribute('aria-pressed','false');
  }
  function tick(stamp){
    handle=0;if(!running||!seen()){pause();return;}
    const dt=last===null?0:Math.max(0,(stamp-last)/1000);last=stamp;
    state.time+=dt*(state.mode==='gas'?.00016:1);
    if(stamp-lastPaint>=33){thermalChamber(el('vessel'),state,gas);lastPaint=stamp;}
    handle=requestAnimationFrame(tick);
  }
  function resume(){
    if(running||disposed||!seen())return;
    running=true;last=null;action('play').textContent='Pause Motion';action('play').setAttribute('aria-pressed','true');handle=requestAnimationFrame(tick);
  }
  function clearTrial(){
    prediction='';for(const p of ['less','equal','higher'])action(p).setAttribute('aria-pressed','false');
    action('compare').disabled=true;el('comparison').textContent='';
  }
  function schema(){
    const gasMode=state.mode==='gas';
    for(const key of ['gas','phase'])action(key).setAttribute('aria-pressed',String(state.mode===key));
    el('gasPanel').hidden=!gasMode;el('phasePanel').hidden=gasMode;
    el('vesselName').textContent=gasMode?'Sealed Gas · Particle Trajectories':'Isobaric Sample · Structural Projection';
    el('graphName').textContent=gasMode?'3D Speed Distribution':'Isobaric Heating Curve';
    el('axis').textContent=gasMode?'x-axis: Speed (m/s)':'y-axis: T (K)';
    el('legend').textContent=gasMode?'Bars show sample fraction per 125 m/s bin; curve shows Maxwell speed density × bin width (0–2000 m/s).':'x-axis is net heat absorbed per unit mass (kJ/kg). Dot marks current state; plateaus show melting and boiling.';
    el('scope').textContent=gasMode?'0.0100 mol ideal N₂ gas; 3D velocity components are sampled from the equilibrium distribution and normalized to match temperature. 192 statistically weighted particles contribute to wall pressure, computed from total normal impulse on all six walls divided by total area and sampling window. Changing T or V steps between equilibrium states; motion is shown in slow motion.':'Assumes a pure crystal melting and boiling at constant pressure (melting point 300 K, boiling point 400 K, latent heat of fusion 80 kJ/kg, vaporization 300 kJ/kg). Particle arrangement and diffusion are schematic and not to scale; mass fractions come from heat balance.';
    el('question').textContent=experiments[state.mode];clearTrial();
    el('meters').innerHTML=values[state.mode].map(([key,title])=>'<div><dt>'+title+'</dt><dd data-meter="'+key+'"></dd></div>').join('');
    action('record').textContent=gasMode?'Sample & Record':'Record Phase';
  }
  function refresh(){
    for(const key of ['T','V','h'])control(key).value=state[key];
    out('T').textContent=Number(state.T.toFixed(2))+' K';out('V').textContent=state.V+' mL';out('h').textContent=state.h+' kJ/kg';el('window').value=String(state.win);
    if(state.mode==='gas'){
      const m=gasMacro(state.T,state.V);
      fillMeter('P',m.P.toFixed(2)+' kPa');fillMeter('impact',measured?measured.P.toFixed(2)+' kPa':'Not sampled');fillMeter('speed',m.rms.toFixed(1)+' m/s');fillMeter('hits',measured?String(measured.hits):'—');
      el('vessel').setAttribute('aria-label','Sealed chamber, temperature '+state.T+' K, volume '+state.V+' mL.');
      el('plot').setAttribute('aria-label','3D speed distribution, RMS speed '+m.rms.toFixed(1)+' meters per second.');
    }else{
      const p=phaseState(state.h);
      fillMeter('temp',p.T.toFixed(1)+' K');fillMeter('phase',p.name);fillMeter('liquid',(100*p.L).toFixed(1)+'%');fillMeter('vapour',(100*p.G).toFixed(1)+'%');
      el('vessel').setAttribute('aria-label',p.name+', liquid mass fraction '+Math.round(p.L*100)+'%, vapor mass fraction '+Math.round(p.G*100)+'%.');
      el('plot').setAttribute('aria-label','Isobaric heating curve, net heat absorbed '+state.h+' kJ/kg, temperature '+p.T+' K.');
    }
    paint();
  }
  function clearSample(){state.sampleEnd=null;measured=null;}
  function changeMode(mode){
    pause();if(mode!==state.mode){state.time=0;clearSample();}
    state.mode=mode;schema();setNotice('');refresh();
  }
  function takeSample(){
    pause();measured=wallSample(gas,state.T,state.V,state.time,state.win);
    state.time+=state.win/1000;state.sampleEnd=state.time;refresh();
    setNotice('Sampled '+state.win+' ms; total six-wall impulse '+measured.impulse.toPrecision(4)+' N·s.');
  }
  function importConditions(){
    const p=api.mainConditions();
    if(!p)return;
    state.T=p.T;state.V=p.V;state.time=0;clearSample();clearTrial();refresh();setNotice('Synced equilibrium conditions from main bench (amount fixed at 0.0100 mol).');
  }
  function save(){
    pause();
    let metrics,conditions;
    if(state.mode==='gas'){
      takeSample();const m=gasMacro(state.T,state.V);
      conditions=[cell('microT','Micro-Bench Temp',state.T,'K'),cell('microV','Micro-Bench Total Vol',state.V,'mL'),cell('microWin','Sampling Window',state.win,'ms')];
      metrics=[cell('microImpact','Wall-Impact Pressure',measured.P,'kPa'),cell('microTheory','Equilibrium Pressure',m.P,'kPa'),cell('microRms','RMS Speed',m.rms,'m/s'),cell('microHits','Sample Wall Hits',measured.hits,'')];
    }else{
      const f=phaseState(state.h);conditions=[cell('microHeat','Net Heat Absorbed',state.h,'kJ/kg')];
      metrics=[cell('microPhase','Phase',f.name,''),cell('microKelvin','Sample Temperature',f.T,'K'),cell('microLiquid','Liquid Mass Fraction',100*f.L,'%'),cell('microGas','Vapor Mass Fraction',100*f.G,'%')];
    }
    api.onRecord({data:{...state},metrics,conditions});
  }
  function compare(){
    if(!prediction)return;
    pause();let result;
    if(state.mode==='gas'){
      state.V=400;state.T=300;state.time=0;state.win=5;
      const first=wallSample(gas,300,400,0,state.win);state.T=600;takeSample();
      result='At 400 mL: '+first.P.toFixed(2)+' kPa at 300 K vs. '+measured.P.toFixed(2)+' kPa at 600 K. Theoretical ratio is 2; finite-window hit counts fluctuate.';
    }else{
      state.h=40;state.time=0;refresh();
      result='From 0 to 40 kJ/kg, temperature stays at 300 K while liquid mass fraction rises from 0% to 50%.';
    }
    el('comparison').textContent=(prediction===(state.mode==='gas'?'higher':'equal')?'Prediction matched. ':'Result differed from prediction. ')+result;
  }
  const disposers=[];
  let disposed=false;
  function listen(target,type,handler){
    if(!target)return;
    target.addEventListener(type,handler);
    disposers.push(()=>target.removeEventListener(type,handler));
  }
  listen(root,'click',e=>{
    const b=e.target.closest('[data-thermal-action]');if(!b)return;
    const id=b.dataset.thermalAction;
    if(id==='gas'||id==='phase'){changeMode(id);return;}
    if(id==='play'){
      if(running)pause();
      else if(seen()){api.onPlay?.();resume();}
      return;
    }
    if(id==='import'){pause();importConditions();return;}
    if(id==='measure'){takeSample();return;}
    if(id==='record'){save();return;}
    if(id==='reset'){const mode=state.mode;state=initial();clearSample();changeMode(mode);if(mode==='gas')importConditions();return;}
    if(id==='heat'||id==='cool'){state.h=Math.min(650,Math.max(-50,state.h+(id==='heat'?20:-20)));clearTrial();refresh();return;}
    if(id==='compare'){compare();return;}
    if(['less','equal','higher'].includes(id)){prediction=id;for(const p of ['less','equal','higher'])action(p).setAttribute('aria-pressed',String(p===id));action('compare').disabled=false;el('comparison').textContent='';}
  });
  listen(root,'input',e=>{
    const key=e.target.dataset.slider;if(!key)return;
    state[key]=Number(e.target.value);if(key!=='h'){state.time=0;clearSample();}
    clearTrial();setNotice('');refresh();
  });
  listen(el('window'),'change',()=>{state.win=Number(el('window').value);clearSample();setNotice('');refresh();});
  listen(document.getElementById('smoothOpt'),'change',()=>{if(seen())paint();});
  listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  listen(panel,'toggle',()=>{if(!panel.open)pause();else refresh();});
  if(typeof IntersectionObserver!=='undefined'){
    const observer=new IntersectionObserver(entries=>{if(!disposed&&entries.some(entry=>!entry.isIntersecting))pause();});
    observer.observe(panel);disposers.push(()=>observer.disconnect());
  }
  if(typeof ResizeObserver!=='undefined'){
    const observer=new ResizeObserver(()=>{if(!disposed&&seen())paint();});
    observer.observe(root);disposers.push(()=>observer.disconnect());
  }else listen(window,'resize',()=>{if(seen())paint();});
  function destroy(){
    if(disposed)return;
    disposed=true;pause();
    for(const release of disposers.splice(0))release();
  }
  schema();importConditions();refresh();
  return {pause,resume,isRunning:()=>running,save,destroy,resetToMain(){state=initial();clearSample();changeMode('gas');importConditions();},show:changeMode,restore(data){
    if(!thermalSnapshotValid(data))return false;
    pause();state={...data};measured=state.sampleEnd===null?null:wallSample(gas,state.T,state.V,Math.max(0,state.sampleEnd-state.win/1000),state.win);
    schema();setNotice('Restored this measurement record.');refresh();return true;
  }};
}

return {mountThermalObserver};
})();
