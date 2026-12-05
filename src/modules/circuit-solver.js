modules["circuit-solver.js"]=(()=>{
// Steady DC network. Ideal copper wires and the closed switch form equipotential
// nodes. The cell is an ideal voltage source in series with its internal resistor.
const circuitDefaults = {emf:3, internal:1, load:10, ammeter:0.1, voltmeter:3000};
const circuitPins = ['BP','BN','SL','SR','AP','AN','LP','LN','VP','VN'];
const seriesPath = [['BP','SL'],['SR','AP'],['AN','LP'],['LN','BN']];
const circuitPresets = {
  terminal:[...seriesPath,['VP','BP'],['VN','BN']],
  load:[...seriesPath,['VP','LP'],['VN','LN']]
};

function wiredNodes(wires,closed) {
  const group = new Map(circuitPins.map(pin => [pin,pin]));
  const attached = new Set();
  function find(pin) {
    while (group.get(pin) !== pin) pin = group.get(pin);
    return pin;
  }
  function join(a,b) {
    const first = find(a), second = find(b);
    if (first !== second) group.set(first < second ? second : first, first < second ? first : second);
  }
  for (const wire of wires) {
    if (!Array.isArray(wire) || wire.length !== 2 || wire.some(pin => !group.has(pin))) throw new Error('Unknown terminal');
    if (wire[0] === wire[1]) continue;
    attached.add(wire[0]); attached.add(wire[1]); join(...wire);
  }
  if (closed) join('SL','SR');
  const node = Object.fromEntries(circuitPins.map(pin => [pin,find(pin)]));
  return {node,attached};
}

// Modified nodal analysis adds the branch current of the ideal source to the
// node voltages. Partial pivoting also handles the zero diagonal in its row.
function linearSolve(matrix) {
  const n = matrix.length;
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let i = c+1; i < n; i++) if (Math.abs(matrix[i][c]) > Math.abs(matrix[pivot][c])) pivot = i;
    if (Math.abs(matrix[pivot][c]) < 1e-14) throw new Error('Circuit equations cannot be solved');
    [matrix[c],matrix[pivot]] = [matrix[pivot],matrix[c]];
    for (let i = c+1; i < n; i++) {
      const factor = matrix[i][c] / matrix[c][c];
      if (!factor) continue;
      for (let j = c; j <= n; j++) matrix[i][j] -= factor * matrix[c][j];
    }
  }
  const result = new Array(n).fill(0);
  for (let i = n-1; i >= 0; i--) {
    let v = matrix[i][n];
    for (let j = i+1; j < n; j++) v -= matrix[i][j] * result[j];
    result[i] = v / matrix[i][i];
  }
  return result;
}

function solveCircuit(settings,wires,closed) {
  const p = {...circuitDefaults,...settings};
  if (!Number.isFinite(p.emf) || ['internal','load','ammeter','voltmeter'].some(key => !Number.isFinite(p[key]) || p[key] <= 0)) throw new Error('Resistances must be positive and EMF must be finite');
  const {node,attached} = wiredNodes(wires,closed);
  const core = 'cell-internal', ground = node.BN;
  const resistors = [[core,node.BP,p.internal],[node.LP,node.LN,p.load],[node.AP,node.AN,p.ammeter],[node.VP,node.VN,p.voltmeter]];
  const edges = [...resistors,[core,ground]];
  const active = new Set([ground]);
  // Components isolated from the cell have no reference potential. Exclude them
  // from the linear system and do not present a disconnected meter as a reading.
  for (const point of active) for (const [a,b] of edges) {
    if (point === a) active.add(b);
    if (point === b) active.add(a);
  }
  const nodes = [...active].filter(key => key !== ground);
  const index = new Map(nodes.map((key,i) => [key,i]));
  const branch = nodes.length, n = branch+1;
  const matrix = Array.from({length:n},() => new Array(n+1).fill(0));
  // Solve currents in units of 1 V / referenceResistance. Uniform changes to all
  // resistance units must not turn the same well-conditioned topology singular.
  const activeResistances = resistors.filter(([a,b]) => active.has(a) && a !== b).map(row => row[2]);
  const referenceResistance = Math.sqrt(Math.min(...activeResistances))*Math.sqrt(Math.max(...activeResistances));
  for (const [a,b,R] of resistors) {
    if (!active.has(a) || a === b) continue;
    const i = index.get(a), j = index.get(b), g = referenceResistance / R;
    if (!Number.isFinite(g) || g === 0) throw new RangeError('Resistance span exceeds numerical range');
    if (a !== ground) matrix[i][i] += g;
    if (b !== ground) matrix[j][j] += g;
    if (a !== ground && b !== ground) { matrix[i][j] -= g; matrix[j][i] -= g; }
  }
  const k = index.get(core);
  matrix[k][branch] = 1; matrix[branch][k] = 1; matrix[branch][n] = p.emf;
  const solution = linearSolve(matrix);
  const potential = key => key === ground ? 0 : solution[index.get(key)];
  if (!solution.every(Number.isFinite)) throw new RangeError('Circuit solution exceeds numerical range');
  const diff = (a,b) => {
    const left = potential(node[a]), right = potential(node[b]), delta = left-right;
    const roundoff = 8*Number.EPSILON*Math.max(Math.abs(left),Math.abs(right));
    return Math.abs(delta) <= roundoff ? 0 : delta;
  };
  const amps = (value,resistance) => {
    const result = value/resistance;
    if (!Number.isFinite(result)) throw new RangeError('Current exceeds numerical range');
    return result === 0 ? 0 : result;
  };
  const connected = (a,b) => attached.has(a) && attached.has(b) && active.has(node[a]);
  const ammeter = connected('AP','AN'), voltmeter = connected('VP','VN');
  return {current:ammeter ? amps(diff('AP','AN'),p.ammeter) : null, voltage:voltmeter ? diff('VP','VN') : null,
    sourceCurrent:amps(-solution[branch],referenceResistance), loadCurrent:active.has(node.LP) ? amps(diff('LP','LN'),p.load) : 0,
    terminalVoltage:diff('BP','BN'),connected:{ammeter,voltmeter},shorted:node.BP === node.BN,
    topology:circuitPins.map(pin => node[pin]).join('/'), ammeterShorted:node.AP === node.AN, voltmeterShorted:node.VP === node.VN};
}

return {circuitDefaults, circuitPins, circuitPresets, solveCircuit};
})();
