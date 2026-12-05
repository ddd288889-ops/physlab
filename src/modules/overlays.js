modules["overlays.js"]=(()=>{
const {interferenceIntensity, diffractionIntensity}=modules["slit-physics.js"];
const {slitScreenScale}=modules["optical-screen.js"];
const {rigGeometry}=modules["core-pose.js"];
const {photoelectricLight}=modules["light-heat.js"];
const {ohmDialEquation}=modules["analog-ohm.js"];

const LIGHT_PALETTE = Object.freeze({
  primary: "#b85535",
  accent: "#8f5b28",
  secondary: "#5b5582",
  danger: "#b83c2c",
  neutral: "#1f1e1c",
  construction: "rgba(78,70,58,.44)",
  pillBg: "rgba(255,254,251,.92)",
  pillBorder: "rgba(28,26,23,.13)"
});
const DARK_PALETTE = Object.freeze({
  primary: "#e89878",
  accent: "#e8c27a",
  secondary: "#b8b0de",
  danger: "#eb7f6b",
  neutral: "#f2eee6",
  construction: "rgba(222,214,198,.42)",
  pillBg: "rgba(24,23,21,.88)",
  pillBorder: "rgba(255,252,245,.13)"
});
function palette(dark) {
  return dark ? DARK_PALETTE : LIGHT_PALETTE;
}

function spectrumCss(wavelength) {
  let r, g, b;
  if (wavelength < 440) { r = (440 - wavelength) / 40; g = 0.18; b = 1; }
  else if (wavelength < 490) { r = 0; g = (wavelength - 440) / 50; b = 1; }
  else if (wavelength < 510) { r = 0; g = 1; b = (510 - wavelength) / 20; }
  else if (wavelength < 580) { r = (wavelength - 510) / 70; g = 1; b = 0.08; }
  else if (wavelength < 645) { r = 1; g = (645 - wavelength) / 65; b = 0.04; }
  else { r = 1; g = 0.08; b = 0.05; }
  return [Math.round(r * 235), Math.round(g * 225), Math.round(b * 235)];
}

function trace(ctx, points, color, dash = [], width = 1.1) {
  if (points.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
  ctx.setLineDash([]);
}

function arrow2D(ctx, from, to, color, width = 1.8, head = 7) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const ux = dx / len, uy = dy / len;
  const h = Math.min(head, len * 0.45);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(from[0], from[1]);
  ctx.lineTo(to[0] - ux * h * 0.55, to[1] - uy * h * 0.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(to[0], to[1]);
  ctx.lineTo(to[0] - ux * h - uy * h * 0.42, to[1] - uy * h + ux * h * 0.42);
  ctx.lineTo(to[0] - ux * h + uy * h * 0.42, to[1] - uy * h - ux * h * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function bubble(ctx, point, radius, color) {
  ctx.setLineDash([]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = color;
  ctx.fillStyle = "rgba(110,96,70,.06)";
  ctx.beginPath();
  ctx.arc(point[0], point[1], radius, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}

const noteFont = '500 11.5px ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace';
const noteWidthCache = new Map();
function measureNoteWidth(ctx, text) {
  let w = noteWidthCache.get(text);
  if (w === undefined) {
    if (noteWidthCache.size > 512) noteWidthCache.clear();
    w = ctx.measureText(text).width;
    noteWidthCache.set(text, w);
  }
  return w;
}
function note(ctx, text, x, y, color, side = "left", dark = false) {
  const pal = palette(dark);
  ctx.font = noteFont;
  ctx.textAlign = side;
  ctx.textBaseline = "middle";
  const width = measureNoteWidth(ctx, text);
  const left = side === "right" ? x - width : side === "center" ? x - width / 2 : x;
  const tr = ctx.getTransform();
  const viewport = (ctx.canvas.width && tr.a) ? ctx.canvas.width / tr.a : (ctx.canvas.clientWidth || 640);
  const viewH = (ctx.canvas.height && tr.d) ? ctx.canvas.height / tr.d : (ctx.canvas.clientHeight || 400);
  const inset = Math.max(0, 8 - left) - Math.max(0, left + width + 8 - viewport);
  const rx = left - 5 + inset, rw = width + 10, rh = 18;
  const topSafe = (rx < 118 || rx + rw > viewport - 118) ? 48 : 18;
  const cy = Math.max(topSafe, Math.min(viewH - 48, y));
  const ry = cy - 9;
  ctx.save();
  ctx.fillStyle = pal.pillBg;
  ctx.strokeStyle = pal.pillBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(rx, ry, rw, rh, 6) : ctx.rect(rx, ry, rw, rh);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, x + inset, cy + 0.5);
  ctx.restore();
}

function measure(ctx, top, bottom, offset, caption, dark = false) {
  const pal = palette(dark);
  const left = offset < 0;
  const a = [top[0] + offset, top[1]];
  const b = [bottom[0] + offset, bottom[1]];
  const sign = left ? -1 : 1;
  trace(ctx, [[top[0] + sign * 4, top[1]], [a[0] + sign * 4, a[1]]], pal.construction, [2, 4], 1);
  trace(ctx, [[bottom[0] + sign * 3, bottom[1]], [b[0] + sign * 4, b[1]]], pal.construction, [2, 4], 1);
  trace(ctx, [a, b], pal.construction, [], 1.1);
  for (const [x, y] of [a, b]) {
    trace(ctx, [[x - 3, y + 2.5], [x + 3, y - 2.5]], pal.neutral, [], 1.1);
  }
  note(ctx, caption, (a[0] + b[0]) / 2 + sign * 7, (a[1] + b[1]) / 2, pal.neutral, left ? "right" : "left", dark);
}

function rigPoint(options, name, fallback, local = [0, 0, 0]) {
  const m = options.nodes?.[name]?.world;
  if (!m) return fallback;
  const [x, y, z] = local;
  return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
}

function dimensionAlong(ctx, start, end, offset, caption, pal, dark, minLabelY = 0) {
  const dx = end[0] - start[0], dy = end[1] - start[1];
  const length = Math.hypot(dx, dy);
  if (length < 5) return;
  const ux = dy / length, uy = -dx / length;
  const shift = ([x, y], distance) => [x + ux * distance, y + uy * distance];
  const a = shift(start, offset), b = shift(end, offset);
  trace(ctx, [start, shift(a, Math.sign(offset) * 5)], pal.construction, [2, 3]);
  trace(ctx, [end, shift(b, Math.sign(offset) * 5)], pal.construction, [2, 3]);
  trace(ctx, [a, b], pal.construction, [], 1.35);
  for (const p of [a, b]) trace(ctx, [shift(p, -4), shift(p, 4)], pal.neutral);
  const side = Math.sign(offset);
  const [x, y] = shift([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 8 * side);
  const center = Math.abs(ux) < .35;
  const labelY = length < 48 && Math.abs(dy) > Math.abs(dx) ? Math.max(y, end[1] + 18) : y;
  note(ctx, caption, x, Math.max(minLabelY,labelY), pal.neutral, center ? "center" : ux * side > 0 ? "left" : "right", dark);
}

function signedValue(value, digits) {
  const display = value.toFixed(digits);
  return Number(display) === 0 ? (0).toFixed(digits) : value > 0 ? '+' + display : display;
}

function energyBar(ctx, ek, ep, dark) {
  const total = ek + ep;
  if (!(total > 1e-9)) return;
  const pal = palette(dark);
  const w = ctx.canvas.clientWidth || ctx.canvas.width / ctx.getTransform().a;
  const h = ctx.canvas.clientHeight || ctx.canvas.height / ctx.getTransform().d;
  const barW = 148, barH = 5;
  const bx = w / 2 - barW / 2, by = h - 54;
  const fk = Math.max(0, Math.min(1, ek / total));
  ctx.save();
  ctx.fillStyle = pal.pillBg;
  ctx.strokeStyle = pal.pillBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(bx - 10, by - 17, barW + 20, 30, 6) : ctx.rect(bx - 10, by - 17, barW + 20, 30);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = dark ? "rgba(255,255,255,.12)" : "rgba(36,68,54,.10)";
  ctx.fillRect(bx, by, barW, barH);
  ctx.fillStyle = pal.primary;
  ctx.fillRect(bx, by, barW * fk, barH);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(bx + barW * fk, by, barW * (1 - fk), barH);
  ctx.font = '500 10px ui-monospace, "SFMono-Regular", Consolas, monospace';
  ctx.textBaseline = "bottom";
  ctx.textAlign = "left";
  ctx.fillStyle = pal.primary;
  ctx.fillText(`Eₖ ${(fk * 100).toFixed(0)}%`, bx, by - 3);
  ctx.textAlign = "right";
  ctx.fillStyle = pal.accent;
  ctx.fillText(`Eₚ ${((1 - fk) * 100).toFixed(0)}%`, bx + barW, by - 3);
  ctx.restore();
}

function angles(from, to, n, fn) {
  return Array.from({length: n + 1}, (_, i) => fn(from + (to - from) * i / n));
}

function drawPendulum(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const geo = rigGeometry.pendulum(p, s);
  const [cx, cy, cz] = geo.pivot;
  const tip = (angle, length = geo.length) => project([cx + length * Math.sin(angle), cy, cz - length * Math.cos(angle)]);
  const pivot = project(geo.pivot);
  const equilibrium = tip(0);
  const actual = project(geo.bob);
  const pxRadius = Math.abs(project([geo.bob[0], cy, geo.bob[2] + geo.radius])[1] - actual[1]);
  trace(ctx, [pivot, [equilibrium[0], equilibrium[1] + pxRadius + 9]], pal.construction, [4, 5], 1);
  const dimensionSide = actual[0] < pivot[0] - 1 ? -1 : 1;
  dimensionAlong(ctx,pivot,actual,17*dimensionSide,`L = ${p.length.toFixed(2)} m`,pal,dark);
  if (options.trail !== false) {
    const left = tip(-geo.limit);
    const right = tip(geo.limit);
    trace(ctx, angles(-geo.limit, geo.limit, 48, a => tip(a)), pal.primary, [4, 4], 1.2);
    for (const end of [left, right]) {
      if (Math.hypot(end[0] - actual[0], end[1] - actual[1]) < 1.8 * pxRadius) continue;
      trace(ctx, [pivot, end], pal.construction, [3, 6], 1);
      bubble(ctx, end, pxRadius, pal.construction);
    }
  }

  const arcLength = geo.length * .29;
  if (Math.abs(geo.angle) > .015) {
    trace(ctx, angles(0, geo.angle, 18, a => tip(a, arcLength)), pal.primary, [], 1.35);
  }
  const keyPoint = tip(geo.angle, arcLength * .88);
  const labelX = keyPoint[0] - 9 * dimensionSide;
  const theta = Math.abs(s.angle) < .05 ? 0 : Number(s.angle.toFixed(1));
  note(ctx, `θ = ${theta}°`, labelX, keyPoint[1], pal.primary, dimensionSide > 0 ? "right" : "left", dark);

  // At a turning point velocity vanishes but the gravity component along the tangent does not.
  const vx = s.velocity ?? 0;
  if (Math.abs(vx) > 0.04) {
    const dir = Math.sign(vx);
    const vLen = Math.min(0.65, Math.max(0.18, s.speed * 0.24));
    const tx = Math.cos(geo.angle) * dir, tz = Math.sin(geo.angle) * dir;
    const vEnd = project([geo.bob[0] + tx * vLen, cy, geo.bob[2] + tz * vLen]);
    arrow2D(ctx, actual, vEnd, pal.accent, 2.0, 8);
    note(ctx, `v = ${s.speed.toFixed(2)} m/s`, vEnd[0] + (vEnd[0] >= actual[0] ? 7 : -7), vEnd[1], pal.accent, vEnd[0] >= actual[0] ? "left" : "right", dark);
  } else if (Math.abs(geo.angle) > .015) {
    const acceleration = -p.gravity * Math.sin(geo.angle);
    const len = Math.sign(acceleration) * (0.15 + 0.41 * Math.abs(Math.sin(geo.angle)));
    const end = project([geo.bob[0] + len * Math.cos(geo.angle), cy, geo.bob[2] + len * Math.sin(geo.angle)]);
    arrow2D(ctx, actual, end, pal.danger, 1.95, 7);
    const left = end[0] < actual[0];
    note(ctx, `Tangential a = ${signedValue(acceleration, 2)} m/s²`, end[0] + (left ? -7 : 7), end[1] + 13, pal.danger, left ? "right" : "left", dark);
  }
  if ((s.t ?? 0) > 0 && Number.isFinite(s.kinetic) && Number.isFinite(s.potential)) {
    energyBar(ctx, s.kinetic, s.potential, dark);
  }
}

function drawProjectile(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const g = rigGeometry.projectile(p, s);
  const [x, y] = g.origin;
  const flight = Math.sqrt(2 * p.height / p.gravity);
  const pos = t => project([x + g.scaleX * p.speed * t, y, g.landingZ + g.scaleZ * (p.height - p.gravity * t * t / 2)]);
  const top = pos(0);
  const floor = project([x, y, g.landingZ]);
  measure(ctx, top, floor, -20, `h = ${p.height.toFixed(1)} m`, dark);
  if (options.trail !== false) {
    trace(ctx, angles(0, flight, 64, pos), pal.primary, [4, 4], 1.25);
    for (let i = 1; i <= 5; i++) {
      const t = flight * i / 5;
      if (Math.abs(t - s.t) > flight * .06) bubble(ctx, pos(t), 2.6, pal.primary);
    }
  }
  // Live velocity vector decomposition (v_x, v_y, v) at the projectile ball
  const cur = project(g.bob);
  const vScale = 0.065;
  const vxPt = project([g.bob[0] + p.speed * vScale, y, g.bob[2]]);
  const vyPt = project([g.bob[0], y, g.bob[2] + s.velocity * vScale]);
  const vPt = project([g.bob[0] + p.speed * vScale, y, g.bob[2] + s.velocity * vScale]);
  arrow2D(ctx, cur, vxPt, pal.primary, 1.5, 6);
  if (Math.abs(s.velocity) > 0.25) {
    trace(ctx, [vxPt, vPt], pal.construction, [2, 3], 1);
    trace(ctx, [vyPt, vPt], pal.construction, [2, 3], 1);
    arrow2D(ctx, cur, vyPt, pal.secondary, 1.5, 6);
    arrow2D(ctx, cur, vPt, pal.accent, 2.0, 8);
    note(ctx, `v = ${s.speed.toFixed(2)} m/s`, vPt[0] + 8, vPt[1], pal.accent, "left", dark);
  } else {
    note(ctx, `v₀ = ${p.speed.toFixed(1)} m/s`, vxPt[0] + 8, vxPt[1] - 4, pal.primary, "left", dark);
  }
}

function drawSpring(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const g = rigGeometry.spring(p, s);
  const [x, y, z] = g.equilibrium;
  const equilibrium = project(g.equilibrium);
  const current = project(g.bob);
  trace(ctx, [project([x - .34, y, z]), project([x + .34, y, z])], pal.construction, [4, 4], 1);
  const delta = s.displacement < 0 ? "−" : "";
  note(ctx, `x = ${delta}${Math.abs(s.displacement).toFixed(3)} m`, equilibrium[0] - 26, equilibrium[1] - 12, pal.neutral, "right", dark);
  if (options.trail !== false) {
    const amplitude = g.scaleZ * p.amplitude;
    const [hx, hy] = project([x - .26, y, z + amplitude]);
    const [lx, ly] = project([x - .26, y, z - amplitude]);
    trace(ctx, [[hx, hy], [lx, ly]], pal.primary, [3, 4], 1.15);
    for (const [xx, yy] of [[hx, hy], [lx, ly]]) trace(ctx, [[xx - 3, yy], [xx + 3, yy]], pal.primary, [], 1.2);
    bubble(ctx, [hx, current[1]], 2.6, pal.primary);
  }
  // Restoring force F = -kx (points toward equilibrium!)
  const force = -p.k * s.displacement;
  if (Math.abs(force) > 0.08) {
    const fLen = Math.min(0.55, Math.max(0.14, Math.abs(force) * 0.09));
    // Note: displacement is downward (+), so positive z in Blender is upward (-displacement).
    const fDirZ = -Math.sign(force);
    const fStart = project([x + .28, y, g.bob[2]]);
    const fEnd = project([x + .28, y, g.bob[2] + fDirZ * fLen]);
    arrow2D(ctx, fStart, fEnd, pal.accent, 1.9, 7);
    note(ctx, `F = ${Math.abs(force).toFixed(2)} N`, fEnd[0] + 8, fEnd[1], pal.accent, "left", dark);
  }
  if ((s.t ?? 0) > 0 && Number.isFinite(s.kinetic) && Number.isFinite(s.potential)) {
    energyBar(ctx, s.kinetic, s.potential, dark);
  }
}

function drawForceAddition(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const ox = -0.22, oy = -0.30, oz = 0.57;
  const k = 0.1718; // Exact tip coordinate (1.0106 * 0.17) measured from VectorA/B/R Blender meshes
  const aRad = p.angle * Math.PI / 180;
  const tipA = [ox + k * p.first, oy, oz];
  const tipB = [ox + k * p.second * Math.cos(aRad), oy, oz + k * p.second * Math.sin(aRad)];
  const tipR = [tipA[0] + (tipB[0] - ox), oy, tipB[2]];
  const pA = project(tipA), pB = project(tipB), pR = project(tipR);
  // Parallelogram dashed closure lines meeting exact arrow tips
  if (p.angle > 3 && p.angle < 177) {
    trace(ctx, [pA, pR], dark ? "rgba(220,235,226,.55)" : "rgba(228,236,230,.72)", [4, 4], 1.25);
    trace(ctx, [pB, pR], dark ? "rgba(220,235,226,.55)" : "rgba(228,236,230,.72)", [4, 4], 1.25);
    // Angle arc alpha between F1 and F2
    const arcR = 0.24;
    trace(ctx, angles(0, aRad, 20, th => project([ox + arcR * Math.cos(th), oy, oz + arcR * Math.sin(th)])), pal.accent, [], 1.45);
    const mid = project([ox + (arcR + 0.13) * Math.cos(aRad / 2), oy, oz + (arcR + 0.13) * Math.sin(aRad / 2)]);
    note(ctx, `α = ${p.angle}°`, mid[0], mid[1], pal.primary, "center", dark);
  }
  note(ctx, `F₁=${p.first.toFixed(1)}N`, pA[0] + 6, pA[1] + 14, pal.primary, "left", dark);
  note(ctx, `F₂=${p.second.toFixed(1)}N`, pB[0], pB[1] - 14, pal.secondary, "center", dark);
  if (s.resultant > 0.05) {
    note(ctx, `F_net=${s.resultant.toFixed(2)}N`, pR[0] + 8, pR[1] - 10, pal.accent, "left", dark);
  }
}

function drawNewton(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const cx = -1.55 + s.position, cz = 0.62;
  const pCenter = project([cx, -0.05, cz]);
  const fLen = 0.28 + 0.34 * (p.force / 2);
  const pForce = project([cx + fLen, -0.05, cz]);
  arrow2D(ctx, pCenter, pForce, pal.accent, 2.0, 8);
  note(ctx, `F = ${p.force.toFixed(2)} N`, pForce[0] + 7, pForce[1] - 10, pal.accent, "left", dark);
  const pTop = project([cx, 0, 0.96]);
  note(ctx, `a = ${s.acceleration.toFixed(2)} m/s²`, pTop[0], pTop[1], pal.primary, "center", dark);
}

function drawFriction(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const bx = -1.25 + s.position, bz = 0.64;
  const center = project([bx, -0.1, bz]);
  // Applied pull F (right)
  if (p.pull > 0.05) {
    const pPull = project([bx + 0.2 + 0.085 * p.pull, -0.1, bz]);
    arrow2D(ctx, center, pPull, pal.accent, 2.0, 8);
    note(ctx, `F = ${p.pull.toFixed(1)} N`, pPull[0] + 7, pPull[1] - 10, pal.accent, "left", dark);
  }
  // Opposing friction f (left, near contact surface)
  if (s.friction > 0.05) {
    const fStart = project([bx, -0.1, 0.42]);
    const fEnd = project([bx - (0.2 + 0.085 * s.friction), -0.1, 0.42]);
    arrow2D(ctx, fStart, fEnd, pal.danger, 2.0, 8);
    note(ctx, `f = ${s.friction.toFixed(2)} N`, fEnd[0] - 6, fEnd[1] + 10, pal.danger, "right", dark);
  }
  const sliding = p.pull > s.threshold;
  const tag = project([bx, 0, 1.02]);
  note(ctx, sliding ? `Sliding · a=${s.acceleration.toFixed(2)} m/s²` : `Static eq. · fₘ=${s.threshold.toFixed(2)} N`, tag[0], tag[1], sliding ? pal.danger : pal.primary, "center", dark);
}

function drawCentripetal(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const nominalR = 2.3 * p.radius, th = p.omega * s.t;
  const ball = rigPoint(options,'RotatingMass',[nominalR * Math.cos(th), nominalR * Math.sin(th), .77]);
  const [cx, cy] = rigPoint(options,'TurntableRotor',[0,0,.63]);
  const [bx, by, z] = ball;
  const r = Math.hypot(bx - cx, by - cy), pBall = project(ball), center = project([cx,cy,z]);
  if (options.trail !== false) {
    trace(ctx, angles(0, Math.PI * 2, 64, a => project([cx + r * Math.cos(a), cy + r * Math.sin(a), z])), pal.construction, [4, 4], 1.15);
  }
  if (r <= 1e-6) return;
  const ux = (bx - cx) / r, uy = (by - cy) / r;
  const position = (inward, tangent) => project([bx - ux * inward - uy * tangent, by - uy * inward + ux * tangent, z]);
  bubble(ctx,center,3.5,pal.neutral);
  dimensionAlong(ctx,center,pBall,pBall[0] >= center[0] ? -20 : 20,`r = ${p.radius.toFixed(2)} m`,pal,dark,79);
  const fLen = Math.min(r * .85,.39 * Math.sqrt(s.force));
  const pIn = position(fLen,0);
  arrow2D(ctx, pBall, pIn, pal.danger, 2.0, 8);
  const vLen = .39 * Math.sqrt(s.speed);
  const pTan = position(0,vLen);
  arrow2D(ctx, pBall, pTan, pal.primary, 1.8, 7);
  if (Math.min(fLen,vLen) > .2) trace(ctx,[position(.11,0),position(.11,.11),position(0,.11)],pal.construction);
  const width = ctx.canvas.clientWidth || ctx.canvas.width / (ctx.getTransform().a || 1);
  note(ctx, `Centripetal F = ${s.force.toFixed(2)} N`,width/2-10,52,pal.danger,"right",dark);
  note(ctx, `Tangential v = ${s.speed.toFixed(2)} m/s`,width/2+10,52,pal.primary,"left",dark);
}

function drawMomentum(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const hit = 1.06 / p.initial;
  const drawCartVec = (x, mom, label, col) => {
    const base = project([x, 0, 0.94]);
    if (Math.abs(mom) > 0.03) {
      const len = Math.sign(mom) * Math.min(0.75, 0.16 + Math.abs(mom) * 0.26);
      const tip = project([x + len, 0, 0.94]);
      arrow2D(ctx, base, tip, col, 2.0, 8);
      note(ctx, `${label} = ${mom.toFixed(2)}`, tip[0] + (len > 0 ? 7 : -7), tip[1] - 10, col, len > 0 ? "left" : "right", dark);
    } else {
      note(ctx, `${label} = 0`, base[0], base[1] - 8, pal.neutral, "center", dark);
    }
  };
  drawCartVec(s.x1, s.p1, "p₁", pal.primary);
  drawCartVec(s.x2, s.p2, "p₂", pal.secondary);
  // Impact flash ring at exact collision instant
  const dtHit = s.t - hit;
  if (dtHit >= 0 && dtHit < 0.18) {
    const prog = dtHit / 0.18;
    const mid = project([-0.06, 0, 0.54]);
    ctx.save();
    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = 1 - prog;
    ctx.lineWidth = 2.2 * (1 - prog * 0.6);
    ctx.beginPath();
    ctx.arc(mid[0], mid[1], 8 + prog * 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawMechanicalEnergy(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const zTop = 0.378 + p.height, zCur = 0.378 + s.height, zFloor = 0.378;
  measure(ctx, project([0, 0, zTop]), project([0, 0, zFloor]), -36, `h₀ = ${p.height.toFixed(2)} m`, dark);
  const v = Math.sqrt(Math.max(0, 2 * s.kinetic / p.mass));
  if (v > 0.15) {
    const pBall = project([0, 0, zCur]);
    const pVel = project([0, 0, zCur - Math.min(0.65, 0.12 + v * 0.08)]);
    arrow2D(ctx, pBall, pVel, pal.accent, 2.0, 8);
    note(ctx, `v = ${v.toFixed(2)} m/s`, pVel[0] + 10, pVel[1], pal.accent, "left", dark);
  }
  energyBar(ctx, s.kinetic, s.potential, dark);
}

function drawOptics(ctx, project, p, s, options, internal) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const z = 1.68, y = -0.22;
  const iRad = p.angle * Math.PI / 180, rRad = s.refracted * Math.PI / 180;
  // Normal line dashed extension
  trace(ctx, [project([0, y, z - 0.85]), project([0, y, z + 0.85])], pal.construction, [3, 4], 1.1);
  // Incident angle arc
  const arcR = 0.42;
  if (internal) {
    trace(ctx, angles(0, iRad, 18, a => project([-arcR * Math.sin(a), y, z - arcR * Math.cos(a)])), pal.primary, [], 1.45);
    const ptI = project([-(arcR + 0.16) * Math.sin(iRad / 2), y, z - (arcR + 0.16) * Math.cos(iRad / 2)]);
    note(ctx, `i = ${p.angle}°`, ptI[0] - 4, ptI[1], pal.primary, "right", dark);
    // Critical angle dashed ray marker
    const cRad = s.critical * Math.PI / 180;
    trace(ctx, [project([0, y, z]), project([-0.82 * Math.sin(cRad), y, z - 0.82 * Math.cos(cRad)])], pal.accent, [2, 4], 1.1);
    if (s.total) {
      const badge = project([0, y, z + 0.56]);
      note(ctx, s.atCritical?'Critical angle · Grazing ray':`TIR · i > C (${s.critical.toFixed(1)}°)`, badge[0], badge[1], pal.accent, "center", dark);
    } else {
      trace(ctx, angles(0, rRad, 18, a => project([arcR * Math.sin(a), y, z + arcR * Math.cos(a)])), pal.secondary, [], 1.45);
      const ptR = project([(arcR + 0.17) * Math.sin(rRad / 2), y, z + (arcR + 0.17) * Math.cos(rRad / 2)]);
      note(ctx, `r = ${s.refracted.toFixed(1)}°`, ptR[0] + 4, ptR[1], pal.secondary, "left", dark);
    }
  } else {
    trace(ctx, angles(0, iRad, 18, a => project([-arcR * Math.sin(a), y, z + arcR * Math.cos(a)])), pal.primary, [], 1.45);
    const ptI = project([-(arcR + 0.16) * Math.sin(iRad / 2), y, z + (arcR + 0.16) * Math.cos(iRad / 2)]);
    note(ctx, `i = ${p.angle}°`, ptI[0] - 4, ptI[1], pal.primary, "right", dark);
    trace(ctx, angles(0, rRad, 18, a => project([arcR * Math.sin(a), y, z - arcR * Math.cos(a)])), pal.accent, [], 1.45);
    const ptR = project([(arcR + 0.16) * Math.sin(rRad / 2), y, z - (arcR + 0.16) * Math.cos(rRad / 2)]);
    note(ctx, `r = ${s.refracted.toFixed(1)}°`, ptR[0] + 4, ptR[1], pal.accent, "left", dark);
  }
}

function drawFringeProfile(ctx, project, p, s, options, isDouble) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const screenY = 1.066 + (0.90 * p.distance - 1.386);
  const halfWidth = 72 * .01925; // Outer sample centers coincide with the ±9 markings.
  const baseZ = 2.58;
  const baseL = project([-halfWidth, screenY, baseZ]);
  const baseR = project([halfWidth, screenY, baseZ]);
  const probePeak = project([0, screenY, baseZ + 0.44]);
  const rawPx = Math.max(1, (baseL[1] + baseR[1]) * 0.5 - probePeak[1]);
  const availPx = Math.max(18, Math.min(baseL[1], baseR[1]) - 36);
  const peakH = rawPx > availPx ? 0.44 * (availPx / rawPx) : 0.44;
  const spacing = isDouble ? s.spacing : s.width / 2;
  const fieldScale = slitScreenScale(spacing,isDouble);
  const intensityAtPhase = isDouble ? interferenceIntensity : diffractionIntensity;
  const [rr, gg, bb] = spectrumCss(p.wavelength);
  const strokeCol = `rgb(${rr},${gg},${bb})`;
  const fillCol = `rgba(${rr},${gg},${bb},${dark ? 0.24 : 0.16})`;

  const pts = [];
  const N = 144;
  for (let i = 0; i <= N; i++) {
    const frac = (i / N) * 2 - 1;
    const xMm = frac * 9 * fieldScale;
    const u = Math.PI * xMm / spacing;
    const intensity = intensityAtPhase(u);
    pts.push(project([frac * halfWidth, screenY, baseZ + intensity * peakH]));
  }
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(baseL[0], baseL[1]);
  for (const [px, py] of pts) ctx.lineTo(px, py);
  ctx.lineTo(baseR[0], baseR[1]);
  ctx.closePath();
  ctx.fillStyle = fillCol;
  ctx.fill();
  trace(ctx, [baseL, baseR], pal.construction, [3, 3], 1);
  trace(ctx, pts, strokeCol, [], 1.7);
  ctx.restore();
  const topLabel = project([0, screenY, baseZ + peakH + 0.10]);
  note(ctx, isDouble ? `I(x) ∝ cos²(πx/Δx) · Δx=${s.spacing.toFixed(2)} mm` : `I(x) ∝ sinc²(πx/x₁) · W=${s.width.toFixed(2)} mm`, topLabel[0], topLabel[1] - 4, pal.neutral, "center", dark);
}

function drawTravelingWave(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  // The marker is at the end of a 0.72-unit rigid torsion bar.
  const h0 = 0.055 * p.amp * Math.sin(2 * Math.PI * p.frequency * s.t);
  const vy = 2 * Math.PI * p.frequency * p.amp * Math.cos(2 * Math.PI * p.frequency * s.t);
  const beadY = -Math.sqrt(.72**2-h0*h0);
  const bead = project([0, beadY, 1.16 + h0]);
  if (Math.abs(vy) > 1.5) {
    const vLen = Math.sign(vy) * Math.min(0.45, 0.12 + Math.abs(vy) * 0.008);
    const vTip = project([0, beadY, 1.16 + h0 + vLen]);
    arrow2D(ctx, bead, vTip, pal.accent, 1.8, 7);
    note(ctx, "vᵧ", vTip[0] + 7, vTip[1], pal.accent, "left", dark);
  }
  // A crest obeys ft − x/λ = 1/4 modulo 1. The physical ruler uses 1.2 model units per metre.
  const phaseShift = ((p.frequency * s.t) % 1 + 1) % 1;
  const origin = (phaseShift - .25) * p.lambda;
  const crest1 = origin + Math.ceil((-2-origin)/p.lambda) * p.lambda;
  const crest2 = crest1 + p.lambda;
  if (crest2 <= 2 + 1e-9) {
    const hPeak = .055 * p.amp, beadYAtPeak = -Math.sqrt(.72**2-hPeak*hPeak);
    const zPeak = 1.16 + hPeak, zTop = zPeak + .44;
    const p1 = project([1.2*crest1, beadYAtPeak, zTop]);
    const p2 = project([1.2*crest2, beadYAtPeak, zTop]);
    trace(ctx, [p1, p2], pal.primary, [], 1.35);
    trace(ctx, [project([1.2*crest1, beadYAtPeak, zPeak]), p1], pal.construction, [2, 3], 1);
    trace(ctx, [project([1.2*crest2, beadYAtPeak, zPeak]), p2], pal.construction, [2, 3], 1);
    note(ctx, `λ = ${p.lambda.toFixed(2)} m`, (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2 - 12, pal.primary, "center", dark);
  }
  // Propagation arrow
  const propA = project([0.85, -0.72, 2.02]), propB = project([1.55, -0.72, 2.02]);
  arrow2D(ctx, propA, propB, pal.primary, 1.8, 7);
  note(ctx, `v = ${s.velocity.toFixed(2)} m/s →`, propB[0] + 6, propB[1], pal.primary, "left", dark);
}

function drawInduction(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const mx = -.29 - (s.distance - 2) * .12, dir = p.pole ? -1 : 1;
  const north = rigPoint(options,'BarMagnet',[mx+.78*dir,.36,1.16],[.78,0,0]);
  const south = rigPoint(options,'BarMagnet',[mx-.78*dir,.36,1.16],[-.78,0,0]);
  const middle = north.map((v,i)=>(v + south[i]) / 2);
  // A dashed construction line gives field direction, not field strength or dipole-field density.
  const outward = Math.sign(north[0] - south[0]);
  const field = angles(0,1,32,t => {
    const u = 1 - t, x = u**3 * north[0] + 3*u*u*t*(north[0]+.39*outward) + 3*u*t*t*(south[0]-.39*outward) + t**3*south[0];
    return project([x,middle[1],middle[2]+3*u*t*.71]);
  });
  trace(ctx,field,pal.primary,[3,4],1.25);
  arrow2D(ctx,field[13],field[18],pal.primary,1.6,6);
  const exteriorLabel=project([middle[0],middle[1],middle[2]+.64]);
  const exteriorY=Math.max(48,exteriorLabel[1]-24);
  note(ctx,'External field N → S (schematic)',exteriorLabel[0],exteriorY,pal.primary,'center',dark);

  const coil = rigPoint(options,'Core flange',[.976,.36,1.16]);
  const signI = Math.sign(s.current);
  if (signI) {
    const ringPoint = a => project([coil[0]-.021,coil[1]+.43*Math.sin(a),coil[2]+.43*Math.cos(a)]);
    trace(ctx,angles(0,2*Math.PI,36,ringPoint),pal.secondary,[4,3],1.5);
    // Viewed from the magnet on the -X side, +Y points to the observer's left.
    for(const a of [.22,2.3,4.4])arrow2D(ctx,ringPoint(a+signI*.26),ringPoint(a-signI*.26),pal.secondary,2.1,6);
  }
  const label = project([coil[0]+.75,coil[1]-.09,coil[2]+.90]);
  const direction = signI > 0 ? 'Clockwise' : signI < 0 ? 'Counterclockwise' : 'No induced current';
  const directionY=Math.max(label[1]-5,exteriorY+22);
  note(ctx,`From magnet side · ${direction}`,label[0],directionY,signI ? pal.secondary : pal.neutral,'center',dark);
  note(ctx,`I_ind = ${signedValue(s.current,2)} mA`,label[0],directionY+21,signI ? pal.secondary : pal.neutral,'center',dark);
}

function drawCapacitor(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const mag = Math.abs(s.current);
  if (mag < 0.04) return;
  const dir = Math.sign(s.current); // +1 charging into cap, -1 discharging out of cap
  const start = project([0.92, -0.35, 1.34]);
  const end = project([1.68, 0.18, 1.34]);
  const from = dir > 0 ? start : end, to = dir > 0 ? end : start;
  arrow2D(ctx, from, to, dir > 0 ? pal.primary : pal.accent, 2.0, 8);
  note(ctx, `${dir > 0 ? 'Charging' : 'Discharging'} I = ${Math.abs(s.current).toFixed(2)} mA`, (start[0] + end[0]) / 2, Math.min(start[1], end[1]) - 14, dir > 0 ? pal.primary : pal.accent, "center", dark);
}

// A single pill can extend beyond both edges on a narrow stage. Keep complete phrases
// together when possible, then pin the whole block inside the visible canvas in CSS pixels.
function ohmCaption(ctx, rows, anchor, color, pal) {
  const transform=ctx.getTransform();
  const width=ctx.canvas.clientWidth||ctx.canvas.width/(transform.a||1);
  const height=ctx.canvas.clientHeight||ctx.canvas.height/(transform.d||1);
  if(width<30||height<24)return;
  ctx.font=noteFont;ctx.textAlign='center';ctx.textBaseline='middle';
  const maxText=width-18, lines=[];
  for(const row of rows) {
    let text='';
    for(const part of row) {
      const next=text?text+' '+part:part;
      if(text&&ctx.measureText(next).width>maxText){lines.push(text);text=part;}
      else text=next;
    }
    if(text)lines.push(text);
  }
  const maxLine=Math.max(...lines.map(text=>ctx.measureText(text).width));
  const w=Math.min(maxText,maxLine)+10, h=lines.length*16+4;
  if(h+4>height)return;
  const left=Math.max(4,Math.min(width-w-4,anchor[0]-w/2));
  // Reserve the timer/status above and camera controls below where stage height permits.
  const guard=Math.min(43,Math.max(2,(height-h)/2));
  const top=Math.max(guard,Math.min(height-h-guard,anchor[1]-10-h/2));
  ctx.fillStyle=pal.pillBg;ctx.strokeStyle=pal.pillBorder;ctx.lineWidth=1;
  ctx.beginPath();if(ctx.roundRect)ctx.roundRect(left,top,w,h,6);else ctx.rect(left,top,w,h);
  ctx.fill();ctx.stroke();ctx.fillStyle=color;
  lines.forEach((text,i)=>ctx.fillText(text,left+w/2,top+10+i*16,maxText));
}
function drawAnalogOhm(ctx, project, p, s, options) {
  if ((options.view?.zoom ?? 1) > 1.75) return;
  const pal=palette(Boolean(options.darkroom));
  const M=s.multiplier,tag=s.rangeLabel+' range';
  let rows,color=pal.primary;
  if(p.connection===0){
    rows=[[tag,'· Open circuit','· Needle ∞','· I = 0 mA']];color=pal.neutral;
  }else if(s.overrange){
    rows=[[tag+' over-range',p.connection===2&&s.needsZero?'· Disconnect resistor & short leads to zero':'· Increase zero-adjust resistance']];color=pal.danger;
  }else if(p.connection===1){
    if(s.physZeroed&&s.needsZero)rows=[[tag+' at 0 Ω mark','· Confirm zero']];
    else if(s.physZeroed)rows=[[tag+' zeroed','· R_int = '+s.internal.toFixed(M===100?0:2)+' kΩ']];
    else{rows=[[tag+' zeroing','· ΔI₀ = '+(s.zeroError>0?'+':'')+(s.zeroError*1000).toFixed(2)+' μA']];color=pal.accent;}
  }else if(s.needsZero){
    rows=[[tag+' not zeroed','· Short leads to zero']];color=pal.danger;
  }else if(Number.isFinite(s.indicated)){
    rows=[['Scale ≈',ohmDialEquation(s.dialScale,M)]];
    if(p.battery<1.495){
      const bias=(s.indicated/p.external-1)*100;
      rows.push(['Battery '+p.battery.toFixed(2)+' V','· Error vs. true '+(bias>0?'+':'')+bias.toFixed(1)+'%']);
      color=pal.accent;
    }
  }
  if(rows)ohmCaption(ctx,rows,project([1.70,0.82,0.82]),color,pal);
}

function drawBoyle(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const pz = 0.57 + 0.00265 * p.volume;
  // Keep compression arrow inside the clear cylinder head below the crosshead (z=2.71) so it never pierces the brass knob.
  if (p.volume <= 640) {
    const pTop = project([-0.61, 0, Math.min(2.60, pz + 0.36)]);
    const pFace = project([-0.61, 0, pz + 0.08]);
    arrow2D(ctx, pTop, pFace, pal.accent, 1.8, 7);
  }
  const pill = project([-0.61, 0, 3.28]);
  note(ctx, `p = ${s.pressure.toFixed(1)} kPa · pV = ${s.product.toFixed(2)} J`, pill[0], pill[1], pal.primary, "center", dark);
}

function drawIsochoric(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const anchor = project([-0.61, 0, 2.24]);
  note(ctx, `T = ${s.kelvin.toFixed(2)} K · p/T = ${s.ratio.toFixed(3)} kPa/K`, anchor[0], anchor[1], p.temp >= 60 ? pal.accent : pal.primary, "center", dark);
}

function drawPhotoelectric(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const hv = 0.4135667696 * p.frequency;
  const light = photoelectricLight(p.frequency);
  const lens = rigPoint(options,'Light source lens',[-1.7265,.3195,2.115]);
  const cathode = rigPoint(options,'Photocathode',[-1.265,0,1.33]);
  const collector = rigPoint(options,'Anode collector',[1.21,0,1.33]);
  const surface = [cathode[0],cathode[1],cathode[2]+.17];
  const beamStart = project(lens), incident = project(surface);
  if (!light.visible) {
    trace(ctx,[beamStart,incident],pal.secondary,[4,4],1.45);
    arrow2D(ctx,[.38*beamStart[0]+.62*incident[0],.38*beamStart[1]+.62*incident[1]],incident,pal.secondary,1.35,6);
  }
  const wavelength = `${light.wavelength.toFixed(0)} nm · ${light.band}${light.visible ? '' : ' ray (schematic)'}`;
  note(ctx,wavelength,beamStart[0]-7,beamStart[1]-9,light.visible ? pal.primary : pal.secondary,'right',dark);
  const top = project([.38,0,2.16]);
  const relation = Math.abs(hv-p.work)<1e-9 ? '=' : hv>p.work ? '>' : '<';
  note(ctx,`hν ${hv.toFixed(2)} ${relation} W ${p.work.toFixed(2)} eV`,top[0],top[1]-13,s.energy>0 ? pal.primary : pal.danger,'center',dark);
  if (s.energy > 0) {
    const a = project([cathode[0]+.10,cathode[1]-.18,cathode[2]+.22]);
    const b = project([collector[0]-.11,collector[1]-.18,collector[2]+.22]);
    arrow2D(ctx,a,b,pal.primary,1.65,7);
    note(ctx,'Photoelectrons · Cathode → Anode',(2*a[0]+b[0])/3,(a[1]+b[1])/2+20,pal.primary,'center',dark);
    note(ctx,`Eₖ,max ${s.energy.toFixed(2)} eV · U₀ ${s.stopping.toFixed(2)} V`,top[0],top[1]+9,pal.primary,'center',dark);
  } else {
    note(ctx,'Below threshold · Iₛ = 0 μA',top[0],top[1]+9,pal.danger,'center',dark);
  }
}

function drawDecay(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const halves = s.t / p.halfLife;
  const top = project([0, 0.35, 2.74]);
  note(ctx, `${halves.toFixed(2)} T½ · Left ${s.fraction.toFixed(1)}% · A = ${s.activity.toFixed(1)} Bq`, top[0], top[1], pal.primary, "center", dark);
}

function drawInstantVelocity(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const cx = -1.55 + s.position;
  // Photogate IR beams across G1 (-0.74) and G2 (+0.75)
  for (const gx of [-0.74, 0.75]) {
    const blocked = Math.abs(cx - gx) < 0.14;
    trace(ctx, [project([gx, -0.27, 0.90]), project([gx, 0.27, 0.90])], blocked ? pal.danger : pal.accent, blocked ? [] : [2, 3], blocked ? 2.2 : 1.2);
  }
  // Sampling interval Δx bracket on the track behind the cart
  const dxM = s.dx / 100;
  if (dxM > 0.03) {
    const a = project([cx - dxM, -0.34, 0.36]), b = project([cx, -0.34, 0.36]);
    trace(ctx, [a, b], pal.primary, [], 2.0);
    for (const [px, py] of [a, b]) trace(ctx, [[px, py - 4], [px, py + 4]], pal.primary, [], 1.3);
    note(ctx, `Δx = ${s.dx.toFixed(1)} cm`, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 16, pal.primary, "center", dark);
  }
  // Live velocity vector arrow above cart flag
  const vStart = project([cx, 0.04, 1.26]);
  const vEnd = project([cx + Math.min(0.75, 0.22 + s.speed * 0.25), 0.04, 1.26]);
  arrow2D(ctx, vStart, vEnd, pal.accent, 2.0, 8);
  note(ctx, `v_end = ${s.speed.toFixed(2)} m/s · ${s.mean===null?'Waiting for 2nd dot':'v_mid = '+s.mean.toFixed(2)+' m/s'}`, vEnd[0] + 6, vEnd[1] - 10, pal.accent, "left", dark);
}

function drawHooke(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const zTop = 2.44;
  const z0 = zTop - 0.022 * p.natural;
  const zCur = zTop - 0.022 * s.length;
  // Subtle natural-length reference tick on the left of the spring (keeps right-hand ruler unobstructed)
  trace(ctx, [project([-0.14, -0.04, z0]), project([0.32, -0.04, z0])], pal.construction, [3, 4], 1.1);
  if (s.extension > 0.4) {
    measure(ctx, project([0.05, -0.04, z0]), project([0.05, -0.04, zCur]), -44, `ΔL = ${s.extension.toFixed(2)} cm`, dark);
    const fStart = project([0.13, -0.04, zCur + 0.02]);
    const fEnd = project([0.13, -0.04, zCur + Math.min(0.55, 0.16 + s.force * 0.14)]);
    arrow2D(ctx, fStart, fEnd, pal.accent, 2.0, 7);
    const fBadge = project([0.13, -0.04, 2.74]);
    note(ctx, `F = kΔL = ${s.force.toFixed(2)} N`, fBadge[0], fBadge[1], pal.accent, "center", dark);
  } else {
    const ref = project([-0.16, -0.04, z0]);
    note(ctx, `Natural L₀ = ${p.natural.toFixed(1)} cm`, ref[0] - 6, ref[1], pal.primary, "right", dark);
  }
}

function drawLengthTools(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const tool = Math.round(p.tool);
  if (tool === 0) {
    const a = project([-1.13, -0.06, 1.18]), b = project([-1.13 + 0.095 * p.width, -0.06, 1.18]);
    trace(ctx, [a, b], pal.primary, [], 1.5);
    for (const [px, py] of [a, b]) trace(ctx, [[px, py - 4], [px, py + 4]], pal.primary, [], 1.2);
    note(ctx, `Div 1 mm · Est. ${s.reading.toFixed(1)} mm`, (a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 14, pal.primary, "center", dark);
  } else if (tool === 1) {
    const mainMm = Math.floor(p.width);
    const vernierTick = Math.round((s.reading - mainMm) * 10);
    const top = project([0.05, 0, 1.56]);
    note(ctx, `Main ${mainMm} mm + Vernier ${vernierTick}×0.1 = ${s.reading.toFixed(1)} mm`, top[0], top[1], pal.primary, "center", dark);
  } else {
    const micrometres = Math.round(s.reading * 1000);
    const halfMm = Math.floor(micrometres / 500) / 2;
    const drumDiv = (micrometres % 500) / 10;
    const top = project([-0.05, 0, 1.88]);
    note(ctx, `Sleeve ${halfMm.toFixed(1)} mm + Thimble ${drumDiv.toFixed(1)}×0.01 = ${s.reading.toFixed(3)} mm`, top[0], top[1], pal.primary, "center", dark);
  }
}

function drawResistivity(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  if ((options.view?.zoom ?? 1) > 2.2) return;
  const xStart = -2.06, xEnd = -2.06 + 3.9 * p.length;
  const a = project([xStart, 0.49, 1.14]), b = project([xEnd, 0.49, 1.14]);
  trace(ctx, [a, b], pal.primary, [], 1.6);
  trace(ctx, [project([xStart, 0.49, 0.86]), a], pal.construction, [2, 3], 1);
  trace(ctx, [project([xEnd, 0.49, 0.86]), b], pal.construction, [2, 3], 1);
  note(ctx, `L = ${p.length.toFixed(2)} m · R = ${s.resistance.toFixed(2)} Ω · ρ = ${s.rho.toFixed(2)} μΩ·m`, (a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 13, pal.primary, "center", dark);
}

function drawMultimeter(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  if ((options.view?.zoom ?? 1) > 2.0) return;
  const anchor = project([1.36, -0.14, 1.32]);
  const shown = s.dialText || '—';
  note(ctx, 'DMM · ' + shown, anchor[0], anchor[1], s.hasWarning ? pal.accent : pal.primary, 'center', dark);
}

function drawEmf(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  if ((options.view?.zoom ?? 1) > 2.0) return;
  const sx = 0.03 + 0.060 + 1.53 * (p.load / 30);
  const wTop = project([sx, 0.63, 1.44]), wTip = project([sx, 0.63, 1.22]);
  arrow2D(ctx, wTop, wTip, pal.accent, 1.6, 6);
  const badge = project([0.65, 0.63, 1.62]);
  note(ctx, `E = U(${s.voltage.toFixed(2)}V) + Uᵣ(${s.drop.toFixed(2)}V) · I = ${s.current.toFixed(2)} A`, badge[0], badge[1], pal.primary, "center", dark);
}

function drawTransformer(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  if ((options.view?.zoom ?? 1) > 2.0) return;
  // Subtle closed-core AC magnetic flux loop indicator
  const loop = [
    project([-0.94, 0.30, 0.60]), project([-0.94, 0.30, 1.72]),
    project([0.94, 0.30, 1.72]), project([0.94, 0.30, 0.60]),
    project([-0.94, 0.30, 0.60])
  ];
  trace(ctx, loop, dark ? "rgba(159,208,193,.32)" : "rgba(44,90,85,.24)", [4, 4], 1.25);
  arrow2D(ctx, project([-0.25, 0.30, 1.72]), project([0.25, 0.30, 1.72]), pal.primary, 1.6, 6);
  const top = project([0, 0.30, 2.02]);
  note(ctx, `N₁:N₂ = ${p.primary}:${p.secondary} · U₂ = ${s.voltage.toFixed(2)} V (${s.ratio >= 1 ? "Step-up" : "Step-down"})`, top[0], top[1], s.ratio >= 1 ? pal.accent : pal.primary, "center", dark);
}

function drawSensor(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  if ((options.view?.zoom ?? 1) > 2.0) return;
  // Ambient light rays hitting photoconductor proportional to illuminance
  const frac = Math.min(1, p.light / 1000);
  if (frac > 0.04) {
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.72 * frac;
    for (const dz of [-0.14, 0, 0.14]) {
      const a = project([-2.48, -0.30, 1.38 + dz]), b = project([-1.94, 0.10, 1.19 + dz * 0.7]);
      arrow2D(ctx, a, b, pal.accent, 1.4, 5.5);
    }
    ctx.restore();
  }
  const badge = project([0.52, -0.16, 1.84]);
  const on = s.current > 0;
  note(ctx, `Uₛ(${s.signal.toFixed(2)}V) ${on ? ">" : "≤"} U₀(${s.reference.toFixed(2)}V) · Relay ${on ? "closed (lamp ON)" : "open (lamp OFF)"}`, badge[0], badge[1], on ? pal.accent : pal.primary, "center", dark);
}

function drawLamp(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  if ((options.view?.zoom ?? 1) > 2.0) return;
  const top = project([0.18, 0.49, 1.72]);
  const hot = p.voltage >= 1.5;
  note(ctx, `U = ${p.voltage.toFixed(1)} V · R(U) = ${s.resistance.toFixed(1)} Ω · P = ${s.power.toFixed(2)} W`, top[0], top[1], hot ? pal.accent : pal.primary, "center", dark);
}

function drawOilFilm(ctx, project, p, s, options) {
  const dark = Boolean(options.darkroom), pal = palette(dark);
  const r = 0.675 * Math.sqrt(s.area / 111.1111);
  const pL = project([-r, 0, 0.50]), pR = project([r, 0, 0.50]);
  trace(ctx, [pL, pR], pal.primary, [3, 3], 1.35);
  for (const [px, py] of [pL, pR]) bubble(ctx, [px, py], 2.8, pal.primary);
  const badge = project([-1.08, 0.20, 2.08]);
  note(ctx, `S = ${s.area.toFixed(1)} cm² · d = V/S ≈ ${s.diameter.toFixed(2)} nm`, badge[0], badge[1], pal.primary, "center", dark);
}

const overlays = {
  pendulum: drawPendulum,
  projectile: drawProjectile,
  spring: drawSpring,
  instantVelocity: drawInstantVelocity,
  hooke: drawHooke,
  forceAddition: drawForceAddition,
  newton: drawNewton,
  friction: drawFriction,
  centripetal: drawCentripetal,
  momentum: drawMomentum,
  mechanicalEnergy: drawMechanicalEnergy,
  lengthTools: drawLengthTools,
  resistivity: drawResistivity,
  multimeter: drawMultimeter,
  emf: drawEmf,
  transformer: drawTransformer,
  sensor: drawSensor,
  lamp: drawLamp,
  oilFilm: drawOilFilm,
  refraction: (ctx, pr, p, s, o) => drawOptics(ctx, pr, p, s, o, false),
  totalReflection: (ctx, pr, p, s, o) => drawOptics(ctx, pr, p, s, o, true),
  doubleSlit: (ctx, pr, p, s, o) => drawFringeProfile(ctx, pr, p, s, o, true),
  diffraction: (ctx, pr, p, s, o) => drawFringeProfile(ctx, pr, p, s, o, false),
  travelingWave: drawTravelingWave,
  induction: drawInduction,
  capacitor: drawCapacitor,
  analogOhm: drawAnalogOhm,
  boyle: drawBoyle,
  isochoric: drawIsochoric,
  photoelectric: drawPhotoelectric,
  decay: drawDecay
};

/** Overlay coordinates use CSS pixels. The renderer provides Blender-world projection. */
function drawOverlay(ctx, project, kind, params, sample, options = {}) {
  if (!overlays[kind]) return;
  ctx.save();
  overlays[kind](ctx, project, params, sample, options);
  ctx.restore();
}

return {drawOverlay};
})();
