modules["catalog.js"]=(()=>{
const {experiments, simulate}=modules["physics.js"];
const {corePoses}=modules["core-pose.js"];
const {mechanics}=modules["mechanics.js"];
const {electricity}=modules["electricity.js"];
const {lightHeat}=modules["light-heat.js"];
const {analogOhm}=modules["analog-ohm.js"];
const {setMotionCurves}=modules["motion-curves.js"];

const field=(key,label,symbol,unit,digits=2)=>({key,label,symbol,unit,digits});
const core = {
  pendulum:{course:'Elective Physics I',metrics:[field('angle','Angle','θ','°',1),field('period','Theoretical Period','T','s',3),field('speed','Bob Speed','v','m/s'),field('displacement','Horizontal Displacement','x','m',3)]},
  projectile:{course:'Core Physics II',metrics:[field('y','Height','y','m'),field('x','Horizontal Displacement','x','m'),field('velocity','Vertical Velocity','vᵧ','m/s'),field('speed','Speed','v','m/s')]},
  spring:{course:'Extended Labs',metrics:[field('displacement','Displacement','x','m',3),field('period','Theoretical Period','T','s',3),field('velocity','Instantaneous Velocity','v','m/s'),field('kinetic','Kinetic Energy','Eₖ','J',3)]}
};
const catalog={...Object.fromEntries(Object.keys(core).map(id=>[id,{...experiments[id],...core[id],sample:(p,t)=>simulate(id,p,t),pose:corePoses[id]}])),...mechanics,...electricity,...lightHeat,analogOhm};
setMotionCurves(catalog);
const subjects={
  'Mechanics':{icon:'mechanics',tint:'#a9c3a3'},'Electricity & Magnetism':{icon:'bolt',tint:'#d6b46e'},'Optics & Waves':{icon:'optics',tint:'#ab9fc8'},'Thermodynamics':{icon:'heat',tint:'#d2907b'},'Modern Physics':{icon:'atom',tint:'#93b1c6'},'Measurement & Instruments':{icon:'ruler',tint:'#8fbcb0'}
};
const englishNames={
 pendulum:'Simple Pendulum', projectile:'Projectile Motion',spring:'Spring Oscillator',instantVelocity:'Instantaneous Velocity',hooke:'Hooke’s Law',forceAddition:'Vector Addition',newton:'Newton’s Second Law',mechanicalEnergy:'Mechanical Energy',centripetal:'Centripetal Force',momentum:'Momentum Conservation',lengthTools:'Length Measurement',friction:'Sliding Friction',capacitor:'Capacitor',resistivity:'Resistivity',multimeter:'Multimeter',analogOhm:'Analog Ohmmeter',emf:'Electromotive Force',induction:'Electromagnetic Induction',transformer:'Transformer',sensor:'Sensor Control',lamp:'Filament Lamp',refraction:'Refraction',doubleSlit:'Double-slit Interference',oilFilm:'Oil Film',boyle:'Boyle’s Law',diffraction:'Diffraction',travelingWave:'Traveling Wave',totalReflection:'Total Internal Reflection',photoelectric:'Photoelectric Effect',isochoric:'Isochoric Process',decay:'Radioactive Decay'
};
// The order and grouping follow the six core and elective physics modules.
const curriculumNames={
  instantVelocity:'Measuring Instantaneous Velocity in Linear Motion',hooke:'Investigating Spring Force and Extension',
  forceAddition:'Investigating Vector Addition of Concurrent Forces',newton:'Investigating Acceleration, Net Force, and Mass',
  mechanicalEnergy:'Verifying Conservation of Mechanical Energy',projectile:'Investigating Projectile Motion',centripetal:'Investigating Centripetal Force vs. Radius, Angular Speed, and Mass',
  capacitor:'Observing Capacitor Charging and Discharging',lengthTools:'Precision Length Measurement and Instrument Selection',resistivity:'Measuring Electrical Resistivity of a Metal Wire',
  multimeter:'Measuring Electrical Quantities with a Multimeter',emf:'Measuring Electromotive Force and Internal Resistance',
  momentum:'Verifying Conservation of Momentum',pendulum:'Measuring Gravitational Acceleration with a Simple Pendulum',refraction:'Measuring the Refractive Index of Glass',doubleSlit:'Measuring the Wavelength of Light via Double-Slit Interference',
  induction:'Investigating Factors Affecting Induced Current Direction',transformer:'Investigating Transformer Voltage and Turns Ratio',sensor:'Building an Automatic Control Circuit with Sensors',
  oilFilm:'Estimating Molecular Diameter with the Oil-Film Method',boyle:'Investigating Pressure and Volume of an Isothermal Gas',
};
const requiredIds=new Set(Object.keys(curriculumNames));
function curriculumTitle(id){return curriculumNames[id]||'';}
const labTitles={pendulum:'Measuring g with a Simple Pendulum',projectile:'Investigating Projectile Motion'};

function validExperimentTime(seconds){
  return Number.isFinite(seconds)&&seconds>=0&&Number.isSafeInteger(Math.trunc(seconds*10000));
}
return {catalog, subjects, englishNames, requiredIds, curriculumTitle, labTitles, validExperimentTime};
})();
