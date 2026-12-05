#!/usr/bin/env node
/**
 * PhysLab 31-Experiment Analytical Physics & Conservation-Law Regression Suite.
 * Verifies every single one of the 31 high-school physics labs against exact
 * analytical laws, conservation invariants, SI constants, and extreme boundaries.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const MOD_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../src/modules');
const LOAD_ORDER = [
  'physics.js', 'core-pose.js', 'mechanics.js', 'meter-lab.js',
  'electricity.js', 'slit-physics.js', 'optical-screen.js',
  'light-heat.js', 'analog-ohm.js', 'motion-curves.js', 'catalog.js',
  'measurement-realism.js'
];

const sandbox = {
  modules: Object.create(null),
  Math, Number, String, Boolean, Array, Object, Set, Map, Float32Array, Uint8Array, Uint16Array, Int32Array,
  JSON, Date, RegExp, Error, TypeError, RangeError, isFinite, isNaN, parseFloat, parseInt, console,
  globalThis: null,
  window: { devicePixelRatio: 1 },
  document: { createElement: () => ({ getContext: () => null, style: {} }) },
};
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);
for (const file of LOAD_ORDER) {
  vm.runInContext(fs.readFileSync(path.join(MOD_DIR, file), 'utf8'), ctx, { filename: file });
}

const { catalog } = sandbox.modules['catalog.js'];
const expIds = Object.keys(catalog);

let passed = 0, failed = 0;
const failures = [];

function assert(cond, label, detail = '') {
  if (cond) passed++;
  else {
    failed++;
    failures.push(`FAIL [${label}] ${detail}`);
    console.error(`  [FAIL] ${label}: ${detail}`);
  }
}
function approx(a, b, tol, label) {
  const ok = Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol;
  assert(ok, label, `got=${a}, expected=${b}, diff=${Math.abs(a - b)}, tol=${tol}`);
}
function defParams(exp) {
  return Object.fromEntries(exp.params.map(p => [p.key, p.default]));
}

assert(expIds.length === 31, 'catalog-count', `expected 31, got ${expIds.length}`);

// 1. Universal boundary & NaN/Infinity stress test across ALL 31 experiments
for (const id of expIds) {
  const exp = catalog[id];
  const def = defParams(exp);
  const mins = Object.fromEntries(exp.params.map(p => [p.key, p.min ?? 0]));
  const maxs = Object.fromEntries(exp.params.map(p => [p.key, p.max ?? (p.choices ? p.choices.length - 1 : p.default)]));
  for (const [pname, pset] of [['default', def], ['min', mins], ['max', maxs]]) {
    for (const t of [0, 0.01, 0.5, 2.5, 20]) {
      const s = exp.sample(pset, t);
      assert(s && typeof s === 'object', `${id}:${pname}:t=${t}:sample-object`);
      for (const m of exp.metrics) {
        const v = m.read ? m.read(s) : s[m.key];
        if (v !== null && v !== undefined) {
          assert(!Number.isNaN(v), `${id}:${pname}:t=${t}:${m.key}:not-NaN`, `value=${v}`);
        }
      }
    }
  }
}

// 2. All 31 First-Principles Analytical & Conservation Law Assertions

// 01. pendulum: AGM elliptic integral period + exact mechanical energy conservation
{
  const exp = catalog.pendulum;
  const p5 = { length: 1.0, angle: 5, gravity: 9.8 };
  const T0 = 2 * Math.PI * Math.sqrt(1.0 / 9.8);
  approx(exp.sample(p5, 0).period, T0 * 1.000476, 1e-4, '01:pendulum:5deg-elliptic-period');
  const p45 = { length: 1.2, angle: 45, gravity: 9.8 };
  const s0 = exp.sample(p45, 0), T45_small = 2 * Math.PI * Math.sqrt(1.2 / 9.8);
  assert(s0.period > T45_small * 1.038 && s0.period < T45_small * 1.042, '01:pendulum:45deg-exact-K(k)');
  const E0 = s0.kinetic + s0.potential;
  for (const frac of [0.1, 0.25, 0.37, 0.5, 0.75, 1.33]) {
    const s = exp.sample(p45, frac * s0.period);
    approx(s.kinetic + s.potential, E0, 1e-10, `01:pendulum:energy@${frac}T`);
  }
}

// 02. projectile
{
  const exp = catalog.projectile;
  const p = { speed: 6, height: 4.9, gravity: 9.8 };
  const mid = exp.sample(p, 0.5), end = exp.sample(p, 5.0);
  approx(mid.x, 3.0, 1e-12, '02:projectile:x=v0t');
  approx(mid.y, 4.9 - 0.5 * 9.8 * 0.25, 1e-12, '02:projectile:y=h-0.5gt2');
  approx(end.t, 1.0, 1e-12, '02:projectile:tf');
  approx(end.x, 6.0, 1e-12, '02:projectile:range');
  const E0 = exp.sample(p, 0).kinetic + exp.sample(p, 0).potential;
  approx(mid.kinetic + mid.potential, E0, 1e-12, '02:projectile:energy-mid');
  approx(end.kinetic + end.potential, E0, 1e-12, '02:projectile:energy-end');
}

// 03. spring
{
  const exp = catalog.spring;
  const p = { k: 32, mass: 0.5, amplitude: 0.2 };
  approx(exp.sample(p, 0).period, 2 * Math.PI * Math.sqrt(0.5 / 32), 1e-12, '03:spring:period');
  const E0 = 0.5 * p.k * p.amplitude ** 2;
  for (const t of [0, 0.17, 0.39, 1.23]) {
    const s = exp.sample(p, t);
    approx(s.kinetic + s.potential, E0, 1e-10, `03:spring:energy@t=${t}`);
  }
}

// 04. instantVelocity
{
  const exp = catalog.instantVelocity;
  const p = { initial: 0.4, acceleration: 0.6, interval: 0.2 };
  const s = exp.sample(p, 1.0);
  approx(s.speed, 1.0, 1e-12, '04:instantVelocity:v=v0+at');
  approx(s.mean, 0.4 + 0.6 * 0.9, 1e-12, '04:instantVelocity:midpoint-theorem');
}

// 05. hooke
{
  const exp = catalog.hooke;
  const p = { mass: 200, stiffness: 20, natural: 15 };
  const s = exp.sample(p, 0);
  approx(s.force, 0.2 * 9.8, 1e-12, '05:hooke:F=mg');
  approx(s.extension, 100 * (0.2 * 9.8) / 20, 1e-12, '05:hooke:deltaL');
}

// 06. forceAddition
{
  const exp = catalog.forceAddition;
  approx(exp.sample({ first: 3, second: 4, angle: 90 }, 0).resultant, 5, 1e-12, '06:forceAddition:3-4-5');
  const z = exp.sample({ first: 4, second: 4, angle: 180 }, 0);
  approx(z.resultant, 0, 1e-12, '06:forceAddition:cancel');
  assert(z.direction === null, '06:forceAddition:null-dir');
}

// 07. newton
{
  const exp = catalog.newton;
  const s = exp.sample({ force: 1.0, mass: 0.5, tilt: 2.0, calibration: 0 }, 1.0);
  approx(s.acceleration, 2.0, 1e-12, '07:newton:a=F/m');
  approx(s.position, 1.0, 1e-12, '07:newton:x=0.5at2');
}

// 08. mechanicalEnergy
{
  const exp = catalog.mechanicalEnergy;
  const p0 = { height: 1.8, mass: 0.25, gravity: 9.8, dragPercent: 0 };
  approx(exp.sample(p0, 0.4).energy, 0.25 * 9.8 * 1.8, 1e-12, '08:mechanicalEnergy:conserved');
  const sd = exp.sample({ ...p0, dragPercent: 10 }, 0.4);
  approx(sd.loss, 0.10 * 0.25 * 9.8 * sd.drop, 1e-12, '08:mechanicalEnergy:drag-loss');
}

// 09. centripetal
{
  const exp = catalog.centripetal;
  const s = exp.sample({ radius: 0.25, omega: 4.0, mass: 0.5 }, 0.5);
  approx(s.force, 2.0, 1e-12, '09:centripetal:F=mw2r');
  approx(s.speed, 1.0, 1e-12, '09:centripetal:v=wr');
  approx(s.period, Math.PI / 2, 1e-12, '09:centripetal:T=2pi/w');
}

// 10. momentum: elastic collision conserves BOTH total momentum & total KE!
{
  const exp = catalog.momentum;
  const p = { firstMass: 0.75, secondMass: 0.5, initial: 1.2 };
  const sb = exp.sample(p, 0.1), sa = exp.sample(p, 5.0);
  approx(sa.total, sb.total, 1e-10, '10:momentum:p1+p2-conserved');
  approx(sa.energy, sb.energy, 1e-10, '10:momentum:elastic-KE-conserved');
  assert(sa.v2 > 0 && sa.v1 < sb.v1, '10:momentum:collision-occurred');
}

// 11. lengthTools
{
  const exp = catalog.lengthTools;
  const p = defParams(exp);
  const s = exp.sample(p, 0);
  assert(Math.abs(s.reading - p.width) <= s.resolution, '11:lengthTools:within-resolution');
}

// 12. friction: static f=pull when pull<=threshold; kinetic f=threshold & a=(pull-f)/m when pull>threshold
{
  const exp = catalog.friction;
  const st = exp.sample({ pull: 1.5, mass: 1.0, coefficient: 0.3 }, 0.5);
  approx(st.friction, 1.5, 1e-12, '12:friction:static-equals-pull');
  approx(st.acceleration, 0, 1e-12, '12:friction:static-zero-a');
  const kn = exp.sample({ pull: 5.0, mass: 1.0, coefficient: 0.3 }, 0.5);
  approx(kn.friction, 0.8 * kn.threshold, 1e-12, '12:friction:kinetic=0.8*static-threshold');
  approx(kn.acceleration, (5.0 - kn.friction) / 1.0, 1e-12, '12:friction:a=(F-f)/m');
}

// 13. capacitor: RC time constant, charging & discharging laws
{
  const exp = catalog.capacitor;
  const pc = { capacitance: 1.0, resistor: 2.0, mode: 0 };
  const s1 = exp.sample(pc, 2.0); // t = tau = 2s
  approx(s1.tau, 2.0, 1e-12, '13:capacitor:tau=RC');
  const E = exp.sample(pc, 1e6).voltage;
  approx(s1.voltage, E * (1 - Math.exp(-1)), 1e-9, '13:capacitor:charge-1tau');
  const pd = { capacitance: 1.0, resistor: 2.0, mode: 1 };
  const sd1 = exp.sample(pd, 2.0);
  approx(sd1.voltage, E * Math.exp(-1), 1e-9, '13:capacitor:discharge-1tau');
}

// 14. resistivity: R = rho*L/A, U = I*R
{
  const exp = catalog.resistivity;
  const p = { length: 0.6, diameter: 0.4, testCurrent: 50 };
  const s = exp.sample(p, 0);
  approx(s.area, Math.PI * (0.2 ** 2), 1e-12, '14:resistivity:area');
  approx(s.resistance, s.rho * p.length / s.area, 1e-12, '14:resistivity:R=rhoL/S');
  approx(s.voltage, (p.testCurrent / 1000) * s.resistance, 1e-12, '14:resistivity:U=IR');
}

// 15. multimeter: Ohm's law & safe voltage reading
{
  const exp = catalog.multimeter;
  const s = exp.sample(defParams(exp), 0);
  approx(s.voltage, 4.5, 1e-6, '15:multimeter:voltage-readout');
  approx(s.current, (4.5 / 300) * 1000, 1e-2, '15:multimeter:ohm-current');
}

// 16. emf: U = E - I*r, P = U*I
{
  const exp = catalog.emf;
  const p = { load: 8, source: 3.0, internal: 1.0 };
  const s = exp.sample(p, 0);
  approx(s.current, 3.0 / 9.0, 1e-12, '16:emf:I=E/(R+r)');
  approx(s.voltage, 3.0 - s.current * 1.0, 1e-12, '16:emf:U=E-Ir');
  approx(s.power, s.voltage * s.current, 1e-12, '16:emf:P=UI');
}

// 17. induction: Lenz's law sign flips when pole flips OR motion reverses!
{
  const exp = catalog.induction;
  const p0 = { pole: 0, motion: 0, speed: 12 };
  const sN_in = exp.sample(p0, 0.5);
  const sS_in = exp.sample({ ...p0, pole: 1 }, 0.5);
  const sN_out = exp.sample({ ...p0, motion: 1 }, 0.5);
  approx(sS_in.emf, -sN_in.emf, 1e-9, '17:induction:pole-flip-reverses-emf');
  assert(Math.sign(sN_out.emf) === -Math.sign(sN_in.emf), '17:induction:motion-reversal-lenz');
}

// 18. transformer: U2/U1 = N2/N1 and ideal power P1 = P2
{
  const exp = catalog.transformer;
  const p = { primary: 400, secondary: 600, input: 4.0 };
  const s = exp.sample(p, 0);
  approx(s.voltage, 6.0, 1e-12, '18:transformer:turns-ratio');
  approx(p.input * s.primaryI, s.voltage * s.secondaryI, 1e-9, '18:transformer:power-conserved');
}

// 19. sensor: comparator toggles output current across light threshold
{
  const exp = catalog.sensor;
  const p = defParams(exp);
  const dark = exp.sample({ ...p, light: 20, threshold: 200 }, 0);
  const bright = exp.sample({ ...p, light: 500, threshold: 200 }, 0);
  assert(dark.current !== bright.current, '19:sensor:switches-across-threshold');
}

// 20. lamp: tungsten filament heats up => R(3.5V) >> R(0.5V), P = U*I
{
  const exp = catalog.lamp;
  const def = defParams(exp);
  const low = exp.sample({ ...def, voltage: 0.5 }, 0);
  const high = exp.sample({ ...def, voltage: 3.5 }, 0);
  assert(high.resistance > low.resistance * 1.5, '20:lamp:positive-temp-coeff-R', `low=${low.resistance}, high=${high.resistance}`);
  approx(high.power, 3.5 * high.current, 1e-12, '20:lamp:P=UI');
  approx(high.current, 3.5 / high.resistance, 1e-12, '20:lamp:I=U/R');
}

// 21. refraction: Snell's law sin(i)/sin(r) = n
{
  const exp = catalog.refraction;
  const p = { angle: 45, index: 1.52 };
  const s = exp.sample(p, 0);
  approx(s.sini / s.sinr, 1.52, 1e-12, '21:refraction:snell');
  approx(Math.sin(s.refracted * Math.PI / 180), Math.sin(45 * Math.PI / 180) / 1.52, 1e-12, '21:refraction:angle');
}

// 22. doubleSlit: delta_x = L * lambda / d
{
  const exp = catalog.doubleSlit;
  const p = { wavelength: 532, gap: 0.25, distance: 1.0 };
  const s = exp.sample(p, 0);
  approx(s.spacing, (1.0 * 532e-9 / 0.25e-3) * 1e3, 1e-9, '22:doubleSlit:deltaX');
}

// 23. oilFilm: d = V_pure / S (exact dimensional conversion uL / cm^2 -> nm)
{
  const exp = catalog.oilFilm;
  const p = { fraction: 0.2, drops: 100, count: 1, filmProgress: 100 };
  const s = exp.sample(p, 0);
  // 1 uL = 1e-9 m^3, 1 cm^2 = 1e-4 m^2 => d(nm) = (V_uL * 1e-9 / (S_cm2 * 1e-4)) * 1e9 = 1e4 * V_uL / S_cm2
  approx(s.diameter, 1e4 * s.volume / s.area, 1e-9, '23:oilFilm:d=V/S');
  assert(s.diameter > 0.2 && s.diameter < 10, '23:oilFilm:nanometer-molecular-scale');
}

// 24. boyle: P * (V + V_dead) = nRT = const
{
  const exp = catalog.boyle;
  const p = { volume: 400, temp: 300, deadVolume: 20 };
  const s1 = exp.sample({ ...p, volume: 200 }, 0);
  const s2 = exp.sample({ ...p, volume: 500 }, 0);
  approx(s1.pressure * (200 + 20), s2.pressure * (500 + 20), 1e-9, '24:boyle:P(V+V0)=const');
}

// 25. diffraction: central max width = 2 * L * lambda / a (or exact 2*L*tan(asin(lambda/a)))
{
  const exp = catalog.diffraction;
  const p = { wavelength: 540, slit: 0.12, distance: 1.0 };
  const s = exp.sample(p, 0);
  const smallAngleMin = (p.distance * p.wavelength * 1e-9 / (p.slit * 1e-3)) * 1e3;
  approx(s.minimum, smallAngleMin, 1e-3, '25:diffraction:first-minimum');
  approx(s.width, 2 * s.minimum, 1e-12, '25:diffraction:central-width=2y1');
}

// 26. travelingWave: v = f * lambda, T = 1/f
{
  const exp = catalog.travelingWave;
  const p = { frequency: 2.5, lambda: 0.8, amp: 4 };
  const s = exp.sample(p, 0.25);
  approx(s.velocity, 2.0, 1e-12, '26:travelingWave:v=flambda');
  approx(s.period, 0.4, 1e-12, '26:travelingWave:T=1/f');
}

// 27. totalReflection: critical angle + R+T=100% below & 100% TIR above
{
  const exp = catalog.totalReflection;
  const below = exp.sample({ angle: 25, index: 1.5 }, 0);
  const above = exp.sample({ angle: 50, index: 1.5 }, 0);
  approx(below.critical, Math.asin(1 / 1.5) * 180 / Math.PI, 1e-9, '27:totalReflection:critical');
  approx(below.reflectance + below.transmittance, 100, 1e-9, '27:totalReflection:energy-conservation-below');
  approx(above.reflectance, 100, 1e-12, '27:totalReflection:100%-above-critical');
  approx(above.transmittance, 0, 1e-12, '27:totalReflection:0%-transmittance-above');
}

// 28. photoelectric: Einstein equation Ekm = h*f - W0 & zero current below threshold
{
  const exp = catalog.photoelectric;
  const h_eV_s = 6.62607015e-34 / 1.602176634e-19;
  const pAbove = { frequency: 8.0, work: 2.3, flux: 1.0 };
  const sa = exp.sample(pAbove, 0);
  approx(sa.energy, h_eV_s * 8.0e14 - 2.3, 1e-6, '28:photoelectric:Einstein-Ekm');
  approx(sa.stopping, sa.energy, 1e-12, '28:photoelectric:eUc=Ekm');
  const sb = exp.sample({ frequency: 4.0, work: 2.3, flux: 1.0 }, 0);
  approx(sb.current, 0, 1e-12, '28:photoelectric:zero-current-below-threshold');
}

// 29. isochoric: P / T(K) = const (Charles / Gay-Lussac law)
{
  const exp = catalog.isochoric;
  const s1 = exp.sample({ temp: 0, volume: 400 }, 0);
  const s2 = exp.sample({ temp: 100, volume: 400 }, 0);
  approx(s1.kelvin, 273.15, 1e-12, '29:isochoric:kelvin-offset');
  approx(s1.pressure / s1.kelvin, s2.pressure / s2.kelvin, 1e-9, '29:isochoric:P/T=const');
}

// 30. decay: N(t)=N0*2^(-t/T), A(t)=ln(2)/T * N(t)
{
  const exp = catalog.decay;
  const p = { halfLife: 4.0, initial: 1000 };
  const s1 = exp.sample(p, 4.0), s2 = exp.sample(p, 8.0);
  approx(s1.remaining, 500, 1e-9, '30:decay:1-half-life');
  approx(s2.remaining, 250, 1e-9, '30:decay:2-half-lives');
  approx(s1.activity, (Math.LN2 / 4.0) * 500, 1e-9, '30:decay:activity=lambdaN');
}

// 31. analogOhm: half-scale deflection when Rx = R_internal after zeroing!
{
  const exp = catalog.analogOhm;
  const def = defParams(exp);
  // First find zeroed internal resistance under short-circuit (connection=1) or measurement (connection=2)
  const sShort = exp.sample({ ...def, connection: 1 }, 0);
  const sMid = exp.sample({ ...def, connection: 2, external: sShort.internal }, 0);
  approx(sMid.fraction, sShort.fraction / 2, 1e-6, '31:analogOhm:mid-scale-Rx=Rint');
}

// 3. Measurement Realism Engine Verification across ALL 31 experiments
{
  const mr = sandbox.modules['measurement-realism.js'];
  mr.setRealismEnabled(false);
  const p0 = defParams(catalog.pendulum);
  const pure = catalog.pendulum.sample(p0, 0.4);
  assert(mr.applyMeasurementRealism('pendulum', catalog.pendulum, p0, pure) === pure, 'realism:off-returns-exact-ref');

  mr.setRealismEnabled(true);
  mr.setRealismSeed(4207);
  const r1 = mr.applyMeasurementRealism('pendulum', catalog.pendulum, p0, pure);
  const r2 = mr.applyMeasurementRealism('pendulum', catalog.pendulum, p0, pure);
  approx(r1.period, r2.period, 0, 'realism:same-seed-100%-reproducible');
  assert(Math.abs(r1.period - pure.period) > 1e-6 && Math.abs(r1.period - pure.period) < pure.period * 0.04,
    'realism:pendulum-realistic-bounded-offset', `pure=${pure.period}, noisy=${r1.period}`);

  mr.setRealismSeed(8812);
  const r3 = mr.applyMeasurementRealism('pendulum', catalog.pendulum, p0, pure);
  assert(r3.period !== r1.period, 'realism:different-seed-yields-distinct-data');

  // Exact zeros & TIR boundaries preserved; zero NaN across all 31 labs
  const peZero = catalog.photoelectric.sample({ frequency: 4.0, work: 2.3, flux: 1.0 }, 0);
  const peNoisy = mr.applyMeasurementRealism('photoelectric', catalog.photoelectric, { frequency: 4.0, work: 2.3, flux: 1.0 }, peZero);
  approx(peNoisy.current, 0, 0, 'realism:preserves-exact-zero-below-cutoff');

  const tirAbove = catalog.totalReflection.sample({ angle: 50, index: 1.5 }, 0);
  const tirNoisy = mr.applyMeasurementRealism('totalReflection', catalog.totalReflection, { angle: 50, index: 1.5 }, tirAbove);
  approx(tirNoisy.reflectance, 100, 0, 'realism:preserves-exact-100%-TIR');
  approx(tirNoisy.transmittance, 0, 0, 'realism:preserves-exact-0%-TIR');

  for (const id of expIds) {
    const exp = catalog[id], def = defParams(exp), raw = exp.sample(def, 0.5);
    const obs = mr.applyMeasurementRealism(id, exp, def, raw);
    for (const m of exp.metrics) {
      const v = m.read ? m.read(obs) : obs[m.key];
      if (v !== null && v !== undefined) assert(Number.isFinite(v), `realism:${id}:${m.key}:finite`);
    }
  }
  mr.setRealismEnabled(false);
}

console.log(`\nPHYSICS_REGRESSION_SUMMARY: ${passed} passed, ${failed} failed across all 31 labs!`);
if (failed > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
