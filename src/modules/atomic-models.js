modules["atomic-models.js"]=(()=>{
// Hydrogen I, gross structure in vacuum. R_H includes the electron-proton reduced mass.
const hydrogenRydberg=10967758.34; // m⁻¹
const hcEVnm=1239.841984332;
const spectralSeries=[
  {to:1,name:'Lyman series',band:'UV'},
  {to:2,name:'Balmer series',band:'Visible / Near-UV'},
  {to:3,name:'Paschen series',band:'IR'}
];
function hydrogenLine(series=1,order=1,absorb=false){
  const lower=spectralSeries[series].to,upper=lower+order;
  const waveNumber=hydrogenRydberg*(1/lower**2-1/upper**2);
  const wavelength=1e9/waveNumber;
  return {lower,upper,from:absorb?lower:upper,to:absorb?upper:lower,
    wavelength,energy:hcEVnm/wavelength,frequency:299792458*waveNumber,
    band:wavelength<380?'UV':wavelength>780?'IR':'Visible'};
}
const nuclearChannels=[
  {kind:'α',parent:'²¹⁰Po',daughter:'²⁰⁶Pb',a:210,z:84,da:206,dz:82,products:'⁴He (α particle)',detail:'The parent nucleus emits a helium nucleus consisting of two protons and two neutrons.'},
  {kind:'β⁻',parent:'¹⁴C',daughter:'¹⁴N',a:14,z:6,da:14,dz:7,products:'e⁻ + antineutrino',detail:'A neutron converts into a proton while emitting an electron and an electron antineutrino.'},
  {kind:'γ',parent:'¹²C*',daughter:'¹²C',a:12,z:6,da:12,dz:6,products:'γ photon',detail:'An excited carbon nucleus emits a photon to reach its ground state; proton and neutron counts stay unchanged.'}
];
const sampleCache=new Map();
function lifetimes(count,seed){
  const key=count+'/'+seed;
  if(sampleCache.has(key))return sampleCache.get(key);
  let state=(7541+seed*114007+count*17)>>>0;
  const values=Array.from({length:count},()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return -Math.log((state+.5)/4294967296)/Math.LN2;
  }).sort((a,b)=>a-b);
  if(sampleCache.size>=4)sampleCache.delete(sampleCache.keys().next().value);
  sampleCache.set(key,values);
  return values;
}
function decayPopulation(count,periods,seed=1){
  const times=lifetimes(count,seed),elapsed=Math.max(0,periods);
  let lo=0,hi=count;
  while(lo<hi){
    const mid=(lo+hi)>>>1;
    if(times[mid]<=elapsed)lo=mid+1;
    else hi=mid;
  }
  return {parent:count-lo,daughter:lo,expected:count*2**(-elapsed),elapsed};
}

return {spectralSeries, hydrogenLine, nuclearChannels, decayPopulation};
})();
