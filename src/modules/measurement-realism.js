modules["measurement-realism.js"]=(()=>{
// Seeded classroom examples of instrument readings and uncertainty.
// Perturbs primary instrument readings at each apparatus's real division and
// recomputes all dependent physical quantities so formula checks stay consistent.
const {wavelengthFromSpacing}=modules["slit-physics.js"];

const STORE_EN='physlab:realism:enabled:v1';
const STORE_SEED='physlab:realism:seed:v1';

let enabled=false;
let seed=4207;
try{
  enabled=localStorage.getItem(STORE_EN)==='1';
  const savedSeed=Number(localStorage.getItem(STORE_SEED));
  if(Number.isInteger(savedSeed)&&savedSeed>=1000&&savedSeed<=9999)seed=savedSeed;
}catch{}

function saveState(){
  try{
    localStorage.setItem(STORE_EN,enabled?'1':'0');
    localStorage.setItem(STORE_SEED,String(seed));
  }catch{}
}

// Fast FNV-1a 32-bit string hash
function hashStr(s){
  let h=2166136261>>>0;
  for(let i=0;i<s.length;i++){
    h^=s.charCodeAt(i);
    h=Math.imul(h,16777619);
  }
  return h>>>0;
}

// Deterministic Mulberry32 PRNG
function mulberry32(a){
  let t=a>>>0;
  return function(){
    t=(t+0x6D2B79F5)>>>0;
    let r=Math.imul(t^(t>>>15),1|t);
    r^=r+Math.imul(r^(r>>>7),61|r);
    return ((r^(r>>>14))>>>0)/4294967296;
  };
}

// Box-Muller standard normal sample
function gaussian(rng){
  const u1=Math.max(1e-7,rng());
  const u2=rng();
  return Math.sqrt(-2*Math.log(u1))*Math.cos(2*Math.PI*u2);
}

const rad=Math.PI/180, deg=180/Math.PI;

// Raw states feed animation and theoretical curves. These opt-in observations
// perturb named primary instrument readings and recompute dependent quantities once.
const observations = {
  pendulum: {
    note: 'Protractor reads to 0.1° and stopwatch to 0.001 s; horizontal displacement is recomputed from measured angle and length, and period includes repeatable timing offset.',
    read(p,s,measure) {
      const angle=measure('angle',s.angle,.1);
      const x=p.length*Math.sin(angle*rad);
      const period=Math.max(.05,measure('period',s.period,.001));
      return {...s,angle,x,displacement:x,period};
    }
  },
  projectile: {
    note: 'Two-axis scales read horizontal displacement and height to 0.01 m; initial release height and ground zero remain exact.',
    read(p,s,measure) {
      return {...s,x:Math.max(0,measure('x',s.x,.01)),y:s.t===0?p.height:Math.max(0,measure('y',s.y,.01))};
    }
  },
  spring: {
    note: 'Vertical scale reads displacement to 0.001 m and stopwatch reads period to 0.001 s, keeping SHM phase and potential baseline consistent.',
    read(p,s,measure) {
      return {...s,displacement:measure('displacement',s.displacement,.001),period:Math.max(.05,measure('period',s.period,.001))};
    }
  },
  instantVelocity: {
    note: 'Millimeter ruler reads tape span Δx to 0.01 cm; interval average velocity is recomputed from measured Δx and the sampling interval.',
    read(p,s,measure) {
      const dx=Math.max(0,measure('dx',s.dx,.01));
      const mean=s.mean===null?null:(s.dx>0?s.mean*(dx/s.dx):0);
      return {...s,dx,mean,position:Math.max(0,measure('position',s.position,.01))};
    }
  },
  hooke: {
    note: 'Scale reads spring extension in cm. Total length is natural length plus measured extension, and load is computed from the configured mass.',
    read(p,s,measure) {
      const extension=Math.max(0,measure('extension',s.extension,.01));
      return {...s,extension,length:s.natural+extension,calculated:extension>0?100*s.force/extension:null};
    }
  },
  forceAddition: {
    note: 'Force gauges read orthogonal components to 0.01 N; resultant magnitude and direction are recomputed from the same component pair.',
    read(p,s,measure) {
      if(s.resultant===0)return s;
      const horizontal=measure('horizontal',s.horizontal,.01);
      const vertical=measure('vertical',s.vertical,.01);
      const resultant=Math.hypot(horizontal,vertical);
      return {...s,horizontal,vertical,resultant,direction:resultant<1e-10?null:Math.atan2(vertical,horizontal)*deg};
    }
  },
  newton: {
    note: 'Acceleration is estimated from ticker-tape displacement and timing (0.01 m/s²); exact zero acceleration is preserved in static equilibrium.',
    read(p,s,measure) {
      if(s.acceleration===0)return s;
      const acceleration=measure('acceleration',s.acceleration,.01);
      return {...s,acceleration,position:s.t===0?0:Math.max(0,measure('position',s.position,.01)),speed:s.t===0?s.speed:Math.max(0,measure('speed',s.speed,.01))};
    }
  },
  mechanicalEnergy: {
    note: 'Millimeter ruler reads height to 0.01 m and tape speed is estimated to 0.01 m/s; kinetic, potential, and total mechanical energy are recomputed from the same reading pair.',
    read(p,s,measure) {
      const height=s.t===0?p.height:Math.max(0,Math.min(p.height,measure('height',s.height,.01)));
      const speed=s.t===0?0:Math.max(0,measure('speed',s.speed,.01));
      const kinetic=p.mass*speed*speed/2, potential=p.mass*p.gravity*height;
      return {...s,height,speed,kinetic,potential,energy:kinetic+potential};
    }
  },
  centripetal: {
    note: 'Stopwatch reads rotation period T to 0.01 s; linear speed, centripetal acceleration, and centripetal force are recomputed from T and configured m and r.',
    read(p,s,measure) {
      const period=Math.max(.05,measure('period',s.period,.01));
      const omega=2*Math.PI/period, speed=omega*p.radius, acceleration=speed*omega;
      return {...s,period,speed,acceleration,force:p.mass*acceleration};
    }
  },
  momentum: {
    note: 'Cart speeds are estimated independently from photogate readings. Individual momenta, total momentum, and kinetic energy are recomputed from the same speeds and masses.',
    read(p,s,measure) {
      const v1=measure('v1',s.v1,.001),v2=measure('v2',s.v2,.001);
      const p1=p.firstMass*v1,p2=p.secondMass*v2;
      return {...s,v1,v2,p1,p2,total:p1+p2,energy:(p.firstMass*v1*v1+p.secondMass*v2*v2)/2};
    }
  },
  lengthTools: {
    note: 'Introduces zero offset and last-digit estimation scatter at the active instrument\'s least count, updating the offset from true width accordingly.',
    read(p,s,measure) {
      const div=[.1,.1,.001][Math.round(p.tool)]||.1;
      const reading=Math.max(0,measure('reading',s.reading,div));
      return {...s,reading,difference:Number((reading-p.width).toFixed(3))};
    }
  },
  friction: {
    note: 'Spring scale reads friction force to 0.01 N; during sliding, acceleration and speed are recomputed from configured pull and measured friction.',
    read(p,s,measure) {
      if(s.friction===0)return s;
      const friction=Math.max(0,measure('friction',s.friction,.01));
      if(s.acceleration<=0)return {...s,friction};
      const acceleration=Math.max(0,(p.pull-friction)/p.mass);
      return {...s,friction,acceleration,speed:acceleration*s.t};
    }
  },
  capacitor: {
    note: 'Voltmeter reads capacitor voltage to 0.01 V and ammeter reads current to 0.01 mA; stored charge Q = CU is recomputed from the voltmeter reading.',
    read(p,s,measure) {
      const voltage=s.voltage===0?0:Math.max(0,Math.min(6,measure('voltage',s.voltage,.01)));
      const current=measure('current',s.current,.01);
      return {...s,voltage,current,charge:voltage*p.capacitance};
    }
  },
  resistivity: {
    note: 'Applies sample instrument bias to the voltage reading; resistance and resistivity are recomputed using configured test current, wire diameter, and length.',
    read(p,s,measure) {
      const voltage=Math.max(0,measure('voltage',s.voltage,.0001));
      const resistance=voltage/(p.testCurrent/1000);
      return {...s,voltage,resistance,rho:resistance*s.area/p.length};
    }
  },
  emf: {
    note: 'Voltmeter and ammeter are read independently. Internal voltage drop is configured EMF minus measured voltage, and load power is the product of both readings.',
    read(p,s,measure) {
      const voltage=Math.max(0,measure('voltage',s.voltage,.01));
      const current=Math.max(0,measure('current',s.current,.001));
      return {...s,voltage,current,drop:p.source-voltage,power:voltage*current};
    }
  },
  induction: {
    note: 'Galvanometer reads induced current to 0.01 mA and induced EMF is scaled by the 20 Ω total loop resistance; exact zero is preserved at rest.',
    read(p,s,measure) {
      if(s.current===0)return s;
      const current=measure('current',s.current,.01);
      return {...s,current,emf:current*20};
    }
  },
  transformer: {
    note: 'AC voltmeter reads secondary voltage to 0.01 V; secondary and primary currents are recomputed from the 100 Ω load and turns ratio.',
    read(p,s,measure) {
      const voltage=Math.max(0,measure('voltage',s.voltage,.01));
      const secondaryI=10*voltage;
      return {...s,voltage,secondaryI,primaryI:secondaryI*s.ratio};
    }
  },
  sensor: {
    note: 'Voltmeter reads divider signal voltage to 0.01 V and photoresistor resistance is back-calculated from the divider formula; comparator threshold and switching logic stay consistent.',
    read(p,s,measure) {
      const signal=Math.max(0,Math.min(p.supply-.001,measure('signal',s.signal,.01)));
      const resistance=3.3*signal/(p.supply-signal);
      return {...s,signal,resistance};
    }
  },
  lamp: {
    note: 'Configured voltage remains exact while ammeter readings determine filament resistance and power at nonzero voltage; cold resistance is retained at 0 V.',
    read(p,s,measure) {
      const current=Math.max(0,measure('current',s.current,.001));
      return {...s,current,resistance:current>0?p.voltage/current:s.resistance,power:p.voltage*current};
    }
  },
  refraction: {
    note: 'Using the configured angle of incidence as reference, the protractor reads the refracted angle, and both sines and their ratio are recomputed.',
    read(p,s,measure) {
      const refracted=Math.max(.05,Math.min(89.9,measure('refracted',s.refracted,.01)));
      const sinr=Math.sin(refracted*rad);
      return {...s,refracted,sinr,ratio:s.sini/sinr};
    }
  },
  doubleSlit: {
    note: 'Micrometer eyepiece reads the five-fringe span to 0.01 mm, divides by 5 for mean fringe spacing, and recomputes wavelength from that value.',
    read(p,s,measure) {
      const span=Math.max(.01,measure('span',s.span,.01));
      const spacing=span/5;
      return {...s,span,spacing,measured:wavelengthFromSpacing(spacing,p.gap,p.distance)};
    }
  },
  oilFilm: {
    note: 'Grid squares estimate oil film area S to 0.5 cm²; equivalent film thickness is recomputed from pure oleic acid volume V and measured area S.',
    read(p,s,measure) {
      const area=Math.max(1,measure('area',s.area,.5));
      return {...s,area,diameter:s.volume*.001/area*1e7};
    }
  },
  boyle: {
    note: 'Pressure gauge provides sample readings in kPa. Total volume includes tube dead volume, and pV products are recomputed from the same gauge reading.',
    read(p,s,measure) {
      const pressure=Math.max(.1,measure('pressure',s.pressure,.01));
      return {...s,pressure,product:pressure*s.totalVolume/1000,apparentProduct:pressure*p.volume/1000};
    }
  },
  diffraction: {
    note: 'Micrometer head reads central maximum width W to 0.001 mm; first-minimum position and diffraction angle are recomputed from W/2 and screen distance.',
    read(p,s,measure) {
      const width=Math.max(.002,measure('width',s.width,.001));
      const minimum=width/2;
      return {...s,width,minimum,angle:Math.atan(minimum/(p.distance*1000))*deg};
    }
  },
  travelingWave: {
    note: 'Scale reads tracer displacement to 0.01 cm and stopwatch reads period to 0.01 s; wave speed is recomputed from λ/T.',
    read(p,s,measure) {
      const period=Math.max(.05,measure('period',s.period,.01));
      return {...s,displacement:measure('displacement',s.displacement,.01),period,velocity:p.lambda/period};
    }
  },
  totalReflection: {
    note: 'Optical power meter reads reflectance R to 0.1% with transmittance T = 100% − R conserving energy; exact total internal reflection is preserved at and above the critical angle.',
    read(p,s,measure) {
      if(s.total)return s;
      const reflectance=Math.max(0,Math.min(100,measure('reflectance',s.reflectance,.1)));
      return {...s,reflectance,transmittance:100-reflectance};
    }
  },
  photoelectric: {
    note: 'Stopping potential and saturation photocurrent are estimated to 0.001 units, keeping max kinetic energy synced with stopping potential; exact zero is preserved below threshold.',
    read(p,s,measure) {
      if(s.energy===0)return s;
      const stopping=Math.max(0,measure('stopping',s.stopping,.001));
      const current=Math.max(0,measure('current',s.current,.001));
      return {...s,energy:stopping,stopping,current};
    }
  },
  isochoric: {
    note: 'Computes p/T from the pressure gauge reading and configured thermodynamic temperature, using the fixed Celsius-to-Kelvin offset.',
    read(p,s,measure) {
      const pressure=Math.max(.1,measure('pressure',s.pressure,.01));
      return {...s,pressure,ratio:pressure/s.kelvin};
    }
  },
  decay: {
    note: 'Parent nuclei count includes repeatable Poisson counting fluctuations (±√N); activity and remaining fraction are recomputed from the same observed count.',
    read(p,s,measure,poisson) {
      const remaining=Math.max(0,Math.min(p.initial,poisson('remaining',s.remaining,.1)));
      return {...s,remaining,activity:Math.LN2*remaining/p.halfLife,fraction:100*remaining/p.initial};
    }
  }
};
const exactNotes={
  analogOhm:'Needle deflection, movement current, and nonlinear scale share one exact circuit solution. Open, shorted, range-switch, and zero-adjust states follow the live wiring.',
  multimeter:'Meter display is determined by the active dial mode, jack wiring, range, and least count, preserving overrange, polarity, and fuse states.'
};

function isRealismEnabled(){return enabled;}
// Replay affects the current bench only. Explicit settings controls retain their persistence.
function restoreRealismSession(on,value){
  if(typeof on!=='boolean'||!Number.isInteger(value)||value<1000||value>9999)return;
  enabled=on;seed=value;
}
function getRealismSeed(){return seed;}
function setRealismEnabled(next){enabled=Boolean(next);saveState();}
function setRealismSeed(val){
  const n=Math.round(Number(val));
  if(Number.isFinite(n)){seed=Math.max(1000,Math.min(9999,n));saveState();}
  return seed;
}
function rerollRealismSeed(){
  seed=1000+Math.floor(Math.random()*9000);
  saveState();
  return seed;
}
function realismNote(kind){
  return observations[kind]?.note||exactNotes[kind]||'This experiment follows the apparatus model and its built-in reading rules.';
}

function applyMeasurementRealism(kind, exp, params, sample){
  const observation=observations[kind];
  if(!enabled||!observation||!sample)return sample;
  // The same instrument retains its calibration across measurements; a paused
  // reading is repeatable for the same seed, settings and 50 ms time bucket.
  const instrument=seed+'|'+kind+'|';
  const conditions=exp.params.map(field=>params[field.key]??field.default).join(',');
  const reading=conditions+'|'+Math.round((sample.t??0)*20)+'|';
  const clip=z=>Math.max(-2.5,Math.min(2.5,z));
  function measure(key,value,division){
    if(value===0||!Number.isFinite(value))return value;
    const scale=gaussian(mulberry32(hashStr('scale|'+instrument+key)));
    const estimate=gaussian(mulberry32(hashStr('read|'+instrument+reading+key)));
    // Illustrative scale calibration (0.15% per standard deviation) and a
    // reading uncertainty expressed in this instrument's displayed division.
    const valueInDivisions=value*(1+.0015*clip(scale))/division+.5*clip(estimate);
    return Math.round(valueInDivisions)*division||0;
  }
  function poisson(key,value,division){
    if(value<=0||!Number.isFinite(value))return 0;
    const z=clip(gaussian(mulberry32(hashStr('pois|'+instrument+reading+key))));
    const noisy=value+z*Math.sqrt(Math.max(1,value))*.35;
    return Math.max(0,Math.round(noisy/division)*division);
  }
  return observation.read(params,sample,measure,poisson);
}

return {
  isRealismEnabled, getRealismSeed, setRealismEnabled, setRealismSeed, restoreRealismSession,
  rerollRealismSeed, realismNote, applyMeasurementRealism
};
})();
