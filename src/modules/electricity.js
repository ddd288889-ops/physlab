modules["electricity.js"]=(()=>{
const {meterSample, poseDigitalMeter}=modules["meter-lab.js"];
const param = (key, label, symbol, min, max, step, value, unit, digits = 0) =>
  ({ key, label, symbol, min, max, step, default: value, unit, digits });
const select = (key, label, symbol, choices) =>
  ({ ...param(key, label, symbol, 0, choices.length - 1, 1, 0, ''), choices });
const metric = (key, label, symbol, unit, digits = 2) => ({ key, label, symbol, unit, digits });
const degree = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function needle(nodes, name, fraction, bipolar = false) {
  if (nodes[name]) nodes[name].rotation.y += (bipolar ? clamp(fraction, -1, 1) : 2 * clamp(fraction, 0, 1) - 1) * 48 * degree;
}
function slide(nodes, name, axis, offset) {
  if (nodes[name]) nodes[name].position[axis] += offset;
}
function slidingContact(nodes, name, length, fraction) {
  // The resistive winding sits 35 mm inboard of each end frame in model units.
  // Its spring shoe is 25 mm left of the visual handle centre.
  slide(nodes, name, 'x', .060 + (length - .070) * fraction);
}
function show(nodes, name, visible) {
  if (nodes[name]) nodes[name].visible = visible;
}
function paint(nodes, name, color) {
  if (nodes[name]) nodes[name].color = color;
}
const bandColors = ['#292a2b','#754329','#bc493f','#d47936','#dcba3f',
  '#517c50','#446791','#82649b','#858789','#e2e1db'];
function resistorColorCode(nodes, prefix, ohms) {
  const exponent = Math.floor(Math.log10(ohms)) - 1;
  const pair = Math.round(ohms / 10 ** exponent);
  [Math.floor(pair / 10), pair % 10, exponent].forEach((value, i) =>
    paint(nodes, prefix + 'Band' + i, bandColors[value]));
}
const volt = metric('voltage', 'Voltage', 'U', 'V');
const amp = metric('current', 'Current', 'I', 'A', 3);
const ohms = metric('resistance', 'Resistance', 'R', 'Ω', 2);
const category = 'Electricity & Magnetism';

const electricity = {
  capacitor: {
    name: 'Charging and Discharging a Capacitor', category, course: 'Core Physics III',
    description: 'Switch between charging and discharging loops to observe how capacitor voltage and current evolve over time.',
    params: [param('capacitance', 'Capacitance', 'C', 1, 10, 0.5, 3, 'mF', 1),
      param('resistor', 'Resistance', 'R', 0.2, 2, 0.1, 1, 'kΩ', 1),
      select('mode', 'Switch Position', 'S', ['Charge', 'Discharge'])],
    metrics: [metric('voltage', 'Capacitor Voltage', 'U꜀', 'V'), metric('current', 'Charging Current', 'I', 'mA'),
      metric('charge', 'Stored Charge', 'Q', 'mC'), metric('tau', 'Time Constant', 'τ', 's')],
    guide: { objective: 'Observe current directions during charging and discharging, and compare how R and C govern the rate of change.',
      steps: ['Select Charge and click Start. Pause when capacitor voltage rises from 0 V to about 3.79 V (63.2% of supply voltage), and record the elapsed simulation time.', 'Keep R and C unchanged, switch to Discharge, and record the time taken to drop from 6 V to about 2.21 V (36.8% of initial value).', 'Compare both time estimates with RC. Vary R or C alone and re-time how long it takes to reach the same voltage.'],
      formula: 'τ = RC;  Charge: U꜀ = E(1 − e⁻ᵗ⁄τ);  Discharge: U꜀ = Ee⁻ᵗ⁄τ',
      note: 'Current flowing into the positive capacitor plate is positive. With R in kΩ and C in mF, their numerical product gives τ directly in seconds. Toggling the switch resets the initial voltage.' },
    sample(p, t) {
      const tau = p.capacitance * p.resistor;
      const decay = Math.exp(-t / tau);
      const voltage = 6 * (p.mode ? decay : 1 - decay);
      return { t, tau, voltage, current: (p.mode ? -1 : 1) * 6 * decay / p.resistor,
        charge: voltage * p.capacitance };
    },
    pose(n, p, s) {
      needle(n, 'CapNeedle', s.voltage / 6);
      resistorColorCode(n, 'Series', p.resistor * 1000);
      if (n.CapLever) n.CapLever.rotation.z += (p.mode ? -1 : 1) * 20 * degree;
      for (let i = 0; i < 8; i++) paint(n, 'CapLED' + i, s.voltage / 6 > i / 8 ? '#82d8bb' : '#233b39');
    },
  },
  resistivity: {
    name: 'Measuring the Resistivity of a Metal Wire', category, course: 'Core Physics III', sweep: 'length',
    description: 'Vary contact span and wire diameter to determine the resistivity of nichrome wire by the volt-ampere method.',
    params: [param('length', 'Contact Span', 'L', 0.1, 1, 0.01, 0.6, 'm', 2),
      param('diameter', 'Wire Diameter', 'd', 0.2, 0.8, 0.01, 0.40, 'mm', 2),
      param('testCurrent', 'Test Current', 'I', 10, 100, 5, 50, 'mA')],
    metrics: [ohms, {...volt,digits:4}, metric('area', 'Cross-Sectional Area', 'S', 'mm²', 3), metric('rho', 'Resistivity', 'ρ', 'μΩ·m', 2)],
    guide: { objective: 'Calculate the resistivity of a wire material from measured length, diameter, voltage, and current.',
      steps: ['Keep wire diameter and test current fixed, and adjust the contact span to slide the voltage tap along the wire.', 'Record at least three pairs of length and voltage, computing each resistance via R = U/I.', 'Find the slope of the R–L graph and multiply by the cross-sectional area. Repeat with a different wire diameter.'],
      formula: 'S = πd²/4,  R = U/I,  ρ = RS/L',
      note: 'Modeled as a uniform nichrome wire at room temperature, neglecting Joule heating and contact resistance. Convert quantities to SI units when computing.' },
    sample(p, t) {
      const area = Math.PI * p.diameter ** 2 / 4;
      const resistance = 1.1 * p.length / area;
      const voltage = resistance * p.testCurrent / 1000;
      return { t, area, resistance, voltage, rho: (voltage / (p.testCurrent / 1000)) * area / p.length };
    },
    pose(n, p, s) {
      slide(n, 'WireJaw', 'x', 3.9 * p.length);
      needle(n, 'WireNeedle', s.voltage / 4);
      if (n.TestWire) { n.TestWire.scale.x *= p.diameter / 0.4; n.TestWire.scale.y *= p.diameter / 0.4; }
    },
  },
  multimeter: {
    name:'Using a Digital Multimeter', category:'Measurement & Instruments', course:'Core Physics III', sweep:'supply',
    description:'Connect leads, choose jacks and ranges, and measure DC voltage, DC current, and resistance with a digital multimeter.',
    params:[select('mode','Dial Mode','M',['DC Voltage','DC Current','Resistance']),
      param('supply','Supply Voltage','E',1,9,.1,4.5,'V',1),
      param('load','Test Resistance','R',100,1000,10,300,'Ω'),
      {...select('power','External Supply','S',['Off','On']),default:1,practicalOnly:true},
      {...select('jack','Red Lead Jack','J',['VΩ','mA','10A']),practicalOnly:true},
      {...select('wiring','Probe Wiring','W',['Parallel','Series','Disconnected']),practicalOnly:true},
      {...select('range','Range','Rₙ',['Low Range','High Range']),default:1,practicalOnly:true},
      {...select('polarity','Probe Polarity','P',['Normal','Reversed']),practicalOnly:true},
      {...select('fuse','mA Fuse','F',['Intact','Blown']),practicalOnly:true}],
    metrics:[metric('voltage','Load Voltage (A to B)','U','V',3),
      metric('current','Total Supply Current','I','mA',2),metric('resistance','Component Resistance','R','Ω',0)],
    guide:{objective:'Select the proper range, input jack, and circuit wiring for each measurement, and compare meter readings with the live circuit state.',
      steps:['Plug the red lead into the VΩ jack, select the 20 V DC range, and connect across the resistor in parallel. Reverse the probe points to compare the sign.',
        'Turn off the external supply first, wire the meter in series between the supply and load, move the red lead to the mA jack on the 200 mA range, then turn the supply back on.',
        'Turn off the external supply, move the red lead back to VΩ, select Resistance in parallel across the resistor, and switch ranges to observe overrange behavior.'],
      formula:'Load branch: U = IR;  In series: I = E/(R + Rₐ)',
      note:'The bench supply delivers constant voltage up to a 2 A current limit. Voltage input impedance is 10 MΩ; mA and 10A shunts are 1 Ω and 0.02 Ω. Exceeding 200 mA on the mA input blows the fuse.'},
    sample:meterSample,
    pose(n,p,s){resistorColorCode(n,'DUT',p.load);poseDigitalMeter(n,p,s);}
  },
  emf: {
    name: 'Measuring EMF and Internal Resistance', category, course: 'Core Physics III', sweep: 'load',
    description: 'Vary the external load resistance and infer the cell\'s EMF and internal resistance from terminal voltage and current.',
    params: [param('load', 'Load Resistance', 'R', 1, 30, 0.5, 8, 'Ω', 1),
      param('source', 'EMF', 'E', 1.5, 4.5, 0.1, 3, 'V', 1),
      param('internal', 'Internal Resistance', 'r', 0.2, 3, 0.1, 1, 'Ω', 1)],
    metrics: [metric('voltage', 'Terminal Voltage', 'U', 'V'), amp, metric('drop', 'Internal Voltage Drop', 'Uᵣ', 'V'), metric('power', 'Load Power', 'P', 'W')],
    guide: { objective: 'Determine the electromotive force (EMF) and internal resistance of a power source from U–I measurements.',
      steps: ['Keep the configured EMF and internal resistance fixed, starting from a large load resistance.', 'Step the load resistance downward, recording four to six pairs of U and I from the voltmeter and ammeter.', 'Plot U against I, estimate r from the negative slope, extrapolate to I = 0 to read E, and compare with the configured values.'],
      formula: 'I = E/(R + r),  U = E − Ir',
      note: 'This bench uses an ideal zero-resistance ammeter and an infinite-resistance voltmeter, so terminal voltage obeys U = E − Ir and the vertical intercept gives E. If the voltmeter spans only the load and the ammeter has internal resistance rₐ, then U = E − I(r + rₐ), so subtract rₐ from the slope magnitude to find internal resistance.' },
    sample(p, t) {
      const current = p.source / (p.load + p.internal);
      return { t, current, voltage: current * p.load, drop: current * p.internal, power: current ** 2 * p.load };
    },
    pose(n, p, s) {
      slidingContact(n, 'EmfSlider', 1.6, p.load / 30);
      needle(n, 'EmfVolt', s.voltage / 5);
      needle(n, 'EmfAmp', s.current / 4);
    },
  },
  induction: {
    name: 'Direction of Induced Current (Lenz\'s Law)', category, course: 'Elective Physics II',
    description: 'Move a bar magnet toward or away from a coil and observe the direction of induced current on a sensitive galvanometer.',
    params: [select('pole', 'Facing Magnet Pole', 'B', ['N Pole', 'S Pole']),
      select('motion', 'Magnet Motion', 'v', ['Approaching Coil', 'Receding from Coil']),
      param('speed', 'Moving Speed', 'v', 1, 6, 0.5, 3, 'cm/s', 1)],
    metrics: [metric('current', 'Induced Current', 'I', 'mA'), metric('flux', 'Single-Turn Flux', 'Φ', 'mWb', 3),
      metric('emf', 'Induced EMF', 'ε', 'mV'), metric('distance', 'Magnet Distance', 'z', 'cm', 1)],
    guide: { objective: 'Determine the magnetic field direction of the induced current from the pole orientation, direction of motion, and galvanometer deflection.',
      steps: ['Move the N pole toward the coil and note the direction of the needle deflection.', 'Keep the pole facing the coil unchanged, reverse the motion to move away, and compare the sign of the current.', 'Repeat with the S pole and compare all four cases from the same viewing position.'],
      formula: 'ε = −N dΦ/dt,  I = ε/R',
      note: 'Looking from the magnet toward the coil, clockwise current is positive. The coil has 100 turns and total loop resistance is 20 Ω; induced current drops to zero once the magnet stops.' },
    sample(p, t) {
      const end = 10 / p.speed;
      const time = Math.min(t, end);
      const direction = p.motion ? 1 : -1;
      const distance = (p.motion ? 2 : 12) + direction * p.speed * time;
      const d = distance / 5;
      const scale = (p.pole ? -1 : 1) * 0.8;
      const flux = scale * (1 + d * d) ** -1.5;
      const emf = t >= end ? 0 : 100 * 3 * scale * d / 5 * (1 + d * d) ** -2.5 * direction * p.speed;
      return { t: time, current: emf / 20, flux, emf, distance, finished: t >= end };
    },
    pose(n, p, s) {
      slide(n, 'BarMagnet', 'x', -(s.distance - 2) * 0.12);
      if (n.BarMagnet && p.pole) n.BarMagnet.rotation.z += Math.PI;
      needle(n, 'Galvanometer', s.current / 5, true);
    },
  },
  transformer: {
    name: 'Transformer Voltage & Turns Ratio', category, course: 'Elective Physics II', sweep: 'secondary',
    description: 'Adjust primary and secondary coil turns to measure AC RMS voltages and the transformation ratio.',
    params: [param('primary', 'Primary Turns', 'N₁', 100, 500, 20, 200, 'turns'),
      param('secondary', 'Secondary Turns', 'N₂', 100, 500, 20, 300, 'turns'),
      param('input', 'Input Voltage', 'U₁', 1, 6, 0.1, 3, 'V', 1)],
    metrics: [metric('voltage', 'Secondary Voltage', 'U₂', 'V'), metric('ratio', 'Turns Ratio (N₂/N₁)', 'n', '', 2),
      metric('primaryI', 'Primary Current', 'I₁', 'mA', 1), metric('secondaryI', 'Secondary Current', 'I₂', 'mA', 1)],
    guide: { objective: 'Measure secondary AC voltage across different turns ratios with an AC voltmeter to verify the transformer equation.',
      steps: ['Set the input AC voltage and hold the primary turns constant.', 'Vary the secondary turns and record each output voltage.', 'Compare U₂/U₁ with N₂/N₁, and observe how input and output currents relate when stepping up voltage.'],
      formula: 'U₂/U₁ = N₂/N₁,  U₁I₁ = U₂I₂',
      note: 'Modeled as an ideal transformer driving a 100 Ω secondary load. All voltages and currents are RMS values; rendered coil windings scale schematically.' },
    sample(p, t) {
      const ratio = p.secondary / p.primary;
      const voltage = p.input * ratio;
      const secondaryI = 10 * voltage;
      return { t, ratio, voltage, secondaryI, primaryI: secondaryI * ratio };
    },
    pose(n, p, s) {
      for (const [prefix, turns] of [['PrimaryTurn', p.primary], ['SecondaryTurn', p.secondary]]) {
        const active = Math.round(turns / 500 * 15);
        const enamel = prefix === 'PrimaryTurn' ? '#c78246' : '#548a83';
        for (let i = 0; i < 15; i++) paint(n, prefix + i, i < active ? enamel : '#686359');
        slide(n, prefix + 'Tap', 'z', active * .062);
      }
      needle(n, 'TransformNeedle', s.voltage / 30);
    },
  },
  sensor: {
    name: 'Light Sensor & Automatic Control', category, course: 'Elective Physics II', sweep: 'light',
    description: 'Build an automatic dusk-activated lamp with a photoresistor and comparator, and test switching thresholds.',
    params: [param('light', 'Ambient Illuminance', 'L', 0, 1000, 10, 220, 'lx'),
      param('threshold', 'Trigger Illuminance', 'L₀', 50, 800, 10, 300, 'lx'),
      param('supply', 'Control Voltage', 'E', 3, 9, 0.5, 5, 'V', 1)],
    metrics: [metric('signal', 'Sensor Voltage', 'Uₛ', 'V'), metric('reference', 'Threshold Voltage', 'U₀', 'V'),
      metric('resistance', 'Photoresistor Resistance', 'Rₗ', 'kΩ'), metric('current', 'Lamp Current', 'I', 'mA', 1)],
    guide: { objective: 'Use voltage-divider sampling and threshold comparison to turn on a lamp automatically when ambient light dims.',
      steps: ['Set ambient illuminance above the threshold and record the photoresistor resistance and sampled voltage.', 'Gradually lower the illuminance and note when the sensor voltage crosses the reference threshold.', 'Adjust the trigger threshold and confirm that the lamp switches on at the new light level.'],
      formula: 'Uₛ = ERₗ/(Rₗ + R₀);  Relay closes when Uₛ > U₀',
      note: 'The fixed divider resistor is 3.3 kΩ. With the photoresistor on the lower leg, dimming light raises the sampled voltage. The lamp remains off when illuminance equals the threshold.' },
    sample(p, t) {
      const resistanceAt = lux => 10 / (1 + lux / 100);
      const divider = r => p.supply * r / (r + 3.3);
      const resistance = resistanceAt(p.light);
      return { t, resistance, signal: divider(resistance), reference: divider(resistanceAt(p.threshold)),
        current: p.light < p.threshold ? 1000 * p.supply / 100 : 0 };
    },
    pose(n, p, s) {
      paint(n, 'SensorFilament', s.current ? '#ffdf92' : '#725f4f');
      show(n, 'SensorHotWire', s.current > 0);
      show(n, 'SensorHalo', s.current > 0);
      paint(n, 'RelayFlag', s.current ? '#78d8b5' : '#2c403f');
      if (n.RelayArmature && s.current) n.RelayArmature.rotation.y += 0.105;
      if (n.SensorDial) n.SensorDial.rotation.y += (-86 + 172 * (p.threshold - 50) / 750) * degree;
    },
  },
  lamp: {
    name: 'I–U Characteristic Curve of a Filament Lamp', category, course: 'Extended Labs', sweep: 'voltage',
    description: 'Step up voltage across an incandescent bulb, measure current, and analyze how filament heating changes resistance.',
    params: [param('voltage', 'Lamp Voltage', 'U', 0, 3.8, 0.1, 2.4, 'V', 1),
      param('ratedI', 'Rated Current', 'Iₙ', 0.15, 0.5, 0.01, 0.30, 'A', 2),
      param('coldRatio', 'Cold-to-Hot Resistance Ratio', 'η', 0.1, 0.5, 0.05, 0.2, '', 2)],
    metrics: [amp, ohms, metric('power', 'Lamp Power', 'P', 'W', 3)],
    guide: { objective: 'Obtain the I–U characteristic curve of a miniature incandescent bulb and explain how filament resistance varies with operating state.',
      steps: ['Start at 0 V and increase the voltage across the bulb in steps.', 'Record the steady current at each voltage, taking finer points in the low-voltage region.', 'Compute U/I at nonzero voltages and compare filament resistance between cold and glowing states.'],
      formula: 'I = U/R(U),  P = UI',
      note: 'Rated voltage is 3.8 V. Steady-state filament behavior is approximated by an empirical model in which resistance rises with voltage; at 0 V the cold resistance is reported.' },
    sample(p, t) {
      const hot = 3.8 / p.ratedI;
      const resistance = hot * (p.coldRatio + (1 - p.coldRatio) * (p.voltage / 3.8) ** 0.65);
      const current = p.voltage / resistance;
      return { t, resistance, current, power: p.voltage * current };
    },
    pose(n, p, s) {
      const brightness = Math.min(1, s.power / (3.8 * p.ratedI));
      const hex = c => Math.round(c).toString(16).padStart(2, '0');
      paint(n, 'IvFilament', '#' + hex(95 + 160 * brightness) + hex(75 + 143 * brightness) + hex(53 + 79 * brightness));
      show(n, 'IvHotWire', brightness > .045);
      paint(n, 'IvHotWire', '#' + hex(118 + 137 * brightness) + hex(58 + 163 * brightness) + hex(32 + 104 * brightness));
      show(n, 'IvHalo', brightness > .018);
      if (n.IvHalo) {
        const size = Math.pow(brightness, .45);
        n.IvHalo.scale.x *= size;
        n.IvHalo.scale.y *= size;
        n.IvHalo.scale.z *= size;
      }
      needle(n, 'IvVolt', p.voltage / 4);
      needle(n, 'IvAmp', s.current / 0.5);
      // The 5 Ω potentiometer has a loaded output, so its position is not linear in U.
      const drop = 5 * s.current;
      const base = 3.8 - drop;
      const contact = 2 * p.voltage / (base + Math.sqrt(base ** 2 + 4 * drop * p.voltage));
      slidingContact(n, 'IvSlider', 1.2, contact);
    },
  },
};

return {electricity};
})();
