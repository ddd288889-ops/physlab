modules["physics.js"]=(()=>{
const gravityControl = {
  key: 'gravity', label: 'Gravitational Acceleration', symbol: 'g', min: 1, max: 20,
  step: 0.1, default: 9.8, unit: 'm/s²', digits: 1
};

const initialPendulumAngle = 5;
const experiments = {
  pendulum: {
    name: 'Simple Pendulum',
    category: 'Mechanics',
    description: 'Adjust string length and initial release angle to investigate simple pendulum motion.',
    params: [
      { key: 'length', label: 'Pendulum Length', symbol: 'L', min: 0.2, max: 2, step: 0.01, default: 1, unit: 'm', digits: 2 },
      { key: 'angle', label: 'Initial Angle', symbol: 'θ₀', min: 5, max: 45, step: 1, default: initialPendulumAngle, unit: '°', digits: 0 },
      { ...gravityControl }
    ],
    guide: {
      objective: 'Record the simulated pendulum length and period to estimate the configured gravitational acceleration, and compare periods across different lengths.',
      steps: [
        'Release from a small angle of 5° and record the distance L from the pivot to the center of the bob.',
        'Click Start and count the release point as cycle 0. Count each return to the starting turning point, pause on cycle 10, and record the elapsed simulation time Δt.',
        'Compute T = Δt/10 and g ≈ 4π²L/T², then compare with the configured value.',
        'Keep the angle small and repeat for different lengths; also hold L fixed to observe how larger release angles affect the period.'
      ],
      formula: 'T = Δt/N, g ≈ 4π²L/T²',
      note: 'The small-angle approximation is used when measuring g. At larger angles the true period is slightly longer, so the small-angle formula underestimates g. Energy is computed for a 0.100 kg bob with zero potential energy at the lowest point; air resistance and string mass are neglected.'
    }
  },
  projectile: {
    name: 'Projectile Motion',
    category: 'Mechanics',
    description: 'Vary horizontal launch speed and release height to observe independent horizontal and vertical motions.',
    params: [
      { key: 'speed', label: 'Horizontal Launch Speed', symbol: 'v₀', min: 1, max: 15, step: 0.1, default: 5, unit: 'm/s', digits: 1 },
      { key: 'height', label: 'Release Height', symbol: 'h', min: 0.5, max: 10, step: 0.1, default: 3, unit: 'm', digits: 1 },
      { ...gravityControl }
    ],
    guide: {
      objective: 'Verify that a horizontal projectile travels at uniform velocity horizontally and undergoes free fall vertically.',
      steps: [
        'Set the launch speed to 5 m/s while holding release height and g constant. Slow down playback, pause twice mid-flight, and record time t, horizontal displacement x, and current height y.',
        'For each point, compute x/t and 2(h − y)/t², comparing them with v₀ and g. Record the horizontal range and total flight time upon landing.',
        'Change the launch speed to 10 m/s with all else unchanged and compare range and flight time. Then hold launch speed constant and repeat with a different release height.'
      ],
      formula: 'x = v₀t, y = h − gt²/2',
      note: 'Energy is calculated for a 0.100 kg ball with zero potential energy at ground level. Upward is positive; air drag is neglected and timing stops at impact.'
    }
  },
  spring: {
    name: 'Spring Oscillator',
    category: 'Mechanics',
    description: 'Adjust spring stiffness and oscillator mass to explore simple harmonic motion.',
    params: [
      { key: 'k', label: 'Spring Constant', symbol: 'k', min: 5, max: 50, step: 1, default: 20, unit: 'N/m', digits: 0 },
      { key: 'mass', label: 'Oscillator Mass', symbol: 'm', min: 0.1, max: 2, step: 0.05, default: 0.5, unit: 'kg', digits: 2 },
      { key: 'amplitude', label: 'Initial Amplitude', symbol: 'A', min: 0.02, max: 0.3, step: 0.01, default: 0.15, unit: 'm', digits: 2 }
    ],
    guide: {
      objective: 'Study an ideal Hookean spring oscillator and compare how spring constant, mass, and amplitude affect the period.',
      steps: [
        'Set the initial amplitude and a mass of 0.50 kg. Click Start to release the mass from rest at the lowest point, and pause on its 5th return to the lowest point.',
        'Divide the elapsed simulation time by 5 to find the period. Keeping amplitude and spring constant unchanged, repeat with 2.00 kg and compare the two periods.',
        'Restore the original mass, then vary only the amplitude and only the spring constant in turn; time each run and compare with the theoretical period.'
      ],
      formula: 'F_net = −kx, T = 2π√(m/k)',
      note: 'Displacement is measured from the static equilibrium position, with downward taken as positive. Damping is neglected; potential energy combines elastic and gravitational contributions with zero at equilibrium.'
    }
  }
};

const radians = Math.PI / 180;
const fixedMass = 0.1;

// The arithmetic–geometric mean gives the complete elliptic integral K.
function completeEllipticIntegral(complementaryModulus) {
  let a = 1;
  let b = complementaryModulus;
  while (Math.abs(a - b) > 1e-14) {
    const nextA = (a + b) / 2;
    b = Math.sqrt(a * b);
    a = nextA;
  }
  return Math.PI / (2 * a);
}

let cachedAngle;
let cachedPendulum;
function pendulumShape(angle) {
  if (angle === cachedAngle) return cachedPendulum;
  const modulus = Math.sin(Math.abs(angle) * radians / 2);
  const integral = completeEllipticIntegral(Math.sqrt(1 - modulus * modulus));
  const coefficients = [];
  if (modulus > 0) {
    const nome = Math.exp(-Math.PI * completeEllipticIntegral(modulus) / integral);
    // Fourier series of k sn(K + u, k), with release from the turning point.
    for (let n = 0; n < 12; n++) {
      const harmonic = 2 * n + 1;
      const coefficient = (2 * Math.PI / integral) * (-1) ** n
        * nome ** (harmonic / 2) / (1 - nome ** harmonic);
      if (Math.abs(coefficient) < 1e-16) break;
      coefficients.push(coefficient * Math.sign(angle));
    }
  }
  cachedAngle = angle;
  cachedPendulum = { integral, coefficients };
  return cachedPendulum;
}

function pendulum(p, t) {
  const length = p.length ?? 1;
  const angle = p.angle ?? initialPendulumAngle;
  const gravity = p.gravity ?? 9.8;
  const { integral, coefficients } = pendulumShape(angle);
  const period = 4 * integral * Math.sqrt(length / gravity);
  const frequency = 2 * Math.PI / period;
  const phase = frequency * (t % period);
  let halfAngleSine = 0;
  let halfAngleSineDerivative = 0;
  for (let n = 0; n < coefficients.length; n++) {
    const harmonic = 2 * n + 1;
    halfAngleSine += coefficients[n] * Math.cos(harmonic * phase);
    halfAngleSineDerivative -= coefficients[n] * harmonic * frequency * Math.sin(harmonic * phase);
  }
  const clampedSine = Math.max(-1, Math.min(1, halfAngleSine));
  const theta = 2 * Math.asin(clampedSine);
  const angularSpeed = 2 * halfAngleSineDerivative / Math.sqrt(Math.max(1e-16, 1 - clampedSine ** 2));
  const tangentialSpeed = length * angularSpeed;
  const x = length * Math.sin(theta);
  const y = 2 * length * halfAngleSine ** 2;
  return {
    t, x, y, angle: theta / radians, displacement: x,
    speed: Math.abs(tangentialSpeed), velocity: tangentialSpeed * Math.cos(theta),
    potential: fixedMass * gravity * y, kinetic: fixedMass * tangentialSpeed ** 2 / 2,
    period, finished: false
  };
}

function projectile(p, requestedTime) {
  const launchSpeed = p.speed ?? 5;
  const height = p.height ?? 3;
  const gravity = p.gravity ?? 9.8;
  const flightTime = Math.sqrt(2 * height / gravity);
  const finished = requestedTime >= flightTime;
  const t = Math.min(flightTime, requestedTime);
  const x = launchSpeed * t;
  const y = finished ? 0 : height - gravity * t * t / 2;
  const velocity = -gravity * t;
  const speed = Math.hypot(launchSpeed, velocity);
  return {
    t, x, y, vx:launchSpeed, angle: Math.atan2(velocity, launchSpeed) / radians, displacement: x,
    speed, velocity, potential: fixedMass * gravity * y, kinetic: fixedMass * speed ** 2 / 2,
    period: null, finished
  };
}

function spring(p, t) {
  const k = p.k ?? 20;
  const mass = p.mass ?? 0.5;
  const amplitude = p.amplitude ?? 0.15;
  const frequency = Math.sqrt(k / mass);
  const period = 2 * Math.PI / frequency;
  const phase = frequency * (t % period);
  const displacement = amplitude * Math.cos(phase);
  const velocity = -frequency * amplitude * Math.sin(phase);
  return {
    t, x: 0, y: displacement, angle: 0, displacement, speed: Math.abs(velocity), velocity,
    potential: k * displacement ** 2 / 2, kinetic: mass * velocity ** 2 / 2,
    period, finished: false
  };
}

const models = { pendulum, projectile, spring };

function simulate(kind, params = {}, t = 0) {
  return models[kind](params, Math.max(0, t));
}

return {experiments, simulate};
})();
