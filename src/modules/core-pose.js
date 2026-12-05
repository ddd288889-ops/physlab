modules["core-pose.js"]=(()=>{
const PIVOT = [.40, -.15, 2.78];
const BOB_RADIUS = .197;
const NOMINAL_LENGTH = 1.70;
const PROJECTILE_X = -1.25, PROJECTILE_Y = -.015;
const PROJECTILE_RADIUS = .113, PROJECTILE_FLOOR = .296;
const SPRING_X = .32, SPRING_Y = -.14, SPRING_EQ = 1.16;
const SPRING_TOP = 2.64, SPRING_LOAD_TOP = .225, SPRING_SCALE = 1.85;
const rad = Math.PI / 180;

const rigGeometry = {
  pendulum(p, s) {
    const rawLength = NOMINAL_LENGTH * p.length;
    const extension = Math.max(0, rawLength + .53 - PIVOT[2]);
    // The telescope raises the head for long lengths. Zoom out uniformly so
    // the real scale of the pendulum relative to the base remains unchanged.
    const zoom = (PIVOT[2] + .27) / (PIVOT[2] + .27 + extension);
    const pivot = [PIVOT[0] * zoom, PIVOT[1] * zoom, (PIVOT[2] + extension) * zoom];
    const length = rawLength * zoom;
    const angle = (s.angle ?? p.angle) * rad;
    return {
      pivot, length, rawLength, extension, zoom, radius: BOB_RADIUS * zoom,
      angle, limit: Math.abs(p.angle * rad),
      bob: [pivot[0] + length * Math.sin(angle), pivot[1], pivot[2] - length * Math.cos(angle)]
    };
  },
  projectile(p, s) {
    const flightRange = p.speed * Math.sqrt(2 * p.height / p.gravity);
    const scale = Math.min(.59, 3.08 / flightRange, 1.83 / p.height);
    const landingZ = PROJECTILE_FLOOR + PROJECTILE_RADIUS;
    const origin = [PROJECTILE_X, PROJECTILE_Y, landingZ + scale * p.height];
    return {
      origin, landingZ, scaleX: scale, scaleZ: scale, radius: PROJECTILE_RADIUS,
      bob: [PROJECTILE_X + scale * s.x, PROJECTILE_Y, landingZ + scale * s.y]
    };
  },
  spring(p, s) {
    return {
      equilibrium: [SPRING_X, SPRING_Y, SPRING_EQ], scaleZ: SPRING_SCALE,
      bob: [SPRING_X, SPRING_Y, SPRING_EQ - SPRING_SCALE * s.displacement]
    };
  }
};

/** Transforms of the animated Blender nodes; all are in the native Z-up frame. */
const corePoses = {
  pendulum(nodes, params, sample) {
    const shape = rigGeometry.pendulum(params, sample);
    for (const axis of ["x", "y", "z"]) nodes.PendulumStage.scale[axis] = shape.zoom;
    nodes.PendulumHead.position.z = shape.extension;
    const mastLength = PIVOT[2] + .137 + .117 - (.288 + .249);
    nodes.PendulumPost.scale.z = 1 + shape.extension / mastLength;
    nodes.PendulumPivot.rotation.y = -shape.angle;
    nodes.PendulumBob.position.z = -shape.rawLength;
    const attachment = .256;
    nodes.PendulumWire.scale.z = (shape.rawLength - attachment) / (NOMINAL_LENGTH - attachment);
  },
  projectile(nodes, params, sample) {
    const shape = rigGeometry.projectile(params, sample);
    nodes.ProjectileLauncher.position.z = shape.origin[2];
    nodes.ProjectileBall.position.x = shape.bob[0];
    nodes.ProjectileBall.position.z = shape.bob[2];
  },
  spring(nodes, params, sample) {
    const z = rigGeometry.spring(params, sample).bob[2];
    nodes.SpringLoad.position.z = z;
    const nominalSpan = SPRING_TOP - SPRING_EQ - SPRING_LOAD_TOP;
    nodes.SpringCoil.scale.z = (SPRING_TOP - z - SPRING_LOAD_TOP) / nominalSpan;
  }
};

return {rigGeometry, corePoses};
})();
