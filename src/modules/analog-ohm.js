modules["analog-ohm.js"]=(()=>{
// A single 10 µA, 15 kΩ movement is used on all ranges. Its full-scale drop is 0.150 V.
// A shunt diverts the surplus loop current; a fixed series resistor includes the 10 Ω cell resistance.
const nominalVoltage = 1.5, nominalInternal = 1.5; // V and kΩ for the engraved ×1 scale
const coilResistance = 15, coilFullScale = 0.010, cellResistance = 0.010; // kΩ, mA, kΩ
const rad = Math.PI / 180;
const multipliers = [1, 10, 100];
// Three ganged tracks on one shaft. These are specified parts of this teaching meter.
// k = maximum track resistance / fixed parallel load (unloaded on ×1).
const trimLoadRatio = [0, .5, 1];
const bandColors = ['#222529','#784c37','#ae473d','#da8342','#dbc267','#51795a','#507796','#8b6498','#919795','#dddcd2'];

function ohmRangeSpec(rangeIndex = 0) {
  const m = multipliers[Math.round(rangeIndex)] || 1;
  const digits = m === 1 ? 2 : m === 10 ? 1 : 0;
  const fullScaleCurrent = 1 / m; // mA in the external loop
  const coilFraction = coilFullScale / fullScaleCurrent;
  const branchResistance = coilResistance * coilFraction;
  const shuntResistance = m === 100 ? Infinity : branchResistance / (1 - coilFraction);
  const seriesResistance = cellResistance * (m - 1);
  const fixedInternal = cellResistance + branchResistance + seriesResistance;
  return {
    multiplier: m,
    label: '×' + m,
    fullScaleCurrent, coilFraction, shuntResistance, seriesResistance, fixedInternal,
    trim: {
      min: Number((1.04 * m).toFixed(2)),
      max: Number((1.74 * m).toFixed(2)),
      step: Number((0.01 * m).toFixed(2)),
      default: Number((1.34 * m).toFixed(2)),
      digits
    }
  };
}

// Rⱼ = Rmin + (u Rtrack || Rload); u runs from mechanical stop to stop.
// The normalized branch resistance is u(1+k)/(1+ku). Only displayed resistance is quantized.
function ohmKnobFromTrim(range,resistance){
  const {trim}=ohmRangeSpec(range),k=trimLoadRatio[range];
  const y=Math.max(0,Math.min(1,(resistance-trim.min)/(trim.max-trim.min)));
  return y/(1+k*(1-y));
}
function ohmTrimFromKnob(range,position){
  const {trim}=ohmRangeSpec(range),k=trimLoadRatio[range];
  const u=Math.max(0,Math.min(1,position));
  const offset=(trim.max-trim.min)*u*(1+k)/(1+k*u);
  return Number((trim.min+Math.round(offset/trim.step+1e-10)*trim.step).toFixed(trim.digits));
}

// Multiplication by a power of ten must preserve the digits of the displayed scale mark.
function ohmDialEquation(dialScale,multiplier) {
  const resultDigits=multiplier===100&&dialScale*multiplier>=10?1:2;
  const scaleDigits=Math.max(0,Math.min(resultDigits+Math.log10(multiplier),2-Math.floor(Math.log10(dialScale))));
  const mark=Number(dialScale.toFixed(scaleDigits));
  return `${mark} × ${multiplier} = ${(mark*multiplier).toFixed(resultDigits)} kΩ`;
}

const analogOhm = {
  name:'Analog Ohmmeter Construction & Zeroing', category:'Measurement & Instruments', course:'Extended Labs', sweep:'external',
  description:'Switch between ×1, ×10, and ×100 ohm ranges, short the leads to zero-adjust, and observe nonlinear scale readings and battery drain effects.',
  params:[
    {key:'connection', label:'Lead Connection', symbol:'S', unit:'', min:0, max:2, step:1, default:0, digits:0, choices:['Open Circuit','Short Leads','Connect Test Resistor']},
    {key:'range', label:'Ohm Multiplier', symbol:'×', unit:'', min:0, max:2, step:1, default:0, digits:0, choices:['×1','×10','×100']},
    {key:'battery', label:'Battery EMF', symbol:'E', unit:'V', min:1.20, max:1.50, step:.05, default:1.50, digits:2},
    {key:'trim', label:'Zero-Adjust Resistance', symbol:'Rⱼ', unit:'kΩ', min:1.04, max:1.74, step:.01, default:1.34, digits:2},
    {key:'external', label:'Test Resistance', symbol:'Rₓ', unit:'kΩ', scale:'log', min:.10, max:600, step:.05, default:.75, digits:2}
  ],
  metrics:[
    {key:'current',label:'Loop Current',symbol:'I',unit:'mA',digits:4},
    {key:'divisions',label:'Needle Deflection',symbol:'n',unit:'div',digits:2},
    {key:'internal',label:'Total Internal Resistance',symbol:'RΩ',unit:'kΩ',digits:2},
    {key:'zeroError',label:'Short-Circuit Current Offset',symbol:'ΔI₀',unit:'mA',digits:5},
    {key:'coilCurrent',label:'Movement Branch Current',symbol:'Iɡ',unit:'μA',digits:2}
  ],
  paramBounds(key, p) {
    const spec = ohmRangeSpec(p?.range ?? 0);
    if (key === 'trim') return spec.trim;
    return null;
  },
  guide:{
    objective:'Assemble an analog ohmmeter from a galvanometer movement, battery, and multi-range zeroing network; master re-zeroing on range changes, multiplier reading, and weak-battery over-reading.',
    steps:[
      'Select "Open Circuit" and verify the needle rests at ∞ on the left; compare the nonlinear kΩ scale (compressed left, expanded right) above with the uniform 30-division current scale below.',
      'Select "Short Leads" and adjust Rⱼ until the needle reaches 0 Ω (30 div) on the right, then click "Confirm Zero" for this range. At zero, coil current is 10 μA and loop currents on ×1, ×10, and ×100 are 1.00, 0.100, and 0.0100 mA. If the needle enters the red zone, increase Rⱼ.',
      'Select "Connect Test Resistor" and read resistance as (dial scale × multiplier). On ×1 at 1.50 V after zeroing, verify 20 div with 0.75 kΩ and half-scale (15 div) with 1.50 kΩ.',
      'Keep the same 0.75 kΩ resistor on the bench, switch to ×10, short and re-zero, then reconnect it. Notice the needle sits near 0 Ω; because each range uses a different shunt and ganged trimmer track while keeping the same knob angle, you must verify zero after every range change. At the same battery voltage, re-zeroed readings match across ranges. Next enter 7.50 kΩ in the test-resistance box and verify 20 div on ×10.',
      'Switch back to ×1, enter 0.75 kΩ, and lower the battery EMF to 1.35 V. Short the leads, tune Rⱼ to 1.19 kΩ, confirm zero, and reconnect the resistor; compare the inflated reading (about 0.83 kΩ) against the ratio E₀/E.'
    ],
    formula:'I = E/(RΩ + Rₓ),  n = 30 × I/I_fs = 30 × Iɡ/(10 μA),  R = scale × multiplier',
    note:'Shares a 10 μA, 15 kΩ movement and a 1.50 V cell (10 Ω internal resistance). The ×1 and ×10 ranges use ~151.5 Ω and 1.667 kΩ shunts, while ×100 disconnects the shunt. Enter test resistances directly from 0.10 to 600.00 kΩ; choose a multiplier that places the needle near mid-scale for best readability. Series padding resistors of 0, 90, and 990 Ω give fixed internal resistances of 0.160, 1.60, and 16.0 kΩ. One shaft drives three ganged trimmer tracks: ×1 uses 1.04 kΩ plus a 0.70 kΩ linear track; ×10 uses 10.4 kΩ plus a 10.5 kΩ track in parallel with 21 kΩ; ×100 uses 104 kΩ plus a 140 kΩ track in parallel with 140 kΩ. The control quantizes to each range\'s step size. Nominal center-scale resistances are 1.50, 15.0, and 150 kΩ. Zeroing tolerance is 0.5% of each range\'s full-scale loop current. After re-zeroing a weak battery, R_read/Rₓ = E₀/E.'
  },
  sample(p,t) {
    const spec = ohmRangeSpec(p.range ?? 0);
    const M = spec.multiplier;
    const internal = spec.fixedInternal + p.trim;
    const fullScaleCurrent = spec.fullScaleCurrent;
    const zeroError = p.battery / internal - fullScaleCurrent;
    const physZeroed = Math.abs(zeroError) <= .005 * fullScaleCurrent + 1e-12;
    const needsZero = !physZeroed || p._zeroed !== true;
    const current = p.connection === 0 ? 0 : p.battery / (internal + (p.connection === 1 ? 0 : p.external));
    const coilCurrent = current * spec.coilFraction * 1000; // µA
    const fraction = current / fullScaleCurrent;
    const overrange = fraction > 1 + 1e-10;
    const dialScale = current === 0 ? Infinity : overrange ? null : Math.max(0, nominalInternal * (1 / fraction - 1));
    const multiplied = dialScale === Infinity ? Infinity : dialScale == null ? null : dialScale * M;
    const indicated = p.connection === 0 ? Infinity : overrange ? null : (p.connection === 2 && needsZero) ? null : multiplied;
    const divisions = 30 * Math.min(fraction, 1.035);
    let dialText;
    if (p.connection === 0) {
      dialText = `∞ (${spec.label} · Open)` + (needsZero ? ' · Short leads to zero first' : '');
    } else if (overrange) {
      dialText = p.connection===2&&needsZero
        ? `Overrange (${spec.label} not zeroed: disconnect Rₓ and short leads to zero)`
        : `Overrange (not zeroed · increase Rⱼ · ${spec.label})`;
    } else if (p.connection === 1) {
      dialText = physZeroed
        ? (needsZero ? 'Shorted needle at 0 Ω · Confirm Zero' : `Scale 0.00 × ${M} = 0.00 kΩ (Zeroed)`)
        : `Not zeroed · Decrease Rⱼ to zero · ΔI₀ ${zeroError > 0 ? '+' : ''}${(zeroError*1000).toFixed(2)} μA`;
    } else if (needsZero) {
      dialText = `Zero ohmmeter first (${spec.label} not zeroed; reading invalid)`;
    } else {
      const rangeHint = fraction > .9 && M > 1 ? ' · Try a lower multiplier for mid-scale' :
        fraction < .1 && M < 100 ? ' · Try a higher multiplier for mid-scale' : '';
      dialText = `Scale ~${ohmDialEquation(dialScale,M)}${rangeHint}`;
    }
    return {
      t, current, coilCurrent, fraction, fullScaleCurrent, internal, divisions, zeroError,
      multiplier: M, rangeLabel: spec.label,
      dialScale, multiplied, indicated, dialText,
      overrange, physZeroed, needsZero
    };
  },
  pose(nodes,p,s) {
    const trimFrac = p._knob ?? ohmKnobFromTrim(p.range ?? 0,p.trim);
    nodes['Ohm needle assembly'].rotation.y = (-56 + 112 * s.divisions / 30) * rad;
    nodes['Ohm zero control'].rotation.y = (-125 + 250 * trimFrac) * rad;
    nodes['Ohm test selector'].rotation.z = -[-48,0,48][p.connection] * rad;
    const ohms = Math.max(100, Math.round(1000 * p.external));
    let exponent = Math.max(0, Math.floor(Math.log10(ohms)) - 2);
    let code = Math.round(ohms / 10**exponent);
    if (code === 1000) { code=100; exponent++; }
    const digits = String(code).padStart(3,'0');
    for(let i=0;i<3;i++) nodes['Ohm resistance band '+i].color = bandColors[Number(digits[i])];
    nodes['Ohm resistance band 3'].color = bandColors[exponent];
  }
};

return {ohmRangeSpec, ohmKnobFromTrim, ohmTrimFromKnob, ohmDialEquation, analogOhm};
})();
