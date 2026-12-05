modules["chart-reader.js"]=(()=>{
// Table and keyboard input use the same model, metric and axis as the plotted line.
function format(value) {
  return Number.isFinite(value) ? String(Number(value.toPrecision(7))) : 'No reading';
}

function chartSlopeUnit(y, x) {
  if (y === x) return '';
  const denominator = /[\s/·×]/.test(x) ? '(' + x + ')' : x;
  return x ? (y || '1') + '/' + denominator : y;
}

function selectable(value, meta) {
  const {sweep, xMin, xMax} = meta;
  if (!sweep?.step) return Number(value.toPrecision(10));
  const snapped = xMin + Math.round((value - xMin) / sweep.step) * sweep.step;
  return Number(Math.min(xMax, Math.max(xMin, snapped)).toPrecision(12));
}

// Save the same curve segments and visible record layer that the teacher sees on screen.
function downloadCurve(doc, cache) {
  if (!cache?.lastMeta || !cache.curve) return;
  const {exp, metric, sweep, params, saved, t, xMin, xMax} = cache.lastMeta;
  const xAxis = sweep ? sweep.label + (sweep.unit ? ' / ' + sweep.unit : '') : 'Time / s';
  const yAxis = metric.label + (metric.unit ? ' / ' + metric.unit : '');
  const conditions = exp.params.filter(field => field !== sweep).map(field => {
    const value = params[field.key] ?? field.default;
    return field.label + '=' + (field.choices?.[value] ?? value) + (field.unit ? ' ' + field.unit : '');
  }).join('; ');
  const rows = [['Source','Segment',xAxis,yAxis,'Sweep Time / s','Fixed Conditions']];
  function add(source, segment, point) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y) || point.x < xMin || point.x > xMax) return;
    rows.push([source, segment, point.x, point.y, sweep ? t : '', conditions]);
  }
  cache.curve.segments.forEach((line, i) => line.forEach(point => add('Theoretical Curve', i + 1, point)));
  for (const point of saved) add('Recorded Readings', '', point);
  const csv = rows.map(row => row.map(cell => '"' + String(cell).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], {type:'text/csv;charset=utf-8'}));
  const link = doc.createElement('a');
  link.href = url;
  link.download = 'PhysLab-' + exp.name + '-' + metric.label + '.csv';
  link.hidden = true;
  doc.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function mountChartReader(canvas, getCache, valueAt, onPick) {
  const doc = canvas.ownerDocument;
  const details = doc.createElement('details');
  details.id = 'graph-sample-table';
  details.className = 'chart-reader';
  details.innerHTML = `<summary>Curve Readings & Two-Point Slope</summary>
    <div class="chart-reader-body">
      <table><caption></caption><thead><tr><th scope="col"></th><th scope="col"></th></tr></thead><tbody></tbody></table>
      <div class="chart-ruler">
        <div class="chart-ruler-inputs">
          <label>Point A <span></span><input aria-describedby="graph-ruler-values graph-ruler-slope" inputmode="decimal" type="number" step="any" data-end="a"></label>
          <label>Point B <span></span><input aria-describedby="graph-ruler-values graph-ruler-slope" inputmode="decimal" type="number" step="any" data-end="b"></label>
        </div>
        <p class="chart-values" id="graph-ruler-values"></p><output class="chart-slope" id="graph-ruler-slope" aria-live="off"></output>
        <button type="button" class="sub-button" data-pick-curve aria-describedby="graph-ruler-values graph-ruler-slope">Jump to Point B</button>
        <button type="button" class="sub-button" data-export-curve>Export Curve CSV</button>
      </div>
    </div>`;
  const xAxis = canvas.parentElement.querySelector('#xAxis');
  (xAxis || canvas).after(details);
  const table = details.querySelector('table'), labels = [...details.querySelectorAll('label span')];
  const input = [...details.querySelectorAll('input')];
  const coordinates = details.querySelector('.chart-values'), slope = details.querySelector('output');
  const pick = details.querySelector('[data-pick-curve]');
  details.querySelector('[data-export-curve]').addEventListener('click', () => downloadCurve(doc, getCache()));
  let lastCurve, lastExperiment, lastMetric, lastAxis, priorMin, priorMax;
  let overlay, overlayGeometry;
  const host=canvas.closest('.graph-card');
  function markPoints(points) {
    const geometry=getCache()?.geometry;
    if (!host || !geometry) return;
    if (!overlay) {
      host.classList.add('chart-reader-host');
      overlay=doc.createElementNS('http://www.w3.org/2000/svg','svg');
      overlay.classList.add('chart-ruler-overlay');
      overlay.setAttribute('aria-hidden','true');
      // The letters and different marker shapes also distinguish the two points in monochrome.
      overlay.innerHTML='<line class="ruler-secant"/><g><circle r="4.5"/><text>A</text></g><g><path d="M0 -5 5 0 0 5 -5 0Z"/><text>B</text></g>';
      host.append(overlay);
    }
    overlay.style.display='';
    if (overlayGeometry!==geometry) {
      const graph=canvas.getBoundingClientRect(),frame=host.getBoundingClientRect();
      overlay.setAttribute('viewBox','0 0 '+graph.width+' '+graph.height);
      Object.assign(overlay.style,{left:(graph.left-frame.left-host.clientLeft)+'px',top:(graph.top-frame.top-host.clientTop)+'px',width:graph.width+'px',height:graph.height+'px'});
      overlayGeometry=geometry;
    }
    const line=overlay.firstElementChild;
    line.style.display=points.every(p=>p.inRange&&Number.isFinite(p.y))?'':'none';
    points.forEach((point,i)=>{
      const group=overlay.children[i+1],visible=point.inRange&&Number.isFinite(point.y);
      group.style.display=visible?'':'none';
      if(!visible)return;
      const x=geometry.projectX(point.x),y=geometry.projectY(point.y),label=group.lastElementChild;
      group.setAttribute('transform','translate('+x+' '+y+')');
      label.setAttribute('x',x+20>geometry.right?-14:7);
      label.setAttribute('y',y<geometry.top+12?14:-6);
      line.setAttribute('x'+(i+1),x);line.setAttribute('y'+(i+1),y);
    });
  }
  function setText(node, value) { if (node.textContent !== value) node.textContent = value; }
  function readEnds() {
    const meta = getCache()?.lastMeta;
    if (!meta) return;
    const xUnit = meta.sweep?.unit ?? 's', yUnit = meta.metric.unit || '';
    const points = input.map(node => {
      const x = node.valueAsNumber;
      const inRange = Number.isFinite(x) && x >= meta.xMin && x <= meta.xMax;
      node.setAttribute('aria-invalid', String(!inRange));
      const setting = inRange ? selectable(x, meta) : x;
      const snapped = inRange && Boolean(meta.sweep?.step) && Math.abs(setting-x)>meta.sweep.step*1e-6;
      return {x:setting, inRange, snapped, y:inRange ? valueAt(meta, setting) : NaN};
    });
    const [a, b] = points;
    markPoints(points);
    pick.disabled = !b.inRange;
    if (!a.inRange || !b.inRange) {
      setText(coordinates, '');
      setText(slope, 'Horizontal axis range: ' + format(meta.xMin) + ' to ' + format(meta.xMax) + ' ' + xUnit);
      return;
    }
    const yText = y => Number.isFinite(y) ? format(y) + ' ' + yUnit : 'No measurable reading';
    const position = p => p.snapped ? ' (snapped to ' + format(p.x) + ' ' + xUnit + ')' : '';
    setText(coordinates, 'Point A' + position(a) + ': ' + yText(a.y) + '  |  Point B' + position(b) + ': ' + yText(b.y));
    if (![a.y,b.y].every(Number.isFinite)) {
      setText(slope,'This interval includes an endpoint with no reading.');
    } else if (a.x === b.x) {
      setText(slope,'Both x-coordinates are identical; move one point.');
    } else {
      const unit = chartSlopeUnit(yUnit,xUnit);
      setText(slope,'Two-point average slope: ' + format((b.y-a.y)/(b.x-a.x)) + (unit ? ' ' + unit : ''));
    }
    setText(pick, b.snapped ? 'Jump to nearest step ' + format(b.x) + ' ' + xUnit : 'Jump to Point B');
  }
  function update() {
    if (!details.open) return;
    const cache = getCache(), meta = cache?.lastMeta;
    if (!meta) return;
    if (cache.curve === lastCurve) {
      if (overlayGeometry!==cache.geometry) readEnds();
      return;
    }
    const {sweep,metric,xMin,xMax} = meta;
    const axis = sweep?.label || 'Time', unit = sweep?.unit ?? 's';
    const newAxes = lastExperiment !== meta.exp || lastMetric !== metric || lastAxis !== axis;
    if (newAxes) {
      setText(table.caption, 'Theoretical Curve Samples');
      const headers=table.tHead.rows[0].cells;
      setText(headers[0],axis+(unit?' / '+unit:''));
      setText(headers[1],metric.label+(metric.unit?' / '+metric.unit:''));
      for (const label of labels) setText(label, axis + (unit ? ' ('+unit+')' : ''));
    }
    const samples = [...new Set([0,.25,.5,.75,1].map(f=>selectable(xMin+(xMax-xMin)*f,meta)))];
    const body = table.tBodies[0];
    while (body.rows.length > samples.length) body.deleteRow(-1);
    samples.forEach((x,i)=>{
      let row = body.rows[i];
      if (!row) { row = body.insertRow(); row.insertCell(); row.insertCell(); }
      setText(row.cells[0],format(x));
      setText(row.cells[1],format(valueAt(meta,x)));
    });
    if (newAxes || xMin !== priorMin || xMax !== priorMax) {
      input.forEach((node,i) => {
        node.min=String(xMin); node.max=String(xMax);
        if (newAxes || (!node.matches(':focus') && (node.valueAsNumber < xMin || node.valueAsNumber > xMax))) {
          node.value = format(selectable(xMin+(xMax-xMin)*(i ? .75 : .25),meta));
        }
      });
    }
    lastCurve=cache.curve;lastExperiment=meta.exp;lastMetric=metric;lastAxis=axis;priorMin=xMin;priorMax=xMax;
    readEnds();
  }
  for (const node of input) node.addEventListener('input', readEnds);
  details.addEventListener('toggle', () => {
    if(details.open){lastCurve=null;overlayGeometry=null;update();}
    else if(overlay)overlay.style.display='none';
  });
  pick.addEventListener('click', () => {
    const meta=getCache()?.lastMeta, x=input[1].valueAsNumber;
    if(meta && Number.isFinite(x) && x>=meta.xMin && x<=meta.xMax)
      onPick({x:selectable(x,meta),sweep:meta.sweep});
  });
  return update;
}

return {chartSlopeUnit, mountChartReader};
})();
