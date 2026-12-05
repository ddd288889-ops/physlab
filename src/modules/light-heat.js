modules["light-heat.js"]=(()=>{
const {sampleDoubleSlit, sampleSingleSlit}=modules["slit-physics.js"];
const {poseSlitScreen, spectrum, color}=modules["optical-screen.js"];

const pi = Math.PI;
const rad = d => d * pi / 180;
const deg = r => r * 180 / pi;
const param = (key, label, symbol, min, max, step, initial, unit, digits = 0) => ({key, label, symbol, min, max, step, default:initial, unit, digits});
const metric = (key, label, symbol, unit, digits = 2) => ({key, label, symbol, unit, digits});
const guide = (objective, steps, formula, note) => ({objective, steps, formula, note});
const optical = 'Optics & Waves', thermal = 'Thermodynamics', modern = 'Modern Physics';
const elective1 = 'Elective Physics I', elective3 = 'Elective Physics III', extended = 'Extended Labs';
const refrIndex = () => param('index','Glass Refractive Index','n',1.3,1.8,.01,1.5,'',2);
const waveLength = () => param('wavelength','Wavelength','λ',400,700,5,540,'nm');
const screenDistance = () => param('distance','Slit-to-Screen Distance','L',.5,2,.05,1,'m',2);
function photoelectricLight(frequency) {
  const wavelength = 2997.92458 / frequency;
  const band = wavelength < 380 ? 'UV' : wavelength > 750 ? 'IR' : 'Visible';
  return {wavelength, band, visible:band === 'Visible'};
}
function segment(nodes, key, x1, z1, x2, z2){
  const object = nodes[key];
  if(!object) return;
  object.position.x = (x1+x2)/2;
  object.position.z = (z1+z2)/2;
  object.rotation.y = Math.atan2(x2-x1,z2-z1);
  object.scale.z *= Math.hypot(x2-x1,z2-z1);
}
function opticsPose(nodes,p,s,internal){
  const z = 1.68, i=rad(p.angle), r=rad(s.refracted);
  const x1 = -1.1*Math.sin(i), z1=z+(internal?-1:1)*1.1*Math.cos(i);
  segment(nodes,'incidentRay',x1,z1,0,z);
  if(nodes.laserHead){
    nodes.laserHead.position.x = x1;
    nodes.laserHead.position.z = z1;
    nodes.laserHead.rotation.y = internal ? i : -i;
  }
  if(internal){
    segment(nodes,'reflectedRay',0,z,1.1*Math.sin(i),z-1.1*Math.cos(i));
    nodes.transmittedRay.visible = !s.total;
    if(!s.total) segment(nodes,'transmittedRay',0,z,1.1*Math.sin(r),z+1.1*Math.cos(r));
    nodes.reflectedRay.color = color([.73,.98,.48],Math.max(.19,Math.sqrt(s.reflectance/100)));
    nodes.transmittedRay.color = color([.73,.98,.48],Math.sqrt(s.transmittance/100));
  } else {
    const depth=.8, exit=depth*Math.tan(r);
    segment(nodes,'transmittedRay',0,z,exit,z-depth);
    const visibleLength=Math.min(.63,(z-depth-.39)/Math.cos(i));
    segment(nodes,'exitRay',exit,z-depth,exit+visibleLength*Math.sin(i),z-depth-visibleLength*Math.cos(i));
  }
}
function gasPose(nodes,p,s,constantVolume){
  const height=constantVolume ? 1.50 : .00265*p.volume;
  const radiusFactor=constantVolume ? Math.sqrt(p.volume/400) : 1;
  if(constantVolume){
    nodes.vesselShell.scale.x *= radiusFactor;
    nodes.vesselShell.scale.y *= radiusFactor;
    const length=.079*(p.temp+40)/10;
    nodes.temperatureColumn.scale.z *= Math.max(.006,length);
    nodes.temperatureColumn.position.z = .665+length/2;
    nodes.heater.color = color([1,.34,.16],.25+.75*(p.temp+40)/190);
  } else {
    // Match the lower piston face to the calibrated cylinder volume.
    nodes.piston.position.z = .51+height+.06;
    const lower=nodes.piston.position.z+.053,upper=2.84;
    nodes.rod.scale.z *= Math.max(.015,upper-lower);
    nodes.rod.position.z = (upper+lower)/2;
  }
  nodes.needle.rotation.y = rad(-65+130*s.pressure/180);
  const temp=constantVolume ? p.temp+273.15 : p.temp;
  for(let i=0;i<18;i++){
    const n=nodes['molecule'+i];
    const phase=s.t*Math.sqrt(temp/300)*1.9;
    const r=.44*radiusFactor*Math.cos(i*1.1+.22*phase);
    const a=i*1.89+phase*(1+i%4*.12);
    n.position.x=-.61+r*Math.sin(a);
    n.position.y=r*Math.cos(a);
    n.position.z=.57+(height-.12)*(.5+.49*Math.sin(i*2.29+phase*(1+i%3*.21)));
  }
}
const lightHeat = {
  refraction:{
    name:'Measuring the Refractive Index of Glass', category:optical,course:elective1,
    description:'Observe light bending through a parallel glass slab and measure its refractive index from angles of incidence and refraction.',
    params:[param('angle','Angle of Incidence','i',5,75,1,45,'°'),refrIndex()],sweep:'angle',
    metrics:[metric('refracted','Angle of Refraction','r','°'),metric('sini','Sine of Incidence','sin i','',3),metric('sinr','Sine of Refraction','sin r','',3),metric('ratio','Sine Ratio','n','',3)],
    guide:guide('Measure the refractive index of glass from multiple pairs of angles.',['Set the angle of incidence to 20° and read both the incident and refracted angles relative to the normal.','Keep the glass unchanged and repeat at 10° intervals.','Compute sin i / sin r for each pair and compare the results.'],'n = sin i / sin r','All angles are measured from the normal to the interface. The refractive index of air is taken as 1.'),
    sample(p,t){const sini=Math.sin(rad(p.angle)),sinr=sini/p.index;return {t,sini,sinr,refracted:deg(Math.asin(sinr)),ratio:sini/sinr};},
    pose(n,p,s){opticsPose(n,p,s,false);}
  },
  doubleSlit:{
    name:'Measuring Wavelength by Double-Slit Interference',category:optical,course:elective1,
    description:'Inspect double-slit interference fringes and determine monochromatic wavelength from bright-fringe spacing.',
    params:[waveLength(),param('gap','Slit Separation','d',.12,.40,.01,.20,'mm',2),screenDistance()],sweep:'gap',
    metrics:[metric('spacing','Fringe Spacing','Δx','mm',3),metric('span','Five Fringe Spacings','5Δx','mm',3),metric('measured','Inferred Wavelength','λ','nm',1)],
    guide:guide('Determine the wavelength of monochromatic light from the bright-fringe spacing of an interference pattern.',['Set the wavelength and record slit separation d and screen distance L. Zoom into the interference screen to read its millimeter scale.','Locate six consecutive bright fringes near the center, read the positions of the 1st and 6th fringe centers, and divide the span by 5 to obtain Δx.','Convert Δx, d, and L to meters, calculate λ = dΔx/L, and convert to nanometers. Repeat at a different screen distance and compare with the configured wavelength.'],'Δx = λL/d','The screen scale auto-ranges to fit the fringe spacing; take readings directly from the millimeter scale. Modeled as far-field narrow slits of equal intensity.'),
    sample:sampleDoubleSlit,
    pose(n,p,s){poseSlitScreen(n,p,s,true);}
  },
  oilFilm:{
    name:'Estimating Molecular Size via Oil Film',category:thermal,course:elective3,
    description:'Spread diluted oleic acid into a monolayer film and estimate molecular diameter from volume and film area.',
    params:[param('fraction','Oleic Acid Volume Fraction','φ',.02,.15,.01,.10,'%',2),param('drops','Drops per Milliliter','N',35,70,1,50,'drops'),param('count','Drops Added','q',1,2,1,1,'drops'),{...param('filmProgress','Film Spreading Progress','',0,100,1,100,'%'),practicalOnly:true}],sweep:'fraction',
    metrics:[metric('area','Film Area','S','cm²',1),metric('volume','Pure Oleic Acid Volume','V','μL',3),metric('diameter','Equivalent Film Thickness','V/S','nm',2)],
    guide:guide('Estimate the size of an oleic acid molecule from macroscopic volume and surface area.',['Record drops per mL (N), drops added (q), and oleic acid volume fraction. Write the percentage as a decimal φ and compute pure oleic acid volume V = qφ/N (mL).','Rotate the apparatus near a top-down view. Estimate the area S using the 1 cm² grid, combining partial edge squares by covered area.','Convert V to cm³, compute V/S in cm, and multiply by 10⁷ to get nanometers. Change the drop count and compare both grid-based estimates.'],'V = qφ/N (mL),  d = V/S','V/S represents molecular diameter only after the alcohol evaporates and the film fully spreads into a monolayer. During spreading, V/S gives the equivalent thickness over the current area. Use decimal φ in calculations.'),
    sample(p,t){
      const volume=1000*p.count*p.fraction/100/p.drops;
      const finalArea=volume*.001/(1.8e-7);
      const progress=(p.filmProgress??100)/100;
      // Intermediate areas illustrate spreading; only the settled film represents a monolayer.
      const area=finalArea*(.04+.96*progress);
      return {t,volume,area,diameter:volume*.001/area*1e7,finalArea};
    },
    pose(n,p,s){const scale=Math.sqrt(s.area/111.1111);for(const key of ['film','filmBoundary']){n[key].scale.x*=scale;n[key].scale.y*=scale;}}
  },
  boyle:{
    name:'Isothermal Process in a Gas (Boyle\'s Law)',category:thermal,course:elective3,
    description:'Slowly move a sealed cylinder piston at constant temperature to measure the relationship between pressure and volume.',
    params:[param('volume','Piston Volume Reading','V',200,800,10,400,'mL'),param('temp','Isothermal Temperature','T',260,360,5,300,'K'),{...param('deadVolume','Tube Dead Volume','V₀',0,100,5,0,'mL'),practicalOnly:true}],sweep:'volume',
    metrics:[metric('pressure','Gas Pressure','p','kPa',2),metric('inverse','Reciprocal Piston Volume','1/V','L⁻¹',3),metric('product','Pressure × Total Volume','pVₜ','J',2)],
    guide:guide('Verify Boyle\'s law (constant pV) for a fixed amount of ideal gas at constant temperature.',['Set and maintain the temperature, then record the initial pressure and volume.','Reduce the volume step by step, recording the pressure at each setting.','Compare pV across all trials and check whether p is proportional to 1/V.'],'pV = nRT','The sealed cylinder contains 0.010 mol of gas and reads absolute pressure. Total gas volume equals the piston scale reading plus any tube dead volume.'),
    sample(p,t){
      const totalVolume=p.volume+(p.deadVolume??0);
      const product=.01*8.314462618*p.temp,pressure=product/(totalVolume/1000);
      return {t,product,pressure,inverse:1000/p.volume,totalVolume,
        correctedInverse:1000/totalVolume,apparentProduct:pressure*p.volume/1000};
    },
    pose(n,p,s){gasPose(n,p,s,false);}
  },
  diffraction:{
    name:'Single-Slit Diffraction',category:optical,course:extended,
    description:'Vary slit width and wavelength to observe broadening of the central bright fringe and flanking secondary maxima.',
    params:[waveLength(),param('slit','Slit Width','a',.06,.30,.01,.12,'mm',2),screenDistance()],sweep:'slit',
    metrics:[metric('width','Central Maximum Width','W','mm',3),metric('minimum','First Minimum Position','x₁','mm',3),metric('angle','First Minimum Angle','θ₁','°',3)],
    guide:guide('Investigate how slit width and light wavelength govern the spread of single-slit diffraction.',['Hold wavelength and screen distance constant, and narrow the slit width step by step.','Record the distance between the two first-order dark fringes flanking the central maximum.','Hold slit width fixed and compare central maximum widths across different wavelengths.'],'W ≈ 2λL/a','The screen scale auto-ranges with fringe width. Uses the Fraunhofer approximation, measuring central maximum width between the left and right first-order minima.'),
    sample:sampleSingleSlit,
    pose(n,p,s){poseSlitScreen(n,p,s,false);}
  },
  travelingWave:{
    name:'Transverse Traveling Wave Propagation',category:optical,course:extended,
    description:'Track the oscillation of medium particles and compare vibration direction, waveform, and wave speed.',
    params:[param('frequency','Oscillation Frequency','f',.25,2.5,.05,1,'Hz',2),param('lambda','Wavelength','λ',.4,2,.05,1,'m',2),param('amp','Amplitude','A',1,10,.5,5,'cm',1)],
    metrics:[metric('displacement','Tracer Displacement','y','cm'),metric('velocity','Wave Speed','v','m/s'),metric('period','Oscillation Period','T','s')],
    guide:guide('Distinguish forward wave propagation from the vertical oscillation of individual particles.',['Start the simulation and follow the green tracer bead at the center.','Keep wavelength fixed, vary frequency, and observe how the tracer period changes.','Multiply wavelength by frequency to compute wave speed, and track a wave crest as it travels.'],'y = A sin[2π(ft − x/λ)],  v = fλ','The coordinate origin sits at the central tracer bead. Models an ideal sinusoidal transverse wave propagating in the +x direction.'),
    sample(p,t){return {t,displacement:p.amp*Math.sin(2*pi*p.frequency*t),period:1/p.frequency,velocity:p.frequency*p.lambda};},
    pose(n,p,s){
      const phase=2*pi*p.frequency*s.t;
      // The flywheel completes one revolution per driving period. Orbit the
      // un-parented crank pin, grip and flywheel screws around the spindle axis
      // (y = 0, z = 1.16) so the pin hits its zenith at the crest of waveArm0 (x = −2 m).
      const phase0=phase+4*pi/p.lambda;
      const theta=phase0-Math.atan2(.08,-.20);
      const c=Math.cos(theta),sn=Math.sin(theta);
      if(n.DriveSpindle)n.DriveSpindle.rotation.x=theta;
      for(const key of ['Drive crank pin','Crank grip','Flywheel screw','Flywheel screw.001','Flywheel screw.002']){
        const part=n[key];
        if(!part)continue;
        const dy=part.spec.pos[1],dz=part.spec.pos[2]-1.16;
        part.position.y=dy*c-dz*sn;
        part.position.z=1.16+dy*sn+dz*c;
      }
      for(let i=0;i<49;i++){
        const x=(i-24)/12,height=.055*p.amp*Math.sin(phase-2*pi*x/p.lambda);
        n['waveArm'+i].rotation.x=-Math.asin(Math.max(-1,Math.min(1,height/.72)));
      }
    }
  },
  totalReflection:{
    name:'Total Internal Reflection of Light',category:optical,course:extended,
    description:'Direct a ray from glass into air to locate the critical angle where the refracted ray disappears.',
    params:[param('angle','Angle of Incidence','i',5,80,1,50,'°'),refrIndex()],sweep:'angle',
    metrics:[metric('reflectance','Reflectance','R','%',1),metric('critical','Critical Angle','C','°',2),metric('transmittance','Transmittance','T','%',1)],
    guide:guide('Measure the critical angle for light traveling from an optically denser medium into a rarer medium.',['Choose a glass refractive index, start at a 5° angle of incidence, and observe the refracted ray in air.','Near total internal reflection, increase the angle in 1° steps, recording the last angle with a transmitted ray and the first angle without one.','Use those two angles to bracket the critical angle and check whether arcsin(1/n) lies inside the bracket.'],'sin C = 1/n','Light passes from glass into air across a lossless interface. Intensities follow Fresnel equations for unpolarized light.'),
    sample(p,t){
      const i=rad(p.angle), sine=p.index*Math.sin(i);
      const atCritical=Math.abs(sine-1)<=8*Number.EPSILON;
      const total=atCritical||sine>1;
      // At C the ray is grazing. Above C there is no propagating refracted ray.
      const r=atCritical?pi/2:total?null:Math.asin(sine);
      let reflectance=100;
      if(!total){
        const a=p.index*Math.cos(i),b=Math.cos(r),c=Math.cos(i),d=p.index*b;
        reflectance=50*(((a-b)/(a+b))**2+((c-d)/(c+d))**2);
      }
      return {t,total,atCritical,refracted:r===null?null:deg(r),reflectance,
        transmittance:100-reflectance,critical:deg(Math.asin(1/p.index))};
    },
    pose(n,p,s){opticsPose(n,p,s,true);}
  },
  photoelectric:{
    name:'The Photoelectric Effect',category:modern,course:extended,
    description:'Adjust incident light frequency and metal work function to determine the threshold conditions for photoemission.',
    params:[param('frequency','Incident Frequency','ν',3,12,.1,7,'×10¹⁴ Hz',1),param('work','Metal Work Function','W',1.5,4.5,.05,2.3,'eV',2),param('flux','Incident Photon Flux','Φ',1,20,1,10,'×10¹²/s')],sweep:'frequency',
    metrics:[metric('energy','Max Kinetic Energy','Eₖ','eV',3),metric('stopping','Stopping Potential','U₀','V',3),metric('current','Saturation Photocurrent','Iₛ','μA',3),metric('threshold','Threshold Frequency','ν₀','×10¹⁴ Hz',2)],
    guide:guide('Verify the relationship between maximum photoelectron kinetic energy and incident light frequency.',['Choose a metal work function and raise the incident light frequency from a low value.','Record the highest frequency with zero photocurrent and the lowest frequency with nonzero photocurrent to bracket the threshold frequency; keep raising frequency to compare maximum kinetic energies.','Hold frequency fixed above threshold, raise photon flux, and compare saturation photocurrent and stopping potential.'],'ν₀ = W/h;  For ν > ν₀: Eₖ,max = hν − W = eU₀','No photoelectrons are emitted below threshold. Saturation current assumes 10% quantum efficiency with complete collection of emitted electrons.'),
    sample(p,t){const energy=Math.max(0,.4135667696*p.frequency-p.work);return {t,energy,stopping:energy,current:energy>0?p.flux*.01602176634:0,threshold:p.work/.4135667696};},
    pose(n,p,s){for(let i=0;i<8;i++){const bead=n['electron'+i];bead.visible=s.energy>0&&i<Math.ceil(p.flux*.4);const phase=(s.t*(.6+Math.sqrt(s.energy))+.143*i)%1;bead.position.x=-1.20+2.41*phase;bead.position.z=1.33+.17*Math.sin(i*2.82)+.045*Math.sin(phase*pi);}
      const light=photoelectricLight(p.frequency);
      for(let i=0;i<3;i++){
        const ray=n['photonRay'+i];
        ray.visible=light.visible;
        if(light.visible)ray.color=color(spectrum(light.wavelength),.42+.58*p.flux/20);
      }
      n.needle.rotation.y=rad(-65+130*s.current/.40);}
  },
  isochoric:{
    name:'Isochoric Process in a Gas (Gay-Lussac\'s Law)',category:thermal,course:extended,
    description:'Hold the volume of a sealed gas vessel constant and compare gas pressure against thermodynamic temperature.',
    params:[param('temp','Gas Temperature','t',-40,150,2,20,'°C'),param('volume','Vessel Volume','V',300,700,10,400,'mL')],sweep:'temp',
    metrics:[metric('pressure','Gas Pressure','p','kPa'),metric('kelvin','Thermodynamic Temperature','T','K',2),metric('ratio','Pressure-to-Temp Ratio','p/T','kPa/K',3)],
    guide:guide('Investigate the pressure-temperature relationship for a fixed mass of gas at constant volume.',['Set the vessel volume and keep it fixed throughout the series.','Raise the temperature step by step and record the pressure at each point.','Convert Celsius temperatures to Kelvin and compare p/T across trials.'],'p/T = nR/V,  T = t + 273.15','Models 0.010 mol of ideal gas; the pressure gauge reads absolute pressure.'),
    sample(p,t){const kelvin=p.temp+273.15,ratio=.01*8.314462618/(p.volume/1000);return {t,kelvin,ratio,pressure:ratio*kelvin};},
    pose(n,p,s){gasPose(n,p,s,true);}
  },
  decay:{
    name:'Simulating Radioactive Decay',category:modern,course:extended,
    description:'Track the number of parent nuclei over time and determine the half-life from consecutive halving intervals.',
    params:[param('halfLife','Half-Life','T½',1,12,.5,4,'s',1),param('initial','Initial Parent Nuclei','N₀',200,2000,100,1000,'nuclei')],
    metrics:[metric('remaining','Expected Parent Nuclei','N','nuclei',1),metric('activity','Expected Activity','A','Bq',2),metric('fraction','Remaining Fraction','N/N₀','%',1)],
    guide:guide('Read the half-life from a decay curve and examine whether initial sample size affects the halving interval.',['Set the initial number of parent nuclei and half-life, start the simulation, and watch the expected count decrease.','Pause and record the times when the expected count approaches 1/2 and 1/4 of the initial value. Compare the first time with the interval between the two times to get two half-life estimates.','Keep the half-life fixed, change the initial sample size, and repeat to compare the halving intervals.'],'N(t) = N₀ × 2⁻⁽ᵗ/ᵀ½⁾,  A = ln(2)N/T½','Displays the statistical expectation for a large ensemble of identical nuclei. Each marker represents 1/64 of the sample, with green indicating undecayed parent nuclei.'),
    sample(p,t){const f=2**(-t/p.halfLife),remaining=p.initial*f;return {t,remaining,activity:Math.LN2*remaining/p.halfLife,fraction:f*100};},
    pose(n,p,s){for(let i=0;i<64;i++) n['nucleus'+i].color=((i*37)%64+.5)/64<s.fraction/100?'#bbef83':'#676275';}
  }
};

return {photoelectricLight, lightHeat};
})();
