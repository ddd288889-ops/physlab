modules["mechanics.js"]=(()=>{
// Each pose uses local Blender coordinates; model transforms are reset before rendering.
const gravity = 9.8;
const param = (key, label, symbol, unit, min, max, step, value, digits) =>
  ({key, label, symbol, unit, min, max, step, default: value, digits});
const metric = (key, label, symbol, unit, digits = 2) => ({key, label, symbol, unit, digits});
const guide = (objective, steps, formula, note) => ({objective, steps, formula, note});
const ended = (t, limit) => ({t: Math.max(0, Math.min(t, limit)), finished: t >= limit});
const timeAt = (x, v, a) => 2*x / (v + Math.sqrt(v*v + 2*a*x));
const positionAt = (t, v, a) => v*t + a*t*t/2;
const milli = (number, digits) => Number(number.toFixed(digits));

const mechanics = {
  instantVelocity: {
    name: 'Measuring Instantaneous Velocity', category: 'Mechanics', course: 'Core Physics I',
    description: 'Select equally spaced dots on a ticker tape to estimate the instantaneous velocity at the temporal midpoint.',
    params: [param('initial', 'Initial Velocity', 'v₀','m/s',.2,1.2,.05,.5,2), param('acceleration','Acceleration','a','m/s²',0,1,.05,.4,2),param('interval','Sampling Interval','Δt','s',.02,.4,.02,.1,2)],
    metrics: [metric('speed','Instantaneous Velocity','v','m/s'),metric('mean','Interval Average Velocity (Midpoint)','v̄','m/s'),metric('dx','Interval Displacement','Δx','cm'),metric('position','Cart Position','x','m')],
    guide: guide('Read the positions of two marks on a ticker tape and use their average velocity to estimate the instantaneous velocity at the midpoint in time.',['Choose a counting-dot interval on the Ticker Tape bench, turn on the 50 Hz ticker timer first, then release the cart.','Pick points A and B on opposite sides of the target dot, read the millimeter ruler, and compute v̄ = (xB − xA)/(tB − tA).','Move A and B symmetrically about the same midpoint. Compare the resulting velocities across intervals and note the trade-off between dot spacing and reading precision.'],'v̄ = Δx / Δt, v = v₀ + at','Under constant acceleration, the average velocity over an interval equals the instantaneous velocity at its midpoint in time. Immediately after launch, only the elapsed time is used.'),
    sample(p,t) {
      const clock = ended(t,timeAt(3.10,p.initial,p.acceleration));
      const n = clock.t, dt = Math.min(p.interval,n), x=positionAt(n,p.initial,p.acceleration);
      const dx=x-positionAt(n-dt,p.initial,p.acceleration);
      return {...clock,speed:p.initial+p.acceleration*n,mean:dt>0?dx/dt:null,dx:dx*100,position:x};
    },
    pose(n,p,s) {
      n.VelocityCart.position.x+=-1.55+s.position;
    }
  },
  hooke: {
    name:'Spring Force and Extension (Hooke\'s Law)', category:'Mechanics', course:'Core Physics I', sweep:'mass',
    description:'Determine the spring constant from static loads and extensions, and check the valid range of the linear model.',
    params:[param('mass','Hanging Mass','m','g',0,300,5,100,0),param('stiffness','Spring Constant','k','N/m',5,35,.5,15,1),param('natural','Natural Length','L₀','cm',10,25,.5,15,1)],
    metrics:[metric('extension','Extension','ΔL','cm'),metric('force','Spring Force','F','N'),metric('length','Spring Length','L','cm'),metric('natural','Natural Length','L₀','cm')],
    guide:guide('Measure spring extension under different static loads within the elastic limit.',['Set the hanging mass to 0 and read the unstretched length L₀ on the vertical scale. Keep L₀ and the spring constant fixed.','Set masses of 50, 100, and 150 g in turn and read each equilibrium length L at the pointer. Convert mass to kilograms and calculate F = mg and ΔL = L − L₀.','Plot force F (N) against extension ΔL (m), estimate k from the slope, and compare with the configured spring constant.'],'F = mg = k(L − L₀)','The mass hanger is neglected and g = 9.80 m/s². The simulation uses a linear model; the true elastic limit of a real spring must be verified by calibration, checking that it returns to L₀ upon unloading.'),
    parameterNotice(p){
      const {extension,natural}=this.sample(p,0);
      if(extension<natural)return '';
      return 'ΔL = '+extension.toFixed(1)+' cm, reaching '+(extension/natural).toFixed(1)+'× the natural length. Shown values extrapolate the linear model; check the rated elastic limit for a real spring.';
    },
    sample(p,t){const force=p.mass*gravity/1000, extension=100*force/p.stiffness;return {t,force,extension,length:p.natural+extension,natural:p.natural,calculated:extension>0?force*100/extension:null};},
    pose(n,p,s){const len=.022*s.length; n.Coil.scale.z=len/.75;n.MassCarrier.position.z+=.75-len;
      for(let index=0;index<6;index++){const disc=n['SlottedWeight'+index],part=Math.max(0,Math.min(1,p.mass/50-index));disc.visible=part>0;disc.scale.z*=Math.max(.001,part);}
    }
  },
  forceAddition: {
    name:'Parallelogram Law of Force Addition', category:'Mechanics',course:'Core Physics I',sweep:'angle',
    description:'Adjust the magnitudes and angle between two component forces to verify the parallelogram law of vector addition.',
    params:[param('first','First Force','F₁','N',1,6,.1,4,1),param('second','Second Force','F₂','N',1,6,.1,3,1),param('angle','Included Angle','α','°',0,180,1,60,0)],
    metrics:[metric('resultant','Resultant Force','F','N'),metric('horizontal','Horizontal Component','Fₓ','N'),metric('vertical','Vertical Component','Fᵧ','N'),metric('direction','Resultant Angle','φ','°',1)],
    guide:guide('Compare the resultant of two concurrent forces with the diagonal of their vector parallelogram.',['Set the two component forces, using the green force as the reference direction (0°).','Vary the angle of the purple force and observe how the gold resultant changes.','Record readings at 0°, 90°, and 180°, and verify them using component addition.'],'F = √(F₁² + F₂² + 2F₁F₂ cos α)','Direction is measured counterclockwise from the first force. When two equal forces act in opposite directions, the resultant is zero and its direction is undefined.'),
    sample(p,t){const rad=p.angle*Math.PI/180, horizontal=p.first+p.second*Math.cos(rad), vertical=p.second*Math.sin(rad);const resultant=Math.hypot(horizontal,vertical);return {t,resultant:resultant<1e-10?0:resultant,horizontal,vertical,direction:resultant<1e-10?null:Math.atan2(vertical,horizontal)*180/Math.PI};},
    pose(n,p,s){n.VectorA.scale.x=.17*p.first; n.VectorB.scale.x=.17*p.second; n.VectorB.rotation.y-=p.angle*Math.PI/180;n.VectorR.scale.x=.17*s.resultant;if(s.direction!==null)n.VectorR.rotation.y-=s.direction*Math.PI/180;n.VectorR.visible=s.resultant>1e-6;
      n.GaugeB.rotation.y-=p.angle*Math.PI/180;n.GaugeAIndex.position.x+=.078*p.first;n.GaugeBIndex.position.x+=.078*p.second;
    }
  },
  newton: {
    name:'Newton\'s Second Law: Acceleration, Force & Mass',category:'Mechanics',course:'Core Physics I',sweep:'force',
    description:'Tilt the track to compensate for friction, then vary force or mass and compare accelerations from multiple ticker tapes.',
    params:[param('force','Driving Force','F','N',.1,2,.05,.5,2),param('mass','Cart Mass','m','kg',.2,2,.05,.5,2),{...param('tilt','Track Tilt Angle','θ','°',0,4,.1,2,1),practicalOnly:true},{...param('calibration','Drive Mode','','',0,1,1,0,0),choices:['Drive Connected','Uncoupled Push'],practicalOnly:true}],
    metrics:[metric('acceleration','Acceleration','a','m/s²'),metric('position','Displacement','x','m'),metric('speed','Velocity','v','m/s')],
    guide:guide('Balance track friction with the drive uncoupled, then use multiple ticker tapes to test how acceleration depends on force and mass.',['On the Ticker Tape bench, select Uncoupled Push, give the cart a gentle push, and record a tape. Adjust the track tilt until consecutive counting dots are evenly spaced.','Reconnect the drive. Hold mass constant and test at least three driving forces. Compute acceleration from two central-difference velocities, save each trial, and plot a vs. F.','Hold the driving force constant and test at least three masses. Plot a vs. 1/m and compare the slope with the driving force.'],'Sliding downhill: a = F/m + g(sin θ − μ cos θ); vᵢ ≈ (xᵢ₊₁ − xᵢ₋₁)/(2T)','Downhill along the track is positive. When released from rest, if F + mg sin θ ≤ μmg cos θ, static friction balances the driving force and a = 0. Both static and kinetic friction coefficients are set to tan 2°. In Uncoupled Push mode, F = 0 and initial velocity is 0.35 m/s.'),
    sample(p,t){
      const angle=(p.tilt??2)*Math.PI/180, friction=Math.tan(2*Math.PI/180);
      const initial=p.calibration ? .35 : 0, drive=p.calibration?0:p.force;
      const raw=drive/p.mass + gravity*(Math.sin(angle)-friction*Math.cos(angle));
      const acceleration=Math.abs(raw)<1e-12?0:raw;
      if(!initial && acceleration<=0)return {t:0,finished:true,acceleration:0,position:0,speed:0};
      const stopping=acceleration<0?-initial/acceleration:Infinity;
      const radicand=initial**2+6*acceleration;
      const arrival=radicand>=0?6/(initial+Math.sqrt(radicand)):Infinity;
      const clock=ended(t,Math.min(stopping,arrival));
      return {...clock,acceleration,position:positionAt(clock.t,initial,acceleration),speed:Math.max(0,initial+acceleration*clock.t)};
    },
    pose(n,p,s){const x=-1.55+s.position;n.NewtonCart.position.x+=x;n.PullCord.position.x+=x+.25;n.PullCord.scale.x=1.72-x-.25;
      n.PullCord.visible=!p.calibration;
    }
  },
  mechanicalEnergy: {
    name:'Conservation of Mechanical Energy',category:'Mechanics',course:'Core Physics II',
    description:'Track a falling mass\'s height and speed to test whether mechanical energy is conserved.',
    params:[param('height','Release Height','h₀','m',.25,2,.05,1.6,2),param('mass','Object Mass','m','kg',.05,.5,.01,.2,2),param('gravity','Gravitational Acceleration','g','m/s²',1.6,12,.1,9.8,1),{...param('dragPercent','Tape Drag (% of Weight)','η','%',0,15,1,0,0),practicalOnly:true}],
    metrics:[metric('kinetic','Kinetic Energy','Eₖ','J'),metric('potential','Gravitational Potential Energy','Eₚ','J'),metric('energy','Mechanical Energy','E','J'),metric('height','Current Height','h','m')],
    guide:guide('Estimate instantaneous speeds at two positions from a ticker tape and compare potential energy loss with kinetic energy gain.',['Set tape drag to 0% on the Ticker Tape bench, turn on the timer first, and then release the falling weight.','Pick two interior counting dots and find each instantaneous speed from the span straddling it. Compute ΔEₚ from the height difference and ΔEₖ from the two speeds.','Increase tape drag and repeat. Estimate the energy loss from ΔEₚ − ΔEₖ and check it against drag force times drop distance.'],'ΔEₚ = mgΔh, ΔEₖ = ½m(vB² − vA²), Loss = ΔEₚ − ΔEₖ','Tape drag acts vertically upward as a fixed percentage of weight. Ruler reading estimation introduces small scatter, so even at zero drag the measured difference may deviate slightly from zero.'),
    sample(p,t){
      const a=p.gravity*(1-(p.dragPercent??0)/100);
      const clock=ended(t,Math.sqrt(2*p.height/a)),drop=Math.min(p.height,a*clock.t**2/2);
      const height=p.height-drop, speed=a*clock.t, kinetic=p.mass*speed**2/2, potential=p.mass*p.gravity*height;
      return {...clock,height,drop,speed,acceleration:a,kinetic,potential,energy:kinetic+potential,loss:p.mass*p.gravity*drop-kinetic};
    },
    pose(n,p,s){n.FallBall.position.z+=s.height;n.ReleaseHead.position.z+=p.height-2+.038;}
  },
  centripetal: {
    name:'Factors Affecting Centripetal Force',category:'Mechanics',course:'Core Physics II',sweep:'omega',
    description:'Control mass, orbital radius, and angular velocity to compare the required centripetal force.',
    params:[param('radius','Orbital Radius','r','m',.10,.45,.01,.30,2),param('omega','Angular Velocity','ω','rad/s',.5,6,.1,2.4,1),param('mass','Sphere Mass','m','kg',.1,1,.05,.4,2)],
    metrics:[metric('force','Centripetal Force','F','N'),metric('acceleration','Centripetal Acceleration','a','m/s²'),metric('speed','Linear Speed','v','m/s'),metric('period','Period','T','s')],
    guide:guide('Use controlled variables to investigate how centripetal force depends on mass, radius, and angular velocity.',['Set radius to 0.20 m, mass to 0.40 kg, and angular velocity to 2 rad/s. Time three revolutions, compute T = Δt/3, and calculate the required centripetal force 4π²mr/T².','Keep angular velocity fixed and double the radius and then the mass in separate trials, restoring the baseline before each change.','Restore radius and mass, double the angular velocity, and re-time the period. Compare the three force ratios against model predictions.'],'F = mω²r = mv²/r','At a fixed angular velocity, a larger radius gives a higher linear speed. Centripetal force always points toward the center of the circular path.'),
    sample(p,t){const speed=p.omega*p.radius, acceleration=speed*p.omega;return {t,speed,acceleration,force:p.mass*acceleration,period:2*Math.PI/p.omega};},
    pose(n,p,s){n.TurntableRotor.rotation.z+=p.omega*s.t;n.RotatingMass.position.x+=(2.3*p.radius-.72);n.RadialSaddle.position.x+=2.3*p.radius-.72;const size=.7+.4*Math.cbrt(p.mass);n.RotatingMass.scale.x*=size;n.RotatingMass.scale.y*=size;n.RotatingMass.scale.z*=size;}
  },
  momentum: {
    name:'Conservation of Momentum',category:'Mechanics',course:'Elective Physics I',
    description:'Collide two carts head-on and compare each cart\'s momentum and total system momentum before and after impact.',
    params:[param('firstMass','Green Cart Mass','m₁','kg',.25,2,.05,.75,2),param('secondMass','Purple Cart Mass','m₂','kg',.25,2,.05,1,2),param('initial','Green Cart Initial Velocity','v₀','m/s',.3,2,.05,1,2)],
    metrics:[metric('p1','Green Cart Momentum','p₁','kg·m/s'),metric('p2','Purple Cart Momentum','p₂','kg·m/s'),metric('total','Total Momentum','p','kg·m/s'),metric('energy','System Kinetic Energy','Eₖ','J')],
    guide:guide('Test total momentum conservation before and after a one-dimensional collision between two carts on a horizontal track.',['Record both cart masses, launch the green cart toward the stationary purple cart, and switch to slow playback. Always read positions from the same reference mark on each cart.','Pause twice before the collision and twice after, recording positions and simulation times. Compute each signed velocity as Δx/Δt.','Calculate m₁v₁ + m₂v₂ before and after impact and compare with the readout. Repeat with a different mass ratio.'],'m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂','Rightward along the track is positive. The simulation models a perfectly elastic collision on a frictionless track.'),
    sample(p,t){const m=p.firstMass,m2=p.secondMass,u=p.initial,hit=1.06/u,v1=(m-m2)*u/(m+m2),v2=2*m*u/(m+m2);
      const exit1=v1<0?(-1.63+.34)/v1:v1>0?(1.63+.34)/v1:Infinity;
      const clock=ended(t,hit+Math.min(exit1,(1.63-.22)/v2)), after=clock.t>=hit,elapsed=Math.max(0,clock.t-hit);
      const first=after?v1:u,second=after?v2:0,p1=m*first,p2=m2*second;
      return {...clock,x1:after?-.34+v1*elapsed:-1.4+u*clock.t,x2:.22+v2*elapsed,v1:first,v2:second,p1,p2,total:p1+p2,energy:(m*first**2+m2*second**2)/2};},
    pose(n,p,s){n.CartOne.position.x+=s.x1;n.CartTwo.position.x+=s.x2;}
  },
  lengthTools: {
    name:'Length Measurement & Instrument Selection',category:'Measurement & Instruments',course:'Core Physics III',sweep:'width',
    description:'Switch between a millimeter ruler, vernier caliper, and micrometer screw gauge to compare readings of the same specimen.',
    params:[{...param('tool','Measuring Instrument','','',0,2,1,1,0),choices:['Millimeter Ruler','Vernier Caliper','Micrometer']},param('width','Specimen Width','d','mm',.5,17,.001,8.74,3)],
    metrics:[{...metric('reading','Instrument Reading','L','mm'),digitsFor:p=>[1,1,3][Math.round(p.tool)]},metric('resolution','Least Count','δ','mm'),metric('difference','Offset from True Width','ΔL','mm',3)],
    guide:guide('Identify the least count of three length-measuring instruments and choose the right tool for the required precision.',['Start with the millimeter ruler to estimate the specimen\'s approximate width.','Switch to the 10-division vernier caliper and read the main scale plus the aligned vernier mark.','Switch to the micrometer screw gauge to read whole millimeters, the 0.5 mm mark on the sleeve, and the thimble scale, then compare all three readings.'],'Vernier reading = main-scale whole mm + aligned division × 0.1 mm','The caliper uses a 10-division vernier; the micrometer has a 0.5 mm pitch with 50 thimble divisions. The 1 mm ruler is estimated to 0.1 mm, the 10-division caliper reads directly to 0.1 mm, and the 0.01 mm micrometer is estimated to 0.001 mm. Reference readouts round to the nearest step; zero error is taken as zero.'),
    sample(p,t){
      // Quantize integer micrometres so exact half-steps carry correctly.
      const tool=Math.round(p.tool);
      const resolution=[1,.1,.01][tool], displayMicrometres=tool===2?1:100;
      const micrometres=Math.round(p.width*1000);
      const reading=Math.round(micrometres/displayMicrometres)*displayMicrometres/1000;
      return {t,resolution,reading,difference:milli(reading-p.width,3)};
    },
    pose(n,p,s){const tool=Math.round(p.tool);n.RuleGroup.visible=tool===0;n.CaliperGroup.visible=tool===1;n.MicroGroup.visible=tool===2;
      n.RulerSample.scale.x=.095*p.width;n.CaliperSample.scale.x=.095*p.width;n.CaliperSlide.position.x+=.095*p.width;
      n.MicroSample.scale.x=.053*s.reading;n.MicroSpindle.position.x+=.053*s.reading;n.MicroDrum.position.x+=.053*s.reading;n.MicroDrum.rotation.x+=s.reading*Math.PI*4;}
  },
  friction: {
    name:'Static and Kinetic Friction',category:'Mechanics',course:'Extended Labs',sweep:'pull',
    description:'Increase the horizontal pulling force and observe how friction changes from rest to sliding.',
    params:[param('pull','Pulling Force','F','N',0,8,.1,2,1),param('mass','Block Mass','m','kg',.25,1.5,.05,.75,2),param('coefficient','Static Friction Coefficient','μₛ','',.2,.8,.02,.4,2)],
    metrics:[metric('friction','Friction Force','f','N'),metric('threshold','Max Static Friction','fₘ','N'),metric('acceleration','Acceleration','a','m/s²'),metric('speed','Block Speed','v','m/s')],
    guide:guide('Distinguish the static friction regime, where friction matches the applied pull, from the kinetic sliding regime.',['Set mass to 0.75 kg and static friction coefficient to 0.40, starting at a 2.0 N pull. Restart after each adjustment to see whether the block moves.','Increase the pull in 0.1 N steps, recording the largest force at which the block stays still and the smallest force that initiates sliding to bracket the threshold.','Take one trial on each side of the threshold, compare pull and friction, and check the bracket against μₛmg.'],'fₛ ≤ μₛmg, fₖ = μₖmg','This setup uses μₖ = 0.8μₛ and g = 9.80 m/s². The block starts from rest whenever a parameter changes.'),
    sample(p,t){const threshold=p.coefficient*p.mass*gravity,friction=p.pull>threshold?.8*threshold:p.pull,acceleration=(p.pull-friction)/p.mass;
      const clock=ended(t,acceleration>0?Math.sqrt(3.8/acceleration):Infinity);return {...clock,threshold,friction,acceleration,speed:acceleration*clock.t,position:acceleration*clock.t**2/2};},
    pose(n,p,s){n.SlidingBlock.position.x+=-1.25+s.position;n.TowGaugeIndex.position.x+=.050*p.pull;
      for(const [i,key] of ['Friction load A','Friction load B'].entries()){const layer=Math.max(0,Math.min(1,(p.mass-.25)/.625-i));n[key].visible=layer>0;n[key].scale.z*=Math.max(.001,layer);}
    }
  }
};

return {mechanics};
})();
