modules["record-statistics.js"]=(()=>{
const {catalog, labTitles}=modules["catalog.js"];
const {sweepChangesWithTime}=modules["chart.js"];

function number(value){
  if(typeof value==='number')return value;
  if(typeof value==='string'&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim()))return Number(value);
  return NaN;
}

function fieldCell(cells,field){
  return cells.find(c=>c.key===field.key||(!c.key&&c.label===field.label));
}

function setup(row,lab){
  const params={};
  for(const field of lab.params){
    const cell=fieldCell(row.params,field);
    if(!cell||cell.unit!==field.unit)return null;
    const choice=field.choices?.indexOf(cell.value);
    const value=choice>=0?choice:number(cell.value);
    if(!Number.isFinite(value)||field.choices&&!Number.isInteger(value))return null;
    params[field.key]=value;
  }
  for(const field of lab.params){
    const bounds=lab.paramBounds?.(field.key,params)||field;
    if(params[field.key]<bounds.min||params[field.key]>bounds.max)return null;
  }
  if(row.kind==='analogOhm'){
    if(typeof row.ohmZeroed!=='boolean')return null;
    params._zeroed=row.ohmZeroed;
  }
  return params;
}

function isTimeDependent(lab,field){
  if(lab.sweep)return sweepChangesWithTime(lab,field.key);
  if(field.key==='period'&&(lab===catalog.pendulum||lab===catalog.spring||lab===catalog.travelingWave))return false;
  return !(lab===catalog.capacitor&&field.key==='tau');
}

function fieldReading(lab,cell){
  const field=lab.metrics.find(m=>m.unit===cell.unit&&(
    cell.key?cell.key===m.key:cell.label===m.label||cell.label===m.label.replace(/^(Theoretical |Model )/i,'')));
  if(!field)return null;
  // These old labels used a different current convention when changing range.
  if(lab===catalog.analogOhm&&['Meter current','Short-circuit current offset'].includes(cell.label))return null;
  return field;
}

function modelValue(kind,field,state){
  if(kind==='photoelectric'&&['energy','stopping'].includes(field.key)&&state.energy<=0)return null;
  if(kind==='multimeter'&&state.status!=='ok')return null;
  const result=field.read?field.read(state):state[field.key];
  return Number.isFinite(result)?result:null;
}

// Only combine observations whose instrument settings and acquisition method can be reconstructed.
function measurementGroups(rows){
  const groups=new Map();
  for(const row of rows){
    if(row.source!=='manual')continue;
    const lab=catalog[row.kind];
    if(!lab||!Number.isFinite(row.t))continue;
    const params=setup(row,lab);
    if(!params)continue;
    const controls=lab.params.map(p=>p.label+' '+(p.choices?p.choices[params[p.key]]:params[p.key])+(p.unit?' '+p.unit:''));
    if(row.kind==='analogOhm')controls.push(params._zeroed?'Zeroed':'Not zeroed');
    const byKey=new Map(row.metrics.map(m=>[m.key,m]));
    const cellNumber=(key,unit)=>byKey.get(key)?.unit===unit?number(byKey.get(key).value):NaN;
    let method='Manual Reading',protocol='';
    const candidates=[];
    if(row.workshop?.type==='fringe'&&row.kind==='doubleSlit'){
      method='Micrometer Eyepiece';
      const intervals=cellNumber('fringeN','');
      if(!Number.isSafeInteger(intervals)||intervals<=0)continue;
      protocol=intervals+(intervals===1?' fringe interval':' fringe intervals');
      candidates.push({key:'fringeSpacing',label:'Measured Fringe Spacing',unit:'mm',reference:lab.sample(params,0).spacing},
        {key:'fringeWavelength',label:'Measured Wavelength',unit:'nm',reference:params.wavelength});
    }else if(!row.workshop&&row.kind==='pendulum'&&(byKey.has('cycles')||byKey.has('oscillations'))){
      method='Cumulative Timing';
      const fit=byKey.has('cycles'),cycleCell=byKey.get(fit?'cycles':'oscillations'),cycles=cycleCell&&['','cycles','oscillations','count','times'].includes(cycleCell.unit)?number(cycleCell.value):NaN;
      if(!Number.isSafeInteger(cycles)||cycles<=0)continue;
      protocol=cycles+(cycles===1?' full oscillation':' full oscillations');
      if(fit){
        const field=lab.params.find(p=>p.key==='length'),length=cellNumber('measuredLength','m');
        if(!Number.isFinite(length)||length<field.min||length>field.max)continue;
        protocol+=' · Manual length '+length+' m';
        params.length=length;
      }
      const period=lab.sample(params,0).period;
      candidates.push({key:'period',label:'Timed Period',unit:'s',reference:period},
        {key:'elapsed',label:'Elapsed Time',unit:'s',reference:cycles*period},
        {key:'measuredGravity',label:'Calculated Gravity',unit:'m/s²',reference:params.gravity});
    }else{
      if(row.workshop)continue;
      let cells=row.metrics;
      if(row.kind==='emf'&&cells.length===2&&byKey.has('current')&&byKey.has('voltage')){
        method='Dual-Meter Reading';
      }else if(row.kind==='boyle'&&byKey.has('measuredVolume')&&byKey.has('pressure')){
        const volume=cellNumber('measuredVolume','mL'),field=lab.params.find(p=>p.key==='volume');
        if(!Number.isFinite(volume)||volume<field.min||volume>field.max)continue;
        method='Volume & Pressure Reading';protocol='Manual plunger '+volume+' mL';params.volume=volume;
        cells=[byKey.get('pressure')];
      }else if(cells.length!==1)continue;
      const state=lab.sample(params,row.t);
      for(const cell of cells){
        const field=fieldReading(lab,cell);
        if(!field)continue;
        const reference=modelValue(row.kind,field,state);
        if(reference===null)continue;
        candidates.push({key:field.key,label:field.label.replace(/^(Theoretical |Model )/i,''),unit:field.unit,
          reference,raw:cell.value,time:isTimeDependent(lab,field)?row.t:null});
      }
    }
    for(const metric of candidates){
      const cell=byKey.get(metric.key);
      const raw=metric.raw??(cell?.unit===metric.unit?cell.value:undefined);
      const reading=number(raw);
      if(!Number.isFinite(reading)||!Number.isFinite(metric.reference))continue;
      const conditions=controls.slice();
      if(protocol)conditions.push(protocol);
      if(metric.time!=null)conditions.push('Sim time '+metric.time+' s');
      const id=JSON.stringify([row.kind,method,metric.key,metric.unit,conditions]);
      if(!groups.has(id))groups.set(id,{id,kind:row.kind,method,conditions,label:metric.label,unit:metric.unit,reference:metric.reference,recordedPlace:-Infinity,values:[]});
      const group=groups.get(id),[mantissa,exponent='0']=String(raw).trim().toLowerCase().split('e');
      const decimals=(mantissa.split('.')[1]||'').length;
      group.recordedPlace=Math.max(group.recordedPlace,Number(exponent)-decimals);
      group.values.push(reading);
    }
  }
  return [...groups.values()].sort((a,b)=>b.values.length-a.values.length);
}

function summarizeMeasurements(values,reference){
  if(!values.length||!Number.isFinite(reference)||!values.every(Number.isFinite))return null;
  let scale=0;
  for(const value of values)scale=Math.max(scale,Math.abs(value));
  scale=scale||1;
  let average=0,m2=0,n=0;
  for(const value of values){
    const normalized=value/scale,delta=normalized-average;
    average+=delta/++n;m2+=delta*(normalized-average);
  }
  const mean=average*scale,sd=n>1?Math.sqrt(Math.max(0,m2)/(n-1))*scale:null;
  const difference=mean-reference;
  return {mean,sd,uncertainty:sd===null?null:sd/Math.sqrt(n),difference,
    relative:reference===0?null:Math.abs(difference/reference)*100};
}

function formatted(value,unit){
  if(!Number.isFinite(value))return 'Out of numeric range';
  return String(Number(value.toPrecision(6)))+(unit?' '+unit:'');
}

// Place is the power of ten at the last reported digit, e.g. -3 for 0.058 s.
function twoDigitPlace(value){
  return Number(value.toExponential(1).split('e')[1])-1;
}

function atPlace(value,place,unit,scientific=false){
  if(!Number.isFinite(value))return 'Out of numeric range';
  const suffix=unit?' '+unit:'';
  if(!scientific&&place<=0&&place>=-6&&Math.abs(value)<1e7){
    const fixed=value.toFixed(-place);
    return (Number(fixed)===0?fixed.replace('-',''):fixed)+suffix;
  }
  const abs=Math.abs(value),[coefficient,exp]=abs.toExponential().split('e');
  const digits=Number(exp)-place+1;
  let mantissa='0',power=place;
  if(abs>0&&digits>0){
    // Cap the display at binary64's recoverable precision when scales differ enormously.
    const [m,e]=abs.toExponential(Math.min(16,digits-1)).split('e');
    power=Number(e);
    const decimals=Math.min(16,Math.max(0,power-place));
    mantissa=Number(m).toFixed(decimals);
  }else if(abs>0&&digits===0&&Number(coefficient)>=5)mantissa='1';
  const superscript=String(power).replace(/[-0-9]/g,c=>'⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
  return (value<0&&mantissa!=='0'?'−':'')+mantissa+' × 10'+superscript+suffix;
}

function uncertaintyText(value,unit){
  if(value===null)return 'Need ≥ 2 trials';
  if(!Number.isFinite(value)||value===0)return formatted(value,unit);
  const place=twoDigitPlace(value);
  return atPlace(value,place,unit,place===0&&value.toExponential(1).includes('.0e'));
}

function resultRows(group){
  const {values,reference,unit}=group,stats=summarizeMeasurements(values,reference);
  const positive=Number.isFinite(stats.uncertainty)&&stats.uncertainty>0;
  const place=positive?twoDigitPlace(stats.uncertainty):group.recordedPlace;
  const meanText=Number.isFinite(place)?atPlace(stats.mean,place,unit):formatted(stats.mean,unit);
  const relativeUncertainty=positive&&reference!==0?stats.uncertainty/Math.abs(reference)*100:0;
  let relativeText='Undefined (reference is 0)';
  if(stats.relative!==null){
    relativeText=relativeUncertainty>0&&Number.isFinite(relativeUncertainty)
      ?atPlace(stats.relative,twoDigitPlace(relativeUncertainty),'%'):formatted(stats.relative,'%');
  }
  return [
    ['Manual trials',String(values.length)],
    ['Arithmetic mean',meanText],
    ['Sample std. dev. s',uncertaintyText(stats.sd,unit)],
    ['Type A uncertainty of mean',uncertaintyText(stats.uncertainty,unit)],
    ['Model reference (same conditions)',formatted(reference,unit)],
    ['Mean − reference',positive?atPlace(stats.difference,place,unit):formatted(stats.difference,unit)],
    ['Absolute relative deviation',relativeText],
  ];
}

function reportNote(group){
  let text='Sample standard deviation of independent repeated readings uses n − 1 in the denominator, and Type A standard uncertainty of the mean is s/√n. Both are shown to two significant figures, with the mean aligned to the last decimal place of the nonzero Type A uncertainty. Instrument resolution and systematic error are not included.';
  if(group.values.length>1&&group.values.every(v=>v===group.values[0]))text+=' All readings in this group are identical, indicating no spread at the recorded precision.';
  return text;
}

function mountRecordStatistics(panel){
  const doc=panel.ownerDocument,select=panel.querySelector('select'),conditions=panel.querySelector('[data-stat-conditions]');
  const summary=panel.querySelector('dl'),hint=panel.querySelector('[data-stat-hint]');
  let rows=[],groups=[],dirty=true,lastId='';
  function render(){
    const group=groups[Number(select.value)];
    summary.replaceChildren();
    select.parentElement.hidden=!group;
    conditions.hidden=!group;
    summary.hidden=!group;
    if(!group){
      hint.textContent='Click "Manual Reading" on the lab bench and save at least two independent readings under identical conditions. Automatic samples and circuit-solver outputs are excluded from repeated-measurement statistics.';
      return;
    }
    lastId=group.id;
    for(const [label,value] of resultRows(group)){
      const term=doc.createElement('dt'),desc=doc.createElement('dd');
      term.textContent=label;desc.textContent=value;summary.append(term,desc);
    }
    conditions.textContent=group.method+' · '+group.conditions.join(', ');
    hint.textContent=reportNote(group);
  }
  function prepare(){
    if(!dirty)return;
    groups=measurementGroups(rows);dirty=false;
    select.replaceChildren();
    groups.forEach((g,index)=>{
      const opt=doc.createElement('option');
      opt.value=String(index);opt.textContent=(labTitles[g.kind]||catalog[g.kind].name)+' · '+g.label+' · '+g.method+' · '+g.values.length+(g.values.length===1?' trial':' trials')+' · '+g.conditions.join(', ');
      select.append(opt);
    });
    const previous=groups.findIndex(g=>g.id===lastId);
    if(previous>=0)select.value=String(previous);
  }
  function refresh(){
    if(!panel.open||panel.hidden)return;
    prepare();render();
  }
  panel.addEventListener('toggle',refresh);select.addEventListener('change',render);
  return {
    update(filtered){rows=filtered;dirty=true;panel.hidden=!rows.length;refresh();},
    snapshot(){
      prepare();
      const group=groups[Number(select.value)];
      if(!group||group.values.length<2)return null;
      const title=(labTitles[group.kind]||catalog[group.kind].name)+' · '+group.label;
      const lines=[group.method+' · '+group.conditions.join(', '),...resultRows(group).map(([k,v])=>k+': '+v),reportNote(group)];
      return {title,lines};
    },
  };
}

return {measurementGroups, summarizeMeasurements, resultRows, mountRecordStatistics};
})();
