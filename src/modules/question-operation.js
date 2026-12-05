modules["question-operation.js"]=(()=>({
  operationNumber:n=>Number.isFinite(n)?(n===0?"0":Math.abs(n)<1e-4||Math.abs(n)>=1e6?n.toExponential(3):String(Number(n.toPrecision(5)))):"—"
}))();
