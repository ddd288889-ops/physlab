modules["meter-lab.js"]=(()=>{
// The bench source holds its set voltage until the 2 A current limit is reached.
// The sense-port, low-current shunt and high-current shunt are distinct physical inputs.
const fuseRating = .200;
const voltageInput = 1e7;
const milliampShunt = 1;
const ampShunt = .02;
const sourceLimit = 2;
const fuseStore = 'physlab.digital-meter.ma-fuse.v1';
let rememberedFuse = false;

function choice(value, maximum, fallback) {
  return Number.isInteger(value) && value >= 0 && value <= maximum ? value : fallback;
}
function numberIn(value, low, high, fallback) {
  return Number.isFinite(value) ? Math.max(low, Math.min(high, value)) : fallback;
}
function originalSetup(input = {}) {
  const mode = choice(input.mode, 2, 0);
  return {
    ...input, mode,
    supply:numberIn(input.supply, 1, 9, 4.5), load:numberIn(input.load, 100, 1000, 300),
    // Records from previous versions only stored mode, supply and load.
    power:choice(input.power, 1, mode === 2 ? 0 : 1),
    jack:choice(input.jack, 2, mode === 1 ? 1 : 0),
    wiring:choice(input.wiring, 2, mode === 1 ? 1 : 0),
    range:choice(input.range, 1, 1), polarity:choice(input.polarity, 1, 0),
    fuse:choice(input.fuse, 1, 0)
  };
}
function circuit(p) {
  const polarity = p.polarity ? -1 : 1;
  const ohmTest = !p.power && p.mode === 2 && p.jack === 0 && p.wiring === 0;
  if (!p.power) {
    const excitation = ohmTest ? (p.range ? .0001 : .001) * polarity : 0;
    return {voltage:p.load * excitation, sourceCurrent:0, portVoltage:p.wiring === 0 ? p.load * excitation : 0,
      meterCurrent:0, limited:false};
  }
  let portR = Infinity;
  if (p.jack === 1 && !p.fuse) portR = milliampShunt;
  if (p.jack === 2) portR = ampShunt;
  if (p.jack === 0 && p.mode === 0) portR = voltageInput;
  if (p.wiring === 1) {
    const sourceCurrent = Math.min(sourceLimit, p.supply / (p.load + portR));
    const voltage = sourceCurrent * p.load;
    const portVoltage = Number.isFinite(portR) ? sourceCurrent * portR : p.supply;
    return {voltage, sourceCurrent, portVoltage, meterCurrent:sourceCurrent, limited:sourceCurrent === sourceLimit};
  }
  const parallel = p.wiring === 0;
  const conductance = 1 / p.load + (parallel ? 1 / portR : 0);
  const sourceCurrent = Math.min(sourceLimit, p.supply * conductance);
  const voltage = sourceCurrent / conductance;
  return {voltage, sourceCurrent, portVoltage:parallel ? voltage : 0,
    meterCurrent:parallel ? voltage / portR : 0, limited:sourceCurrent === sourceLimit};
}

// Call only on the live parameter set to commit the returned fuse state.
// The plotting path can evaluate arbitrary hypothetical points without damaging the live fuse.
function meterState(input = {}) {
  const p = originalSetup(input);
  if (!p.fuse && p.jack === 1 && circuit(p).meterCurrent > fuseRating + 1e-12) p.fuse = 1;
  return p;
}
const voltageRanges = [{limit:2, digits:3, label:'2 V'}, {limit:20, digits:2, label:'20 V'}];
const currentRanges = [{limit:20, digits:2, label:'20 mA'}, {limit:200, digits:1, label:'200 mA'}];
const resistanceRanges = [{limit:200, digits:1, label:'200 Ω'}, {limit:2000, digits:0, label:'2000 Ω'}];
const highRange = {limit:10, digits:2, label:'10 A'};
function measurement(p, d) {
  const sign = p.polarity ? -1 : 1;
  const range = p.mode === 0 ? voltageRanges[p.range] : p.mode === 2 ? resistanceRanges[p.range] :
    p.jack === 2 ? highRange : currentRanges[p.range];
  const unit = p.mode === 0 ? 'V' : p.mode === 2 ? 'Ω' : p.jack === 2 ? 'A' : 'mA';
  const message = (lcd, status, feedback) => ({lcd, status, feedback, value:null, unit, range, negative:false, dot:-1, dialText:lcd});
  if (p.jack === 1 && p.fuse)
    return message('FUSE','fuse','The 200 mA fuse on the mA input is blown, leaving that jack open. Turn off the external supply and disconnect the probes before replacing the fuse.');
  if ((p.mode === 1) !== (p.jack !== 0))
    return message('LEAd','jack','Dial mode does not match the red lead jack. Use VΩ for V and Ω measurements, and mA or 10A for DC current.');
  if (p.mode === 2 && p.power && p.wiring !== 2)
    return message('Err','liveOhm','External power detected in Resistance mode; internal test current is halted. Turn off the external supply before probing an isolated resistor.');
  if (p.mode === 2 && p.wiring !== 0)
    return message('OL','openOhm','Resistance test loop is open. With power off, connect both probes across the resistor terminals.');
  if (p.mode === 0 && (p.wiring === 2 || (!p.power && p.wiring === 1)))
    return message('----','floating','Voltage input is floating with an undefined potential difference. Connect both probes in parallel across the component.');
  const value = p.mode === 2 ? p.load : p.mode === 0 ? d.portVoltage * sign :
    d.meterCurrent * sign * (unit === 'mA' ? 1000 : 1);
  const count = Math.round(Math.abs(value) * 10 ** range.digits);
  if (count >= Math.round(range.limit * 10 ** range.digits))
    return message('OL','range','Reading exceeds the '+range.label+' range limit. Switch to a higher range and read again.');
  let status='ok',feedback='';
  if (p.wiring === 2) {
    status='open';feedback='Both probes are disconnected; current through the ammeter is zero.';
  } else if (p.mode === 0 && p.wiring === 1) {
    status='seriesV';feedback='Voltmeter is wired in series with the main loop. Its 10 MΩ impedance limits current so it reads its own terminal voltage; wire in parallel to measure load voltage.';
  } else if (p.mode === 1 && p.wiring === 0) {
    status='shunt';feedback=p.power?'Low-resistance current input is shunting the supply, triggering the 2 A current limit. Turn off power and wire the ammeter in series with the load.':'Ammeter is wired in parallel across the load. Switch to series wiring before turning power on.';
  } else if (!p.power && p.mode !== 2) {
    status='off';feedback='External supply is off. Verify the jack, range, and wiring before turning power on.';
  } else if (p.mode === 2) {
    feedback='External supply is off. The meter measures resistance using its internal test current; reversing the probes does not change the reading.';
  } else if (p.polarity) {
    feedback='Probe points are reversed, yielding a negative reading. DC voltage is red minus black; DC current is positive into the red probe.';
  } else {
    feedback=p.mode===0?'Voltmeter is connected in parallel across the load with the red probe on the higher-potential terminal.':'Ammeter is wired in series with the load, with current entering the red probe. The internal shunt drops a small voltage.';
  }
  const magnitude = (count / 10 ** range.digits).toFixed(range.digits);
  const negative = value < 0 && count !== 0;
  return {lcd:magnitude.replace('.','').padStart(4,' '),status,feedback,value,unit,range,negative,
    dot:range.digits ? 3 - range.digits : -1, dialText:(negative?'−':'')+magnitude+' '+unit};
}
function meterSample(input = {}, t = 0) {
  const p=meterState(input), d=circuit(p), m=measurement(p,d);
  return {t, voltage:d.voltage, current:1000*d.sourceCurrent, resistance:p.load,
    portVoltage:d.portVoltage, meterCurrent:d.meterCurrent, sourceLimited:d.limited,
    fuse:p.fuse, value:m.value, unit:m.unit, digits:m.range.digits, lcd:m.lcd, dot:m.dot,
    negative:m.negative, status:m.status, feedback:m.feedback, dialText:m.dialText, overrange:m.status==='range',
    hasWarning:!['ok','off','open'].includes(m.status)};
}
const segmentMap = {
  '0':'abcdef','1':'bc','2':'abdeg','3':'abcdg','4':'bcfg','5':'acdfg','6':'acdefg','7':'abc','8':'abcdefg','9':'abcdfg',
  F:'aefg',U:'bcdef',S:'acdfg',E:'adefg',L:'def',A:'abcefg',d:'bcdeg',O:'abcdef',r:'eg','-':'g',' ':''
};
function poseDigitalMeter(n,input,s) {
  const p=meterState(input);
  const visible=(name,value)=>{if(n[name])n[name].visible=Boolean(value);};
  if(n.Dial)n.Dial.rotation.y += [0,60,-60][p.mode]*Math.PI/180;
  const chars=s.lcd.padStart(4,' ').slice(-4);
  for(let i=0;i<4;i++)for(const segment of 'abcdefg')
    visible('Seg'+i+segment,(segmentMap[chars[i]]||'').includes(segment));
  // The display has two movable decimal points. For 1.000 use the left
  // point one digit pitch earlier. All pose coordinates reset before each frame.
  const first=n.Seg0g?.spec?.pos, second=n.Seg1g?.spec?.pos;
  const pitch=first&&second ? second[0]-first[0] : 0;
  visible('Dot1',s.dot===1||s.dot===0);
  visible('Dot2',s.dot===2);
  if(s.dot===0&&pitch&&n.Dot1)n.Dot1.position.x-=pitch;

  // Every numerical range fits 1999 counts. Its leading digit (1, 0 or
  // blank) leaves the centre bar unused, even when all four digits are lit.
  if(s.negative&&pitch){
    const minus=n.Seg0g;
    minus.position.x-=pitch*.5;
    minus.scale.x*=.55;
    minus.visible=true;
  }
  ['V','mA','Ω'].forEach((unit,i)=>visible('DmmUnit'+i,s.unit===unit&&s.value!==null));
  // The 10 A range uses at most three digits (0.00 through 9.99).
  // Its unused first digit supplies the unit glyph on the LCD plane.
  // The bottom bar becomes the crossbar of A, leaving the sign independent.
  if(s.unit==='A'&&s.value!==null&&chars[0]===' '&&first&&n.DmmUnit0){
    const unit=n.DmmUnit0.spec.pos, unitScale=.23;
    for(const letter of 'abcdef'){
      const segment=n['Seg0'+letter];
      const position=letter==='d'?first:segment.spec.pos;
      segment.position.x=unit[0]+(position[0]-first[0])*unitScale;
      segment.position.y=unit[1];
      segment.position.z=unit[2]+(position[2]-first[2])*unitScale;
      // Give the small unit legend heavier strokes than the full-size digits.
      const horizontal=letter==='a'||letter==='d';
      segment.scale.x*=horizontal?unitScale:unitScale*1.6;
      segment.scale.z*=horizontal?unitScale*1.6:unitScale;
      segment.scale.y*=unitScale;
      segment.visible=true;
    }
  }
  const topology=p.wiring===2?'MeterOpen':p.wiring===1?'MeterSeries':p.mode===2?'MeterOhm':'MeterParallel';
  for(const name of ['MeterParallel','MeterSeries','MeterOhm']){
    const hasRev=Boolean(n[name+' reverse']);
    visible(name,name===topology&&(!p.polarity||!hasRev));
    if(hasRev)visible(name+' reverse',name===topology&&p.polarity);
  }
  visible('SupplyLead',p.power);
  visible('Source to A',p.power&&p.wiring!==1);
}

const panelStyle = `
.meter-lab {display:grid;gap:14px;color:var(--ink,inherit);font-size:14px}
.meter-lab h3 {margin:0;font-size:1.05rem}.meter-bench-top,.meter-bench-actions {display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:9px}
.meter-lab output {font:600 1.3rem/1.3 ui-monospace,monospace;color:var(--pine,#2c5a55);padding:7px 13px;border:1px solid currentColor;border-radius:5px;font-variant-numeric:tabular-nums}
.meter-lab .meter-select-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px 13px}
.meter-lab label {display:grid;gap:5px}.meter-lab select {width:100%;min-height:36px;max-width:100%;background:var(--card,#fbf8f1);color:var(--ink,#1f2321);border:1px solid var(--line,#596568);border-radius:5px;padding:3px 8px;font:inherit}
.meter-lab p {margin:0;line-height:1.6}.meter-lab [data-alert="true"] {color:var(--cinnabar,#b03a2e)}.meter-bench-actions {justify-content:flex-start}
.meter-bench-actions button {min-height:34px}.meter-lab .meter-wires {font: .9rem/1.6 ui-monospace,monospace;font-variant-numeric:tabular-nums}
`;
const labelFor = {
  mode:['meterMode','Dial Mode',['DC Voltage V','DC Current A','Resistance Ω']],
  jack:['meterJack','Red Lead Jack',['VΩ Jack','mA Jack · 200 mA Fuse','10A Jack']],
  wiring:['meterWiring','Probe Wiring',['Parallel across resistor','Series between supply & load','Probes disconnected']],
  range:['meterRange','Manual Range',[]],
  polarity:['meterPolarity','Probe Polarity',['Red on positive node','Red & black reversed']]
};
function optionMarkup(items) {
  return items.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('');
}
function readFuseMemory() {
  try {return rememberedFuse || globalThis.localStorage.getItem(fuseStore) === '1';}
  catch {return rememberedFuse;}
}
function saveFuseMemory(value) {
  rememberedFuse = Boolean(value);
  try {if(value)globalThis.localStorage.setItem(fuseStore,'1');else globalThis.localStorage.removeItem(fuseStore);}
  catch { /* In-memory latch still works when persistence is unavailable. */ }
}
function mountMeterLab(root,kind,initial,api) {
  if(!root||kind!=='multimeter')return {update(){},destroy(){}};
  root.innerHTML='<section class="meter-lab"><style>'+panelStyle+'</style><div class="meter-bench-top"><h3>Digital Meter Wiring & Range</h3><output id="meterDisplay" aria-label="Digital multimeter reading"></output></div>'+
    '<div class="meter-select-grid">'+Object.entries(labelFor).map(([key,[id,label,choices]])=>
      '<label for="'+id+'">'+label+'<select id="'+id+'" data-meter="'+key+'">'+optionMarkup(choices)+'</select></label>').join('')+'</div>'+
    '<p class="meter-wires" id="meterConnections"></p><p id="meterFeedback" role="status"></p>'+
    '<div class="meter-bench-actions"><button type="button" class="sub-button" id="meterPower"></button><button type="button" class="sub-button" id="meterReplaceFuse">Replace 200 mA Fuse</button><button type="button" class="sub-button" id="meterAnalog">Practice Analog Ohmmeter</button></div><p id="meterFuseState"></p></section>';
  const find=id=>root.querySelector('#'+id);
  rememberedFuse=readFuseMemory();
  let current, lastSignature='', lastRanges='', pending=false, destroyed=false;
  function patch(change) {if(!destroyed) api.setParams(change);}
  function update(incoming = {},t=0) {
    if(destroyed)return;
    let p=meterState(incoming);
    if(p.fuse&&!rememberedFuse)saveFuseMemory(true);
    if(rememberedFuse&&!p.fuse)p={...p,fuse:1};
    current=p;
    if(p.fuse && !incoming.fuse && !pending) {
      pending=true;
      queueMicrotask(()=>{pending=false;if(!destroyed&&current?.fuse)patch({fuse:1});});
    }
    const signature=[p.mode,p.power,p.jack,p.wiring,p.range,p.polarity,p.fuse,p.supply,p.load].join('|');
    if(signature===lastSignature)return;
    lastSignature=signature;
    const reading=meterSample(p,t);
    const choices=p.mode===0?voltageRanges:p.mode===2?resistanceRanges:currentRanges;
    const options=p.mode===1&&p.jack===2?['10 A · Dedicated Jack']:choices.map(r=>r.label);
    const rangeKey=options.join('|');
    const range=find('meterRange');
    if(lastRanges!==rangeKey){range.innerHTML=optionMarkup(options);lastRanges=rangeKey;}
    range.disabled=options.length===1;
    for(const [key,[id]] of Object.entries(labelFor))find(id).value=String(key==='range'&&range.disabled?0:p[key]);
    find('meterDisplay').textContent=reading.dialText;
    find('meterDisplay').dataset.alert=String(reading.hasWarning);
    find('meterFeedback').textContent=reading.feedback;
    find('meterFeedback').dataset.alert=String(reading.hasWarning);
    const terminals=p.wiring===2?'Both probes disconnected':p.wiring===1?
      (p.polarity?'Red → A, Black → P':'Red → P, Black → A'):(p.polarity?'Red → B, Black → A':'Red → A, Black → B');
    find('meterConnections').textContent='External supply '+(p.power?'ON':'OFF')+' · Black lead in COM · '+terminals;
    find('meterPower').textContent=p.power?'Turn Off External Supply':'Turn On External Supply';
    find('meterPower').setAttribute('aria-pressed',String(Boolean(p.power)));
    find('meterReplaceFuse').disabled=!(p.fuse&&!p.power&&p.wiring===2);
    find('meterFuseState').textContent='mA fuse: '+(p.fuse?'Blown. Turn off supply and disconnect probes to replace.':'Intact.')+' Bench DC supply current-limited at 2 A.';
  }
  function change(e){const key=e.target?.dataset?.meter;if(key&&Object.hasOwn(labelFor,key))patch({[key]:Number(e.target.value)});}
  function click(e) {
    const button=e.target.closest('button'); if(!button||!current)return;
    if(button.id==='meterPower')patch({power:current.power?0:1});
    if(button.id==='meterReplaceFuse'&&current.fuse&&!current.power&&current.wiring===2){
      saveFuseMemory(false);current={...current,fuse:0};patch({fuse:0});
    }
    if(button.id==='meterAnalog')api.openLab?.('analogOhm');
  }
  root.addEventListener('change',change);root.addEventListener('click',click);
  update(initial);
  return {update,destroy(){destroyed=true;root.removeEventListener('change',change);root.removeEventListener('click',click);root.replaceChildren();}};
}

return {meterState, meterSample, poseDigitalMeter, mountMeterLab};
})();
