modules["knowledge-modern.js"]=(()=>{
// Self-contained teaching models for Elective Physics III. Input units are specified at each slider.
const {mark, line, arrow, label}=modules["insight-draw.js"];

const ink = '#304a42',
  teal = '#297665',
  blue = '#387596',
  rust = '#a15837',
  violet = '#795d87',
  pale = '#cddcce';
const kB = 1.380649e-23,
  h = 6.62607015e-34,
  e = 1.602176634e-19,
  NA = 6.02214076e23;
const metalWorkEV = 2.20;
const threshold14 = metalWorkEV * e / (h * 1e14);
const hc = 1239.841984,
  rad = (a) => (a * Math.PI) / 180,
  fmt = (n) => Number(n.toPrecision(4)).toString().replace('-', '−');
const text = (s, x, y, t, c = ink, anchor = 'middle', size = 13) =>
  label(s, x, y, t, { 'text-anchor': anchor, fill: c, 'font-size': size });
const ln = (s, x, y, a, b, c = ink, dash = false) =>
  line(s, x, y, a, b, { stroke: c, ...(dash ? { 'stroke-dasharray': '4 3' } : {}) });
const ar = (s, x, y, a, b, c = teal) => arrow(s, x, y, a, b, { stroke: c, 'stroke-width': 2.1 });
const dot = (s, x, y, r, c = teal) => mark(s, 'circle', { cx: x, cy: y, r, fill: c });
const ring = (s, x, y, r, c = teal) =>
  mark(s, 'circle', { cx: x, cy: y, r, fill: 'none', stroke: c, 'stroke-width': 1.5 });
const box = (s, x, y, w, h, fill = '#edf2e9', stroke = teal) =>
  mark(s, 'rect', { x, y, width: w, height: h, rx: 2, fill, stroke, 'stroke-width': 1.5 });
const path = (s, points, c) =>
  mark(s, 'polyline', {
    points: points.map((p) => p.join(',')).join(' '),
    fill: 'none',
    stroke: c,
    'stroke-width': 2.2,
  });
const curve = (s, fn, c = teal, n = 70) =>
  path(
    s,
    Array.from({ length: n + 1 }, (_, i) => fn(i / n)),
    c
  );
function heatArrow(s, x, y, len, tag, c) {
  ar(s, x, y, x + len, y, c);
  text(s, x + len / 2, y - 9, tag, c);
}
function quantity(s, x, y, width, f, c = teal) {
  box(s, x, y, width, 9, '#e7eee6', pale);
  if (f > 0) box(s, x, y, Math.min(1, f) * width, 9, c, c);
}
function markTemperature(s, x, y, t, t0, t1, tag) {
  const f = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
  box(s, x - 4, y - 66, 8, 64, '#e5eeee', blue);
  box(s, x - 2, y - 3 - 56 * f, 4, 4 + 56 * f, rust, rust);
  dot(s, x, y, 7, rust);
  text(s, x, y + 20, tag);
}
function gas(s, width, pRatio, tempRatio, count = 12) {
  const left = 47,
    top = 25,
    H = 66;
  box(s, left, top, width, H, '#ecf4ef', ink);
  box(s, left + width - 4, top - 3, 8, H + 6, '#afc8b9');
  ln(s, left + width + 4, 58, left + width + 24, 58, ink);
  const cols = Math.ceil(count / 3);
  for (let i = 0; i < count; i++) {
    const a = left + 7 + (((i % cols) + 0.35) * (width - 21)) / cols,
      b = top + 12 + Math.floor(i / cols) * 20;
    dot(s, a, b, 2.4, blue);
    ar(s, a, b, a + 6 * Math.sqrt(tempRatio), b - 2.8 * Math.sqrt(tempRatio), blue);
  }
  ar(s, 378, 59, 378 + 29 * pRatio, 59, rust);
  text(s, 386, 94, 'Wall pressure', rust, 'middle', 12);
}
function levels(s, n, target, ion = false) {
  const Y = (k) => (k === Infinity ? 23 : 23 + 77 / (k * k));
  for (let k = 1; k <= Math.max(n, 6); k++) ln(s, 55, Y(k), 285, Y(k), pale);
  ln(s, 55, 23, 285, 23, ink, true);
  ln(s, 55, Y(n), 285, Y(n), teal);
  const a = Y(n),
    b = ion ? Y(Infinity) : Y(target);
  if (!ion) ln(s, 55, b, 285, b, rust);
  ar(s, 115, a, 115, b, ion ? blue : rust);
  text(s, 367, 43, ion ? 'Final: ionization' : 'Final n = ' + target);
  text(s, 367, 78, 'Initial n = ' + n);
}
function atom(s, x, y, Z, N, caption) {
  const total = Z + N,
    cols = Math.ceil(Math.sqrt(total * 1.45)),
    rows = Math.ceil(total / cols),
    size = Math.min(8, 48 / Math.max(rows, cols));
  for (let i = 0; i < total; i++)
    dot(
      s,
      x + ((i % cols) - (cols - 1) / 2) * size,
      y + (Math.floor(i / cols) - (rows - 1) / 2) * size,
      size * 0.42,
      i < Z ? rust : blue
    );
  text(s, x, 110, caption);
}
function model(
  chapter,
  id,
  name,
  formula,
  terms,
  condition,
  lab,
  axis,
  range,
  out,
  calc,
  principle,
  observe,
  steps,
  sketch,
  noReading
) {
  const [min, max, step, start] = range;
  const spec = { title: name, axis, min, max, step, start, out, calc, principle, observe, noReading };
  return {
    id: 'modern-' + id,
    book: 'Elective Physics III',
    chapter,
    name,
    formula,
    terms,
    condition,
    observe,
    lab,
    spec,
    operation: {
      steps,
      draw(svg, x, y, spec, phase, reference) {
        sketch(svg, x, y);
        ln(svg, 15, 124, 465, 124, pale);
        text(svg, 16, 147, spec.axis + ': ' + fmt(x), ink, 'start', 13);
        text(svg, 16, 171, spec.out + ': ' + (y === null ? spec.noReading : fmt(y)), teal, 'start', 14);
        if (phase === 2 && reference) {
          text(
            svg,
            16,
            192,
            Number.isFinite(reference.y) && Number.isFinite(y)
              ? 'Ref: ' + fmt(reference.y) + '    Diff: ' + fmt(y - reference.y)
              : 'Both A and B must emit to compare stopping potentials.',
            violet,
            'start',
            12
          );
        }
      },
    },
  };
}
const M = 'Kinetic Theory of Matter',
  G = 'Gases, Solids & Liquids',
  T = 'Laws of Thermodynamics',
  Q = 'Atomic Structure & Wave-Particle Duality',
  N = 'Atomic Nuclei & Particles';
const modernKnowledge = [
  model(
    M,
    'number-density',
    'Volume, Number Density & Mean Spacing',
    'n = ρNₐ/M, a ≈ n⁻¹ᐟ³',
    'ρ is mass density, M is molar mass, Nₐ is Avogadro\'s constant, and a is the cube edge of average volume per molecule.',
    'Using M = 18.0 g/mol, estimating mean molecular center spacing from average occupied volume in a uniform sample.',
    'oilFilm',
    'Sample density (kg/m³)',
    [600, 1300, 5, 1000],
    'Mean spacing (nm)',
    (rho) => 1e9 * Math.cbrt(0.018 / (rho * NA)),
    'Assign each molecule an average volume 1/n. Gases have wide gaps between molecules, so this spacing cannot be taken directly as molecular diameter.',
    'Doubling density doubles number density, while mean spacing shrinks only by the cube-root factor.',
    [
      'Fix molar mass and consider an equal count of molecules.',
      'Adjust sample density and observe lattice spacing and number density.',
      'Compare the ratio of mean spacings against the cube root of density.',
    ],
    (s, x, y) => {
      const d = 100 * y;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) dot(s, 107 + c * d, 24 + r * d, 4);
      text(s, 346, 48, 'Number density');
      text(s, 346, 75, fmt((x * NA) / 0.018 / 1e28) + ' × 10²⁸ m⁻³');
    }
  ),
  model(
    M,
    'oil-layer',
    'Estimating Molecular Size via Oil Film',
    'd ≈ V/S',
    'V is the volume of pure oleic acid in one drop, and S is the area of the monomolecular film.',
    'Example V = 0.010 μL; assumes solvent has evaporated and oleic acid forms a uniform monolayer on water.',
    'oilFilm',
    'Oil film area (cm²)',
    [50, 180, 1, 100],
    'Estimated thickness (nm)',
    (a) => 100 / a,
    'Convert pure oleic acid volume to m³ and grid-counted film area to m², then divide. Long-chain molecular orientation affects the estimated size.',
    'The wider the same drop spreads, the thinner the monolayer estimate becomes.',
    [
      'Compute pure oleic acid volume in one drop from the dilution ratio.',
      'Vary the traced film area and compare top view with cross section.',
      'Fix one reading and check how thickness changes when area doubles.',
    ],
    (s, x, y) => {
      const r = 46 * Math.sqrt(x / 180);
      mark(s, 'ellipse', { cx: 135, cy: 62, rx: r, ry: r * 0.58, fill: '#d4deb0', stroke: teal });
      box(s, 241, 73, 156, 5, '#c5dfe1', blue);
      box(s, 241, 72 - 10 * y, 156, 10 * y, '#cfdbab');
      text(s, 317, 103, 'Monolayer thickness (zoomed)');
    }
  ),
  model(
    M,
    'brownian',
    'Displacement Fluctuations in Brownian Motion',
    'D = kT/(6πηr), xᵣₘₛ = √(2DΔt)',
    'r is suspended particle radius, η is fluid viscosity, D is diffusion coefficient, and Δt is observation time.',
    'Nearly spherical microparticles in water at T = 293 K, η = 1.00 mPa·s, Δt = 1 s (1D statistical estimate).',
    '',
    'Particle radius (μm)',
    [0.2, 3, 0.05, 1],
    '1D RMS displacement (μm)',
    (r) => 1e6 * Math.sqrt((2 * kB * 293) / (6 * Math.PI * 0.001 * r * 1e-6)),
    'The microscope tracks suspended particles buffeted by fluctuating molecular impacts in random directions; the interval marks the statistical spread across many particles.',
    'In the same liquid over the same time, smaller particles show larger displacement fluctuations.',
    [
      'Select the same liquid and fix observation time at 1 s.',
      'Vary spherical particle radius and read the fluctuation span.',
      'Compare RMS displacements for two particle radii.',
    ],
    (s, x, y) => {
      dot(s, 211, 56, 4 + 4 * x, teal);
      const d = 74 * y;
      ln(s, 211 - d, 84, 211 + d, 84, rust);
      for (const a of [211 - d, 211 + d]) ln(s, a, 78, a, 91, rust);
      text(s, 211, 112, '±1 RMS displacement about center');
    }
  ),
  model(
    M,
    'diffusion',
    'Diffusion & Concentration Profile',
    'σ² = σ₀² + 2Dt',
    'σ is the standard deviation of the particle concentration profile; D is the diffusion coefficient.',
    '1D free diffusion from a Gaussian-like initial distribution with σ₀ = 2 mm and D = 0.50 mm²/s; no bulk flow.',
    '',
    'Diffusion time (s)',
    [0, 100, 1, 16],
    'Profile std. dev. σ (mm)',
    (t) => Math.sqrt(4 + t),
    'Random molecular motion lowers local concentration peaks and broadens the spread. Total particle count is fixed; dots mark equal-quantile positions.',
    'The mean position stays centered while the high-concentration region broadens over time.',
    [
      'Observe a cluster of tracer molecules at the center of a horizontal tube.',
      'Advance diffusion time and watch the particle distribution widen.',
      'Compare σ² between a fixed reference time and the current time.',
    ],
    (s, x, y) => {
      box(s, 41, 32, 392, 61, '#eaf1eb');
      const qs = [
        -2.0, -1.55, -1.28, -1.08, -0.93, -0.8, -0.68, -0.57, -0.47, -0.37, -0.27, -0.17, -0.08, 0, 0.08,
        0.17, 0.27, 0.37, 0.47, 0.57, 0.68, 0.8, 0.93, 1.08, 1.28, 1.55, 2,
      ];
      qs.forEach((z, i) => dot(s, 237 + z * y * 8.2, 44 + (i % 4) * 11, 3, blue));
      text(s, 237, 112, 'Quantile positions of sample particles');
    }
  ),
  model(
    M,
    'molecular-forces',
    'Intermolecular Force & Potential Energy',
    'U/ε = r⁻¹² − 2r⁻⁶, F = −dU/dR',
    'r = R/R₀ is normalized separation and ε is potential well depth; outward force is taken as positive.',
    'Schematic potential well between neutral particles. Real intermolecular potentials vary with species, orientation, and environment.',
    '',
    'Separation R/R₀',
    [0.88, 2, 0.01, 1],
    'Potential energy U/ε',
    (r) => r ** -12 - 2 * r ** -6,
    'Net force vanishes at the well minimum R₀; closer spacing is dominated by repulsion, larger spacing by attraction. Potential energy is zero at infinity.',
    'Compare arrow directions on both sides of R₀ and verify that potential energy reaches its minimum at R₀.',
    ['Fix the left molecule and mark equilibrium separation R₀.', 'Slide the right molecule and observe net radial force direction.', 'Compare potential energy across R₀ to locate the well bottom.'],
    (s, x, y) => {
      const a = 101 + 125 * x,
        f = 12 * (x ** -13 - x ** -7),
        d = Math.sign(f) * Math.min(70, 18 * Math.log1p(Math.abs(f)));
      dot(s, 101, 61, 9);
      dot(s, a, 61, 9, violet);
      ln(s, 226, 22, 226, 91, pale, true);
      ar(s, a, 42, a + d, 42, rust);
      text(s, 226, 110, 'R₀');
    }
  ),
  model(
    M,
    'thermal-equilibrium',
    'Thermal Equilibrium & Internal Energy Transfer',
    'Cₕ(Tₕ − Tₑ) = C𝒸(Tₑ − T𝒸)',
    'C is heat capacity and Tₑ is final common temperature; heat is energy transferred during thermal contact.',
    'Hot (80 °C) and cold (20 °C) blocks in an insulated vessel with no phase change and constant heat capacities.',
    '',
    'Heat capacity ratio Cₕ/C𝒸',
    [0.2, 4, 0.05, 1],
    'Equilibrium temp. (°C)',
    (r) => (80 * r + 20) / (1 + r),
    'Across a conducting wall with no external work, internal energy lost by the hot block equals that gained by the cold block until temperatures equalize.',
    'Equilibrium temperature lies between 20 °C and 80 °C, closer to the block with larger heat capacity.',
    [
      'Bring two blocks at 80 °C and 20 °C into thermal contact.',
      'Vary the heat capacity ratio and read the final common temperature.',
      'Compare equilibrium temperature at ratio 1 versus away from 1.',
    ],
    (s, x, y) => {
      markTemperature(s, 102, 88, 80, 0, 100, 'Hot initial');
      markTemperature(s, 210, 88, 20, 0, 100, 'Cold initial');
      markTemperature(s, 332, 88, y, 0, 100, 'Equilibrium');
    }
  ),
  model(
    M,
    'kelvin',
    'Kelvin Scale & Mean Translational KE',
    'T/K = t/°C + 273.15, ⟨Eₖ⟩ = 3kT/2',
    'T is thermodynamic (Kelvin) temperature, t is Celsius temperature, and k is Boltzmann\'s constant.',
    'Classical ideal gas model for mean translational kinetic energy per molecule, excluding rotation, vibration, and potential energy.',
    'isochoric',
    'Celsius temperature (°C)',
    [-100, 200, 1, 27],
    'Mean translational KE (10⁻²¹ J)',
    (t) => 1.5 * kB * (t + 273.15) * 1e21,
    'A temperature interval of 1 °C equals 1 K. Mean translational kinetic energy is directly proportional to absolute temperature.',
    'Thermal motion persists at 0 °C; doubling kinetic energy depends on the Kelvin temperature ratio.',
    [
      'Convert Celsius temperature to Kelvin.',
      'Vary temperature and inspect velocity arrows and mean kinetic energy.',
      'Compare the kinetic energy ratio against the Kelvin temperature ratio.',
    ],
    (s, x, y) => {
      const t = x + 273.15;
      for (const [px, py, a] of [
        [104, 42, 0.3],
        [149, 76, 2.25],
        [210, 49, -0.68],
        [273, 77, 2.9],
      ]) {
        dot(s, px, py, 4, blue);
        ar(
          s,
          px,
          py,
          px + 26 * Math.sqrt(t / 273) * Math.cos(a),
          py + 26 * Math.sqrt(t / 273) * Math.sin(a),
          blue
        );
      }
      text(s, 376, 61, fmt(t) + ' K');
    }
  ),
  model(
    G,
    'isothermal',
    'Isothermal Process of a Gas',
    'p₁V₁ = p₂V₂',
    'p is absolute gas pressure and V is gas volume.',
    'Fixed sample of dilute ideal gas exchanging heat fully with a constant-temperature bath; reference p₁ = 100 kPa, V₁ = 100 mL.',
    'boyle',
    'Gas volume (mL)',
    [50, 180, 1, 100],
    'Absolute pressure (kPa)',
    (v) => 10000 / v,
    'Move the piston slowly and let readings settle. Temperature and mean translational KE stay constant, while smaller volume increases number density.',
    'Halving volume doubles pressure; the product pV matches across both states.',
    [
      'Seal a fixed gas sample and stabilize its temperature.',
      'Move the piston slowly to vary volume and read absolute pressure.',
      'Fix a reference reading and compare pV across two states.',
    ],
    (s, x, y) => gas(s, x * 1.38, y / 100, 1)
  ),
  model(
    G,
    'isobaric',
    'Isobaric Process of a Gas',
    'V₁/T₁ = V₂/T₂',
    'T is absolute temperature; a frictionless movable piston maintains constant external pressure.',
    'Fixed gas amount, pressure, and cylinder cross-section; reference V₁ = 100 mL, T₁ = 300 K.',
    '',
    'Absolute temperature (K)',
    [180, 510, 5, 300],
    'Equilibrium volume (mL)',
    (t) => (100 * t) / 300,
    'Heating pushes the piston outward, raising volume and lowering number density. Faster thermal motion and lower density balance to hold pressure constant.',
    'At fixed external pressure, the volume ratio equals the Kelvin temperature ratio.',
    [
      'Keep the piston free to slide under fixed external pressure.',
      'Change temperature slowly and observe the piston\'s equilibrium position.',
      'Compare V/T for two states and check the wall pressure arrow.',
    ],
    (s, x, y) => gas(s, 1.45 * y, 1, x / 300)
  ),
  model(
    G,
    'isochoric',
    'Isochoric Process of a Gas',
    'p₁/T₁ = p₂/T₂',
    'p is absolute pressure and T is absolute (Kelvin) temperature.',
    'Fixed gas amount in a sealed rigid container; reference p = 100 kPa at 300 K.',
    'isochoric',
    'Absolute temperature (K)',
    [180, 510, 5, 300],
    'Absolute pressure (kPa)',
    (t) => (100 * t) / 300,
    'Heating increases mean translational KE and typical molecular speeds, raising normal impulse delivered per unit area per unit time.',
    'Under constant volume, p/T remains constant while the piston stays locked.',
    [
      'Lock the piston so the gas sample maintains fixed volume.',
      'Vary temperature and compare particle velocity arrows with wall pressure.',
      'Fix a reference reading and check the pressure ratio against the temperature ratio.',
    ],
    (s, x, y) => gas(s, 179, y / 100, x / 300)
  ),
  model(
    G,
    'ideal-gas',
    'Ideal Gas Law',
    'pV = nRT',
    'n is amount of substance (mol), R = 8.314 J/(mol·K), with consistent units for p, V, and T.',
    'Rigid container with V = 10.0 L and T = 300 K while varying the moles of ideal gas admitted.',
    '',
    'Amount of gas (mol)',
    [0.1, 1, 0.02, 0.4],
    'Equilibrium pressure (kPa)',
    (n) => (n * 8.314462618 * 300) / 10,
    'pV = nRT unifies gas amount, temperature, pressure, and volume. Sample markers indicate relative particle count.',
    'At fixed temperature and volume, doubling the moles of gas doubles equilibrium pressure.',
    [
      'Set a 10.0 L rigid vessel at 300 K.',
      'Vary the amount of admitted gas and read equilibrium pressure.',
      'Normalize two pressure readings by their molar amounts to compare.',
    ],
    (s, x, y) => gas(s, 198, y / 100, 1, Math.round(30 * x))
  ),
  model(
    G,
    'kinetic-pressure',
    'Microscopic Origin of Gas Pressure',
    'p = nm⟨v²⟩/3 = 2n⟨Eₖ⟩/3',
    'n is molecular number density, m is molecular mass, and vᵣₘₛ = √⟨v²⟩. Use the Molecular Observer to inspect thermal motion, speed distributions, and wall impulse.',
    'Isotropic ideal gas with n = 2.50×10²⁵ m⁻³, m = 4.65×10⁻²⁶ kg, and elastic wall collisions.',
    '',
    'RMS speed (m/s)',
    [150, 700, 5, 450],
    'Gas pressure (kPa)',
    (v) => (2.5e25 * 4.65e-26 * v * v) / 3000,
    'Colliding particles transfer normal impulse to the wall; higher speed also shortens the time between impacts, so pressure scales with vᵣₘₛ².',
    'At fixed number density, doubling RMS speed quadruples gas pressure.',
    [
      'Identify the fixed wall and the particle\'s incident and reflected paths.',
      'Adjust RMS speed and watch the representative particle\'s normal velocity change.',
      'Compare the pressure ratio with the squared ratio of RMS speeds.',
    ],
    (s, x, y) => {
      ln(s, 258, 17, 258, 105);
      const d = 27 + (80 * x) / 700;
      ar(s, 258 - d, 60 - d * 0.34, 258, 60, blue);
      ar(s, 258, 60, 258 - d, 60 + d * 0.34, rust);
      text(s, 362, 50, 'Elastic collision');
      text(s, 362, 79, 'Wall impulse');
    }
  ),
  model(
    G,
    'phase-change',
    'Crystal Melting & Latent Heat of Fusion',
    'Q = LΔm; T = Tₘ for 0 < Δm < m',
    'L is latent heat of fusion, Δm is melted mass, and Tₘ is melting point at fixed pressure. Compare states, vaporization heat, and particle order in the Molecular Observer.',
    '100 g of ice starting at 0 °C under atmospheric pressure with negligible heat loss during coexistence; L = 334 J/g.',
    '',
    'Cumulative heat absorbed (kJ)',
    [0, 33.4, 0.1, 16.7],
    'Melted mass (g)',
    (q) => (q * 1000) / 334,
    'A crystal has a definite melting point at fixed pressure; absorbed heat during coexistence changes phase and internal energy. Amorphous solids soften over a range of temperatures.',
    'During ice–water coexistence, temperature remains 0 °C while absorbed heat raises the liquid fraction.',
    [
      'Begin heating 100 g of ice at 0 °C.',
      'Increase supplied heat and observe solid and liquid proportions.',
      'Compare melted mass with absorbed heat and check temperature.',
    ],
    (s, x, y) => {
      const f = y / 100;
      box(s, 64, 34, 211, 56, '#e6edef', ink);
      if (f) box(s, 65, 82 - 46 * f, 208, 46 * f, '#afd0d9', blue);
      if (f < 1) box(s, 75, 36, 188 * (1 - f), 12, '#dae5e8', pale);
      text(s, 357, 65, '0 °C');
      text(s, 171, 112, 'Liquid mass fraction: ' + fmt(y) + '%');
    }
  ),
  model(
    G,
    'liquid-crystal',
    'Liquid Crystal Orientation & Optical Anisotropy',
    'I/I₀ = sin²(2θ) · sin²(δ/2)',
    'θ is the angle between the optic axis and polarizer axis; δ is phase retardation between fast and slow axes.',
    'Ideal uniform liquid-crystal layer between crossed polarizers with δ = π at the chosen wavelength, neglecting absorption and scattering.',
    '',
    'Optic axis angle (°)',
    [0, 90, 1, 25],
    'Relative transmitted intensity',
    (a) => (a === 0 || a === 90 ? 0 : Math.sin(2 * rad(a)) ** 2),
    'Liquid crystals flow like liquids while preserving orientational order. Orthogonal polarization components see different refractive indices, producing a phase shift whose output depends on axis orientation.',
    'Brightness peaks at 45° and extinguishes at 0° and 90°.',
    [
      'Set polarizer and analyzer transmission axes perpendicular.',
      'Rotate liquid-crystal alignment and observe the output spot.',
      'Compare transmitted intensities at 0°, 45°, and 90°.',
    ],
    (s, x, y) => {
      box(s, 59, 28, 173, 61, '#ecf0df');
      const a = rad(x);
      for (let i = 0; i < 10; i++) {
        const px = 77 + (i % 5) * 31,
          py = 43 + Math.floor(i / 5) * 32;
        ln(
          s,
          px - 10 * Math.cos(a),
          py + 10 * Math.sin(a),
          px + 10 * Math.cos(a),
          py - 10 * Math.sin(a),
          teal
        );
      }
      box(s, 305, 29, 84, 59, '#23352f');
      dot(
        s,
        347,
        58,
        18,
        'rgb(' + [50 + Math.round(185 * y), 58 + Math.round(165 * y), 48 + Math.round(63 * y)].join(',') + ')'
      );
      text(s, 349, 108, 'Output spot');
    }
  ),
  model(
    G,
    'humidity',
    'Saturated Vapor & Relative Humidity',
    'φ = [p / pₛ(T)] × 100%',
    'p is water vapor partial pressure; pₛ(T) is saturation vapor pressure at the same temperature.',
    'Constant temperature 20 °C, saturation vapor pressure ≈ 2.339 kPa, non-supersaturated equilibrium.',
    '',
    'Vapor partial pressure (kPa)',
    [0.1, 2.339, 0.001, 1.17],
    'Relative humidity (%)',
    (p) => (100 * p) / 2.339,
    'The higher vapor pressure is relative to saturation at that temperature, the closer the air is to saturation. At saturation, evaporation and condensation reach dynamic equilibrium.',
    'At 20 °C, as partial pressure nears 2.339 kPa, relative humidity approaches 100%.',
    [
      'Hold temperature at 20 °C and note its saturation vapor pressure.',
      'Add water vapor to the gas phase and watch the representative molecule count.',
      'Compare partial pressure against saturation pressure to locate saturation.',
    ],
    (s, x, y) => {
      box(s, 66, 24, 204, 77, '#edf4ef');
      const n = Math.round((y / 100) * 40);
      for (let i = 0; i < n; i++) dot(s, 79 + ((i * 73) % 177), 35 + ((i * 31) % 54), 2.8, blue);
      quantity(s, 302, 55, 111, y / 100);
      text(s, 357, 91, 'Saturation %');
    }
  ),
  model(
    G,
    'capillary',
    'Surface Tension, Wetting & Capillarity',
    'Δh = 2γ cos θ/(ρgr)',
    'γ is surface tension, θ is contact angle measured through the liquid, and r is inner tube radius.',
    'Circular capillary in still water in a wide bath: γ = 0.072 N/m, ρ = 1000 kg/m³, r = 0.50 mm, g = 9.8 m/s².',
    '',
    'Contact angle (°)',
    [5, 175, 1, 40],
    'Capillary rise Δh (mm)',
    (a) => (a === 90 ? 0 : ((2 * 0.072 * Math.cos(rad(a))) / (1000 * 9.8 * 0.0005)) * 1000),
    'The vertical surface-tension component along the contact line scales as cos θ and balances the liquid column weight relative to the bath surface.',
    'Crossing 90° turns capillary rise into capillary depression.',
    [
      'Place a vertical capillary in a wide bath with bath level at zero.',
      'Vary wall contact angle and observe meniscus curvature and column height.',
      'Compare the sign of height on both sides of 90°.',
    ],
    (s, x, y) => {
      const a = 203,
        b = 239,
        Y = 62 - y * 1.22;
      ln(s, 52, 62, 189, 62, blue);
      ln(s, 250, 62, 350, 62, blue);
      ln(s, a, 13, a, 109);
      ln(s, b, 13, b, 109);
      curve(s, (u) => [a + (b - a) * u, Y - 4 * Math.cos(rad(x)) * (2 * u - 1) ** 2], blue);
      ln(s, b + 12, 62, b + 12, Y, rust);
      text(s, 382, 66, 'Bath zero');
    }
  ),
  model(
    T,
    'first-law',
    'First Law of Thermodynamics',
    'ΔU = Q + W',
    'Q is heat absorbed by the gas, W is work done on the gas, and ΔU is internal energy change.',
    'Closed system neglecting macroscopic kinetic and potential energy changes; gas always absorbs 60 J while compressed or expanding.',
    '',
    'Work done on gas W (J)',
    [-100, 100, 2, -20],
    'Internal energy ΔU (J)',
    (w) => 60 + w,
    'Both heat transfer and work alter internal energy. Under the convention where work done on the system is positive, expansion work done by the gas is negative.',
    'At W = −60 J internal energy stays unchanged; larger expansion output lowers internal energy.',
    ['Supply 60 J of heat to the enclosed gas.', 'Vary the direction and magnitude of work to track energy flow.', 'Compare heat and work across the point where ΔU = 0.'],
    (s, x, y) => {
      box(s, 190, 41, 88, 46, '#e2eade');
      text(s, 234, 68, 'Gas');
      heatArrow(s, 80, 62, 100, 'Heat +60 J', blue);
      const l = Math.abs(x) * 0.76;
      if (x >= 0) ar(s, 283 + l, 63, 283, 63, rust);
      else ar(s, 283, 63, 283 + l, 63, rust);
      text(s, 343, 102, x >= 0 ? 'Work on gas' : 'Work by gas', rust);
    }
  ),
  model(
    T,
    'second-law',
    'Direction of Heat Flow & Second Law',
    'ΔSₜₒₜ = Q(1/T𝒸 − 1/Tₕ)',
    'Q is positive heat flowing from hot to cold reservoir, T is absolute temperature, and S is entropy.',
    'Two large reservoirs at constant temperatures exchanging a small packet of heat: Q = 100 J, T𝒸 = 300 K.',
    '',
    'Hot reservoir temp. (K)',
    [300, 600, 5, 400],
    'Total entropy ΔS (J/K)',
    (t) => 100 * (1 / 300 - 1 / t),
    'Under thermal contact, heat flows spontaneously from hot to cold. This model computes the entropy budget for a given transfer; equal temperatures allow no net spontaneous flow.',
    'For fixed heat transfer, a finite temperature difference yields positive total entropy change, tending to zero as ΔT → 0.',
    [
      'Fix the cold reservoir at 300 K and specify a 100 J heat transfer.',
      'Vary hot reservoir temperature and observe the allowed spontaneous direction.',
      'Compare entropy budgets for finite temperature difference versus the isothermal limit.',
    ],
    (s, x, y) => {
      markTemperature(s, 102, 86, x, 280, 610, 'Hot');
      markTemperature(s, 328, 86, 300, 280, 610, 'Cold');
      if (x > 300) heatArrow(s, 155, 55, 123, '100 J', rust);
      else text(s, 216, 58, 'No net heat flow');
    }
  ),
  model(
    T,
    'heat-engine',
    'Heat Engine Efficiency & Reversible Limit',
    'η = W/Qₕ, ηₘₐₓ = 1 − T𝒸/Tₕ',
    'Tₕ and T𝒸 are hot and cold reservoir Kelvin temperatures, W is net work per cycle, and ηₘₐₓ is the reversible (Carnot) limit.',
    'Reversible heat engine between two constant reservoirs with Tₕ = 600 K, absorbing Qₕ = 100 J per cycle.',
    '',
    'Cold reservoir temp. (K)',
    [180, 600, 5, 300],
    'Reversible limit ηₘₐₓ (%)',
    (tc) => 100 * (1 - tc / 600),
    'After each complete cycle the working substance restores its internal energy, so net work equals heat absorbed minus heat rejected. Reversible efficiency bounds every real engine between the same reservoirs.',
    'Lowering cold reservoir temperature raises the ceiling; equal-temperature reservoirs produce zero net cyclic work.',
    [
      'Set the hot reservoir to 600 K with 100 J absorbed per cycle.',
      'Adjust cold reservoir temperature and read net work and rejected heat.',
      'Compare reversible efficiency limits at two cold-reservoir temperatures.',
    ],
    (s, x, y) => {
      text(s, 91, 42, 'Heat in 100 J');
      quantity(s, 42, 55, 98, 1, blue);
      text(s, 236, 42, 'Work ' + fmt(y) + ' J');
      quantity(s, 187, 55, 98, y / 100, teal);
      text(s, 378, 42, 'Heat out ' + fmt(100 - y) + ' J');
      quantity(s, 329, 55, 98, (100 - y) / 100, rust);
      text(s, 234, 103, 'Full cycle: Qₕ = W + Q𝒸');
    }
  ),
  model(
    Q,
    'blackbody',
    'Blackbody Radiation & Peak Wavelength',
    'λₘₐₓT = 2.898×10⁻³ m·K',
    'λₘₐₓ is the spectral radiance peak per unit wavelength; T is absolute temperature.',
    'Ideal blackbody in thermal equilibrium. The schematic wave shows only the peak component; actual emission is a continuous spectrum.',
    '',
    'Blackbody temperature (K)',
    [2500, 8000, 100, 5800],
    'Peak wavelength λₘₐₓ (nm)',
    (t) => 2.897771955e6 / t,
    'Raising blackbody temperature shifts the peak to shorter wavelengths. Planck explained the spectrum through quantized energy exchange in integer multiples of hν.',
    'Doubling absolute temperature halves the wavelength-distribution peak wavelength.',
    [
      'Approximate a small cavity opening as an ideal blackbody radiator.',
      'Vary temperature and watch the peak-wavelength wave emerging from the hole.',
      'Multiply λₘₐₓ by T and compare across two readings.',
    ],
    (s, x, y) => {
      box(s, 49, 30, 98, 65, '#506359', ink);
      dot(s, 141, 61, 6, '#172b27');
      curve(s, (u) => [147 + 244 * u, 61 - 15 * Math.sin(2 * Math.PI * (244 / (y * 0.12)) * u)], rust, 100);
      text(s, 279, 109, 'Peak wavelength schematic');
    }
  ),
  model(
    Q,
    'photon',
    'Photon Energy & Photon Momentum',
    'E = hν = hc/λ, p = h/λ',
    'h is Planck\'s constant, ν is frequency, and λ is vacuum wavelength.',
    'Monochromatic light; computes single-photon energy and momentum. Total power also depends on photon rate.',
    'photoelectric',
    'Vacuum wavelength (nm)',
    [250, 950, 5, 550],
    'Photon energy (eV)',
    (l) => hc / l,
    'Varying intensity differs from varying single-photon energy; in vacuum, photon energy is proportional to frequency and inversely proportional to wavelength.',
    'Comparing red and violet light, shorter-wavelength photons carry larger energy and momentum.',
    [
      'Choose monochromatic light in vacuum and view a fixed-length wave train.',
      'Vary wavelength and read single-photon energy and momentum.',
      'Compare the products λE and λp across two wavelengths.',
    ],
    (s, x, y) => {
      curve(s, (u) => [49 + 230 * u, 63 - 24 * Math.sin((2 * Math.PI * 230 * u) / (x * 0.095))], blue, 120);
      text(s, 356, 48, 'Photon momentum');
      text(s, 356, 76, fmt((h / (x * 1e-9)) * 1e27) + ' ×10⁻²⁷ kg·m/s');
    }
  ),
  model(
    Q,
    'photoemission',
    'Photoelectric Effect & Stopping Potential',
    'Kₘₐₓ = hν − W₀, eU𝒸 = Kₘₐₓ',
    'W₀ is metal work function, Kₘₐₓ is maximum photoelectron kinetic energy, and U𝒸 is stopping potential magnitude.',
    'Ideal single-photon model with W₀ = 2.20 eV. For ν < W₀/h no photoelectrons emerge and U𝒸 is undefined; at threshold, Kₘₐₓ approaches zero.',
    'photoelectric',
    'Incident frequency (10¹⁴ Hz)',
    [3, 11, 0.05, 6.5],
    'Stopping potential (V)',
    (nu) => nu < threshold14 ? null : Math.max(0, (h / e) * nu * 1e14 - metalWorkEV),
    'Each electron absorbs one photon. Below threshold frequency no photoelectrons escape in this model; above threshold, excess energy becomes initial kinetic energy.',
    'Above threshold, stopping potential rises linearly with frequency; increasing intensity cannot bypass the threshold condition.',
    [
      'Select one metal cathode with a fixed work function W₀.',
      'Sweep incident frequency upward from below threshold.',
      'Compare non-emitting states with stopping potentials above threshold.',
    ],
    (s, x, y) => {
      box(s, 107, 34, 8, 52, '#acb7ba');
      curve(s, (u) => [22 + 81*u, 61 + 10*Math.sin(2*Math.PI*x*u*.45)], blue);
      if (y !== null) {
        dot(s, 121, 61, 3, teal);
        if (y > 0) ar(s, 125, 61, 125 + 27 * Math.sqrt(y), 61, rust);
      }
      text(s, 100, 105, y === null ? 'No photoelectrons' : 'Max KE: '+fmt(y)+' eV', ink, 'middle', 11);

      const X = nu => 243 + (nu-3)*25, Y = voltage => 88 - 24*voltage;
      ln(s, X(3), Y(0), X(11)+7, Y(0), ink);
      ln(s, X(3), Y(0), X(3), Y(2.6), ink);
      for (const v of [0, 1, 2]) {
        ln(s, X(3)-3, Y(v), X(3), Y(v), ink);
        text(s, X(3)-5, Y(v)+4, String(v), ink, 'end', 10);
      }
      for (const nu of [3, 7, 11]) {
        ln(s, X(nu), Y(0), X(nu), Y(0)+3, ink);
        text(s, X(nu), Y(0)+14, String(nu), ink, 'middle', 10);
      }
      text(s, 245, 17, 'U𝒸 / V', ink, 'start', 11);
      text(s, 448, 117, 'ν / 10¹⁴ Hz', ink, 'end', 11);
      ln(s, X(threshold14), Y(0), X(11), Y(11*h*1e14/e-metalWorkEV), teal);
      text(s, X(threshold14), 115, 'ν₀ 5.32', teal, 'middle', 10);
      if (y === null) {
        ln(s, X(x), Y(0)-5, X(x), Y(0), rust);
        text(s, X(x), Y(0)-8, 'In', rust, 'middle', 10);
      } else dot(s, X(x), Y(y), 3.5, rust);
    },
    'No emission'
  ),
  model(
    Q,
    'matter-wave',
    'Matter Waves & Electron Diffraction',
    'λ = h/p, p ≈ √(2mₑeU)',
    'λ is de Broglie wavelength, p is electron momentum, and U is accelerating voltage from near rest.',
    'Neglects initial kinetic energy and relativistic corrections; eU is far below electron rest energy in this range.',
    'diffraction',
    'Accelerating voltage (V)',
    [20, 500, 5, 100],
    'de Broglie wavelength (nm)',
    (u) => (h * 1e9) / Math.sqrt(2 * 9.1093837e-31 * e * u),
    'Greater electron momentum produces a shorter matter wavelength. When crystal lattice spacing matches λ, diffraction demonstrates electron wave behavior.',
    'Quadrupling accelerating voltage halves the de Broglie wavelength.',
    [
      'Accelerate electrons from near rest across a potential difference.',
      'Adjust voltage and inspect the emerging matter wave on the right.',
      'Keep particle species fixed and compare results at 4× voltage.',
    ],
    (s, x, y) => {
      box(s, 69, 31, 8, 61, '#d5c5b7');
      box(s, 132, 31, 8, 61, '#b9c9bf');
      dot(s, 102, 60, 4, blue);
      ar(s, 106, 60, 126, 60, blue);
      curve(s, (u) => [147 + 241 * u, 58 + 16 * Math.sin((2 * Math.PI * 241 * u) / (y * 370))], violet, 130);
      text(s, 237, 109, 'Matter wave schematic (scaled up)');
    }
  ),
  model(
    Q,
    'rutherford',
    'Alpha Scattering & Nuclear Atom Model',
    'tan(θ/2) = b₉₀/b',
    'b is impact parameter, b₉₀ is the impact parameter for 90° scattering at the same energy, and θ is deflection angle.',
    'Single Coulomb-repulsion scattering off a very heavy nucleus at fixed incident energy; diagram marks asymptotic incoming and outgoing directions.',
    '',
    'Impact parameter b/b₉₀',
    [0.25, 5, 0.05, 1],
    'Scattering angle (°)',
    (b) => (2 * Math.atan(1 / b) * 180) / Math.PI,
    'Atomic positive charge and nearly all mass concentrate in a tiny nucleus. Most distant passes deflect weakly, whereas rare close passes undergo large-angle scattering.',
    'At b = b₉₀ deflection is 90°; smaller impact parameters produce large-angle backscattering.',
    [
      'Locate the target nucleus and the distant incident line.',
      'Vary the impact parameter relative to the nucleus and observe exit direction.',
      'Compare deflection angles for small versus large impact parameters.',
    ],
    (s, x, y) => {
      const a = rad(y),
        yIn = 91 - 9 * x;
      dot(s, 195, 91, 7, rust);
      ar(s, 49, yIn, 146, yIn, blue);
      text(s, 103, 112, 'Incident');
      dot(s, 313, 81, 3, ink);
      ln(s, 313, 81, 393, 81, pale, true);
      ar(s, 313, 81, 313 + 62 * Math.cos(a), 81 - 62 * Math.sin(a), rust);
      text(s, 355, 111, 'Scattered');
    }
  ),
  model(
    Q,
    'hydrogen-line',
    'Hydrogen Energy Levels & Line Spectrum',
    'Eₙ = −13.6/n² eV, hν = Eᵢ − E𝒻',
    'n is principal quantum number; Eᵢ and E𝒻 are initial and final level energies. Each transition emits one photon of matching energy.',
    'Isolated hydrogen atom, Balmer series transitions from n = 3...8 down to n = 2, ignoring fine structure.',
    '',
    'Upper level n',
    [3, 8, 1, 3],
    'Emitted wavelength (nm)',
    (n) => hc / (13.6 * (1 / 4 - 1 / Math.round(n) ** 2)),
    'With final state fixed, higher initial levels yield larger energy drops; upper levels pack closer together, so lines converge toward a short-wavelength limit.',
    'Transition n = 3 → 2 emits ~656 nm red light; higher n shifts lines to shorter wavelengths.',
    [
      'Fix the final state at n = 2 and select an upper initial state.',
      'Step n upward and read each discrete spectral line position.',
      'Compare wavelength spacing between adjacent spectral lines.',
    ],
    (s, x, y) => {
      levels(s, x, 2);
      const a = 342 + (y - 360) * 0.24;
      ln(s, 338, 96, 429, 96, pale);
      ln(s, a, 87, a, 102, rust);
    }
  ),
  model(
    Q,
    'ionization',
    'Hydrogen Ionization Threshold',
    'Eᵢ = 13.6/n² eV, λ₀ = hc/Eᵢ',
    'Ionization limit is set to zero energy; Eᵢ is minimum ionization energy and λ₀ is the longest single-photon wavelength that ionizes state n.',
    'Isolated hydrogen atom neglecting nuclear recoil and external fields; compares thresholds from bound states to the continuum.',
    '',
    'Initial state n',
    [1, 6, 1, 2],
    'Ionization energy (eV)',
    (n) => 13.6 / Math.round(n) ** 2,
    'Ionization raises the electron to or above zero energy. Higher bound states sit closer to zero, requiring less threshold photon energy.',
    'Ionizing from n = 2 takes 3.40 eV, with a threshold wavelength near 365 nm.',
    [
      'Set the ionization limit at zero energy and choose a bound initial state.',
      'Vary principal quantum number and observe the vertical gap to ionization.',
      'Compare minimum ionization energy and maximum wavelength for two states.',
    ],
    (s, x, y) => {
      levels(s, x, null, true);
      text(s, 348, 108, 'λ₀ = ' + fmt(hc / y) + ' nm', blue);
    }
  ),
  model(
    N,
    'isotopes',
    'Nuclides, Isotopes & Nucleon Composition',
    'A = Z + N',
    'A is mass number, Z is proton number, and N is neutron number. Nuclides with the same Z and different N are isotopes.',
    'Three carbon nuclides with fixed atomic number Z = 6; neutral atoms all carry 6 orbital electrons.',
    '',
    'Carbon mass number A',
    [12, 14, 1, 12],
    'Neutron number N',
    (a) => Math.round(a) - 6,
    'Proton number determines chemical identity. Isotopes differ in mass number and may differ in stability; carbon-12 and carbon-13 are stable.',
    'From carbon-12 to carbon-14, protons remain 6 while neutrons increase from 6 to 8.',
    ['Select carbon with nuclear charge fixed at Z = 6.', 'Step through mass numbers 12, 13, and 14.', 'Count proton and neutron dots to verify A = Z + N.'],
    (s, x, y) => {
      atom(s, 150, 60, 6, y, 'Carbon-' + x);
      dot(s, 282, 47, 4, rust);
      text(s, 342, 52, 'Protons: 6');
      dot(s, 282, 75, 4, blue);
      text(s, 342, 80, 'Neutrons: ' + y);
    }
  ),
  model(
    N,
    'decay-types',
    'Nuclear Bookkeeping in α, β & γ Decay',
    'A and Z conserved; β⁻: n → p + e⁻ + ν̄ₑ',
    'An α particle has 2 protons and 2 neutrons; a β⁻ particle is an electron; a γ photon carries no electric charge.',
    'Three independent transitions: 1 = α, 2 = β⁻, 3 = γ (gamma de-excitation branch of an excited nucleus).',
    'decay',
    'Decay mode (1 α, 2 β⁻, 3 γ)',
    [1, 3, 1, 1],
    'Daughter Z − Parent Z',
    (i) => [-2, 1, 0][Math.round(i) - 1],
    'α decay lowers A by 4 and Z by 2. β⁻ decay keeps A unchanged and raises Z by 1. γ emission de-excites the nucleus without changing nucleon counts.',
    'Include both daughter nucleus and emitted particles when checking conservation of mass number and charge.',
    [
      'Step through the three decay modes and note each parent nucleus.',
      'Follow the arrow to the daughter nucleus and identify emitted particles.',
      'Compare mass-number and charge-number changes across all three modes.',
    ],
    (s, x, y) => {
      const i = Math.round(x),
        names = [
          ['²¹⁰Po', '²⁰⁶Pb'],
          ['¹⁴C', '¹⁴N'],
          ['⁹⁹ᵐTc', '⁹⁹Tc'],
        ][i - 1];
      box(s, 41, 41, 80, 35);
      text(s, 81, 64, names[0]);
      ar(s, 121, 59, 166, 59);
      box(s, 167, 41, 80, 35);
      text(s, 207, 64, names[1]);
      if (i === 1) {
        atom(s, 334, 56, 2, 2, 'Helium α');
      } else if (i === 2) {
        dot(s, 294, 50, 4, blue);
        ar(s, 298, 50, 352, 38, blue);
        ar(s, 290, 65, 353, 85, violet);
        text(s, 352, 111, 'e⁻ and antineutrino');
      } else {
        curve(s, (u) => [267 + 120 * u, 58 + 10 * Math.sin(20 * u)], rust);
        text(s, 335, 108, 'γ photon');
      }
    }
  ),
  model(
    N,
    'half-life',
    'Random Decay & Half-Life',
    '⟨N⟩ = N₀·2⁻ᵗᐟᵀ',
    'T is half-life and N₀ is initial undecayed nuclei; any individual nucleus decays at a random moment.',
    'Ideal single-nuclide sample with no replenishment, N₀ = 10 000. Displays statistical expectation with representative dots for remaining fraction.',
    'decay',
    'Elapsed half-lives t/T',
    [0, 6, 0.05, 2],
    'Expected undecayed nuclei',
    (v) => 10000 * 2 ** -v,
    'Half-life governs the statistical behavior of a large ensemble of identical unstable nuclei, not any single nucleus\'s lifetime. Each half-life halves the expected remaining count.',
    'Expected count is 2500 after 2 half-lives and 1250 after 3 half-lives.',
    [
      'Start with an unreplenished closed sample of 10 000 nuclei.',
      'Advance time in half-life units and observe the undecayed fraction.',
      'Compare the current reading with the reading one half-life later.',
    ],
    (s, x, y) => {
      for (let i = 0; i < 100; i++)
        dot(s, 70 + 11 * (i % 20), 38 + 12 * Math.floor(i / 20), 3.4, i < Math.round(y / 100) ? teal : pale);
      quantity(s, 321, 58, 81, y / 10000);
      text(s, 362, 94, 'Undecayed fraction');
    }
  ),
  model(
    N,
    'mass-defect',
    'Mass Defect & Nuclear Binding Energy',
    'Δm = Zmₚ + Nmₙ − m, Eᵦ = Δmc²',
    'm is bound nuclear rest mass; use bare nuclear masses consistently (or handle atomic electron masses consistently).',
    'Uses 1 u·c² ≈ 931.494 MeV to compute binding energy from a given mass defect; nuclear rest mass includes its internal energy.',
    '',
    'Mass defect Δm (u)',
    [0, 0.06, 0.0002, 0.0304],
    'Total binding energy (MeV)',
    (d) => 931.49410242 * d,
    'Breaking a nucleus completely into free nucleons requires at least Eᵦ; assembling the same nucleus from free nucleons releases that energy.',
    'Larger mass defect in u produces proportionally larger binding energy by the same conversion factor.',
    [
      'Find free-nucleon mass minus bound nuclear mass under one consistent convention.',
      'Vary mass defect and compare the mass–energy separation.',
      'Fix one energy reading and check the result when Δm doubles.',
    ],
    (s, x, y) => {
      const a = 29 + (65 * x) / 0.06;
      ln(s, 89, 28, 286, 28, blue);
      ln(s, 89, a, 286, a, teal);
      ar(s, 191, a, 191, 28, rust);
      text(s, 357, 32, 'Free nucleons');
      text(s, 357, a + 16, 'Bound nucleus');
    }
  ),
  model(
    N,
    'binding-curve',
    'Binding Energy per Nucleon, Fusion & Fission',
    'BE/A = Eᵦ/A',
    'Energy release in a conserved nuclear reaction depends on total rest-mass difference; each point shows a nuclide\'s approximate binding energy per nucleon.',
    'Approximate ground-state data for eight nuclides in order: H-2, He-4, C-12, O-16, Fe-56, Ni-62, Sn-120, Pb-208.',
    '',
    'Sample nuclide index',
    [1, 8, 1, 5],
    'Binding energy / nucleon (MeV)',
    (i) => [1.112, 7.074, 7.68, 7.976, 8.79, 8.795, 8.504, 7.867][Math.round(i) - 1],
    'Medium-mass nuclei have the highest binding energy per nucleon. Fusing light nuclei or splitting very heavy nuclei into more tightly bound products can release energy, subject to conservation laws and mass differences.',
    'Compare light, iron–nickel peak, and heavy nuclides. Total binding energy still multiplies by A and cannot be replaced by Eᵦ/A alone.',
    [
      'Pick a plotted nuclide along the mass-number axis.',
      'Move from light nuclei to the iron–nickel peak and onward to heavy nuclei.',
      'Track binding energy per nucleon and distinguish it from total binding energy.',
    ],
    (s, x, y) => {
      const A = [2, 4, 12, 16, 56, 62, 120, 208],
        E = [1.112, 7.074, 7.68, 7.976, 8.79, 8.795, 8.504, 7.867],
        names = ['H-2', 'He-4', 'C-12', 'O-16', 'Fe-56', 'Ni-62', 'Sn-120', 'Pb-208'];
      const P = (i) => [57 + 1.25 * A[i], 96 - 7.8 * E[i]];
      ln(s, 55, 99, 340, 99, pale);
      ln(s, 55, 19, 55, 99, pale);
      path(
        s,
        A.map((_, i) => P(i)),
        pale
      );
      A.forEach((_, i) => dot(s, ...P(i), i === x - 1 ? 6 : 3, i === x - 1 ? rust : blue));
      text(s, 410, 61, names[x - 1]);
      text(s, 238, 116, 'Mass number A');
    }
  ),
  model(
    N,
    'quarks',
    'Particle Composition & Charge Conservation',
    'Q = (2nᵤ − n𝒹)e/3',
    'Up quarks (u) carry +2e/3 and down quarks (d) carry −e/3. Protons and neutrons are hadrons; electrons and neutrinos are leptons.',
    'Baryons built from three light valence quarks (nᵤ + n𝒹 = 3), tracking net charge only without sea quarks or gluons; color distinguishes u and d flavors.',
    '',
    'Number of u quarks (out of 3)',
    [0, 3, 1, 2],
    'Baryon charge Q/e',
    (u) => Math.round(u) - 1,
    'A proton is uud and a neutron is udd; uuu and ddd form corresponding Δ baryons. Charge conservation alone does not guarantee stability.',
    'Replacing each d quark with a u quark raises total charge by +1e.',
    [
      'Take three valence quarks and note the charges of u and d.',
      'Replace d with u one by one and sum the net charge.',
      'Match udd and uud to identify the neutron and proton.',
    ],
    (s, x, y) => {
      const pos = [
        [128, 41],
        [102, 82],
        [155, 82],
      ];
      for (let i = 0; i < 3; i++) {
        const [a, b] = pos[i],
          up = i < x;
        dot(s, a, b, 17, up ? teal : violet);
        text(s, a, b + 5, up ? 'u' : 'd', '#fff');
      }
      text(s, 342, 59, ['Δ⁻', 'Neutron n', 'Proton p', 'Δ⁺⁺'][x]);
      text(s, 342, 86, 'Q/e = ' + fmt(y));
    }
  ),
];

// Normalized 3D controls. The notes identify what is represented when the apparatus is an analogy.
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const norm = (x, lo, hi) => clamp01((x - lo) / (hi - lo));
const input = (x, s) => norm(x, s.min, s.max);
const samples = (type, note, fn) => ({
  type,
  note,
  pose(x, y, spec) {
    const [a, b] = fn(x, y, spec);
    return { a: clamp01(a), b: clamp01(b) };
  },
});
const XY = (note, minimum, maximum) =>
  samples('plot', note, (x, y, s) => [input(x, s), norm(y, minimum, maximum)]);
const rigs = {
  'number-density': samples(
    'particles',
    'Lattice spacing represents mean molecular center distance, with the tracer marker as a fixed reference.',
    (x, y) => [norm(y, 0.28, 0.39), 0.5]
  ),
  'oil-layer': samples(
    'measure',
    'Main and secondary cursors indicate film area and derived thickness from pure oil volume on separate normalized scales.',
    (x, y, s) => [input(x, s), norm(y, 100 / 180, 2)]
  ),
  brownian: samples('particles', 'The tracer marks +1 RMS displacement from center; the particle rack serves purely as a scale reference.', (x, y) => [
    0.45,
    0.5 + Math.min(0.48, y * 0.3),
  ]),
  diffusion: samples(
    'particles',
    'Lattice density and tracer show spreading of the diffusing cloud, with the tracer at one standard deviation.',
    (x, y) => [norm(y, 2, Math.sqrt(104)), 0.5 + (0.42 * y) / Math.sqrt(104)]
  ),
  'molecular-forces': samples(
    'particles',
    'Flanking particles and tracer show relative molecular separation; see the schematic for equilibrium R₀.',
    (x, y, s) => [input(x, s), input(x, s)]
  ),
  'thermal-equilibrium': XY('Horizontal axis is heat capacity ratio Cₕ/C𝒸; vertical axis is the common equilibrium temperature.', 30, 68),
  kelvin: XY(
    'Two independent scales read Celsius temperature and mean molecular translational kinetic energy.',
    1.5 * kB * 173.15e21,
    1.5 * kB * 473.15e21
  ),
  isothermal: samples('gas', 'Piston position represents volume; dial pointer indicates gas pressure at constant temperature.', (x, y) => [
    norm(x, 50, 180),
    norm(y, 10000 / 180, 200),
  ]),
  isobaric: samples('gas', 'Piston moves with equilibrium volume while the pressure gauge needle stays fixed.', (x, y) => [
    norm(y, 60, 170),
    0.55,
  ]),
  isochoric: samples('gas', 'Piston is locked in place; pressure gauge needle tracks isochoric heating pressure changes.', (x, y) => [
    0.55,
    norm(y, 60, 170),
  ]),
  'ideal-gas': samples('gas', 'Fixed piston represents the 10 L rigid vessel; pressure gauge compares different admitted gas amounts.', (x, y) => [
    0.58,
    norm(y, 24.943, 249.435),
  ]),
  'kinetic-pressure': samples('gas', 'Piston stays fixed while the pressure gauge deflects according to the pressure set by molecular RMS speed.', (x, y) => [
    0.56,
    norm(y, 8.71875, 189.875),
  ]),
  'phase-change': XY('Horizontal axis is cumulative absorbed heat; vertical axis is liquid mass in the 0 °C ice–water mixture.', 0, 100),
  'liquid-crystal': XY('Axes mark liquid-crystal optic axis angle and relative intensity transmitted through the fixed analyzer.', 0, 1),
  humidity: XY('Horizontal axis is water vapor partial pressure at fixed temperature; vertical axis is relative humidity.', 0, 100),
  capillary: samples('measure', 'The two cursors mark the wide-bath zero level and relative meniscus height inside the capillary.', (x, y) => [
    0.5,
    0.5 + (0.46 * y) / (((2 * 0.072) / (1000 * 9.8 * 0.0005)) * 1000),
  ]),
  'first-law': XY('Axes read signed work done on the gas and the resulting change in internal energy.', -40, 160),
  'second-law': XY('Axes compare hot-reservoir temperature with total entropy change across both reservoirs for the heat transfer.', 0, 1 / 6),
  'heat-engine': XY('Axes compare cold-reservoir temperature with the theoretical reversible efficiency limit.', 0, 70),
  blackbody: XY(
    'Horizontal axis is blackbody absolute temperature; vertical axis is the wavelength-distribution spectral peak.',
    2.897771955e6 / 8000,
    2.897771955e6 / 2500
  ),
  photon: XY('The two plot scales compare vacuum wavelength with single-photon energy.', hc / 950, hc / 250),
  photoemission: samples(
    'circuit',
    'Knob represents incident frequency and needle represents stopping potential; below threshold the needle parks while status appears in the readout.',
    (x, y, s) => [input(x, s), y === null ? 0 : norm(y, 0, s.calc(s.max))]
  ),
  'matter-wave': XY(
    'Axes compare electron accelerating voltage with the emerging electron\'s de Broglie wavelength.',
    (h * 1e9) / Math.sqrt(2 * 9.1093837e-31 * e * 500),
    (h * 1e9) / Math.sqrt(2 * 9.1093837e-31 * e * 20)
  ),
  rutherford: XY(
    'Axes compare normalized impact parameter b/b₉₀ with the single-Coulomb alpha scattering angle.',
    (2 * Math.atan(1 / 5) * 180) / Math.PI,
    (2 * Math.atan(4) * 180) / Math.PI
  ),
  'hydrogen-line': samples(
    'levels',
    'Level selector points to the initial quantum number; energy slider marks the transition energy down to n = 2.',
    (x, y, s) => [input(x, s), norm(hc / y, 13.6 * (1 / 4 - 1 / 9), 13.6 * (1 / 4 - 1 / 64))]
  ),
  ionization: samples('levels', 'Selector rod shows initial principal quantum number; energy slider marks the gap to the ionization limit.', (x, y, s) => [
    input(x, s),
    norm(y, 13.6 / 36, 13.6),
  ]),
  isotopes: XY('Horizontal axis holds carbon mass numbers; vertical axis shows each isotope\'s neutron count.', 6, 8),
  'decay-types': XY('Three horizontal stops represent α, β⁻, and γ decay; vertical axis shows daughter minus parent charge number.', -2, 1),
  'half-life': XY('Horizontal axis measures time in half-lives; vertical axis gives the expected number of undecayed nuclei.', 0, 10000),
  'mass-defect': samples('levels', 'Two energy markers compare the rest-energy gap between free nucleons and the bound nucleus.', (x, y) => [
    0,
    norm(y, 0, 0.06 * 931.49410242),
  ]),
  'binding-curve': samples(
    'plot',
    'Horizontal marker steps by sample index and vertical marker shows binding energy per nucleon; the 2D diagram plots against mass number A.',
    (x, y, s) => [input(x, s), norm(y, 0, 9)]
  ),
  quarks: XY('Horizontal axis counts u quarks among three valence quarks; vertical axis gives the resulting baryon charge.', -1, 2),
};
for (const entry of modernKnowledge) entry.rig = rigs[entry.id.slice(7)];

return {modernKnowledge};
})();
