modules["knowledge-math.js"]=(()=>{
// Exact cardinal angles on the instrument's angular scale; preserve small values elsewhere.
function cosineTurns(turns) {
  const quarters = turns * 4;
  if (Number.isInteger(quarters)) return [1, 0, -1, 0][((quarters % 4) + 4) % 4];
  return Math.cos(2 * Math.PI * turns);
}
function sineTurns(turns) {
  const quarters = turns * 4;
  if (Number.isInteger(quarters)) return [0, 1, 0, -1][((quarters % 4) + 4) % 4];
  return Math.sin(2 * Math.PI * turns);
}

return {cosineTurns, sineTurns};
})();
