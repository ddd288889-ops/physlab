modules["sample-fit.js"]=(()=>{
const sampleFitLabs = {
  emf: {
    sweep:'load', xLabel:'Current I / A', yLabel:'Terminal Voltage U / V',
    relation:'U = mI + b', slopeUnit:'Ω', interceptUnit:'V',
    guide:'Keep EMF and internal resistance constant, vary the load resistance step by step, and record current I and terminal voltage U together.',
  },
  boyle: {
    sweep:'volume', xLabel:'Inverse Total Vol. 1/V_tot / L⁻¹', yLabel:'Absolute Pressure p / kPa',
    relation:'p = m(1/V_tot) + b', slopeUnit:'J', interceptUnit:'kPa',
    raw:{name:'p–V_tot (Raw)',xLabel:'Total Volume V_tot / L',yLabel:'Absolute Pressure p / kPa'},
    linearName:'p–1/V_tot (Linearized)',
    guide:'Keep temperature, gas amount, and tubing dead volume constant while varying plunger volume. Compare p vs. V_tot = V_app + V_dead first, then plot the same points against 1/V_tot. Use absolute pressure.',
  },
  pendulum: {
    sweep:'length', xLabel:'Length L / m', yLabel:'Period Squared T² / s²',
    relation:'T² = mL + b', slopeUnit:'s²/m', interceptUnit:'s²',
    raw:{name:'T–L (Raw)',xLabel:'Length L / m',yLabel:'Period T / s'},
    linearName:'T²–L (Linearized)',
    guide:'Fix initial angle and local gravity, and choose at least 5 different lengths measured from pivot to bob center. Simulated sampling records the model period; manual timing counts N full oscillations using T = Δt/N. Use a 5° small angle when estimating g from the slope.',
  },
};

const readings = {
  current:{key:'current',label:'Current',unit:'A'},
  voltage:{key:'voltage',label:'Terminal Voltage',unit:'V'},
  pressure:{key:'pressure',label:'Gas Pressure',unit:'kPa'},
  period:{key:'period',label:'Theoretical Period',unit:'s'},
  measuredLength:{key:'measuredLength',label:'Manual Length',unit:'m'},
  measuredVolume:{key:'measuredVolume',label:'Manual Plunger Reading',unit:'mL'},
  cycles:{key:'cycles',label:'Full Oscillations',unit:'cycles'},
  elapsed:{key:'elapsed',label:'Elapsed Time',unit:'s'},
};

function cell(cells, field, extraLabel) {
  if (!Array.isArray(cells)) return undefined;
  return cells.find(item => item && (item.key === field.key ||
    (!item.key && (item.label === field.label || (extraLabel && item.label === extraLabel)))));
}

function numeric(item, unit) {
  if (!item || item.unit !== unit) return NaN;
  if (typeof item.value === 'number') return item.value;
  if (typeof item.value === 'string' && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(item.value.trim())) {
    return Number(item.value);
  }
  return NaN;
}

function fitSource(row) {
  // Older Boyle practical samples used the record page's manual category, but
  // saved the exact model pressure together with the calculated total volume.
  if (row.kind === 'boyle' && cell(row.metrics,{key:'correctedInverse',label:'Inverse Total Volume'})) return 'simulation';
  return row.source === 'manual' ? 'manual' : 'simulation';
}

function samplingPoints(kind, experiment, params, records, source) {
  const lab = sampleFitLabs[kind];
  if (!lab) return {points:[], repeated:0, skipped:0};
  const varying = experiment.params.find(field => field.key === lab.sweep);
  const fixed = experiment.params.filter(field => field !== varying);
  const positions = new Set(), horizontal = new Set(), points = [];
  let repeated = 0, skipped = 0;
  // The record store supplies newest observations first. Keep one reading per
  // instrument setting and per plotted x value (the ammeter has finite resolution).
  for (const row of records) {
    if (row?.kind !== kind || fitSource(row) !== source) continue;
    const matches = fixed.every(field => {
      const value = cell(row.params, field);
      const observed = value == null && field.practicalOnly ? field.default : numeric(value, field.unit);
      return observed === (params[field.key] ?? field.default);
    });
    if (!matches) continue;
    const override = source==='manual' && kind!=='emf'
      ? cell(row.metrics,kind==='pendulum' ? readings.measuredLength : readings.measuredVolume) : null;
    const setting = numeric(override || cell(row.params, varying), varying.unit);
    if (!Number.isFinite(setting) || setting < varying.min || setting > varying.max) { skipped++; continue; }
    let x,y;
    if(kind==='emf'){
      x=numeric(cell(row.metrics,readings.current),'A');
      y=numeric(cell(row.metrics,readings.voltage),'V');
      if(x>4||y>5){skipped++;continue;}
    }else if(kind==='boyle'){
      x=1000/(setting+(params.deadVolume??0));
      y=numeric(cell(row.metrics,readings.pressure,'Absolute Pressure'),'kPa');
      if(y<=0||y>180){skipped++;continue;}
    }else{
      x=setting;
      const T=numeric(cell(row.metrics,readings.period,'Oscillation Period'),'s');
      if(!(T>0)){skipped++;continue;}
      y=T*T;
      if(y===0){skipped++;continue;}
    }
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<=0||y<0){skipped++;continue;}
    if (positions.has(setting)) { repeated++; continue; }
    positions.add(setting);
    if (horizontal.has(x)) { repeated++; continue; }
    horizontal.add(x);
    points.push({x,y,setting});
  }
  return {points:points.sort((a,b) => a.x - b.x),repeated,skipped};
}

function samplingFit(points) {
  if (points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)) ||
      new Set(points.map(point=>point.x)).size < 5) return null;
  if(points.every(point=>point.y===points[0].y))return {slope:0,intercept:points[0].y};
  const mean = axis => points.reduce((sum,point) => sum + point[axis]/points.length, 0);
  const xMean = mean('x'), yMean = mean('y');
  let variance = 0, covariance = 0;
  for (const point of points) {
    const dx = point.x - xMean;
    variance += dx * dx;
    covariance += dx * (point.y - yMean);
  }
  const slope = covariance / variance, intercept = yMean - slope * xMean;
  return Number.isFinite(slope) && Number.isFinite(intercept) ? {slope,intercept} : null;
}

function fitRSquared(points,predict) {
  if(points.length<2||points.every(p=>p.y===points[0].y))return null;
  const mean=points.reduce((sum,p)=>sum+p.y/points.length,0);
  // Normalizing avoids overflowing residual squares for unusually large hand readings.
  const span=points.reduce((m,p)=>Math.max(m,Math.abs(p.y-mean)),0);
  let total=0,residual=0;
  for(const {x,y} of points){
    const estimate=predict(x);
    if(!Number.isFinite(estimate))return null;
    total+=((y-mean)/span)**2;
    residual+=((y-estimate)/span)**2;
  }
  const quality=1-residual/total;
  return Number.isFinite(quality)?quality:null;
}

// Regression always uses the linearized measurements. Raw views back-transform
// that law and may also compare it with a straight line fit in the raw units.
function samplingView(kind,points,mode='linear'){
  const fit=samplingFit(points);
  const linear=fit ? x=>fit.slope*x+fit.intercept : null;
  if(mode!=='raw'||!sampleFitLabs[kind]?.raw){
    return {points,fit,predict:linear,agreement:linear?fitRSquared(points,linear):null,reference:null};
  }
  const gas=kind==='boyle';
  const raw=points.map(({x,y,setting})=>({x:gas?1/x:x,y:gas?y:Math.sqrt(y),setting})).sort((a,b)=>a.x-b.x);
  let predict=null;
  if(fit)predict=gas?x=>linear(1/x):x=>Math.sqrt(linear(x));
  const direct=samplingFit(raw);
  const reference=direct ? x=>direct.slope*x+direct.intercept : null;
  return {points:raw,fit,predict,agreement:predict?fitRSquared(raw,predict):null,reference,
    referenceR2:reference?fitRSquared(raw,reference):null};
}

function fitNumber(value, digits = 3) {
  return Math.abs(value) < .5 * 10 ** -digits ? (0).toFixed(digits) : value.toFixed(digits);
}

function drawSamplingPlot(svg,lab,view,showReference=false) {
  const {points,predict,reference}=view;
  if (!points.length) { svg.replaceChildren(); return; }
  const firstX = points[0].x, lastX = points.at(-1).x;
  const sampleCurve = func => {
    if(!func)return [];
    return Array.from({length:65},(_,i)=>{
      const x=firstX+(lastX-firstX)*i/64;
      return {x,y:func(x)};
    });
  };
  const curve=sampleCurve(predict),comparison=sampleCurve(showReference?reference:null);
  const allY=[...points,...curve,...comparison].map(p=>p.y).filter(Number.isFinite);
  const firstY=allY.reduce((a,b)=>Math.min(a,b),Infinity);
  const lastY=allY.reduce((a,b)=>Math.max(a,b),-Infinity);
  const padded=(a,b)=>{
    const pad=Math.max(b*.08-a*.08,Math.abs(a)*.003,.002);
    const low=a-pad,high=b+pad;
    return [Number.isFinite(low)?low:a,Number.isFinite(high)?high:b];
  };
  const [xmin,xmax] = padded(firstX,lastX), [ymin,ymax] = padded(firstY,lastY);
  const X = value => 63 + 396 * (value-xmin)/(xmax-xmin);
  const scaleY=Math.max(1,Math.abs(ymin),Math.abs(ymax));
  const Y=value=>198-157*(value/scaleY-ymin/scaleY)/(ymax/scaleY-ymin/scaleY);
  const grid = Array.from({length:5},(_,i) => {
    const xVal=xmin+(xmax-xmin)*i/4, yVal=ymin*(1-i/4)+ymax*(i/4);
    const x = X(xVal), y = Y(yVal);
    return '<path class="fit-grid" d="M63 '+y+'H459 M'+x+' 41V198"/>'+
      '<text x="'+x+'" y="218" text-anchor="middle">'+fitNumber(xVal)+'</text>'+
      '<text x="57" y="'+(y+4)+'" text-anchor="end">'+fitNumber(yVal,2)+'</text>';
  }).join('');
  function pathFor(curve,cls){
    let d='',move=true;
    for(const {x,y} of curve){
      if(!Number.isFinite(y)){move=true;continue;}
      d+=(move?'M':'L')+X(x)+' '+Y(y)+' ';
      move=false;
    }
    return d?'<path class="'+cls+'" d="'+d+'"/>':'';
  }
  const path=pathFor(comparison,'fit-reference')+pathFor(curve,'fit-line');
  const marks = points.map(({x,y}) => '<circle class="fit-dot" cx="'+X(x)+'" cy="'+Y(y)+'" r="4.5"><title>'+fitNumber(x)+', '+fitNumber(y)+'</title></circle>').join('');
  svg.innerHTML = '<text x="63" y="23">'+lab.yLabel+'</text>'+grid+
    '<path class="fit-axis" d="M63 41V198H459"/>'+path+marks+
    '<text x="459" y="239" text-anchor="end">'+lab.xLabel+'</text>';
}

const manualFields = {
  emf:[
    {key:'current',label:'Current I / A',min:0,max:4,positive:true},
    {key:'voltage',label:'Terminal Voltage U / V',min:0,max:5},
  ],
  boyle:[
    {key:'measuredVolume',label:'Manual Plunger V_app / mL',setting:true},
    {key:'pressure',label:'Absolute Pressure p / kPa',min:0,max:180,positive:true},
  ],
  pendulum:[
    {key:'measuredLength',label:'Manual Length L / m',setting:true},
    {key:'cycles',label:'Full Oscillations N',min:1,integer:true},
    {key:'elapsed',label:'Elapsed Time Δt / s',min:0,positive:true},
  ],
};

function ensureManualModel(kind,values){
  const metrics=manualFields[kind].map((field,i)=>({...readings[field.key],value:values[i]}));
  if(kind==='pendulum'){
    const period=values[2]/values[1];
    if(!(period>0)||!Number.isFinite(period**2)||period**2===0)return null;
    metrics.push({key:'period',label:'Measured Period',unit:'s',value:period});
  }
  return metrics;
}

function describeFit(kind,fit,params){
  if(kind==='emf')return 'The y-intercept b estimates open-circuit EMF E, and internal resistance r = −m = '+fitNumber(-fit.slope)+' Ω.'+
    (fit.slope>=0?' Slope is not negative; check your readings and wiring.':'');
  if(kind==='boyle')return 'Slope m estimates nRT, the product of absolute pressure and total volume (1 kPa·L = 1 J). For an ideal isothermal gas, the intercept should be near zero; the fit allows it to float.';
  if(fit.slope<=0)return 'The slope of T² vs. L is not positive, so g cannot be estimated. Check length, cycle count, and timing.';
  return 'From slope m, g ≈ 4π²/m ≈ '+fitNumber(4*Math.PI**2/fit.slope)+' m/s². '+
    (params.angle>5?'Current release angle is '+params.angle+'°. At fixed angle T² remains proportional to L, but the small-angle formula underestimates g.':'At 5° small angle, the slope closely approximates 4π²/g.');
}

function qualityLabel(value){
  return value===null?'Undefined':fitNumber(value,4);
}

function mountSampleFit(readingsPanel, practicalPanel, api) {
  const jump = document.createElement('button');
  jump.type = 'button';
  jump.id = 'sampleFitJump';
  jump.className = 'record-button sample-fit-jump';
  jump.textContent = 'Sample & Fit';
  jump.setAttribute('aria-controls','sampleFitPanel');
  jump.setAttribute('aria-expanded','false');
  jump.hidden = true;
  readingsPanel.querySelector('.record-actions').append(jump);

  const panel = document.createElement('details');
  panel.id = 'sampleFitPanel';
  panel.className = 'study-card sample-fit-panel';
  panel.hidden = true;
  panel.innerHTML = `<summary>Sample & Fit</summary>
    <p data-fit="guide"></p><p class="fit-conditions" data-fit="conditions"></p>
    <div class="fit-actions"><label>Reading Source<select id="fitSource"><option value="simulation">Simulated Sample</option><option value="manual">Manual Input</option></select></label>
    <label data-fit="views" hidden>Plot View<select id="fitView"></select></label>
    <button type="button" class="sub-button" data-fit="capture">Record Current Simulated Reading</button><a href="#parameterPanel">Adjust Lab Parameters</a></div>
    <form data-fit="pair" class="fit-actions" hidden></form>
    <p data-fit="hint" hidden></p>
    <p data-fit="count" role="status" aria-live="polite"></p>
    <label class="fit-reference-toggle" data-fit="comparison" hidden><input type="checkbox" id="fitCompare">Overlay straight-line fit on raw quantities</label>
    <div class="fit-results">
      <figure data-fit="figure" hidden><svg class="sample-fit-chart" viewBox="0 0 480 247" role="img" aria-label="Scatter plot of recorded physics readings"></svg><figcaption data-fit="legend"></figcaption></figure>
      <div data-fit="result" class="fit-result" hidden><strong data-fit="equation"></strong><p data-fit="meaning"></p><p data-fit="quality"></p></div>
    </div>
    <details data-fit="table" class="fit-table" hidden><summary>View Sampled Data</summary><div class="fit-table-scroll" tabindex="0" aria-label="Sampled data table"><table><thead></thead><tbody></tbody></table></div></details>`;
  practicalPanel.after(panel);

  const find = name => panel.querySelector('[data-fit="'+name+'"]');
  const source = panel.querySelector('#fitSource');
  const pair=find('pair'),selector=panel.querySelector('#fitView'),compare=panel.querySelector('#fitCompare');
  const table=find('table'),svg=panel.querySelector('svg');
  let last=null,lastPairSetting=null,inputs=[];

  function prepareControls(kind) {
    const lab=sampleFitLabs[kind];
    find('views').hidden=!lab?.raw;
    selector.replaceChildren();
    pair.replaceChildren();
    inputs=[];compare.checked=false;
    if(!lab)return;
    if(lab.raw){
      for(const [value,text] of [['linear',lab.linearName],['raw',lab.raw.name]]){
        const option=document.createElement('option');
        option.value=value;option.textContent=text;selector.append(option);
      }
    }
    inputs=manualFields[kind].map(field=>{
      const label=document.createElement('label'),input=document.createElement('input');
      label.textContent=field.label;
      input.name=field.key;input.type='number';input.required=true;
      input.step=field.integer?'1':'any';
      if(field.min!==undefined)input.min=field.min;
      if(field.max!==undefined)input.max=field.max;
      input.addEventListener('input',()=>input.setCustomValidity(''));
      label.append(input);pair.append(label);
      return input;
    });
    const submit=document.createElement('button');
    submit.type='submit';submit.className='sub-button';
    submit.textContent={emf:'Record I & U Pair',boyle:'Record V_app & p Pair',pendulum:'Record Length & Timing'}[kind];
    pair.append(submit);
  }

  function resetPair(kind,params,variable){
    pair.reset();inputs.forEach(input=>input.setCustomValidity(''));
    const current=params[variable.key]??variable.default;
    for(const [i,field] of manualFields[kind].entries()){
      if(field.setting){
        inputs[i].min=variable.min;inputs[i].max=variable.max;inputs[i].value=current;
      }
      if(field.key==='cycles')inputs[i].value=10;
    }
    if(kind==='emf')return 'Current load '+current+' Ω. Read both meters simultaneously and enter them as one pair.';
    if(kind==='boyle')return 'Enter your observed plunger reading and absolute pressure. Pre-filled with current plunger setting '+current+' mL (editable). You can also use "Manual Reading" under Live Readings to log pressure at the current volume.';
    return 'Pre-filled with current length '+current+' m (editable). Count one full oscillation each time the bob returns to the same side; period is computed from total elapsed time.';
  }

  function fillTable(kind,axes,points,raw,predict){
    table.hidden=!points.length;
    if(!points.length){table.querySelector('tbody').replaceChildren();return;}
    let headings,body;
    if(kind==='pendulum'){
      headings=['Length L / m','Period T / s','Period² T² / s²'];
      body=points.map(point=>[point.setting,raw?point.y:Math.sqrt(point.y),raw?point.y**2:point.y]);
    }else{
      headings=[kind==='emf'?'Load R / Ω':'Plunger V_app / mL',axes.xLabel,axes.yLabel];
      body=points.map(point=>[point.setting,point.x,point.y]);
    }
    if(predict){
      const unit=axes.yLabel.split(' / ').at(-1);
      headings.push('Measured − Fit / '+unit);
      points.forEach(({x,y},i)=>{
        const estimate=predict(x);
        body[i].push(Number.isFinite(estimate)?y-estimate:null);
      });
    }
    table.querySelector('thead').innerHTML='<tr>'+headings.map(text=>'<th scope="col">'+text+'</th>').join('')+'</tr>';
    table.querySelector('tbody').innerHTML=body.map(values=>'<tr><td>'+values[0]+'</td>'+values.slice(1).map(v=>'<td>'+(v===null?'—':fitNumber(v))+'</td>').join('')+'</tr>').join('');
  }

  function update() {
    if(!panel.open||panel.hidden)return;
    const {kind,experiment,params,records,temporary}=api.state();
    const lab=sampleFitLabs[kind],manual=source.value==='manual';
    if(!lab)return;
    const fixed=experiment.params.filter(field=>field.key!==lab.sweep);
    const variable=experiment.params.find(field=>field.key===lab.sweep);
    const conditions=fixed.map(field=>params[field.key]??field.default);
    const pairSetting=[kind,params[lab.sweep],...conditions].join('/');
    if(manual&&lastPairSetting!==pairSetting){
      find('hint').textContent=resetPair(kind,params,variable);
      lastPairSetting=pairSetting;
    }
    const raw=Boolean(lab.raw&&selector.value==='raw');
    const key=[kind,source.value,raw,compare.checked,temporary,...conditions].join('/');
    if(last?.key===key&&last.records===records)return;
    last={key,records};
    find('guide').textContent=lab.guide;
    find('conditions').textContent='Fixed in this group: '+fixed.map((field,i)=>field.label+' '+conditions[i]+(field.unit?' '+field.unit:'')).join(' · ');
    find('capture').hidden=manual;pair.hidden=!manual;find('hint').hidden=!manual;
    const data=samplingPoints(kind,experiment,params,records,source.value);
    const view=samplingView(kind,data.points,raw?'raw':'linear');
    const {fit,points,predict,agreement}=view;
    find('count').textContent=points.length+' distinct x-'+(points.length===1?'value':'values')+' in this group. '+
      (fit?'':points.length<5?'Need '+(5-points.length)+' more '+(5-points.length===1?'point':'points')+' to fit. ':'x-values are too close for a stable fit. ')+
      (data.repeated?'Repeated settings use the latest reading. ':'')+
      (data.skipped?'Skipped '+data.skipped+' incomplete or out-of-range '+(data.skipped===1?'record. ':'records. '):'')+
      (temporary?'Storage unavailable; affected records are temporary—please export your data.':'');
    find('comparison').hidden=!raw||!fit;
    find('figure').hidden=!points.length;
    const axes=raw?lab.raw:lab;
    svg.setAttribute('aria-label',axes.yLabel+' vs. '+axes.xLabel+' sample plot');
    const comparison=raw&&compare.checked;
    find('legend').textContent='Dots show recorded readings.'+(fit?(raw?
      ' Solid curve is the linearized fit mapped back to raw quantities.'+(comparison?' Dashed line is a direct straight-line fit on raw quantities.':''):
      ' Solid line is the least-squares fit over the sampled range.'):'');
    drawSamplingPlot(svg,axes,view,comparison);
    find('result').hidden=!fit;
    if(fit){
      const relation=raw?(kind==='boyle'?'p = m/V_tot + b':'T = √(mL + b)'):lab.relation;
      find('equation').textContent=relation+'   m = '+fitNumber(fit.slope)+' '+lab.slopeUnit+', b = '+fitNumber(fit.intercept)+' '+lab.interceptUnit;
      find('meaning').textContent=describeFit(kind,fit,params);
      let quality=(raw?'Raw-space curve':'Linear fit')+' R² = '+qualityLabel(agreement)+'.';
      if(comparison)quality+=' Direct raw-space line R² = '+qualityLabel(view.referenceR2)+'.';
      if(points.every(p=>p.y===points[0].y))quality+=' All y-values are identical, so R² is undefined.';
      else if(raw&&points.some(p=>!Number.isFinite(predict(p.x))))quality+=' Some fitted T² values are negative and cannot be converted back to period T.';
      else if(raw&&kind==='pendulum')quality+=' Computed from period T residuals; interpret separately from the T² linear R².';
      find('quality').textContent=quality;
    }
    fillTable(kind,axes,points,raw,predict);
  }

  jump.addEventListener('click',() => {
    panel.open = true;
    update();
    panel.querySelector('summary').focus({preventScroll:true});
    panel.scrollIntoView({block:'start'});
  });
  panel.addEventListener('toggle',() => {
    jump.setAttribute('aria-expanded',String(panel.open));
    update();
  });
  source.addEventListener('change',() => {
    lastPairSetting=null;
    if(source.value==='manual')api.pause();
    update();
  });
  find('capture').addEventListener('click',api.capture);
  selector.addEventListener('change',update);
  compare.addEventListener('change',update);
  pair.addEventListener('submit',event=>{
    event.preventDefault();
    const {kind,experiment,params}=api.state();
    if(panel.hidden||source.value!=='manual'||!manualFields[kind]||!pair.reportValidity())return;
    const values=inputs.map(input=>input.valueAsNumber);
    for(const [i,field] of manualFields[kind].entries()){
      if(!Number.isFinite(values[i])||(field.positive&&values[i]<=0)||(field.integer&&!Number.isSafeInteger(values[i]))){
        inputs[i].setCustomValidity(field.integer?'Enter a valid integer number of full oscillations.':'Enter a finite positive reading.');
        inputs[i].reportValidity();return;
      }
    }
    const metrics=ensureManualModel(kind,values);
    if(!metrics){inputs.at(-1).setCustomValidity('This timing cannot produce a valid period; check elapsed time and cycle count.');inputs.at(-1).reportValidity();return;}
    api.recordPair(metrics);
    const variable=experiment.params.find(f=>f.key===sampleFitLabs[kind].sweep);
    find('hint').textContent=resetPair(kind,params,variable);
    inputs[0].focus();
  });

  return {
    select(kind) {
      jump.hidden = panel.hidden = !Object.hasOwn(sampleFitLabs,kind);
      panel.open = table.open = false;
      jump.setAttribute('aria-expanded','false');
      source.value = 'simulation';
      prepareControls(kind);
      last = lastPairSetting = null;
    },
    update,
  };
}

return {samplingPoints, samplingFit, fitRSquared, samplingView, mountSampleFit};
})();
