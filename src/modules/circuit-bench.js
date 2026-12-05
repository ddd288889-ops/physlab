modules["circuit-bench.js"]=(()=>{
const {circuitDefaults, circuitPins, circuitPresets, solveCircuit}=modules["circuit-solver.js"];
const {workshopStep, setWorkshopStep}=modules["workshop-step.js"];

const pins = {
  BP:[92,68,'Cell +'], BN:[92,248,'Cell −'], SL:[170,68,'Switch Left'], SR:[270,68,'Switch Right'],
  AP:[321,68,'Ammeter +'], AN:[443,68,'Ammeter −'], LP:[566,68,'Load Top'], LN:[566,248,'Load Bottom'],
  VP:[231,217,'Voltmeter +'], VN:[409,217,'Voltmeter −']
};
const pinColour = {BP:'#bc453b',BN:'#26333a',AP:'#bc453b',AN:'#26333a',VP:'#bc453b',VN:'#26333a'};
const ranges = {current:0.6,voltage:3};
const fields = [
  ['load','Rheostat R',1,50,.5,'Ω'],['emf','EMF E',1.5,4.5,.1,'V'],['internal','Internal Resistance r',.1,3,.1,'Ω'],
  ['ammeter','Ammeter Resistance Rₐ',.05,1,.05,'Ω'],['voltmeter','Voltmeter Resistance Rᵥ',30,3000,30,'Ω']
];
const label = pin => pins[pin][2];
const wireKey = (a,b) => [a,b].sort().join('-');
const customRoutes = {
  'BN-LN':'M92 248 V292 H566 V248', 'BP-VP':'M92 68 H146 V217 H231',
  'BN-VN':'M92 248 V313 H459 V217 H409', 'LP-VP':'M566 68 H490 V150 H204 V217 H231',
  'LN-VN':'M566 248 V269 H455 V217 H409'
};
function wirePath(a,b) {
  const route = customRoutes[wireKey(a,b)];
  if (route) return route;
  const [x,y] = pins[a], [u,v] = pins[b];
  const bend = (x+u)/2;
  return `M${x} ${y} H${bend} V${v} H${u}`;
}
function wireTint(a,b) {
  if ([a,b].includes('BN') || [a,b].includes('VN')) return '#364650';
  if ([a,b].includes('BP') || [a,b].includes('VP')) return '#af493e';
  return '#33716c';
}
function gauge(prefix,x,y,unit,max) {
  const pos = (amount,r) => { const angle = Math.PI * (1.20+0.60*amount);return [r*Math.cos(angle),r*Math.sin(angle)]; };
  let ticks = '';
  for (let i=0;i<=12;i++) {
    const [a,b] = pos(i/12,39), [c,d] = pos(i/12,i%2 ? 36 : 33);
    ticks += `<path d="M${a} ${b}L${c} ${d}" stroke="#455350" stroke-width="${i%2 ? 1 : 1.5}"/>`;
  }
  return `<g transform="translate(${x} ${y})"><rect x="-57" y="-57" width="114" height="81" rx="10" fill="url(#cwbMetal)" stroke="#7b898b"/><rect x="-43" y="-48" width="86" height="52" rx="6" fill="#fcfbf2" stroke="#8b9693"/>${ticks}<text x="-33" y="-12" class="cwb-dial-text">0</text><text x="31" y="-12" class="cwb-dial-text">${max}</text><text x="0" y="-17" class="cwb-dial-unit">${unit}</text><g data-needle="${prefix}"><path d="M-1.8 3 L0 -32 L1.8 3Z" fill="#993f30"/></g><circle r="3.7" fill="#384b4a"/><text x="0" y="16" class="cwb-name">${unit==='A'?'Ammeter':'Voltmeter'}</text></g>`;
}
function board() {
  const terminals = circuitPins.map(pin => {
    const [x,y,name] = pins[pin], colour = pinColour[pin] || '#556b69';
    return `<g class="cwb-terminal" data-pin="${pin}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="${name}" aria-pressed="false"><title>${name}</title><circle r="22" fill="transparent"/><circle r="14" class="cwb-ring" fill="none"/><circle r="9.5" fill="${colour}" stroke="#fff" stroke-width="1.6"/><circle r="4.3" fill="#d8c08b" stroke="#473f32"/><circle r="2.1" fill="#363b39"/></g>`;
  }).join('');
  return `<svg class="cwb-board" viewBox="0 0 640 340" role="group" aria-label="DC wiring bench; select two terminals to connect a wire">
    <defs><linearGradient id="cwbMetal" x2="0" y2="1"><stop stop-color="#dce3e1"/><stop offset=".48" stop-color="#bdc9c7"/><stop offset="1" stop-color="#98aaa9"/></linearGradient><linearGradient id="cwbCase" x2=".4" y2="1"><stop stop-color="#496567"/><stop offset="1" stop-color="#263e42"/></linearGradient><pattern id="cwbGrid" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#c3cecf"/></pattern></defs>
    <rect width="640" height="340" rx="12" fill="#edf1ef"/><rect width="640" height="340" rx="12" fill="url(#cwbGrid)"/>
    <g class="cwb-instruments"><g fill="none" stroke="#778a88" stroke-width="4"><path d="M92 68V85 M92 229V248 M566 68V85 M566 229V248 M321 68H328 M435 68H443 M231 217H266 M374 217H409"/></g><rect x="46" y="84" width="91" height="146" rx="12" fill="url(#cwbCase)" stroke="#273e41"/><rect x="55" y="93" width="73" height="5" rx="2" fill="#7c9492"/><text x="92" y="120" class="cwb-case-label">DC Supply</text><rect x="62" y="137" width="60" height="28" rx="3" fill="#deece2"/><text data-board="emf" x="92" y="156" class="cwb-display"/><path d="M92 172v9m-11 0h22m-17 6h12m-6 0v6" fill="none" stroke="#ccd8d3" stroke-width="2.3"/><text x="92" y="214" class="cwb-case-label">Adjustable r</text><text x="74" y="74" class="cwb-pos">+</text><text x="74" y="252" class="cwb-name">−</text>
    <rect x="180" y="42" width="80" height="48" rx="6" fill="#c3cecb" stroke="#819191"/><path d="M170 68h22m54 0h24" stroke="#526968" stroke-width="4"/><path data-switch-arm d="M192 68L246 68" stroke="#906c40" stroke-width="6" stroke-linecap="round"/><circle cx="192" cy="68" r="5" fill="#526566"/><circle cx="246" cy="68" r="4" fill="#526566"/><text x="220" y="110" class="cwb-name">Switch S</text>
    ${gauge('current',382,72,'A','0.6')}${gauge('voltage',320,219,'V','3')}<text x="316" y="95" class="cwb-pos">+</text><text x="448" y="95" class="cwb-name">−</text><text x="229" y="244" class="cwb-pos">+</text><text x="411" y="244" class="cwb-name">−</text>
    <rect x="512" y="84" width="106" height="146" rx="12" fill="url(#cwbMetal)" stroke="#829292"/><text x="565" y="109" class="cwb-name">Rheostat</text><rect x="543" y="123" width="45" height="67" rx="7" fill="#8a6d4c" stroke="#4b524d"/>${Array.from({length:12},(_,i)=>`<path d="M545 ${126+i*5.5}h40" stroke="#d9b889" stroke-width="2"/>`).join('')}<path d="M600 121v70" stroke="#687f7f" stroke-width="4"/><g data-slider><rect x="581" y="120" width="25" height="7" rx="2" fill="#384f51"/><path d="M576 123.5l6 -3v6z" fill="#313e3e"/></g><text data-board="load" x="565" y="214" class="cwb-name"/></g>
    <g class="cwb-leads" pointer-events="none"></g>${terminals}</svg>`;
}
function reading(value,max,unit) {
  if (value === null) return {text:'Disconnected',note:'Connect both meter terminals',tone:'idle',fraction:0};
  const fraction=Math.min(1,Math.max(0,value/max));
  if (value < -1e-9) return {text:'Reversed',note:'Swap the meter + and − leads',tone:'warn',fraction};
  if (value > max+1e-9) return {text:'Over-range',note:`Range limit ${max} ${unit}`,tone:'warn',fraction};
  return {text:`${value.toFixed(3)} ${unit}`,note:`Range 0–${max} ${unit}`,tone:'ok',fraction};
}
function bestFit(points) {
  if (points.length < 3) return null;
  const mean = key => points.reduce((s,p)=>s+p[key],0)/points.length;
  const x=mean('x'), y=mean('y');
  let xx=0,xy=0,yy=0;
  for (const p of points) { xx+=(p.x-x)**2; xy+=(p.x-x)*(p.y-y); yy+=(p.y-y)**2; }
  if (xx <= Number.EPSILON) return null;
  const slope=xy/xx;
  return {slope,intercept:y-slope*x,r2:yy>Number.EPSILON ? Math.min(1,xy*xy/(xx*yy)) : null};
}
function renderPlot(points,fit) {
  if (!points.length) return '';
  const width=342,height=158,left=47,right=15,top=16,bottom=28;
  // Show the measured interval, with labelled numerical ticks; extrapolation to
  // the intercept is reported numerically rather than drawn as measured data.
  const extent=(list,floor)=>{ const lo=Math.min(...list),hi=Math.max(...list);const pad=Math.max(.12*(hi-lo),floor);return [Math.max(0,lo-pad),hi+pad]; };
  const [x0,x1]=extent(points.map(p=>p.x),.002),[y0,y1]=extent(points.map(p=>p.y),.012);
  const X=x=>left+(width-left-right)*(x-x0)/(x1-x0),Y=y=>height-bottom-(height-top-bottom)*(y-y0)/(y1-y0);
  const ticks=[0,.5,1].map(t=>{const x=x0+t*(x1-x0),y=y0+t*(y1-y0);return `<path d="M${left} ${Y(y)}H${width-right} M${X(x)} ${top}V${height-bottom}" stroke="#d8e2df"/><text x="${left-6}" y="${Y(y)+4}" text-anchor="end">${y.toFixed(2)}</text><text x="${X(x)}" y="${height-bottom+15}" text-anchor="middle">${x.toFixed(3)}</text>`;}).join('');
  const line=fit ? `<path d="M${X(points[0].x)} ${Y(fit.intercept+fit.slope*points[0].x)}L${X(points[points.length-1].x)} ${Y(fit.intercept+fit.slope*points[points.length-1].x)}" stroke="#1c6d5b" stroke-width="2"/>` : '';
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Measured U–I scatter plot and linear fit"><g font-size="10" fill="#425552">${ticks}<text x="4" y="12">U/V</text><text x="${width-4}" y="${height-1}" text-anchor="end">I/A</text></g>${line}${points.map(p=>`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="3.8" fill="#ac523e" stroke="#fff"/>`).join('')}</svg>`;
}

const mounted = new WeakMap();
function validCircuitSnapshot(value) {
  if (!value || value.version !== 1 || typeof value.closed !== 'boolean' ||
      value.ranges?.current !== ranges.current || value.ranges?.voltage !== ranges.voltage || !value.settings) return false;
  if (!fields.every(([key,,min,max,step]) => {
    const number=value.settings[key], steps=(number-min)/step;
    return Number.isFinite(number) && number>=min && number<=max && Math.abs(steps-Math.round(steps))<1e-7;
  })) return false;
  if (!Array.isArray(value.wires) || value.wires.length > circuitPins.length*(circuitPins.length-1)/2) return false;
  const seen=new Set();
  for (const pair of value.wires) {
    if (!Array.isArray(pair) || pair.length!==2 || pair[0]===pair[1] || ![pair[0],pair[1]].every(pin=>circuitPins.includes(pin))) return false;
    const key=wireKey(...pair);
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

function mountCircuitBench(root,{onRecord}={}) {
  if (!root) return null;
  if (mounted.has(root)) return mounted.get(root);
  const settings = {...circuitDefaults};
  let wires=circuitPresets.terminal.map(pair=>[...pair]), closed=true, selected=null, model, energized;
  let lastDrag=0, seriesKey='', selectedPreset='', clickOrigin=null;
  const series=new Map();
  const options='<option value="">Select terminal</option>'+circuitPins.map(pin=>`<option value="${pin}">${label(pin)}</option>`).join('');
  const slider=([key,name,min,max,step,unit])=>`<label class="cwb-slider"><span>${name}</span><output data-value="${key}"></output><input data-setting="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${settings[key]}" aria-label="${name} (${unit})"></label>`;
  root.innerHTML=`<div class="cwb"><p class="cwb-intro">This standalone wiring bench models finite meter resistances. Select two terminals to connect a wire, then slide the rheostat to compare both measurement circuits.</p>
    ${workshopStep}<div class="cwb-toolbar" role="group" aria-label="Wiring presets"><button type="button" data-preset="terminal">Measure Terminal Voltage</button><button type="button" data-preset="load">Measure Load Voltage</button><button type="button" data-action="clear">Clear Wires</button></div>
    <div class="cwb-grid"><section class="cwb-work" aria-label="Wiring and circuit diagram"><div class="cwb-board-wrap">${board()}</div>
    <div class="cwb-action-row"><button type="button" class="cwb-switch" data-action="switch"></button><button type="button" data-action="undo">Undo Last Wire</button><span class="cwb-wiring" role="status" data-wiring></span></div>
    <details class="cwb-wires"><summary>Wire / Remove by Name <span data-wire-count></span></summary><div class="cwb-manual"><select aria-label="Start terminal" data-from>${options}</select><span>→</span><select aria-label="End terminal" data-to>${options}</select><button type="button" data-action="connect">Connect</button></div><ol data-wire-list></ol></details></section>
    <section class="cwb-console" aria-label="Meters and circuit settings"><div class="cwb-meters">${[['current','Ammeter A'],['voltage','Voltmeter V']].map(([key,name])=>`<div class="cwb-meter" data-meter="${key}"><span>${name}</span><strong></strong><small></small></div>`).join('')}</div>
    <p class="cwb-status" data-status></p><div class="cwb-settings">${slider(fields[0])}<details><summary>Supply & Meter Resistances</summary>${fields.slice(1).map(slider).join('')}</details></div>
    <details class="cwb-values"><summary>View Branch Values</summary><dl data-branches></dl></details></section></div>
    <section class="cwb-sampling" aria-label="Sampling and fitting"><div class="cwb-sample-toolbar"><h3>Sampling & U–I Fit</h3><button type="button" data-action="sample">Record Point</button><button type="button" data-action="clear-points">Clear Group Data</button></div>
    <p class="cwb-fit-summary" data-fit></p><p data-sample-status role="status"></p><div class="cwb-fit-grid"><div class="cwb-plot" data-plot></div><div class="cwb-table" data-table></div></div></section></div>`;
  const get=selector=>root.querySelector(selector);
  const every=selector=>[...root.querySelectorAll(selector)];
  const notes=get('[data-wiring]'), feedback=get('[data-sample-status]');
  const presetTopology=Object.fromEntries(Object.entries(circuitPresets).map(([key,pairs])=>[key,solveCircuit(settings,pairs,true).topology]));
  function mark(pin,message='') {
    selected=pin;
    for (const el of every('[data-pin]')) el.setAttribute('aria-pressed',String(pin===el.dataset.pin));
    notes.textContent=message || (pin ? `Selected ${label(pin)}; choose another terminal.` : 'Select two terminals to connect a wire.');
  }
  function renderWires() {
    get('.cwb-leads').innerHTML=wires.map(([a,b])=>{const path=wirePath(a,b);return `<path d="${path}" fill="none" stroke="#f1f3f0" stroke-width="6.8" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="${wireTint(a,b)}" stroke-width="3.4" stroke-linejoin="round"/>`;}).join('');
    get('[data-wire-count]').textContent=`(${wires.length} ${wires.length===1?'wire':'wires'})`;
    get('[data-wire-list]').innerHTML=wires.map(([a,b],i)=>`<li><span>${label(a)} ↔ ${label(b)}</span><button type="button" data-remove="${i}" aria-label="Remove wire between ${label(a)} and ${label(b)}">Remove</button></li>`).join('');
    get('[data-action="undo"]').disabled=!wires.length;
    get('[data-action="clear"]').disabled=!wires.length;
  }
  function guide(points,fit) {
    const step=get('.workshop-step');
    if (!wires.length) return setWorkshopStep(step,1,4,'Keep the switch open, then select terminals or load a preset');
    if (energized.shorted) return setWorkshopStep(step,1,4,'Remove the short circuit across the supply terminals');
    if (!closed && Math.abs(model.loadCurrent)>1e-9) return setWorkshopStep(step,1,4,'Check why current still flows through the load with the switch open');
    if (!energized.connected.ammeter || !energized.connected.voltmeter) return setWorkshopStep(step,1,4,'Verify that both meters are fully wired in');
    if (energized.ammeterShorted || energized.voltmeterShorted) return setWorkshopStep(step,1,4,'Check for a wire bypassing either meter');
    if (energized.current<0 || energized.voltage<0) return setWorkshopStep(step,1,4,'Open the switch and verify meter polarities');
    if (energized.current>ranges.current+1e-9 || energized.voltage>ranges.voltage+1e-9) return setWorkshopStep(step,2,4,'Adjust circuit values so both readings stay within range');
    if (energized.current<=1e-9 || energized.voltage<=1e-9 || Math.abs(energized.loadCurrent)<=1e-9) return setWorkshopStep(step,1,4,'Check the load loop and where each meter is connected');
    if (!closed) return setWorkshopStep(step,2,4,'Verify meter polarity and range, then close the switch');
    if (fit) return setWorkshopStep(step,4,4,'Explain the fitted intercept and slope based on your wiring');
    const repeated=points.some(p=>Math.abs(p.x-model.current)<1e-8);
    setWorkshopStep(step,3,4,repeated?'Keep wiring fixed, slide the rheostat, and record the next point':'Read current and voltage, then record this point');
  }
  function renderFit() {
    const points=series.get(seriesKey)||[], fit=bestFit(points);
    guide(points,fit);
    let summary='Keep wiring and meter resistances fixed, vary the load, and record at least 3 distinct currents. Sample sets stay grouped until this page closes.';
    if (fit) {
      const sign=fit.slope<0?'−':'+';
      summary=`Fit: U = ${fit.intercept.toFixed(4)} ${sign} ${Math.abs(fit.slope).toFixed(4)} I (intercept ${fit.intercept.toFixed(4)} V, slope ${fit.slope.toFixed(4)} Ω).`;
      if (fit.r2!==null) summary+=` R² = ${fit.r2.toFixed(4)}.`;
      if (selectedPreset==='terminal') summary+=' The ammeter misses the voltmeter branch current, making both the intercept and |slope| too small; lower Rᵥ to magnify this effect.';
      if (selectedPreset==='load') summary+=' The ammeter measures the main-branch current, so the intercept equals E and |slope| equals r + Rₐ.';
      summary+=' Fitting uses full solver precision.';
    } else if (points.length) summary=`Recorded ${points.length} ${points.length===1?'point':'points'}. Keep wiring and meter resistances fixed, adjust the load, and continue sampling.`;
    get('[data-fit]').textContent=summary;
    get('[data-action="clear-points"]').disabled=!points.length;
    get('[data-plot]').innerHTML=renderPlot(points,fit);
    get('[data-table]').innerHTML=points.length ? `<table><caption>Current Group Measurements</caption><thead><tr><th>R / Ω</th><th>I / A</th><th>U / V</th></tr></thead><tbody>${points.map(p=>`<tr><td>${p.R}</td><td>${p.x.toFixed(3)}</td><td>${p.y.toFixed(3)}</td></tr>`).join('')}</tbody></table>` : '';
  }
  function refresh() {
    model=solveCircuit(settings,wires,closed);
    // Preflight uses the closed circuit only to guide the next action; displays always use model.
    energized=closed ? model : solveCircuit(settings,wires,true);
    const previousKey=seriesKey;
    seriesKey=[model.topology,...['emf','internal','ammeter','voltmeter'].map(k=>settings[k])].join(':');
    selectedPreset=Object.keys(presetTopology).find(key=>presetTopology[key]===model.topology)||'';
    for (const btn of every('[data-preset]')) btn.setAttribute('aria-pressed',String(btn.dataset.preset===selectedPreset));
    for (const [key,,,,,unit] of fields) {
      const output=get(`[data-value="${key}"]`);output.textContent=`${Number(settings[key].toFixed(3))} ${unit}`;
    }
    get('[data-board="emf"]').textContent=`${settings.emf.toFixed(1)} V`;
    get('[data-board="load"]').textContent=`${settings.load} Ω`;
    get('[data-slider]').setAttribute('transform',`translate(0 ${64*(settings.load-1)/49})`);
    const sw=get('[data-action="switch"]');sw.setAttribute('aria-pressed',String(closed));sw.textContent=closed?'Switch Closed · Open':'Switch Open · Close';
    get('[data-switch-arm]').setAttribute('d',closed?'M192 68L246 68':'M192 68L240 47');
    const measures={current:reading(model.current,ranges.current,'A'),voltage:reading(model.voltage,ranges.voltage,'V')};
    for (const [key,state] of Object.entries(measures)) {
      const out=get(`[data-meter="${key}"]`);out.dataset.tone=state.tone;out.querySelector('strong').textContent=state.text;out.querySelector('small').textContent=state.note;
      get(`[data-needle="${key}"]`).setAttribute('transform',`rotate(${-54+108*state.fraction})`);
    }
    const status=get('[data-status]');
    const atypical=Object.values(measures).find(m=>m.tone==='warn');
    let message, tone='ok';
    if (model.shorted) {message='The supply terminals are directly shorted, dropping terminal voltage to zero. In a real lab, disconnect power before removing the short.';tone='warn';}
    else if (!closed && energized.shorted) {message='Closing the switch now would short the power supply. Check the wires around the switch first.';tone='warn';}
    else if (!closed && Math.abs(model.loadCurrent)>1e-9) {message='Current is still flowing through the load while the switch is open. Trace the path bypassing the switch.';tone='warn';}
    else if (atypical) {message=atypical.text==='Reversed'?'A meter needle is pegged in reverse. Open the switch and swap its two leads.':'A meter reading exceeds its range limit. Increase series resistance or adjust wiring before sampling.';tone='warn';}
    else if (model.sourceCurrent===0) {message='No closed current path from the supply. Check the switch and wiring from + back to −.';tone='idle';}
    else if (!model.connected.ammeter || !model.connected.voltmeter) {message='At least one meter terminal is open or isolated from the supply. Check both meter leads.';tone='idle';}
    else if (model.ammeterShorted || model.voltmeterShorted) {message='Both terminals of a meter are at the same potential; check if a wire bypasses it.';tone='warn';}
    else if (!closed && model.loadCurrent===0) {message='The switch branch is open and load current is zero. Check whether supply current returns via another branch.';tone='idle';}
    else if (selectedPreset==='terminal') message='Voltmeter spans the supply; ammeter measures only the load branch. Supply output current also includes the voltmeter branch.';
    else if (selectedPreset==='load') message='Voltmeter spans the load; ammeter measures main-branch current. The ammeter voltage drop adds to the fitted slope.';
    else message='Custom wiring active. Trace what each meter measures before recording data.';
    status.textContent=message;status.dataset.tone=tone;
    const f=(x,unit)=>x===null?'Disconnected':`${x.toFixed(5)} ${unit}`;
    get('[data-branches]').innerHTML=[['Supply Output Current',f(model.sourceCurrent,'A')],['Terminal Voltage',f(model.terminalVoltage,'V')],['Load Branch Current',f(model.loadCurrent,'A')],['Voltmeter Branch Current',f(model.voltage===null?null:model.voltage/settings.voltmeter,'A')]].map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('');
    const usable=model.current!==null && model.voltage!==null && model.current>1e-9 && model.voltage>1e-9 && !model.shorted && !atypical;
    get('[data-action="sample"]').disabled=!usable;
    if (previousKey!==seriesKey) feedback.textContent='';
    renderFit();
  }
  function join(a,b) {
    if (!a || !b) {mark(null,'Select two terminals first.');return;}
    if (a===b) {mark(null,'Please choose two different terminals.');return;}
    if (wires.some(([u,v])=>wireKey(a,b)===wireKey(u,v))) {mark(null,'A wire already connects these terminals.');return;}
    wires.push([a,b]);mark(null,`Connected ${label(a)} and ${label(b)}.`+(closed?' The switch is still closed; open power before rewiring in a real lab.':''));renderWires();refresh();
  }
  function togglePin(pin) { if (selected===pin) mark(null,'Selection cleared.'); else if (selected) join(selected,pin); else mark(pin); }
  const boardNode=get('.cwb-board');
  boardNode.addEventListener('pointerdown',event=>{
    const el=event.target.closest('[data-pin]');clickOrigin=el ? {pin:el.dataset.pin,id:event.pointerId} : null;
    if (el && boardNode.setPointerCapture) boardNode.setPointerCapture(event.pointerId);
  });
  boardNode.addEventListener('pointerup',event=>{
    if (!clickOrigin || clickOrigin.id!==event.pointerId) return;
    const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-pin]');
    if (target && boardNode.contains(target)) {
      if (target.dataset.pin!==clickOrigin.pin) join(clickOrigin.pin,target.dataset.pin);
      else togglePin(target.dataset.pin);
    }
    clickOrigin=null;lastDrag=Date.now();
  });
  boardNode.addEventListener('pointercancel',()=>{clickOrigin=null;});
  boardNode.addEventListener('keydown',event=>{
    const el=event.target.closest('[data-pin]');
    if (event.key==='Escape') { mark(null); return; }
    if (el && (event.key===' ' || event.key==='Enter')) { event.preventDefault();togglePin(el.dataset.pin); }
  });
  root.addEventListener('click',event=>{
    const pin=event.target.closest('[data-pin]');
    if (pin) { if (Date.now()-lastDrag>240) togglePin(pin.dataset.pin);return; }
    const btn=event.target.closest('button');if (!btn) return;
    if (btn.dataset.preset) {wires=circuitPresets[btn.dataset.preset].map(pair=>[...pair]);closed=true;mark(null,'Preset loaded; you can modify the wiring freely.');renderWires();refresh();return;}
    if (btn.hasAttribute('data-remove')) {const i=Number(btn.dataset.remove);wires.splice(i,1);mark(null,'Wire removed.');renderWires();refresh();get('.cwb-wires summary').focus();return;}
    switch (btn.dataset.action) {
      case 'switch': closed=!closed;refresh();break;
      case 'clear': wires=[];closed=false;mark(null,'All wires removed and switch opened.');renderWires();refresh();break;
      case 'undo': wires.pop();mark(null,'Removed the last wire.');renderWires();refresh();break;
      case 'connect': join(get('[data-from]').value,get('[data-to]').value);break;
      case 'sample': {
        const points=series.get(seriesKey)||[];
        if (points.some(p=>Math.abs(p.x-model.current)<1e-8)) {feedback.textContent='A point with this current is already recorded; slide the rheostat first.';break;}
        points.push({x:model.current,y:model.voltage,R:settings.load});points.sort((a,b)=>a.x-b.x);series.set(seriesKey,points);
        feedback.textContent=`Recorded point #${points.length}.`;renderFit();
        if (onRecord) {
          const snapshot={version:1,settings:{...settings},wires:wires.map(pair=>[...pair]),closed,ranges:{...ranges}};
          const {current,voltage,sourceCurrent,loadCurrent,terminalVoltage}=model;
          onRecord({snapshot,current,voltage,sourceCurrent,loadCurrent,terminalVoltage});
        }
        break;
      }
      case 'clear-points': series.delete(seriesKey);feedback.textContent='Cleared points for this wiring and parameter set.';renderFit();break;
    }
  });
  root.addEventListener('input',event=>{
    const key=event.target.dataset.setting;if (!key) return;
    settings[key]=Number(event.target.value);feedback.textContent='';refresh();
  });
  const api={restore(snapshot) {
    if (!validCircuitSnapshot(snapshot)) return false;
    for (const [key] of fields) {
      settings[key]=snapshot.settings[key];
      get(`[data-setting="${key}"]`).value=settings[key];
    }
    wires=snapshot.wires.map(pair=>[...pair]);closed=snapshot.closed;
    mark(null,'Restored saved wiring, switch state, and parameters.');renderWires();refresh();
    feedback.textContent='';return true;
  }};
  mark(null);renderWires();refresh();mounted.set(root,api);
  return api;
}

return {validCircuitSnapshot, mountCircuitBench};
})();
