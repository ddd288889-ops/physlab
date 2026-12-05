modules["measured-points.js"]=(()=>{
const {meterState}=modules["meter-lab.js"];
const {graphFields, graphSweep}=modules["motion-curves.js"];
// Earlier releases stored the displayed labels without stable metric keys.
const previousLabels = { difference:['Reading error'], diameter: ['Molecular diameter','Estimated molecular diameter'], period: ['Oscillation period'], measured: ['Calculated wavelength', 'Measured wavelength'] };

function valueFor(cells, field) {
  return cells.find(cell => cell && (cell.key === field.key || (!cell.key &&
    (cell.label === field.label || previousLabels[field.key]?.includes(cell.label)))))?.value;
}

// See only readings taken with the same instruments and controlled variables.
function measuredPoints(records, kind, experiment, params, key, time, variesWithTime) {
  const metric = graphFields(experiment).find(item => item.key === key);
  if (!metric) return [];
  const sweep = graphSweep(experiment,metric);
  const points = [];
  for (const row of records) {
    if (row.kind !== kind) continue;
    let oldMeter=null;
    const sameConditions = experiment.params.every(field => {
      if(field===sweep)return true;
      let value=valueFor(row.params, field);
      if(kind==='analogOhm' && field.key==='range' && value===undefined)value=field.choices[0];
      if(value===undefined && field.practicalOnly){
        if(kind==='multimeter' && !oldMeter){
          const mode=experiment.params.find(f=>f.key==='mode');
          oldMeter=meterState({mode:mode.choices.indexOf(valueFor(row.params,mode))});
        }
        const oldValue=oldMeter?.[field.key]??field.default;
        value=field.choices?field.choices[oldValue]:oldValue;
      }
      return value === (field.choices?field.choices[params[field.key]]:params[field.key]);
    });
    if (!sameConditions) continue;
    const x = sweep ? valueFor(row.params, sweep) : row.t;
    let y = valueFor(row.metrics, metric.recordKey ? experiment.metrics.find(f=>f.key===metric.recordKey) : metric);
    if(kind==='analogOhm' && (key==='current'||key==='zeroError')){
      const oldLabel=key==='current'?'Meter current':'Short-circuit current offset';
      const old=row.metrics.find(cell=>cell?.label===oldLabel&&(!cell.key||cell.key===key));
      if(old){
        const multiplier=[1,10,100][params.range??0];
        // Automatic legacy readings represented the deflection as if all ranges
        // had a 1 mA full scale. A manual entry on those labels is ambiguous.
        if(multiplier!==1 && row.source==='manual')continue;
        y=Number.isFinite(old.value)?old.value/multiplier:undefined;
      }
    }
    if (metric.digitsFor && typeof y==='string' && /^-?\d+(?:\.\d+)?$/.test(y)) y=Number(y);
    if (kind==='forceAddition' && key==='direction' && sweep && experiment.sample({...params,[sweep.key]:x},time).resultant===0)continue;
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (sweep && variesWithTime && row.t !== time) {
      const settings = {...params, [sweep.key]: x};
      const get = t => { const sample = experiment.sample(settings, t); return metric.read ? metric.read(sample) : sample[key]; };
      const oldValue = get(row.t), currentValue = get(time);
      if (Math.abs(oldValue - currentValue) > Number.EPSILON * 8 * Math.max(1,Math.abs(oldValue),Math.abs(currentValue))) continue;
    }
    points.push({x,y});
  }
  return points;
}

return {measuredPoints};
})();
