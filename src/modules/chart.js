modules["chart.js"]=(()=>{
const {mountChartReader, chartSlopeUnit}=modules["chart-reader.js"];
const {catalog}=modules["catalog.js"];
const {graphField, graphSweep}=modules["motion-curves.js"];

const font = '11px "IBM Plex Mono", "SFMono-Regular", Consolas, monospace';
const charts = new WeakMap();
const chartReaders = new WeakMap();
const chartSizes = new WeakMap();
// Measure and invalidate the chart together. Two independent resize observers
// can otherwise repaint the previous dimensions and leave a paused chart stretched.
function observeChartSize(canvas, redraw) {
  const refresh = () => {
    const {width, height} = canvas.getBoundingClientRect();
    chartSizes.set(canvas, {width, height});
    if (width && height) redraw();
  };
  new ResizeObserver(refresh).observe(canvas);
  // A paused graph can move to another monitor without changing its CSS size.
  if (window.matchMedia) {
    let resolution;
    function watchResolution() {
      if (resolution) {
        if (resolution.removeEventListener) resolution.removeEventListener('change', watchResolution);
        else if (resolution.removeListener) resolution.removeListener(watchResolution);
      }
      resolution = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
      if (resolution.addEventListener) resolution.addEventListener('change', watchResolution);
      else if (resolution.addListener) resolution.addListener(watchResolution);
      refresh();
    }
    watchResolution();
  }
}
function chartSize(canvas) {
  return chartSizes.get(canvas) || canvas.getBoundingClientRect();
}

// The published relations in these experiments are steady-state measurements. Time
// advances the apparatus or the sweep cursor, without changing its response curve.
const steadySweeps = new Set([
  catalog.hooke, catalog.forceAddition, catalog.lengthTools, catalog.centripetal,
  catalog.resistivity, catalog.multimeter, catalog.emf, catalog.transformer, catalog.sensor,
  catalog.lamp, catalog.refraction, catalog.doubleSlit, catalog.oilFilm, catalog.boyle,
  catalog.diffraction, catalog.totalReflection, catalog.photoelectric, catalog.isochoric, catalog.analogOhm
]);

function changesWithTime(exp, metric, sweep) {
  if (!sweep) return false;
  if (sweep.key !== exp.sweep) return true;
  if (exp === catalog.newton) return metric.key !== 'acceleration';
  if (exp === catalog.friction) return metric.key === 'speed';
  return !steadySweeps.has(exp);
}

function sweepChangesWithTime(exp, metricKey) {
  const metric = graphField(exp,metricKey);
  const sweep = graphSweep(exp,metric);
  return Boolean(metric && changesWithTime(exp, metric, sweep));
}

function niceStep(span, intervals) {
  const raw = span / Math.max(1, intervals);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  if (!(magnitude > 0)) return Number.MIN_VALUE;
  const normalized = raw / magnitude;
  const factor = [1, 2, 2.5, 5, 10].reduce((best, n) =>
    Math.abs(n - normalized) < Math.abs(best - normalized) ? n : best);
  const step = factor * magnitude;
  return Number.isFinite(step) ? step : magnitude;
}

function ticks(min, max, step) {
  const start = Math.ceil(min / step - 1e-9);
  const end = Math.floor(max / step + 1e-9);
  const count = Math.max(0, Math.min(32, end - start + 1));
  return Array.from({length: count}, (_, i) => (start + i) * step);
}

function tickLabel(value, step) {
  if (Math.abs(value) <= step * 1e-8) return '0';
  if (Math.abs(value) >= 1e5 || Math.abs(value) < .001) {
    const digits = Math.min(5, Math.max(0, Math.floor(Math.log10(Math.abs(value) / step)) + 1));
    return value.toExponential(digits).replace(/(\.\d*?[1-9])0+(?=e)|\.0+(?=e)/, '$1').replace('e+', 'e');
  }
  const digits = Math.min(10, Math.max(0, 1 - Math.floor(Math.log10(step))));
  return Number(value.toFixed(digits)).toString();
}

function read(exp, metric, sample) {
  if (exp === catalog.photoelectric && (metric.key === 'energy' || metric.key === 'stopping') && sample.energy <= 0) return NaN;
  return metric.read ? metric.read(sample) : sample[metric.key];
}

function parameterKey(exp, params, omit) {
  return JSON.stringify(exp.params.filter(param => param.key !== omit).map(param => params[param.key] ?? param.default));
}

function timeDomain(cache, exp, params, key, t) {
  if (cache.timeKey !== key) {
    const first = exp.sample(params, 0);
    const final = exp.sample(params, 1e4);
    const span = first.period > 0 ? 3 * first.period : first.tau > 0 ? 4 * first.tau :
      exp === catalog.decay ? 4 * params.halfLife : 8;
    const step = niceStep(span, 6);
    cache.time = {
      end: final.finished && final.t > 0 && final.t < 1e4 ? final.t : null,
      width: Math.ceil(span / step - 1e-9) * step, step
    };
    cache.timeKey = key;
  }
  const {end, width, step} = cache.time;
  if (end !== null) return [0, end];
  const left = Math.max(0, Math.ceil((t - width * .9) / step) * step);
  return [left, left + width];
}

function verticalDomain(min, max, intervals) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return {low:-1, high:1, step:1};
  if (max - min <= 1e-12 * Math.max(Math.abs(min), Math.abs(max))) {
    const center = min / 2 + max / 2;
    const pad = Math.abs(center) * .12 || 1;
    min = Math.max(-Number.MAX_VALUE, center - pad);
    max = Math.min(Number.MAX_VALUE, center + pad);
  }
  const span = max - min;
  const step = Number.isFinite(span) ? niceStep(span, intervals) : niceStep(max / 2 - min / 2, intervals / 2);
  const low = Math.max(-Number.MAX_VALUE, Math.floor(min / step + 1e-9) * step);
  const high = Math.min(Number.MAX_VALUE, Math.ceil(max / step - 1e-9) * step);
  return {low, high: high > low ? high : low + step, step};
}

function collectCurve(exp, params, sweep, metric, t, xMin, xMax, count) {
  const probe = {...params};
  const evaluate = sweep ? x => {
    probe[sweep.key] = x;
    return read(exp, metric, exp.sample(probe, t));
  } : x => read(exp, metric, exp.sample(params, x));

  // A sweep samples each selectable setting exactly, including both ends. This avoids
  // aliasing quantized instrument readings and ensures the live marker lands on the data.
  let divisions = count;
  if (sweep?.step > 0) {
    const settings = Math.ceil((xMax - xMin) / sweep.step - 1e-9);
    if (settings <= 4096) divisions = Math.max(1, settings);
  }
  const xs = Array.from({length: divisions + 1}, (_, i) => {
    if (i === 0) return xMin;
    if (i === divisions) return xMax;
    if (sweep?.step > 0 && divisions === Math.ceil((xMax - xMin) / sweep.step - 1e-9)) {
      return Math.min(xMax, Number((xMin + i * sweep.step).toPrecision(14)));
    }
    return xMin + i * (xMax - xMin) / divisions;
  });

  // Sample both sides of physical switching events so an abrupt jump is rendered
  // at the transition instead of an artificial slope over one sampling interval.
  let transition;
  const isCurrent = metric.key === 'current';
  if (exp === catalog.sensor && isCurrent && sweep?.key === 'light') transition = params.threshold;
  if (exp === catalog.photoelectric && isCurrent && sweep?.key === 'frequency') transition = exp.sample(params, t).threshold;
  if (exp === catalog.friction && sweep?.key === 'pull') transition = exp.sample(params, t).threshold;
  if (exp === catalog.induction && !sweep && (isCurrent || metric.key === 'emf')) transition = xMax;
  if (exp === catalog.momentum && !sweep && ['p1','p2','v1','v2'].includes(metric.key)) {
    const before = evaluate(xMin);
    let lo = xMin, hi = xMax;
    if (before !== evaluate(hi)) {
      for (let n = 0; n < 35; n++) {
        const mid = (lo + hi) / 2;
        if (evaluate(mid) === before) lo = mid;
        else hi = mid;
      }
      transition = hi;
    }
  }
  if (Number.isFinite(transition) && transition >= xMin && transition <= xMax) {
    const gap = (xMax - xMin) * 1e-8;
    xs.push(Math.max(xMin, transition - gap), transition, Math.min(xMax, transition + gap));
    xs.sort((a, b) => a - b);
  }

  let min = Infinity, max = -Infinity;
  const segments = [];
  let segment = null;
  for (const x of xs) {
    const y = evaluate(x);
    if (!Number.isFinite(y)) { segment = null; continue; }
    if (!segment) { segment = []; segments.push(segment); }
    segment.push({x, y});
    min = Math.min(min, y);
    max = Math.max(max, y);
  }
  return {segments, min, max};
}

function layout(context, width, height, xMin, xMax, domain) {
  const {low, high, step} = domain;
  context.font = font;
  const ys = ticks(low, high, step).map(value => ({value, label:tickLabel(value, step)}));
  const yWidth = Math.max(12, ...ys.map(tick => context.measureText(tick.label).width));
  const left = Math.ceil(yWidth + 9), right = width - 8;
  const top = 8, bottom = height - 23;
  if (right - left < 22 || bottom - top < 8) return null;
  const projectX = x => left + (x - xMin) * (right - left) / (xMax - xMin);
  const spanY = high - low;
  const projectY = Number.isFinite(spanY) ? y => bottom - ((y - low) / spanY) * (bottom - top) :
    y => bottom - ((y / 2 - low / 2) / (high / 2 - low / 2)) * (bottom - top);
  const xStep = niceStep(xMax - xMin, Math.max(1, Math.min(9, Math.floor((right - left) / 65))));
  const labels = [];
  const place = (value, endpoint = false) => {
    const label = endpoint ? tickLabel(value, Math.min(xStep, (xMax - xMin) / 100)) : tickLabel(value, xStep);
    const half = context.measureText(label).width / 2;
    const x = Math.max(half + 1, Math.min(width - half - 1, projectX(value)));
    if (labels.some(other => Math.abs(x - other.x) < half + other.half + 6)) return;
    labels.push({value, label, x, half});
  };
  place(xMin, true);
  place(xMax, true);
  for (const x of ticks(xMin, xMax, xStep)) place(x);
  return {left, right, top, bottom, ys, xs:labels, projectX, projectY};
}

function paintCurve(context, curve, geometry) {
  const {left, right, top, bottom, projectX, projectY, xs, ys} = geometry;
  context.font = font;
  context.lineWidth = 1;
  context.strokeStyle = '#e7e4dc';
  context.fillStyle = '#68665f';
  context.setLineDash([3, 5]);
  context.textAlign = 'right';
  context.textBaseline = 'middle';
  context.beginPath();
  let lastY = Infinity;
  for (const {value, label} of ys) {
    const y = projectY(value);
    context.moveTo(left, y); context.lineTo(right, y);
    if (lastY - y >= 13) { context.fillText(label, left - 7, y); lastY = y; }
  }
  context.textAlign = 'center';
  context.textBaseline = 'top';
  for (const {value, label, x} of xs) {
    const line = projectX(value);
    context.moveTo(line, top); context.lineTo(line, bottom);
    context.fillText(label, x, bottom + 7);
  }
  context.stroke();
  context.setLineDash([]);

  const area = context.createLinearGradient(0, top, 0, bottom);
  area.addColorStop(0, 'rgba(201,100,66,.15)');
  area.addColorStop(0.65, 'rgba(201,100,66,.042)');
  area.addColorStop(1, 'rgba(201,100,66,.004)');
  context.save();
  context.beginPath();
  context.rect(left - 1, top - 1, right - left + 2, bottom - top + 2);
  context.clip();
  context.strokeStyle = '#c96442';
  context.lineWidth = 2.0;
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.fillStyle = area;
  for (const segment of curve.segments) {
    if (!segment.length) continue;
    context.beginPath();
    context.moveTo(projectX(segment[0].x), projectY(segment[0].y));
    for (let i = 1; i < segment.length; i++) {
      const {x, y} = segment[i];
      context.lineTo(projectX(x), projectY(y));
    }
    context.stroke();
    context.lineTo(projectX(segment[segment.length - 1].x), bottom);
    context.lineTo(projectX(segment[0].x), bottom);
    context.closePath();
    context.fill();
  }
  context.restore();
}

function paintPoints(context, geometry, points, current, xMin, xMax, domain) {
  const {projectX, projectY, top, bottom} = geometry;
  const {low, high} = domain;
  const xEpsilon = (xMax - xMin) * 1e-9, yEpsilon = Math.max(Math.abs(low), Math.abs(high)) * 1e-9;
  const inside = point => point && Number.isFinite(point.x) && Number.isFinite(point.y) &&
    point.x >= xMin - xEpsilon && point.x <= xMax + xEpsilon && point.y >= low - yEpsilon && point.y <= high + yEpsilon;
  context.setLineDash([]);
  if (points.length) {
    context.strokeStyle = '#346585';
    context.lineWidth = 1.9;
    context.beginPath();
    const seen = points.length > 256 ? new Set() : null;
    for (const point of points) {
      if (!inside(point)) continue;
      const x = projectX(point.x), y = projectY(point.y);
      if (seen) {
        const bin = Math.round(x * 2) * 65536 + Math.round(y * 2);
        if (seen.has(bin)) continue;
        seen.add(bin);
      }
      context.moveTo(x + 5.2, y);
      context.arc(x, y, 5.2, 0, 2 * Math.PI);
    }
    context.stroke();
  }
  if (!inside(current)) return;
  const x = projectX(current.x), y = projectY(current.y);
  context.beginPath();
  context.setLineDash([2, 4]);
  context.lineWidth = 1;
  context.strokeStyle = 'rgba(20,20,19,.34)';
  context.moveTo(x, top); context.lineTo(x, bottom); context.stroke();
  context.setLineDash([]);
  context.beginPath(); context.arc(x, y, 7.5, 0, Math.PI * 2);
  context.fillStyle = 'rgba(20,20,19,.10)'; context.fill();
  context.beginPath(); context.arc(x, y, 4.3, 0, Math.PI * 2);
  context.fillStyle = '#ffffff'; context.fill();
  context.beginPath(); context.arc(x, y, 3.0, 0, Math.PI * 2);
  context.fillStyle = '#141413'; context.fill();
}

function chartValueAt(meta, x) {
  const {exp, params, sweep, metric, t} = meta;
  const sample=sweep ? exp.sample({...params,[sweep.key]:x},t) : exp.sample(params,x);
  return read(exp,metric,sample);
}

function paintProbe(context, cache, width) {
  const probe = cache?.probe;
  const geo = cache?.geometry;
  if (!probe || !geo || !cache.lastMeta) return;
  const {left, right, top, bottom, projectX, projectY} = geo;
  const {xMin, xMax, sweep, metric, exp, params, t} = cache.lastMeta;
  if (probe.px < left || probe.px > right || probe.py < top - 4 || probe.py > bottom + 4) return;
  const raw = xMin + (probe.px - left) / (right - left) * (xMax - xMin);
  const xVal = sweep?.step ? Math.min(xMax, xMin + Math.round((raw-xMin)/sweep.step)*sweep.step) : raw;
  const evalAt = xv => chartValueAt(cache.lastMeta, xv);
  const yVal = evalAt(xVal);
  if (!Number.isFinite(yVal)) return;
  const eps = sweep?.step || (xMax - xMin) * 1e-4;
  const yA = evalAt(Math.max(xMin, xVal - eps)), yB = evalAt(Math.min(xMax, xVal + eps));
  const dx = Math.min(xMax, xVal + eps) - Math.max(xMin, xVal - eps);
  const slope = dx > 0 && Number.isFinite(yA) && Number.isFinite(yB) ? (yB - yA) / dx : NaN;
  const cx = projectX(xVal), cy = Math.max(top, Math.min(bottom, projectY(yVal)));
  context.save();
  context.setLineDash([2, 3]);
  context.lineWidth = 1;
  context.strokeStyle = 'rgba(201,100,66,.46)';
  context.beginPath();
  context.moveTo(cx, top); context.lineTo(cx, bottom);
  context.moveTo(left, cy); context.lineTo(right, cy);
  context.stroke();
  context.setLineDash([]);
  context.beginPath(); context.arc(cx, cy, 4.2, 0, Math.PI * 2);
  context.fillStyle = '#ffffff'; context.fill();
  context.strokeStyle = '#c96442'; context.lineWidth = 2; context.stroke();

  const xLabel = sweep ? (sweep.symbol || 'x') : 't';
  const xUnit = sweep ? (sweep.unit ? ' ' + sweep.unit : '') : ' s';
  const xDigits = sweep ? Math.max(1, sweep.digits ?? 2) : 2;
  const yDigits = metric.digitsFor?.(params) ?? Math.max(1, metric.digits ?? 2);
  const yUnit = metric.unit ? ' ' + metric.unit : '';
  const line1 = `${xLabel}=${xVal.toFixed(xDigits)}${xUnit} · ${metric.symbol || 'y'}=${yVal.toFixed(yDigits)}${yUnit}`;
  const fmtSlope = v => {
    const a = Math.abs(v);
    if (a < 1e-9) return '0';
    if (a >= 1000 || a < 0.005) return v.toExponential(2).replace('e+', 'e');
    if (a < 0.1) return v.toFixed(3);
    return v.toFixed(2);
  };
  const xu = (sweep ? sweep.unit : 's') || '', yu = metric.unit || '';
  const slopeUnit = chartSlopeUnit(yu,xu);
  const sUnit = slopeUnit ? ' '+slopeUnit : '';
  const line2 = Number.isFinite(slope) ? `Local slope ${fmtSlope(slope)}${sUnit}` : '';
  context.font = '500 10.5px "SFMono-Regular", Consolas, monospace';
  const tw = Math.max(context.measureText(line1).width, line2 ? context.measureText(line2).width : 0) + 14;
  const th = line2 ? 32 : 20;
  const tx = Math.max(left + 4, Math.min(width - tw - 4, cx + 10 > width - tw - 4 ? cx - tw - 10 : cx + 10));
  const ty = Math.max(top + 2, Math.min(bottom - th - 2, cy - th / 2));
  context.fillStyle = 'rgba(255,254,251,.96)';
  context.strokeStyle = 'rgba(20,20,19,.14)';
  context.lineWidth = 1;
  context.beginPath();
  context.roundRect ? context.roundRect(tx, ty, tw, th, 6) : context.rect(tx, ty, tw, th);
  context.fill(); context.stroke();
  context.fillStyle = '#141413';
  context.textAlign = 'left'; context.textBaseline = 'top';
  context.fillText(line1, tx + 7, ty + 4);
  if (line2) {
    context.fillStyle = '#68665f';
    context.fillText(line2, tx + 7, ty + 17);
  }
  context.restore();
}

function bindChartInteraction(canvas, onPick) {
  if (!canvas || canvas.dataset.chartBound) return;
  canvas.dataset.chartBound = '1';
  canvas.style.cursor = 'crosshair';
  chartReaders.set(canvas,mountChartReader(canvas,()=>charts.get(canvas),chartValueAt,onPick));
  const redraw = () => {
    const cache = charts.get(canvas);
    if (cache?.lastDrawArgs) drawChart(...cache.lastDrawArgs);
  };
  canvas.addEventListener('pointermove', e => {
    const cache = charts.get(canvas); if (!cache) return;
    const rect = canvas.getBoundingClientRect();
    cache.probe = {px: e.clientX - rect.left, py: e.clientY - rect.top};
    redraw();
  });
  canvas.addEventListener('pointerleave', () => {
    const cache = charts.get(canvas); if (!cache || !cache.probe) return;
    cache.probe = null;
    redraw();
  });
  canvas.addEventListener('pointercancel', () => {
    const cache = charts.get(canvas); if (!cache || !cache.probe) return;
    cache.probe = null;
    redraw();
  });
  canvas.addEventListener('pointerup', e => {
    if (e.pointerType !== 'touch') return;
    const cache = charts.get(canvas); if (!cache || !cache.probe) return;
    cache.probe = null;
    redraw();
  });
  canvas.addEventListener('click', e => {
    const cache = charts.get(canvas);
    const geo = cache?.geometry, meta = cache?.lastMeta;
    if (!geo || !meta || typeof onPick !== 'function') return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    if (px < geo.left || px > geo.right) return;
    const frac = Math.max(0, Math.min(1, (px - geo.left) / (geo.right - geo.left)));
    const xVal = meta.xMin + frac * (meta.xMax - meta.xMin);
    onPick({x: xVal, sweep: meta.sweep});
  });
}

const svgViews=new WeakMap(),chartContexts=new WeakMap();
function chartContext(canvas) {
  if(!chartContexts.has(canvas)){
    let ctx=null;
    try{ctx=canvas.getContext('2d');}catch{}
    chartContexts.set(canvas,ctx);
  }
  return chartContexts.get(canvas);
}
function vectorLayer(canvas) {
  let layer=svgViews.get(canvas);
  if(layer)return layer;
  const doc=canvas.ownerDocument, ns='http://www.w3.org/2000/svg';
  const wrap=doc.createElement('div'),svg=doc.createElementNS(ns,'svg');
  wrap.className='chart-vector-slot';canvas.before(wrap);wrap.append(canvas,svg);
  svg.setAttribute('aria-hidden','true');canvas.dataset.renderer='svg';
  const add=(parent,tag,attrs,text)=>{
    const n=doc.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
    if(text!=null)n.textContent=text;parent.append(n);return n;
  };
  const background=add(svg,'g',{}),markers=add(svg,'g',{}),cursor=add(svg,'circle',{r:4.2,fill:'#141413',stroke:'#ffffff'});
  const probe=add(svg,'text',{'text-anchor':'end','font-size':12,fill:'#b85535',stroke:'#ffffff','stroke-width':3,'paint-order':'stroke'});
  layer={svg,background,markers,cursor,probe,add};svgViews.set(canvas,layer);
  return layer;
}
function vectorChart(canvas,cache,current,saved,width,height) {
  const l=vectorLayer(canvas),geo=cache.geometry,meta=cache.lastMeta;
  const {left,right,top,bottom,ys,xs,projectX,projectY}=geo;
  if(l.geometry!==geo||l.curve!==cache.curve){
    l.svg.setAttribute('viewBox','0 0 '+width+' '+height);
    l.background.replaceChildren();
    for(const tick of ys){
      const y=projectY(tick.value);
      l.add(l.background,'line',{x1:left,x2:right,y1:y,y2:y,stroke:'#e7e4dc','stroke-dasharray':'3 4'});
      l.add(l.background,'text',{x:left-5,y:y+4,'text-anchor':'end','font-size':11,fill:'#68665f'},tick.label);
    }
    for(const tick of xs)l.add(l.background,'text',{x:tick.x,y:bottom+15,'text-anchor':'middle','font-size':11,fill:'#68665f'},tick.label);
    for(const seg of cache.curve.segments){
      const points=seg.map(p=>projectX(p.x).toFixed(2)+','+projectY(p.y).toFixed(2)).join(' ');
      l.add(l.background,'polyline',{points,fill:'none',stroke:'#c96442','stroke-width':1.8});
    }
  }
  if(l.saved!==saved||l.geometry!==geo){
    l.markers.replaceChildren();
    for(const p of saved)if(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=meta.xMin&&p.x<=meta.xMax){
      l.add(l.markers,'circle',{cx:projectX(p.x),cy:projectY(p.y),r:3.4,fill:'#fff6e7',stroke:'#9d512d','stroke-width':1.5});
    }
  }
  l.geometry=geo;l.curve=cache.curve;l.saved=saved;
  const visible=Number.isFinite(current.x)&&Number.isFinite(current.y)&&current.x>=meta.xMin&&current.x<=meta.xMax;
  l.cursor.setAttribute('visibility',visible?'visible':'hidden');
  if(visible){l.cursor.setAttribute('cx',projectX(current.x));l.cursor.setAttribute('cy',projectY(current.y));}
  const px=cache.probe?.px;
  if(px>=left&&px<=right){
    const x=meta.xMin+(px-left)/(right-left)*(meta.xMax-meta.xMin);
    const sample=meta.sweep?meta.exp.sample({...meta.params,[meta.sweep.key]:x},meta.t):meta.exp.sample(meta.params,x);
    const y=read(meta.exp,meta.metric,sample);
    l.probe.textContent=Number.isFinite(y)?Number(x.toPrecision(4))+' '+(meta.sweep?.unit??'s')+' · '+(meta.metric.digitsFor?y.toFixed(meta.metric.digitsFor(meta.params)):Number(y.toPrecision(4)))+' '+meta.metric.unit:'';
    l.probe.setAttribute('x',right-2);l.probe.setAttribute('y',top+12);
  }else if(l.probe.textContent)l.probe.textContent='';
}

const noSavedPoints = [];
function savedExtent(cache, points, xMin, xMax) {
  const prior=cache.savedExtent;
  if(prior && prior.points===points && prior.xMin===xMin && prior.xMax===xMax)return prior;
  const epsilon=(xMax-xMin)*1e-9;
  let low=Infinity,high=-Infinity;
  for(const point of points){
    if(!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
       point.x<xMin-epsilon || point.x>xMax+epsilon)continue;
    low=Math.min(low,point.y);high=Math.max(high,point.y);
  }
  return cache.savedExtent={points,xMin,xMax,low,high};
}

function drawChart(canvas, exp, params, t, metricKey, savedPoints = noSavedPoints, graphMode = 'time') {
  // Retain the optional axis selector used by earlier callers.
  if (typeof savedPoints === 'string') { graphMode = savedPoints; savedPoints = []; }
  const context = chartContext(canvas);
  const {width, height} = chartSize(canvas);
  if (width < 75 || height < 40) return;
  const metric = graphField(exp,metricKey);
  if (!metric) return;
  const ratio = Math.min(3, window.devicePixelRatio || 1);
  const w = Math.round(width * ratio), h = Math.round(height * ratio);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  context?.setTransform(w / width, 0, 0, h / height, 0, 0);
  let cache = charts.get(canvas);
  if (!cache || cache.exp !== exp) {
    const layer = cache?.layer || (context && typeof document !== 'undefined' ? document.createElement('canvas') : null);
    cache = {exp, layer};
    charts.set(canvas, cache);
  } else if (cache.lastMeta && cache.lastMeta.metric !== metric) {
    cache.probe = null;
  }
  const rawSweep = graphSweep(exp,metric,graphMode);
  const dynamicBounds = rawSweep && exp.paramBounds ? exp.paramBounds(rawSweep.key, params) : null;
  const sweep = dynamicBounds ? {...rawSweep, ...dynamicBounds} : rawSweep;
  if(canvas.setAttribute&&cache.namedMetric!==metric){
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',exp.name+': theoretical curve of '+metric.label+' vs. '+(sweep?.label||'Time'));
    canvas.setAttribute('aria-details','readingsPanel graph-sample-table');
    canvas.setAttribute('aria-describedby','xAxis yAxis');cache.namedMetric=metric;
  }
  const fixed = parameterKey(exp, params, sweep?.key);
  const sample = exp.sample(params, t);
  const current = {x:sweep ? params[sweep.key] ?? sweep.default : sample.t ?? t, y:read(exp, metric, sample)};
  const [xMin, xMax] = sweep ? [sweep.min, sweep.max] : timeDomain(cache, exp, params, fixed, current.x);
  if (!(xMax > xMin)) { context?.clearRect(0, 0, width, height); cache.painted=null; return; }
  const count = Math.max(96, Math.min(420, Math.ceil(width / 2)));
  const key = JSON.stringify([fixed, sweep?.key, metric.key, xMin, xMax, count, changesWithTime(exp, metric, sweep) ? t : null]);
  if (cache.curveKey !== key) {
    cache.curve = collectCurve(exp, params, sweep, metric, t, xMin, xMax, count);
    cache.curveKey = key;
    cache.layoutKey = null;
  }
  const curve = cache.curve;
  const saved = Array.isArray(savedPoints) && savedPoints.length ? savedPoints : noSavedPoints;
  const hasCurrent = Number.isFinite(current.y);
  let minY = hasCurrent ? Math.min(curve.min, current.y) : curve.min;
  let maxY = hasCurrent ? Math.max(curve.max, current.y) : curve.max;
  const range=savedExtent(cache,saved,xMin,xMax);
  minY=Math.min(minY,range.low);maxY=Math.max(maxY,range.high);
  const domain = verticalDomain(minY, maxY, Math.max(2, Math.min(5, Math.floor((height - 26) / 30))));
  const layoutKey = [width, height, w, h, domain.low, domain.high, domain.step].join('|');
  const backing = cache.layer && chartContext(cache.layer);
  if (cache.layoutKey !== layoutKey) {
    cache.geometry = layout(context||{measureText:s=>({width:s.length*7})}, width, height, xMin, xMax, domain);
    cache.layoutKey = layoutKey;
  }
  // Bake the static curve AND immutable saved points at native device resolution (1x/2x/3x Retina)
  // so animation playback updates only the 18 px cursor stripe without redrawing thousands of markers.
  if(backing && cache.geometry && (cache.layerGeometry!==cache.geometry || cache.layerPoints!==saved)){
    if(cache.layer.width!==w)cache.layer.width=w;
    if(cache.layer.height!==h)cache.layer.height=h;
    backing.setTransform(w/width,0,0,h/height,0,0);
    backing.clearRect(0,0,width,height);
    paintCurve(backing,curve,cache.geometry);
    if(saved.length)paintPoints(backing,cache.geometry,saved,null,xMin,xMax,domain);
    cache.layerGeometry=cache.geometry;cache.layerPoints=saved;
    cache.layerStamp=(cache.layerStamp||0)+1;
  }
  if (!cache.geometry) { context?.clearRect(0, 0, width, height); cache.painted=null; return; }
  cache.lastMeta = {xMin, xMax, sweep, metric, exp, params, t, saved};
  cache.lastDrawArgs = [canvas, exp, params, t, metricKey, savedPoints, graphMode];
  chartReaders.get(canvas)?.();
  if(!context){vectorChart(canvas,cache,current,saved,width,height);return;}
  const prior=cache.painted;
  const bare=Boolean(backing&&!cache.probe);
  cache.painted={geometry:cache.geometry, layerStamp:cache.layerStamp||0, x:current.x, y:current.y, bare};
  if(bare&&prior?.bare&&prior.geometry===cache.geometry&&prior.layerStamp===cache.painted.layerStamp){
    if(Object.is(prior.x,current.x)&&Object.is(prior.y,current.y))return;
    // Restore only the 18 px stripe under the old cursor from the native-DPI backing layer
    // (which already holds both the curve and baked saved-point markers).
    if(Number.isFinite(prior.x)&&Number.isFinite(prior.y)){
      const oldX=cache.geometry.projectX(prior.x), ratioX=w/width;
      const left=Math.max(0,Math.floor((oldX-9)*ratioX));
      const right=Math.min(w,Math.ceil((oldX+9)*ratioX));
      if(right>left){
        context.save();
        context.beginPath();
        context.rect(left/ratioX,0,(right-left)/ratioX,height);
        context.clip();
        context.clearRect(left/ratioX,0,(right-left)/ratioX,height);
        context.drawImage(cache.layer,0,0,width,height);
        context.restore();
      }
    }
  } else {
    context.clearRect(0,0,width,height);
    if(backing)context.drawImage(cache.layer,0,0,width,height);
    else paintCurve(context,curve,cache.geometry);
  }
  paintPoints(context, cache.geometry, backing?noSavedPoints:saved, current, xMin, xMax, domain);
  paintProbe(context, cache, width);
}

// Reuse the vector fallback to keep the paper figure sharp at any paper size.
// Its canvas is detached, so a folded panel, full-screen or a resize cannot affect its axes.
function printChart(exp,params,time,key,points){
  const host=document.createDocumentFragment(),canvas=document.createElement('canvas');
  host.append(canvas);
  chartContexts.set(canvas,null);
  chartSizes.set(canvas,{width:640,height:158});
  drawChart(canvas,exp,params,time,key,points);
  const svg=svgViews.get(canvas)?.svg;
  if(svg){
    svg.removeAttribute('aria-hidden');svg.setAttribute('role','img');
    svg.setAttribute('aria-label',canvas.getAttribute('aria-label'));
  }
  return svg;
}
return {sweepChangesWithTime, bindChartInteraction, observeChartSize, drawChart, printChart};
})();
