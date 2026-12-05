modules["tape-lab.js"]=(()=>{
const {mechanics}=modules["mechanics.js"];
const {workshopStep, setWorkshopStep}=modules["workshop-step.js"];

const supported = ['instantVelocity','newton','mechanicalEnergy'];
const fieldLabel = {v:'Midpoint Velocity',a:'Acceleration',potential:'PE Decrease',kinetic:'KE Increase'};
const unit = {v:'m/s',a:'m/s²',potential:'J',kinetic:'J'};
const session = new Map();
const timeText = n => n.toFixed(3);
const mmText = x => x.toFixed(1);
const significant = n => Math.abs(n)<1e-11?'0':Number(n).toPrecision(3);
const paperPosition = (kind,state) => kind==='mechanicalEnergy'?state.drop:state.position;

function defaults(kind,p){
  return Object.fromEntries(mechanics[kind].params.map(f=>[f.key,Number.isFinite(p?.[f.key])?p[f.key]:f.default]));
}

// Marks remain at the nearest 0.1 mm that a student can estimate on the millimetre ruler.
function makeTape(kind,params,frequency=50,limit=2.4){
  const p=defaults(kind,params);
  const sample=t=>mechanics[kind].sample(p,t);
  const end=Math.min(limit,sample(limit).t);
  const points=[];
  const finalTick=Math.floor(end*frequency+1e-8);
  for(let tick=0;tick<=finalTick;tick++){
    const t=tick/frequency;
    points.push({tick,t,mm:Math.round(10000*paperPosition(kind,sample(t)))/10});
  }
  return {kind,params:p,frequency,end,points};
}

function velocityAround(tape,index,stride){
  const before=tape.points[index-stride],after=tape.points[index+stride];
  return (after.mm-before.mm)*tape.frequency/(2000*stride);
}

function readTape(tape,stride,A,B){
  if(!Number.isInteger(stride)||stride<1||!Number.isInteger(A)||!Number.isInteger(B)||A>=B)return null;
  if(A%stride||B%stride||!tape.points[A]||!tape.points[B])return null;
  const left=tape.points[A],right=tape.points[B],dt=(B-A)/tape.frequency;
  const dx=(right.mm-left.mm)/1000;
  if(tape.kind==='instantVelocity')return {v:dx/dt,dt,dx,mid:(left.t+right.t)/2};
  if(A<stride||B+stride>=tape.points.length)return null;
  const va=velocityAround(tape,A,stride),vb=velocityAround(tape,B,stride);
  if(tape.kind==='newton')return {a:(vb-va)/dt,dt,dx,va,vb};
  const {mass,gravity}=tape.params;
  const potential=mass*gravity*dx,kinetic=mass*(vb*vb-va*va)/2;
  const loss=potential-kinetic;
  // Worst-case uncertainty from ±0.05 mm independent estimates at each ruler reading.
  const dv=.00005*tape.frequency/stride;
  const uncertainty=mass*gravity*.0001+mass*(Math.abs(va)+Math.abs(vb))*dv+mass*dv**2;
  return {potential,kinetic,loss,uncertainty,va,vb,dt,dx};
}

function linearFit(points){
  if(points.length<2)return null;
  const mx=points.reduce((n,p)=>n+p.x,0)/points.length,my=points.reduce((n,p)=>n+p.y,0)/points.length;
  const xx=points.reduce((n,p)=>n+(p.x-mx)**2,0);
  if(xx<1e-14)return null;
  const slope=points.reduce((n,p)=>n+(p.x-mx)*(p.y-my),0)/xx;
  return {slope,intercept:my-slope*mx};
}

function matchesTapeReading(raw,reference){
  const token=raw.trim();
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(token))return false;
  if(Math.abs(reference)<1e-11)return Number(token)===0;
  const coefficient=token.toLowerCase().split('e')[0].replace(/[+\-.]/g,'').replace(/^0+/,'');
  if(coefficient.length!==3)return false;
  // The paper ruler records decimals. Recover exact half steps lost during mm and time conversion.
  const lastPlace=10**(Math.floor(Math.log10(Math.abs(reference)))-2);
  const scaled=Math.abs(reference)/lastPlace;
  const rounded=Math.sign(reference)*Math.floor(scaled+.5+1e-9)*lastPlace;
  return Math.abs(Number(token)-rounded)<=lastPlace*1e-7;
}

const options = (items,current) => items.map(([value,label])=>'<option value="'+value+'"'+(String(value)===String(current)?' selected':'')+'>'+label+'</option>').join('');
const button = (action,label) => '<button type="button" data-tape-action="'+action+'">'+label+'</button>';
const select = (key,label,opts) => '<label>'+label+'<select data-tape-field="'+key+'">'+opts+'</select></label>';
const numeric = (key,label,value,min,max,step) => '<label>'+label+'<input type="number" data-tape-field="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';

function tapeSVG(tape,stride,A,B,zoom){
  const start=36, pos=x=>start+x*zoom;
  const last=tape.points[tape.points.length-1].mm, width=Math.max(340,Math.ceil(pos(last)+55));
  const rulerRight=Math.min(3100,Math.floor((width-start-8)/zoom));
  const ticks=[],numbers=[];
  const labelsEvery=zoom<2?50:zoom<5?20:10;
  for(let mm=0;mm<=rulerRight;mm++){
    const x=pos(mm), h=mm%10===0?15:mm%5===0?10:5;
    ticks.push('M'+x+' 92v'+h);
    if(mm%labelsEvery===0)numbers.push('<text x="'+x+'" y="126">'+mm+'</text>');
  }
  const dots=tape.points.map((p,i)=>{
    const count=i%stride===0,chosen=(i===A?'A':i===B?'B':'');
    const x=pos(p.mm);
    return '<circle cx="'+x+'" cy="56" r="'+(count?2.8:1.25)+'" class="'+(count?'count':'raw')+'"/>'+
      (chosen?'<path class="indicator" d="M'+x+' 34v17M'+x+' 61v30"/><text class="pointer" x="'+x+'" y="29">'+chosen+'</text>':'')+
      (count?'<circle class="hit" data-tape-point="'+i+'" cx="'+x+'" cy="56" r="8"><title>Tick '+i+' · '+mmText(p.mm)+' mm</title></circle>':'');
  }).join('');
  return '<svg width="'+width+'" height="139" viewBox="0 0 '+width+' 139" role="img" aria-label="Ticker tape and millimeter ruler (scroll horizontally)"><rect class="paper" x="2" y="32" width="'+(width-4)+'" height="48" rx="2"/><path class="ruler" d="M'+start+' 92H'+(width-7)+ticks.join('')+'"/>'+numbers.join('')+dots+'</svg>';
}

function graphSVG(points,mode){
  const w=490,h=172,L=55,R=16,T=14,B=38;
  const mx=Math.max(.1,...points.map(p=>p.x))*1.10;
  const minY=Math.min(0,...points.map(p=>p.y)),maxY=Math.max(.1,...points.map(p=>p.y))*1.12;
  const py=y=>T+(maxY-y)/(maxY-minY+.0000001)*(h-T-B),px=x=>L+x/mx*(w-R-L);
  const fit=linearFit(points),xs=points.map(p=>p.x);
  const xmin=Math.min(...xs),xmax=Math.max(...xs);
  let drawing='<path class="axis" d="M'+L+' '+T+'V'+(h-B)+'H'+(w-R)+'"/>';
  for(let i=0;i<=4;i++){
    const x=mx*i/4,y=minY+(maxY-minY)*i/4;
    drawing+='<text x="'+px(x)+'" y="'+(h-B+15)+'">'+Number(x.toPrecision(2))+'</text><text text-anchor="end" x="'+(L-6)+'" y="'+(py(y)+3)+'">'+Number(y.toPrecision(2))+'</text>';
  }
  if(fit)drawing+='<path class="fit" d="M'+px(xmin)+' '+py(fit.slope*xmin+fit.intercept)+'L'+px(xmax)+' '+py(fit.slope*xmax+fit.intercept)+'"/>';
  drawing+=points.map(p=>'<circle class="plot-point" r="4" cx="'+px(p.x)+'" cy="'+py(p.y)+'"><title>'+significant(p.x)+', '+significant(p.y)+'</title></circle>').join('');
  return '<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Measured scatter plot of acceleration vs. '+(mode==='force'?'pulling force':'inverse mass')+'">'+drawing+'<text x="'+(w/2)+'" y="'+(h-2)+'">'+(mode==='force'?'Pulling Force F / N':'Inverse Mass 1/m / kg⁻¹')+'</text><text transform="translate(12 75) rotate(-90)">a / m·s⁻²</text></svg>';
}

function mountTapeLab(root,kind,params,api={}){
  if(!supported.includes(kind))throw new Error('Unknown ticker-tape lab '+kind);
  const saved=session.get(kind)||{rows:[],balanced:null};
  session.set(kind,saved);
  let p=defaults(kind,params),mode=kind==='newton'?(saved.balanced==null?'calibration':'force'):'';
  let phase='ready',frequency=50,stride=kind==='instantVelocity'?Math.max(1,Math.round(p.interval*50)):5,zoom=2;
  let tape=null,A=0,B=0,pick='A',answers=null,accepted=false,elapsed=0,frame=0,last=null,alive=true;
  let recordedPairs=new Set();
  const field=k=>root.querySelector('[data-tape-field="'+k+'"]');
  const q=k=>root.querySelector('[data-tape-ui="'+k+'"]');
  const say=msg=>{q('status').textContent=msg;};
  const makeParams=()=>({...p,...(kind==='newton'?{calibration:mode==='calibration'?1:0}:{})});
  const stateParams=()=>tape?.params||makeParams();
  const publish=()=>{
    if(!alive)return;
    const values=stateParams(),s=mechanics[kind].sample(values,elapsed);
    api.onTapeState?.({kind,phase,time:s.t,progress:tape?.end?elapsed/tape.end:0,position:paperPosition(kind,s),velocity:s.speed,acceleration:s.acceleration??values.acceleration,params:{...values,tapeFrequency:frequency,tapePowered:phase==='armed'||phase==='running'||phase==='paused'}});
  };
  const measuredKeys=()=>kind==='instantVelocity'?['v']:kind==='newton'?['a']:['potential','kinetic'];
  const changeParam=(key,value)=>{p={...p,[key]:value};api.setParams?.({[key]:value});};
  const clearFrame=()=>{if(frame)cancelAnimationFrame(frame);frame=0;last=null;};
  function guide(){
    const step=root.querySelector('.workshop-step');
    if(phase==='ready')setWorkshopStep(step,1,5,'Select ticker frequency and power on the timer');
    else if(phase==='armed')setWorkshopStep(step,2,5,mode==='calibration'?'Nudge the cart to check motion without pulling force':kind==='mechanicalEnergy'?'Release the weight':'Release the cart');
    else if(phase==='running'||phase==='paused')setWorkshopStep(step,3,5,phase==='paused'?'Resume ticking to finish the tape':'Observe dots being printed on the tape');
    else if(accepted)setWorkshopStep(step,5,5,'Review this record or load a fresh tape for another trial');
    else setWorkshopStep(step,4,5,'Select two counting marks, compute, and verify your reading');
  }
  const bindStatus=()=>{
    guide();
    const busy=phase==='running'||phase==='paused',locked=phase!=='ready';
    for(const el of root.querySelectorAll('[data-prep] input,[data-prep] select'))el.disabled=locked;
    root.querySelector('[data-tape-action=arm]').disabled=locked;
    root.querySelector('[data-tape-action=release]').disabled=phase!=='ready'&&phase!=='armed';
    root.querySelector('[data-tape-action=pause]').hidden=!busy;
    root.querySelector('[data-tape-action=pause]').textContent=phase==='paused'?'Resume Ticking':'Pause Ticking';
    q('clock').textContent=timeText(elapsed)+' s';
    q('work').hidden=phase!=='complete';
  };
  function prep(){
    const item=kind==='newton'?'track and cart':kind==='mechanicalEnergy'?'falling weight':'track cart';
    let extra='';
    if(kind==='newton')extra=select('mode','Measurement Task',options([['calibration','Detached · Balance Friction'],['force','Fixed Mass · a–F'],['mass','Fixed Force · a–1/m']],mode))+
      numeric('tilt','Track Tilt / °',p.tilt,0,4,.1)+numeric('force','Pulling Force / N',p.force,.1,2,.05)+numeric('mass','Cart Mass / kg',p.mass,.2,2,.05);
    if(kind==='mechanicalEnergy')extra=numeric('dragPercent','Tape Drag (% of Weight)',p.dragPercent,0,15,1);
    root.innerHTML='<section class="practical tape-lab"><div class="tape-heading"><div><h3>Ticker-Tape Practice</h3><p>Motion of the '+item+' syncs with the 3D bench. Read dots on the tape ruler below; adjacent raw dots are separated by one timer period.</p></div><output data-tape-ui="clock">0.000 s</output></div>'+
      workshopStep+'<div data-prep class="tape-fields">'+select('frequency','Ticker Frequency',options([[50,'50 Hz · Mains'],[25,'25 Hz · Half-rate']],frequency))+extra+'</div>'+
      '<div class="tape-actions">'+button('arm','Power On Timer')+button('release',kind==='mechanicalEnergy'?'Release Weight':mode==='calibration'?'Nudge Cart':'Release Cart')+button('pause','Pause Ticking')+button('reset','New Tape')+'</div>'+
      '<p data-tape-ui="status" class="tape-status" role="status"></p><div data-tape-ui="work" hidden></div><div data-tape-ui="series"></div></section>';
    bindStatus();
    say(kind==='newton'&&mode==='calibration'?'With the string detached, power on the timer, gently nudge the cart, and check if dot spacing is uniform.':'Power on the ticker timer before releasing. Each tape records up to 2.40 s and stops automatically at the end of travel.');
    drawSeries();
  }
  function selectionRange(){
    const last=tape.points.length-1,margin=kind==='instantVelocity'?0:stride;
    const ids=[];
    for(let i=margin;i<=last-margin;i+=stride)ids.push(i);
    return ids;
  }
  function chooseDefaults(){
    const lastPoint=tape.points.length-1,needed=kind==='instantVelocity'?1:3;
    stride=Math.max(1,Math.min(stride,Math.floor(lastPoint/needed)));
    const ids=selectionRange(),lastIndex=ids.length-1;
    A=ids[Math.max(0,Math.floor(lastIndex*.26))];B=ids[Math.max(1,Math.ceil(lastIndex*.70))];
  }
  function measure(){
    if(!tape||phase!=='complete')return;
    const lastPoint=tape.points.length-1,needed=kind==='instantVelocity'?1:3;
    if(lastPoint<needed){q('work').innerHTML='<p>Too few dots on the tape. Adjust pulling force or raise ticker frequency, then load a new tape.</p>';return;}
    const ids=selectionRange(),opt=ids.map(i=>[i,'Dot '+i+' · '+mmText(tape.points[i].mm)+' mm']);
    const countSteps=Array.from({length:Math.min(20,Math.floor(lastPoint/needed))},(_,i)=>[i+1,String(i+1)]);
    const previous=q('viewport')?.scrollLeft||0;
    let form=select('stride','Ticks per Counting Mark',options(countSteps,stride))+select('zoom','Ruler Zoom',options([[1,'1×'],[2,'2×'],[4,'4×'],[8,'8×']],zoom));
    form+=select('A','Start Mark A',options(opt,A))+select('B','End Mark B',options(opt,B));
    let stats='',inputs='';
    answers=readTape(tape,stride,A,B);
    accepted=recordedPairs.has([A,B,stride].join('/'));guide();
    if(answers){
      const indexes=kind==='instantVelocity'?[A,B]:[...new Set([A-stride,A,A+stride,B-stride,B,B+stride])].sort((i,j)=>i-j);
      stats='<div class="tape-readings"><table><caption>Measured from tape origin · Millimeter ruler read to 0.1 mm</caption><thead><tr><th>Dot #</th><th>Time / s</th><th>Position / mm</th></tr></thead><tbody>'+indexes.map(i=>'<tr><th>'+i+(i===A?' (A)':i===B?' (B)':'')+'</th><td>'+timeText(tape.points[i].t)+'</td><td>'+mmText(tape.points[i].mm)+'</td></tr>').join('')+'</tbody></table></div>';
      const hint=kind==='instantVelocity'?'v_mid = (xB − xA)/(tB − tA), midpoint time '+timeText(answers.mid)+' s.':
        'Counting period T = '+timeText(stride/tape.frequency)+' s. Use adjacent marks for vᵢ = (xᵢ₊₁ − xᵢ₋₁)/(2T). '+(kind==='newton'?'Then compute a = (vB − vA)/(tB − tA).':'Downward is positive. ΔEₚ = mg(xB − xA), ΔEₖ = m(vB² − vA²)/2, with m = '+tape.params.mass+' kg and g = '+tape.params.gravity+' m/s².');
      inputs='<p>'+hint+'</p><form data-tape-form class="tape-answer"><div class="tape-fields">'+measuredKeys().map(k=>'<label>'+fieldLabel[k]+' / '+unit[k]+'<input data-tape-answer="'+k+'" inputmode="text" type="text" autocomplete="off" aria-label="'+fieldLabel[k]+'"></label>').join('')+'</div><p>Compute directly from the table readings and round to 3 significant figures (round by magnitude). Enter 0 for zero; scientific notation is accepted.</p><button type="submit" data-tape-action="check">Check & Record</button></form><p role="status" data-tape-ui="feedback"></p>';
    }
    q('work').innerHTML='<div class="tape-fields">'+form+'</div><div class="tape-actions">'+button('pickA','Pick A on Tape')+button('pickB','Pick B on Tape')+'</div><div class="tape-viewport" data-tape-ui="viewport" tabindex="0" aria-label="Ticker tape and millimeter ruler, scroll horizontally">'+tapeSVG(tape,stride,A,B,zoom)+'</div>'+stats+(inputs||'<p>Please choose a later mark for B.</p>');
    q('viewport').scrollLeft=previous;
    for(const k of ['A','B'])root.querySelector('[data-tape-action="pick'+k+'"]').setAttribute('aria-pressed',String(pick===k));
    if(accepted&&q('feedback')){q('feedback').textContent='This reading pair is already recorded. Load a new tape to continue.';root.querySelector('[data-tape-action=check]').disabled=true;}
  }
  function drawSeries(){
    if(kind!=='newton'){q('series').innerHTML='';return;}
    const balanced=saved.balanced;
    if(mode==='calibration'){
      q('series').textContent=balanced==null?'No balanced track calibration recorded yet.':'Saved friction-balanced tilt: '+balanced.toFixed(1)+'°.';return;
    }
    const settings=stateParams(),fixed=mode==='force'?'mass':'force';
    const rows=saved.rows.filter(r=>r.mode===mode&&r[fixed]===settings[fixed]&&r.tilt===settings.tilt);
    const points=rows.map(r=>({x:mode==='force'?r.force:1/r.mass,y:r.a}));
    const fit=linearFit(points),distinct=new Set(points.map(v=>v.x)).size;
    const control=mode==='force'?'mass '+settings.mass.toFixed(2)+' kg':'force '+settings.force.toFixed(2)+' N';
    let summary='Record at least 3 distinct '+(mode==='force'?'forces':'masses')+'. Repeat identical conditions to check reproducibility.';
    if(fit&&distinct>=3)summary='Linear fit · slope '+significant(fit.slope)+(mode==='force'?' kg⁻¹':' N')+', y-intercept '+significant(fit.intercept)+' m/s². '+(mode==='force'?'Compare slope with 1/m = '+significant(1/settings.mass)+' kg⁻¹.':'Compare slope with F = '+significant(settings.force)+' N.');
    const table=rows.length?'<table><thead><tr><th>#</th><th>F / N</th><th>m / kg</th><th>1/m / kg⁻¹</th><th>a / m·s⁻²</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><th>'+(i+1)+'</th><td>'+r.force.toFixed(2)+'</td><td>'+r.mass.toFixed(2)+'</td><td>'+significant(1/r.mass)+'</td><td>'+significant(r.a)+'</td></tr>').join('')+'</tbody></table>':'';
    q('series').innerHTML='<div class="tape-series"><h4>Repeated Trials · '+(mode==='force'?'a–F':'a–1/m')+'</h4><p>Fixed '+control+', tilt '+settings.tilt.toFixed(1)+'°. '+rows.length+(rows.length===1?' trial':' trials')+' across '+distinct+' distinct x-values.</p>'+graphSVG(points,mode)+'<p>'+summary+'</p><div class="tape-readings">'+table+'</div></div>';
  }
  function finish(){
    clearFrame();phase='complete';elapsed=tape.end;
    chooseDefaults();bindStatus();measure();
    const observation=mode==='calibration'?'Compare displacements over equal time intervals to verify constant velocity without pulling force.':'Adjacent ink dots mark equal time intervals; changing dot spacing reflects changing average velocity.';
    say(tape.points.length+' dots · '+frequency+' Hz. '+observation);
    publish();
  }
  function tick(now){
    if(!alive||phase!=='running')return;
    if(last!==null)elapsed=Math.min(tape.end,elapsed+Math.max(0,(now-last)/1000));
    last=now;
    if(elapsed>=tape.end){finish();return;}
    q('clock').textContent=timeText(elapsed)+' s · '+(Math.floor(elapsed*frequency)+1)+' dots';
    publish();frame=requestAnimationFrame(tick);
  }
  function arm(){
    if(phase!=='ready')return;
    if(kind==='newton'&&mode!=='calibration'&&(saved.balanced==null||Math.abs(saved.balanced-p.tilt)>.001)){
      say('First select "Detached · Balance Friction", nudge the cart, compute and record near-zero acceleration, then attach the pulling force.');return;
    }
    if(kind==='newton')changeParam('calibration',mode==='calibration'?1:0);
    tape=makeTape(kind,makeParams(),frequency);
    phase='armed';bindStatus();say('Timer powered on. Timing starts as soon as the tape moves after release.');publish();
  }
  function release(){
    if(phase==='ready'){say('Adjust sequence: power on the ticker timer and let it stabilize before releasing.');return;}
    if(phase!=='armed')return;
    phase='running';last=null;bindStatus();say('Recording dots. The tape can be read once travel finishes or time reaches the limit.');publish();frame=requestAnimationFrame(tick);
  }
  function pause(){
    if(phase!=='running')return;
    clearFrame();phase='paused';bindStatus();say('Simulation clock paused; resume to continue on the same timeline.');publish();
  }
  function resume(){
    if(phase!=='paused')return;
    phase='running';last=null;bindStatus();say('Resumed ticking.');publish();frame=requestAnimationFrame(tick);
  }
  function reset(){
    clearFrame();phase='ready';tape=null;elapsed=0;answers=null;accepted=false;recordedPairs=new Set();prep();publish();
  }
  function check(){
    if(!answers||accepted)return;
    const keys=measuredKeys();
    const bad=keys.find(k=>!matchesTapeReading(root.querySelector('[data-tape-answer="'+k+'"]').value,answers[k]));
    if(bad){q('feedback').textContent='Please re-check '+fieldLabel[bad]+'. Verify mm-to-m conversion, number of intervals, and 3 significant figures (e.g. write 0.500 as 0.500, or 0 for zero).';return;}
    const m=tape.params,metrics=keys.map(k=>({key:({v:'speed',a:'acceleration',potential:'potentialDecrease',kinetic:'kineticGain'})[k]||k,label:fieldLabel[k],unit:unit[k],value:Number(root.querySelector('[data-tape-answer="'+k+'"]').value)}));
    let feedback='Calculation and significant figures verified; record saved.';
    if(kind==='newton'&&mode==='calibration'){
      const v=metrics[0].value;
      const first=tape.points[0],end=tape.points[tape.points.length-1];
      const drift=tape.points.reduce((peak,mark)=>Math.max(peak,Math.abs(mark.mm-first.mm-(end.mm-first.mm)*mark.t/end.t)),0);
      const balanced=Math.abs(v)<=.012&&drift<=.15;
      if(balanced)saved.balanced=m.tilt;
      feedback+=balanced?' Dot spacing is nearly uniform—track is balanced. Load a new tape to attach the pulling force.':(tape.points[Math.floor(tape.points.length/2)].mm<end.mm*tape.points[Math.floor(tape.points.length/2)].t/end.t?' Dot spacing grows along the tape; lower the tilt angle and recalibrate.':' Dot spacing shrinks along the tape; raise the tilt angle and recalibrate.');
    }
    if(kind==='newton'&&mode!=='calibration')saved.rows.push({mode,mass:m.mass,force:m.force,tilt:m.tilt,a:metrics[0].value});
    if(kind==='mechanicalEnergy'){
      metrics.push({key:'loss',label:'Mechanical Energy Loss',unit:'J',value:Math.abs(answers.loss)<1e-11?0:answers.loss});
      feedback+=' From unrounded intermediate values, ΔEₚ − ΔEₖ = '+significant(answers.loss)+' J. Max propagated ruler-reading uncertainty ≈ '+significant(answers.uncertainty)+' J.';
      feedback+=Math.abs(answers.loss)<=answers.uncertainty?' This difference lies within reading uncertainty.':' Negative work by constant drag predicts a loss of '+significant(m.mass*m.gravity*m.dragPercent/100*answers.dx)+' J.';
    }
    metrics.push({key:'tapeA',label:'Mark A Position',unit:'mm',value:tape.points[A].mm},{key:'tapeB',label:'Mark B Position',unit:'mm',value:tape.points[B].mm},{key:'tapeT',label:'Counting Period',unit:'s',value:stride/frequency});
    accepted=true;recordedPairs.add([A,B,stride].join('/'));guide();
    api.onRecord?.({t:kind==='instantVelocity'?answers.mid:tape.points[B].t,params:{...m},metrics,source:'Ticker-tape measurement'});
    q('feedback').textContent=feedback;root.querySelector('[data-tape-action=check]').disabled=true;drawSeries();
  }
  function onClick(event){
    const marker=event.target.closest('[data-tape-point]');
    if(marker&&phase==='complete'){
      const index=Number(marker.dataset.tapePoint);
      if(!selectionRange().includes(index)){say('Estimating velocity at a mark requires counting marks on both sides; choose an interior mark.');return;}
      if(pick==='A')A=index;else B=index;
      pick=pick==='A'?'B':'A';accepted=false;measure();return;
    }
    const btn=event.target.closest('[data-tape-action]');
    if(!btn)return;
    switch(btn.dataset.tapeAction){
      case 'arm':arm();break;
      case 'release':release();break;
      case 'pause':if(phase==='paused')resume();else pause();break;
      case 'reset':reset();break;
      case 'pickA':case 'pickB':pick=btn.dataset.tapeAction.slice(-1);measure();break;
    }
  }
  function onChange(event){
    const input=event.target,key=input.dataset.tapeField;
    if(!key)return;
    if(['stride','zoom','A','B'].includes(key)){
      if(phase!=='complete')return;
      if(key==='stride'){stride=Number(input.value);chooseDefaults();accepted=false;}
      else if(key==='zoom')zoom=Number(input.value);
      else{if(key==='A')A=Number(input.value);else B=Number(input.value);accepted=false;}
      measure();return;
    }
    if(phase!=='ready')return;
    if(key==='frequency'){frequency=Number(input.value);return;}
    if(key==='mode'){
      mode=input.value;changeParam('calibration',mode==='calibration'?1:0);prep();return;
    }
    if(!input.checkValidity()||input.value===''){input.reportValidity();return;}
    changeParam(key,Number(input.value));drawSeries();
  }
  function onSubmit(event){if(event.target.matches('[data-tape-form]')){event.preventDefault();check();}}
  function whenHidden(){if(document.hidden)pause();}
  root.addEventListener('click',onClick);root.addEventListener('change',onChange);root.addEventListener('submit',onSubmit);
  document.addEventListener('visibilitychange',whenHidden);
  prep();
  return {
    update(next){
      if(!alive||!next)return;
      const prev=p;p=defaults(kind,next);
      if(phase!=='ready')return;
      for(const key of ['tilt','force','mass','dragPercent'])if(field(key)&&document.activeElement!==field(key)&&p[key]!==prev[key])field(key).value=String(p[key]);
      if(kind==='newton'&&(p.mass!==prev.mass||p.tilt!==prev.tilt||p.force!==prev.force))drawSeries();
    },
    pause,resume,reset,
    destroy(){alive=false;clearFrame();document.removeEventListener('visibilitychange',whenHidden);root.removeEventListener('click',onClick);root.removeEventListener('change',onChange);root.removeEventListener('submit',onSubmit);root.replaceChildren();}
  };
}

return {makeTape, readTape, linearFit, matchesTapeReading, mountTapeLab};
})();
