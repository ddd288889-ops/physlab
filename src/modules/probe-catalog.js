modules["probe-catalog.js"]=(()=>{
const {mechanicsProbes}=modules["probe-mechanics.js"];
const {electricProbes}=modules["probe-electric.js"];
const {opticalProbes}=modules["probe-optics.js"];
const {microProbes}=modules["probe-micro.js"];
const {hydrogenProbe, nuclideProbe}=modules["atomic-probes.js"];
const {probeExamLinks}=modules["probe-guangxi.js"];

const lawProbes={...mechanicsProbes,...electricProbes,...opticalProbes,...microProbes,
  photoelectric:[...microProbes.photoelectric,hydrogenProbe],decay:[...microProbes.decay,nuclideProbe]};
function probeReferences(lab){return probeExamLinks[lab]||[];}

function probeNumber(value){
  if(!Number.isFinite(value))return '—';
  if(value===0)return '0';
  if(Math.abs(value)<.001||Math.abs(value)>=1e6){
    const [n,e]=value.toExponential(3).split('e');
    return Number(n)+'×10'+String(Number(e)).split('').map(c=>c==='-'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('');
  }
  return String(Number(value.toPrecision(5)));
}
function probeTick(c,index){
  return Number(Math.min(c.max,c.min+index*c.step).toPrecision(13));
}

return {lawProbes, probeReferences, probeNumber, probeTick};
})();
