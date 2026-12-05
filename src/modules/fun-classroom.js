modules["fun-classroom.js"]=(()=>{
const {icon}=modules["icons.js"];
const {catalog, labTitles}=modules["catalog.js"];
const {soundCue}=modules["sound.js"];

const {createFunMarks}=modules["record-store.js"];
const funMarks=createFunMarks(()=>window.localStorage,Object.keys(catalog));
let funState=funMarks.read();
function saveFunStep(group,id){
  funState[group][id]=true;
  if(!funMarks.mark(group,id))window.dispatchEvent(new Event('physlab-fun-temporary'));
}
function badgeCount(){return Object.values(funState.badges).filter(Boolean).length;}

// All 31 labs covered: historic stories, counterintuitive insights, real-world engineering, live polls, one-click 3D demos, and hands-on micro-challenges
const FUN_DATA={
  pendulum:{
    tag:'Time & Earth',
    hook:'How did a swinging bronze chandelier in Pisa Cathedral in 1583 launch precision timekeeping — and eventually let humanity watch Earth spin indoors?',
    stories:[
      ['Historic Moment','At 19, Galileo timed a swaying cathedral lamp using his own pulse and noticed something astonishing: whether the arc was wide or narrow, each swing took nearly the same time — giving birth to pendulum isochronism.'],
      ['Counterintuitive Insight','Swap an iron bob for a lead ball ten times heavier — will it swing faster? Hardly at all! A simple pendulum\'s period T = 2π√(L/g) does not depend on mass. Move it to the Moon, however, where gravity is one-sixth of Earth\'s, and a seconds pendulum drifts in slow motion.'],
      ['Engineering Marvel','In 1851, Léon Foucault hung a 67-meter pendulum in the Panthéon in Paris; its tracing in sand slowly rotated, delivering the first indoor proof of Earth\'s rotation. Today, a 660-ton tuned mass damper hangs near the top of Taipei 101, using pendulum physics to calm typhoon sway.']
    ],
    poll:{
      q:'Take an accurate Earth pendulum clock with a 1.00 m string to the Moon (g ≈ 1.6 m/s²) and keep the swing angle small. What happens?',
      options:['It runs much faster, gaining hours every day','It runs slower, taking about 5 s for one full swing','It keeps identical time because only length matters'],
      answer:1,
      explain:'For the same length and small angle, the Moon-to-Earth period ratio is √(9.8/1.6) ≈ 2.47. A 1.00 m pendulum takes about 2.01 s per full cycle on Earth, but about 4.97 s on the Moon.'
    },
    demo:{label:'Lunar Slow-Motion Swing (5° arc)',params:{length:1,angle:5,gravity:1.6},play:true},
    mission:{
      title:'Build an Earth Seconds Pendulum',
      goal:'Keep Earth gravity at g = 9.8 m/s² and adjust the length L so the theoretical period T lands between 1.98 and 2.02 s (exactly 1 s per half-swing).',
      check:(p,s)=>Math.abs(p.gravity-9.8)<=0.11&&s.period>=1.98&&s.period<=2.02,
      hint:(p,s)=>Math.abs(p.gravity-9.8)>0.11?`Current g = ${p.gravity.toFixed(1)} m/s². Set gravity back to Earth's 9.8 m/s² first.`:`Current period T = ${s.period.toFixed(3)} s (target 1.98–2.02 s). Try ${s.period>2.02?'shortening':'lengthening'} the string.`
    }
  },
  projectile:{
    tag:'Motion Composition',
    hook:'Stand on a cliff edge and throw a stone horizontally while dropping an identical stone from your other hand. Which one hits the ground first?',
    stories:[
      ['Historic Moment','In Two New Sciences, Galileo overturned Aristotle\'s belief that cannonballs fly straight and then plunge vertically. By splitting projectile motion into steady horizontal travel plus vertical free fall, he drew physics\' first true parabola.'],
      ['Counterintuitive Insight','Ignoring air resistance, a rifle bullet fired horizontally and a pebble dropped from the same height hit the ground at the exact same instant! Even a 1000 m/s horizontal speed cannot delay vertical fall by a single millisecond.'],
      ['Modern Frontier','From a pro basketball player\'s shooting arc and fire-hose reach to a rocket\'s "gravity turn" trajectory into orbit, everything hinges on cleanly superposing independent horizontal and vertical motions.']
    ],
    poll:{
      q:'From the same launch height, you double a ball\'s horizontal launch speed. How does its total flight time change?',
      options:['It stays the same — flight time depends only on height and gravity','It drops by half — faster balls fall sooner','It doubles — flying farther takes longer'],
      answer:0,
      explain:'Vertically, the ball always starts from rest in free fall (h = ½gt²), so landing time t = √(2h/g) is independent of horizontal speed. Doubling launch speed simply doubles horizontal range!'
    },
    demo:{label:'High-Speed Cliff Launch (v₀ = 12 m/s, h = 8 m)',params:{speed:12,height:8,gravity:9.8},play:true},
    mission:{
      title:'Bullseye at 8.0 Meters',
      goal:'Keep g = 9.8 m/s² and tune initial speed and height so the landing range x = v₀√(2h/g) falls between 7.80 and 8.20 m.',
      check:(p)=>{const r=p.speed*Math.sqrt(2*p.height/p.gravity);return Math.abs(p.gravity-9.8)<=0.11&&r>=7.8&&r<=8.2;},
      hint:(p)=>{const r=p.speed*Math.sqrt(2*p.height/p.gravity);return Math.abs(p.gravity-9.8)>0.11?'Keep Earth gravity at g = 9.8 m/s².':`Current theoretical range is ${r.toFixed(2)} m (target 7.80–8.20 m). Adjust speed or launch height.`;}
    }
  },
  spring:{
    tag:'Weighing in Space',
    hook:'Aboard a weightless space station, a bathroom scale always reads zero — so how do astronauts know if they have gained or lost weight?',
    stories:[
      ['Space Tech','Space stations carry a spring-based Body Mass Measurement Device: an astronaut holds a spring sled and oscillates back and forth while sensors time the period T, solving T = 2π√(m/k) for inertial mass — weightlessness never erases inertia!'],
      ['Counterintuitive Insight','Pull a spring twice as far (doubling its amplitude), and a full round trip takes no longer! Stronger stretch produces proportionally stronger restoring acceleration, so higher average speed exactly cancels the extra distance.'],
      ['Microscopic Echo','From hairsprings inside mechanical watches to invisible chemical bonds vibrating between two atoms in a molecule, nature favors simple harmonic motion from macroscopic to nanoscale worlds.']
    ],
    poll:{
      q:'Keeping the same spring and mass, you increase the initial amplitude from 0.10 m to 0.25 m. What happens to the oscillation period?',
      options:['It gets longer because the mass travels farther','It gets shorter because the tighter spring snaps back faster','It stays completely unchanged — harmonic period is independent of amplitude'],
      answer:2,
      explain:'An ideal spring oscillator\'s period T = 2π√(m/k) depends solely on mass m and spring constant k. Larger amplitude scales peak speed by the exact same factor, leaving round-trip time rock solid!'
    },
    demo:{label:'Heavy Space-Station Oscillation (k = 10 N/m, m = 1.8 kg)',params:{k:10,mass:1.8,amplitude:0.24},play:true},
    mission:{
      title:'Calibrate a 1-Second Space Oscillator',
      goal:'Use a heavy mass (m ≥ 0.80 kg) and tune stiffness k and mass m so the theoretical period T falls between 0.98 and 1.02 s.',
      check:(p,s)=>p.mass>=0.8&&s.period>=0.98&&s.period<=1.02,
      hint:(p,s)=>p.mass<0.8?`Current mass is ${p.mass.toFixed(2)} kg. Raise it to at least 0.80 kg first!`:`Current period is ${s.period.toFixed(3)} s (target 0.98–1.02 s). Increasing k shortens the period; increasing m lengthens it.`
    }
  },
  instantVelocity:{
    tag:'Birth of Calculus',
    hook:'Zeno argued that a flying arrow occupies a single spot at every instant and must therefore be motionless — how did physicists defeat the paradox with a strip of paper tape?',
    stories:[
      ['Historic Moment','Zeno\'s arrow puzzled thinkers for over two millennia until Newton and Leibniz introduced limits: shrink the time window Δt toward zero, and the limit of Δx/Δt defines exact instantaneous velocity.'],
      ['Counterintuitive Insight','Under uniform acceleration, the average velocity between two ticker-tape marks equals the exact instantaneous velocity at the **midpoint in time** — never at the start or end of the interval!'],
      ['Everyday Tech','Highway average-speed zones measure total Δx/Δt over kilometers, while a speed radar captures instantaneous velocity over milliseconds — two perspectives on the exact same ticker-tape principle.']
    ],
    poll:{
      q:'For a uniformly accelerating cart, as you widen the sampling window Δt, what happens when you use Δx/Δt to estimate velocity at one endpoint?',
      options:['Error grows, though Δx/Δt always equals exact velocity at the time midpoint','Accuracy improves because the measured distance is longer','It always equals the velocity at the start of the interval'],
      answer:0,
      explain:'Under constant acceleration, v_avg = v_(t/2). A wider window pushes the midpoint farther from the endpoint, increasing endpoint error; shrinking Δt closes in on the exact instantaneous velocity.'
    },
    demo:{label:'Ultra-Short Window Limit (Δt = 0.04 s)',params:{initial:0.3,acceleration:0.9,interval:0.04},play:true},
    mission:{
      title:'Capture the 1.50 m/s Instant',
      goal:'Set an initial velocity and acceleration, run the experiment, and pause (or click on the curve) right when instantaneous speed sits between 1.45 and 1.55 m/s, then verify!',
      check:(p,s)=>s.speed>=1.45&&s.speed<=1.55,
      hint:(p,s)=>`Current instantaneous speed is ${s.speed.toFixed(2)} m/s (target 1.45–1.55 m/s). Run the cart or click directly on the graph to pick that instant!`
    }
  },
  hooke:{
    tag:'A Law in Cipher',
    hook:'350 years ago, Robert Hooke published his spring law as the cryptic jumble "ceiiinosssttuv." Why hide a physics law in code?',
    stories:[
      ['Historic Moment','In 1676, worried about rivals claiming his work, Hooke scrambled the Latin phrase Ut tensio, sic vis ("As the extension, so the force") into an alphabetical anagram to timestamp priority — revealing the solution two years later!'],
      ['Counterintuitive Insight','Snip a uniform spring right in half. Is each half softer or stiffer? **Twice as stiff!** Under the same load each coil stretches the same amount, so half the coils give half the total stretch — doubling spring constant k.'],
      ['Design & Engineering','From click-pen springs and car suspension coils to nanoscale cantilevers inside atomic force microscopes (AFMs) that "feel" individual atoms, Hooke\'s law is everywhere.']
    ],
    poll:{
      q:'Cut a uniform spring of stiffness k cleanly in half and hang the same weight from one half. How does its stretch compare?',
      options:['Half as much — the shorter spring is twice as stiff (2k)','Twice as much — a shorter spring stretches more easily','Unchanged — the same metal keeps the same stiffness'],
      answer:0,
      explain:'Every coil carries the same tension and stretches by the same amount. Removing half the coils halves total extension, so stiffness k = F/Δx doubles!'
    },
    demo:{label:'Heavy Load Deep Stretch (m = 280 g, k = 10 N/m)',params:{mass:280,stiffness:10,natural:15},play:false},
    mission:{
      title:'Calibrate a 2.00 N Spring Scale',
      goal:'Adjust hanging mass and stiffness so spring force lands between 1.90 and 2.05 N while extension lands between 12.5 and 13.5 cm.',
      check:(p,s)=>s.force>=1.9&&s.force<=2.05&&s.extension>=12.5&&s.extension<=13.5,
      hint:(p,s)=>`Current force is ${s.force.toFixed(2)} N (target 1.90–2.05 N); extension is ${s.extension.toFixed(2)} cm (target 12.5–13.5 cm).`
    }
  },
  forceAddition:{
    tag:'Secret of Cable-Stayed Bridges',
    hook:'When two people carry a water bucket together, the wider they spread their arms, the heavier it feels — what happens when the angle hits 120°?',
    stories:[
      ['Counterintuitive Insight','Two 5 N forces separated by 120° combine to neither 10 N nor 0 N, but **exactly 5 N**! Equilateral triangle geometry hides right inside the parallelogram rule.'],
      ['Everyday Engineering','You can never pull a clothesline completely flat! As the rope approaches horizontal (angle nearing 180°), even a light shirt sends tension skyrocketing until the line snaps.'],
      ['Mega-Structures','Landmark cable-stayed bridges like the Hong Kong–Zhuhai–Macao Bridge and the Sutong Bridge optimize every stay-cable angle: too steep limits span, too shallow spikes tension — the parallelogram rule holds the deck aloft.']
    ],
    poll:{
      q:'Two equal 5 N forces act on a ring. What angle between them produces a resultant force that is also exactly 5 N?',
      options:['60°','90°','120°'],
      answer:2,
      explain:'From F = 2F₁cos(θ/2), setting 2cos(θ/2) = 1 gives cos(θ/2) = 0.5, so θ = 120°! The two components and their resultant form an exact equilateral triangle.'
    },
    demo:{label:'Equilateral Triad (5 N + 5 N @ 120° = 5 N)',params:{first:5,second:5,angle:120},play:false},
    mission:{
      title:'Compose a Classic 5.00 N Resultant',
      goal:'Keep the angle between 30° and 150° and dial in a resultant between 4.95 and 5.05 N (try a 3-4-5 right angle or an equilateral 5-5 at 120°!).',
      check:(p,s)=>p.angle>=30&&p.angle<=150&&s.resultant>=4.95&&s.resultant<=5.05,
      hint:(p,s)=>`Current angle is ${p.angle}° and resultant is ${s.resultant.toFixed(2)} N (target angle 30°–150°, resultant 4.95–5.05 N).`
    }
  },
  newton:{
    tag:'First Equation of the Cosmos',
    hook:'Why do Formula 1 teams shave even tens of grams off a driver\'s helmet? Newton\'s second law is written into every titanium bolt on the car.',
    stories:[
      ['Historic Moment','In 1687, Newton published his second law in Principia Mathematica, uniting the orbits of distant planets and the fall of an earthly apple inside a single compact equation.'],
      ['Counterintuitive Insight','Why tilt the track slightly before testing? Not to push the cart faster, but so gravity\'s downhill component cancels friction — ensuring the string\'s pull is the true net force!'],
      ['Aerospace Edge','Rockets crawl off the pad at liftoff yet accelerate ferociously high aloft: beyond thinning air, burning tons of propellant per second slashes total mass m, turning steady thrust F into soaring acceleration a = F/m!']
    ],
    poll:{
      q:'With the pulling string detached, you gently nudge the cart and notice the ticker-tape dots grow farther apart. How is the track tilt set?',
      options:['Too steep — downhill gravity exceeds friction and speeds the cart up','Too flat — friction is not yet balanced','Just right — wider gaps mean smoother motion'],
      answer:0,
      explain:'If dot spacing widens with no pull attached, the cart is accelerating downhill on its own — the slope is over-compensated! Properly balanced friction produces evenly spaced dots (constant velocity).'
    },
    demo:{label:'Lightweight Max-Thrust Sprint (F = 1.8 N, m = 0.4 kg)',params:{force:1.8,mass:0.4,tilt:2,calibration:0},play:true},
    mission:{
      title:'Dial In 2.00 m/s² Precision Acceleration',
      goal:'With the drive pull connected, adjust pulling force, cart mass, and track tilt so acceleration lands between 1.95 and 2.05 m/s².',
      check:(p,s)=>p.calibration===0&&s.acceleration>=1.95&&s.acceleration<=2.05,
      hint:(p,s)=>p.calibration!==0?'Switch the rig back to the connected-pull state first.':`Current acceleration is ${s.acceleration.toFixed(2)} m/s² (target 1.95–2.05 m/s²).`
    }
  },
  mechanicalEnergy:{
    tag:'Roller Coaster Magic',
    hook:'Once a roller coaster crests its first tall lift hill, it has no engine — how does it race through loops and corkscrews all the way back to the station?',
    stories:[
      ['Theme-Park Physics','Only the first chain lift feeds gravitational potential energy into the train. Every drop and inversion after that simply swaps potential and kinetic energy back and forth, with extra starting height budgeted for track friction.'],
      ['Counterintuitive Insight','Without air or tape drag, a ball sliding from the same height reaches the bottom at the exact same speed regardless of how twisted or steep the ramp is — energy conservation ignores the detour!'],
      ['Cosmic Wonder','The Voyager probes escaped the Solar System using "gravity assists," borrowing orbital energy from Jupiter and Saturn to sling themselves into interstellar space without burning fuel.']
    ],
    poll:{
      q:'If you move the zero-potential reference from the floor to 1 meter above the release point, does mechanical energy remain conserved during the drop?',
      options:['Yes — numerical values turn negative, yet total energy stays conserved','No — negative mechanical energy breaks conservation','Conservation only holds when the ground is set to zero'],
      answer:0,
      explain:'The zero reference is merely where you put the zero mark on your ruler. Shifting it subtracts a constant from potential energy at every height: total energy may be negative, yet lost potential energy still equals gained kinetic energy!'
    },
    demo:{label:'12% Tape Drag Energy Loss Demo',params:{height:1.9,mass:0.3,gravity:9.8,dragPercent:12},play:true},
    mission:{
      title:'Store 4.00 J of Lossless Mechanical Energy',
      goal:'Set tape drag to 0%, keep g = 9.8 m/s², and adjust mass and release height so total mechanical energy falls between 3.90 and 4.05 J.',
      check:(p,s)=>p.dragPercent===0&&Math.abs(p.gravity-9.8)<=0.11&&s.energy>=3.9&&s.energy<=4.05,
      hint:(p,s)=>p.dragPercent!==0?'Set tape drag to 0% first.':`Current total mechanical energy is ${s.energy.toFixed(2)} J (target 3.90–4.05 J).`
    }
  },
  centripetal:{
    tag:'Artificial Gravity in Space',
    hook:'Why do space stations in sci-fi films like Interstellar and The Wandering Earth spin endlessly like giant Ferris wheels?',
    stories:[
      ['Sci-Fi Meets Physics','In deep-space weightlessness, spinning a ring habitat forces the outer hull to push inward on astronauts\' feet — supplying centripetal force that feels remarkably like standing on Earth!'],
      ['Counterintuitive Insight','Double your speed around a curve and the required centripetal force does not double — it **quadruples** (F = mv²/r)! That is why even slight speeding on wet roads triggers sudden skids.'],
      ['Civil Engineering','High-speed rail and highway curves bank their outer edge upward (superelevation) so gravity and normal force combine to supply centripetal force — letting trains corner at 300 km/h without spilling a cup of tea!']
    ],
    poll:{
      q:'Keep radius and mass fixed while doubling angular velocity ω. By what factor does centripetal force multiply?',
      options:['2×','4×','8×'],
      answer:1,
      explain:'Centripetal force F = mω²r scales with the **square** of angular velocity! Doubling ω doubles linear speed and instantly boosts centripetal force to 4×.'
    },
    demo:{label:'High-RPM Quadratic Force Surge (ω = 5.5 rad/s)',params:{radius:0.35,omega:5.5,mass:0.8},play:true},
    mission:{
      title:'Hold a Steady 4.00 N Centripetal Force',
      goal:'Set mass to 0.50 kg, then adjust radius and angular velocity so centripetal force F lands between 3.90 and 4.10 N.',
      check:(p,s)=>Math.abs(p.mass-0.5)<=0.01&&s.force>=3.9&&s.force<=4.1,
      hint:(p,s)=>Math.abs(p.mass-0.5)>0.01?`Current mass is ${p.mass.toFixed(2)} kg. Set it to 0.50 kg first.`:`Current centripetal force is ${s.force.toFixed(2)} N (target 3.90–4.10 N).`
    }
  },
  momentum:{
    tag:'Spacewalk Survival Rule',
    hook:'Stranded in empty space with a snapped tether and only a wrench in hand, how can an astronaut get back to the airlock?',
    stories:[
      ['Space Rescue','Hurl the wrench hard **away** from the station! Because total momentum is conserved, the wrench carries momentum outward while the astronaut gains equal and opposite momentum — gliding safely back to the hatch!'],
      ['Counterintuitive Insight','When a light cart strikes a stationary heavy cart, the heavy cart rolls forward while the light cart rebounds backward — its velocity flips negative, yet the signed sum of momenta matches before and after to the last digit!'],
      ['Rocket Science','Rockets have no air to push against in vacuum, yet soar to Mars by blasting hot exhaust backward at high speed — riding recoil momentum conservation all the way.']
    ],
    poll:{
      q:'A light green cart (0.4 kg) collides elastically with a stationary heavy purple cart (1.6 kg). What happens after impact?',
      options:['The light cart rebounds backward while the heavy cart moves slowly forward','Both carts stick together and move forward','The light cart stops dead while the heavy cart launches at the original speed'],
      answer:0,
      explain:'When a light body hits a heavy one, the light cart bounces back (negative momentum) while the heavy cart picks up forward momentum larger than the initial amount — keeping the signed total strictly conserved!'
    },
    demo:{label:'Light-Hits-Heavy Rebound (0.4 kg vs 1.6 kg)',params:{firstMass:0.4,secondMass:1.6,initial:1.5},play:true},
    mission:{
      title:'Build a 1.50 kg·m/s Momentum System',
      goal:'Adjust the green cart\'s mass and initial speed so total system momentum lands between 1.48 and 1.52 kg·m/s (using a mass other than the default 0.75 kg).',
      check:(p,s)=>Math.abs(p.firstMass-0.75)>0.04&&s.total>=1.48&&s.total<=1.52,
      hint:(p,s)=>Math.abs(p.firstMass-0.75)<=0.04?'Choose a non-default green cart mass (such as 1.00 kg or 1.25 kg) first!':`Current total momentum is ${s.total.toFixed(2)} kg·m/s (target 1.48–1.52 kg·m/s).`
    }
  },
  lengthTools:{
    tag:'Art of Magnifying Microns',
    hook:'The naked eye barely resolves 0.2 mm — how did a 1631 mathematician read 0.1 mm without a magnifying lens, using just two offset scales?',
    stories:[
      ['Historic Moment','French mathematician Pierre Vernier harnessed "differential amplification": dividing 9 mm into 10 ticks makes each vernier tick 0.1 mm shorter than a main-scale tick, so every 0.1 mm shift advances the aligned mark by one full line!'],
      ['Counterintuitive Insight','Why does a micrometer advance only 0.5 mm per full turn? Dividing the thimble circumference into 50 divisions unrolls a tiny 0.01 mm axial step across an arc large enough for the human eye to read cleanly.'],
      ['Semiconductor Evolution','Modern lithography machines aligning 2-nanometer chip transistors rely on optical Moiré alignment — essentially a laser-powered super-vernier caliper!']
    ],
    poll:{
      q:'Using a 10-division vernier caliper, the main scale reads 8 mm and the 7th vernier mark aligns precisely. How should the reading be recorded?',
      options:['8.7 mm (vernier calipers do not estimate an extra digit)','8.70 mm (you must estimate one trailing zero)','8.07 mm'],
      answer:0,
      explain:'A 10-division vernier caliper has 0.1 mm resolution, and the aligned mark already supplies the tenths digit — no further estimation is made. A micrometer (0.01 mm division), by contrast, is estimated to 0.001 mm.'
    },
    demo:{label:'Vernier Caliper Alignment (12.6 mm)',params:{tool:1,width:12.6},play:false},
    mission:{
      title:'Micron Craft: Precision 10.02 mm Measurement',
      goal:'Switch to the Micrometer Screw Gauge and fine-tune the workpiece width until the instrument reading lands between 10.00 and 10.05 mm.',
      check:(p,s)=>p.tool===2&&s.reading>=10.0&&s.reading<=10.05,
      hint:(p,s)=>p.tool!==2?'Switch the measuring tool to the Micrometer first.':`Current reading is ${s.reading.toFixed(3)} mm (target 10.00–10.05 mm).`
    }
  },
  friction:{
    tag:'Secret of Breakaway Motion',
    hook:'When pushing a heavy bookcase, why is getting it to budge the hardest moment — and why does it suddenly feel easier once it starts sliding?',
    stories:[
      ['Microscopic Reality','Surfaces that look smooth are rugged mountain ranges at the micron scale. At rest, peaks settle deeply into valleys (maximum static friction); once sliding, ridges skim past before interlocking fully, making kinetic friction slightly lower!'],
      ['Counterintuitive Insight','Without static friction, you could not take a single step, pick up a mug, or pull away in a car — in everyday life, friction is far more often the **driving force** than the obstacle!'],
      ['Automotive Safety','Anti-lock braking systems (ABS) pulse brakes dozens of times per second to stop tires from locking into a skid — keeping rubber near peak rolling static grip for shorter stops and full steering control!']
    ],
    poll:{
      q:'A wooden block weighs 7.35 N with a maximum static friction of 2.94 N. If you pull horizontally with just 1.5 N, what is the friction force?',
      options:['2.94 N (equal to maximum static friction)','1.5 N (balancing the pull exactly)','0 N (no motion means no friction)'],
      answer:1,
      explain:'Static friction acts like a responsive bodyguard: below the breakaway threshold, it pushes back with exactly the force you apply. Only past the threshold does the block slip into kinetic friction.'
    },
    demo:{label:'Static Breakaway Brink (Pull 2.9 N vs Threshold 2.94 N)',params:{pull:2.9,mass:0.75,coefficient:0.4},play:false},
    mission:{
      title:'On the Brink: Hover at Static Threshold',
      goal:'Keep the block stationary (zero acceleration) while pushing static friction above 92% of its maximum static threshold!',
      check:(p,s)=>s.acceleration===0&&s.threshold>0&&s.friction>=s.threshold*0.92,
      hint:(p,s)=>s.acceleration>0?`The block is already sliding (a = ${s.acceleration.toFixed(2)} m/s²). Ease off the pull slightly!`:`Current friction is ${s.friction.toFixed(2)} N / threshold ${s.threshold.toFixed(2)} N (${Math.round(s.friction/s.threshold*100)}%, target ≥ 92%).`
    }
  },
  capacitor:{
    tag:'Reservoir of Instant Power',
    hook:'A camera\'s tiny battery delivers only a gentle trickle of current — how does its flash unleash a burst as bright as a 100-watt floodlight in one millisecond?',
    stories:[
      ['Everyday Tech','If a battery is a steady mountain stream, a capacitor is a pressurized surge tank: it quietly accumulates charge, then dumps it in milliseconds when the shutter fires — multiplying instantaneous power a hundredfold!'],
      ['Counterintuitive Insight','A capacitor never charges at a constant rate! Every time constant τ = RC closes **63.2% of the remaining gap**, so voltage rises slower and slower until it is virtually full around 5τ.'],
      ['Lifesaving Engineering','At the heart of an automated external defibrillator (AED) sits a high-voltage capacitor: it stores hundreds of joules over seconds, then delivers a crisp millisecond pulse to restore heart rhythm.']
    ],
    poll:{
      q:'If you double the series charging resistance R, how does the capacitor\'s charging behavior change?',
      options:['It charges more slowly — time constant τ = RC doubles, flattening the curve','It charges faster because higher resistance raises voltage','Its final voltage drops by half'],
      answer:0,
      explain:'Resistance acts like a valve in a water pipe: doubling R halves charging current, doubling the time τ = RC to reach the same fraction, while final full voltage still matches the supply EMF.'
    },
    demo:{label:'Slow High-τ Charging (C = 8 mF, R = 1.8 kΩ)',params:{capacitance:8,resistor:1.8,mode:0},play:true},
    mission:{
      title:'Build a Precision 5.0-Second RC Timer',
      goal:'Adjust capacitance C and resistance R so the time constant τ = RC lands squarely between 4.90 and 5.10 s.',
      check:(p,s)=>s.tau>=4.9&&s.tau<=5.1,
      hint:(p,s)=>`Current time constant τ = ${s.tau.toFixed(2)} s (target 4.90–5.10 s). Remember τ = R × C!`
    }
  },
  resistivity:{
    tag:'Secret of Power Lines',
    hook:'Copper conducts electricity far better than aluminum — so why do cross-country ultra-high-voltage power lines almost universally use aluminum?',
    stories:[
      ['Engineering Trade-Off','Copper is 3.3 times denser and far costlier than aluminum! Thickening an aluminum cable slightly matches copper\'s resistance while cutting total weight in half — slashing the structural load on transmission towers!'],
      ['Counterintuitive Insight','Cut a wire\'s diameter in half and its resistance does not double — it jumps **4×** (and if you draw the same volume of metal out to 4× the length, resistance rockets to 16×)!'],
      ['Frontier Extreme','In 1911, Heike Kamerlingh Onnes cooled mercury to 4.2 K and watched its resistivity plunge abruptly to exact zero — discovering superconductivity, which now powers hospital MRI scanners and maglev trains!']
    ],
    poll:{
      q:'On the same metal wire, you move the test probes from 0.4 m to 0.8 m apart. How do resistance R and resistivity ρ change?',
      options:['Both resistance R and resistivity ρ double','Resistance R doubles while resistivity ρ stays unchanged','Neither changes'],
      answer:1,
      explain:'Resistance R = ρL/S depends on geometry, so doubling length doubles R. Resistivity ρ is the material\'s intrinsic fingerprint — as long as metal and temperature stay fixed, ρ never budges!'
    },
    demo:{label:'Ultra-Fine High-Resistance Wire (L = 0.95 m, d = 0.22 mm)',params:{length:0.95,diameter:0.22,testCurrent:80},play:false},
    mission:{
      title:'Wind a Standard 5.00 Ω Resistance Wire',
      goal:'Adjust probe spacing L and wire diameter d so wire resistance R falls between 4.85 and 5.15 Ω.',
      check:(p,s)=>s.resistance>=4.85&&s.resistance<=5.15,
      hint:(p,s)=>`Current resistance R = ${s.resistance.toFixed(2)} Ω (target 4.85–5.15 Ω). Longer or thinner wire raises resistance.`
    }
  },
  multimeter:{
    tag:'The Electrician\'s Stethoscope',
    hook:'A pocket-sized digital multimeter can trace broken circuits and diagnose batteries — yet it has one strict red line you must never cross!',
    stories:[
      ['Safety Red Line','In current mode, a multimeter\'s internal resistance is tiny (nearly a bare wire). Connecting it in parallel across a power supply creates an instant short circuit — blowing the internal mA fuse in a flash!'],
      ['Counterintuitive Insight','"OL" on the screen does not mean dead battery — it stands for Over Limit (or Open Loop)! When probes hang in open air during a resistance test, infinite resistance makes "OL" a sign of a healthy meter.'],
      ['Bench Essential','From troubleshooting smartphone motherboards to testing spacecraft avionics, the digital multimeter remains the #1 diagnostic stethoscope on every engineer\'s bench.']
    ],
    poll:{
      q:'Before touching multimeter probes across a resistor on a circuit board to measure its resistance, what is the most critical safety step?',
      options:['Power off the board completely (and ideally isolate one lead)','Keep the board powered on so resistance can be read','Turn the dial to DC current mode first'],
      answer:0,
      explain:'Resistance mode uses the meter\'s own internal battery to probe the component. Measuring a live circuit corrupts the reading and can instantly damage the meter\'s precision resistor network!'
    },
    demo:{label:'Safe 6.0 V DC Voltage Check',params:{mode:0,supply:6,load:300,power:1,jack:0,wiring:0,range:1,polarity:0,fuse:0},play:false},
    mission:{
      title:'Safely Measure 6.0 V DC',
      goal:'Set up a safe parallel DC voltage measurement (red lead in VΩ jack, supply ON, fuse intact) and bring load voltage into 5.90–6.10 V.',
      check:(p,s)=>p.mode===0&&s.status==='ok'&&s.voltage>=5.9&&s.voltage<=6.1,
      hint:(p,s)=>p.mode!==0||s.status!=='ok'?'Check that mode is DC Voltage, red lead is in VΩ, wiring is parallel, and external power is ON.':`Current load voltage is ${s.voltage.toFixed(2)} V (target 5.90–6.10 V).`
    }
  },
  emf:{
    tag:'Winter Phone Shutdown Mystery',
    hook:'Why does a smartphone with 25% battery left suddenly die in freezing weather the moment you open the camera — only to bounce right back indoors?',
    stories:[
      ['Everyday Mystery Solved','Cold thickens a lithium battery\'s electrolyte, sending **internal resistance r soaring severalfold**! Launching the camera spikes current I, internal voltage drop Ir eats the headroom, and terminal voltage U = E − Ir dips below shutdown!'],
      ['Counterintuitive Insight','A bigger load resistor does not always draw more power! External power hits its absolute peak P_max = E²/(4r) right when load resistance matches internal resistance (R = r)!'],
      ['EV Engineering','An electric car\'s sub-zero battery preconditioning system exists precisely to lower internal resistance r, letting the battery\'s full EMF reach the drive motor.']
    ],
    poll:{
      q:'Keeping battery EMF and internal resistance constant, you increase the external load resistance. How do terminal voltage U and circuit current I respond?',
      options:['U rises while I drops (opposite directions)','Both U and I rise together','Both U and I drop together'],
      answer:0,
      explain:'Higher load resistance lowers current I = E/(R+r), shrinking the internal drop Ir — so terminal voltage U = E − Ir climbs closer to the full EMF E!'
    },
    demo:{label:'High-Resistance "Frozen Battery" Drop (r = 2.0 Ω)',params:{load:2,source:3.6,internal:2},play:false},
    mission:{
      title:'Impedance Match: Extract Peak Power',
      goal:'Set EMF E = 3.0 V and internal resistance r = 1.0 Ω, then tune load resistance R to hit maximum output power (≥ 2.20 W)!',
      check:(p,s)=>Math.abs(p.source-3)<=0.05&&Math.abs(p.internal-1)<=0.05&&s.power>=2.2,
      hint:(p,s)=>Math.abs(p.source-3)>0.05||Math.abs(p.internal-1)>0.05?'Set E = 3.0 V and r = 1.0 Ω first.':`Current load power is ${s.power.toFixed(2)} W (target ≥ 2.20 W). Hint: when does R match r?`
    }
  },
  induction:{
    tag:'The Decade That Lit the World',
    hook:'In 1831, Michael Faraday plunged a magnet into a wire coil and saw a galvanometer needle twitch — a single flicker that built the modern power grid.',
    stories:[
      ['Historic Moment','After Ørsted showed electricity makes magnetism, Faraday wrote "Convert magnetism into electricity" inside his notebook and hunted for ten years before cracking the secret: static fields generate nothing — only **changing magnetic fields** drive current!'],
      ['Counterintuitive Insight','Drop a strong neodymium magnet down a pure copper tube (copper is non-magnetic!) and it floats lazily downward as if falling through honey — eddy currents induced inside the copper push back via Lenz\'s law!'],
      ['Mega-Engineering','High-speed trains do not rely solely on friction pads to stop: they flip traction motors into generators, letting electromagnetic drag slow the train while feeding kinetic energy back into the grid (regenerative braking)!']
    ],
    poll:{
      q:'Push a powerful magnet completely inside a closed coil and hold it rock steady. What does the galvanometer needle do?',
      options:['Returns to zero — large flux without change creates no induced current','Stays strongly deflected because the field is strong','Oscillates back and forth continuously'],
      answer:0,
      explain:'Faraday\'s law E = n|ΔΦ/Δt| cares strictly about the rate of change, not the raw flux. No matter how strong the magnet, once flux stops changing, induced EMF drops straight to zero!'
    },
    demo:{label:'High-Speed Plunge Current Spike (v = 6)',params:{pole:0,motion:0,speed:6},play:true},
    mission:{
      title:'Flip Lenz\'s Law: Fast S-Pole Pullout',
      goal:'Switch to the S pole, set motion to pull away from the coil, and push speed above 5.0 to observe the reversed induced current!',
      check:(p)=>p.pole===1&&p.motion===1&&p.speed>=5,
      hint:(p)=>`Current setup: ${p.pole===1?'S pole':'N pole'} · ${p.motion===1?'pulling away':'approaching'} · speed ${p.speed.toFixed(1)} (need S pole, pulling away, speed ≥ 5.0).`
    }
  },
  transformer:{
    tag:'The War of the Currents',
    hook:'In the late 1800s, Edison championed DC while Tesla backed AC — why did the humble transformer settle the War of the Currents for good?',
    stories:[
      ['Historic Moment','Line heating loss scales as P_loss = I²R. Transformers let AC step up to hundreds of thousands of volts, slashing current hundreds of times and cutting transmission loss by tens of thousands — unlocking continental grids!'],
      ['Counterintuitive Insight','Stepping voltage up 5× never creates free energy! By energy conservation U₁I₁ ≈ U₂I₂, quintupling secondary voltage trims maximum available current down to 1/5.'],
      ['Hiding in Plain Sight','The humming utility box down the street steps 10,000 V down to household mains, and a miniature high-frequency transformer inside your GaN phone charger steps it down again safely to 5–20 V.']
    ],
    poll:{
      q:'Connect a transformer\'s primary coil to a steady dry-cell battery (constant DC). Once steady, will the secondary coil output continuous voltage?',
      options:['No — steady DC produces no continuously changing magnetic flux','Yes — it transforms normally by the turns ratio','Voltage climbs indefinitely'],
      answer:0,
      explain:'Transformers operate via mutual induction and require alternating current to keep magnetic flux changing. Constant DC causes only a brief pulse at switch-on and switch-off, then drops to 0 V!'
    },
    demo:{label:'5× Step-Up Showcase (100 → 500 turns)',params:{primary:100,secondary:500,input:5},play:false},
    mission:{
      title:'Design a Precision 12 V Transformer',
      goal:'Tune primary turns, secondary turns, and input voltage so secondary output lands between 11.8 and 12.2 V.',
      check:(p,s)=>s.voltage>=11.8&&s.voltage<=12.2,
      hint:(p,s)=>`Current secondary voltage is ${s.voltage.toFixed(2)} V (target 11.8–12.2 V). Remember U₂/U₁ = N₂/N₁!`
    }
  },
  sensor:{
    tag:'Senses for Machines',
    hook:'Right as dusk settles in, how does an entire avenue of streetlights flicker on together without a single human flipping a switch?',
    stories:[
      ['How It Works','A photoresistor (LDR) is a semiconductor "electronic eye": incoming photons free charge carriers so brighter light lowers resistance. At dusk, resistance climbs sharply, nudging a voltage divider past its threshold to light the lamp!'],
      ['Counterintuitive Insight','If swaying tree shadows bounce brightness across a single threshold at twilight, a naive switch chatters wildly! Engineers add hysteresis (a Schmitt trigger), giving turn-on and turn-off a clean buffer band.'],
      ['Everywhere Around Us','Your phone screen dimming against your ear, a robot vacuum sensing stair edges, and a Mars rover entering dust-storm hibernation all rely on sensors translating physical cues into electrical signals.']
    ],
    poll:{
      q:'When ambient light suddenly grows dimmer, what typically happens to the resistance of a CdS photoresistor?',
      options:['It rises sharply — fewer photons free fewer charge carriers','It drops sharply','It stays completely unchanged'],
      answer:0,
      explain:'Stronger light excites more charge carriers inside the semiconductor, lowering resistance. In darkness, resistance shoots upward — giving the control circuit a crisp signal of nightfall.'
    },
    demo:{label:'Twilight Trigger Brink (290 lx vs 300 lx threshold)',params:{light:290,threshold:300,supply:6},play:false},
    mission:{
      title:'Tune a 400 lx Smart Dusk Streetlight',
      goal:'Set the turn-on illuminance threshold to 400 lx, then dim ambient light just enough to switch the lamp on (light ≤ 400 lx with active lamp current).',
      check:(p,s)=>p.threshold===400&&p.light<=400&&s.current>5,
      hint:(p,s)=>p.threshold!==400?`Current threshold is ${p.threshold} lx. Set it to 400 lx first.`:`Current light is ${p.light} lx with lamp current ${s.current.toFixed(1)} mA. Dim ambient light below the threshold to switch it on!`
    }
  },
  lamp:{
    tag:'Why Bulbs Pop at Switch-On',
    hook:'Why do classic incandescent bulbs almost always burn out the millisecond you flip the switch on — rather than hours into glowing?',
    stories:[
      ['Everyday Mystery Solved','Tungsten has a strong positive temperature coefficient: its room-temperature "cold resistance" is only 1/10 of its white-hot 2500°C resistance! At switch-on, full voltage hits that tiny cold resistance, unleashing an inrush surge nearly 10× normal current!'],
      ['Counterintuitive Insight','Because resistance climbs as the filament heats up, a bulb\'s I–U graph bends toward the voltage axis — making it a textbook "non-ohmic" component!'],
      ['Lighting Revolution','Incandescent bulbs waste over 90% of their electricity as heat, whereas modern white LEDs emit light directly from electron transitions — matching brightness while using over 85% less energy.']
    ],
    poll:{
      q:'You raise a small bulb\'s voltage from 1.2 V to 2.4 V (doubling it) and wait for thermal equilibrium. Does the current double?',
      options:['Less than 2× — the hotter filament has higher resistance','Exactly 2×','More than 2×'],
      answer:0,
      explain:'Comparing thermally settled states, higher voltage heats the tungsten filament and raises resistance. On an I-versus-U curve, slope tapers off — so doubling voltage yields less than double the current.'
    },
    demo:{label:'White-Hot Nonlinear Bend (U = 3.6 V)',params:{voltage:3.6,ratedI:0.35,coldRatio:0.15},play:false},
    mission:{
      title:'Drive a Steady 1.00 W Filament Bulb',
      goal:'Adjust supply voltage and bulb properties so actual electrical power P = UI falls between 0.95 and 1.05 W.',
      check:(p,s)=>s.power>=0.95&&s.power<=1.05,
      hint:(p,s)=>`Current bulb power is ${s.power.toFixed(2)} W (target 0.95–1.05 W). Nudge the voltage and watch power respond.`
    }
  },
  refraction:{
    tag:'Light\'s Fastest Path',
    hook:'Why does a straw in a glass of water look bent? Light actually outsmarts human calculus — always picking the quickest route from point A to point B!',
    stories:[
      ['Physics Philosophy','In 1662, Fermat proposed the Principle of Least Time: light travels faster in air than in glass, so like a lifeguard racing across sand before angling into the surf, it bends to minimize total travel time — yielding Snell\'s law directly!'],
      ['Counterintuitive Insight','A fish gazing up from the bottom of a pond does not see a flat sky — it sees a 97° circular "sky window" compressing the entire 180° world above the horizon into the critical-angle cone!'],
      ['Optical Mirage','Shimmering "puddles" on sun-baked asphalt and desert mirages happen when hot, lower-index air near the ground smoothly bends skylight upward into your eyes.']
    ],
    poll:{
      q:'Light enters a glass block from air as the angle of incidence doubles from 30° to 60°. Does the angle of refraction also double?',
      options:['No — sin i / sin r stays constant, not i / r','Yes, it doubles cleanly','The refracted angle actually shrinks'],
      answer:0,
      explain:'Snell\'s law locks the ratio of sines: sin i / sin r = n. Because sin 60° / sin 30° = √3 ≈ 1.732 < 2, the refracted angle grows more slowly than the incident angle!'
    },
    demo:{label:'Gem-Grade Steep Refraction (i = 70°, n = 1.75)',params:{angle:70,index:1.75},play:false},
    mission:{
      title:'Refract an Exact 30.0° Beam',
      goal:'Keep standard glass at n = 1.50 and adjust incident angle i so the refracted angle r lands between 29.5° and 30.5°.',
      check:(p,s)=>Math.abs(p.index-1.5)<=0.01&&s.refracted>=29.5&&s.refracted<=30.5,
      hint:(p,s)=>Math.abs(p.index-1.5)>0.01?'Keep refractive index at n = 1.50.':`Current refracted angle is ${s.refracted.toFixed(2)}° (target 29.5°–30.5°). Try solving sin i = 1.5 × sin 30°!`
    }
  },
  doubleSlit:{
    tag:'Most Beautiful Experiment',
    hook:'Voted #1 by Physics World readers as the most beautiful experiment in history, the double slit still sends chills down spines even when photons pass one at a time!',
    stories:[
      ['Historic Moment','In 1801, physician-physicist Thomas Young punched a pinhole in a shutter and split sunlight with a thin card — revealing bright-and-dark interference fringes that ended a century of Newtonian corpuscular dogma.'],
      ['Quantum Shock','When scientists dimmed the source to fire **one single photon at a time**, isolated dots appeared on the detector — yet thousands of single hits built up the exact same interference stripes, as though each photon traveled both slits and interfered with itself!'],
      ['Cosmic Precision','LIGO\'s twin 4-kilometer laser interferometer arms detect fringe shifts smaller than one-thousandth of a proton\'s width — letting humanity hear black holes colliding 1.3 billion light-years away!']
    ],
    poll:{
      q:'Widen the separation d between the two slits (leaving everything else unchanged). How do the interference fringes on the screen change?',
      options:['Fringes pack closer together (smaller spacing)','Fringes spread farther apart (larger spacing)','Fringes vanish completely'],
      answer:0,
      explain:'Fringe spacing Δx = Lλ/d is **inversely** proportional to slit separation d! Pulling the slits farther apart makes the path difference swing faster across the screen, crowding the fringes tighter!'
    },
    demo:{label:'Deep-Red Wide Fringes (660 nm, d = 0.14 mm)',params:{wavelength:660,gap:0.14,distance:1.5},play:false},
    mission:{
      title:'Tune Golden 3.00 mm Fringe Spacing',
      goal:'Adjust wavelength, slit separation, or screen distance so adjacent bright-fringe spacing Δx lands between 2.95 and 3.05 mm.',
      check:(p,s)=>s.spacing>=2.95&&s.spacing<=3.05,
      hint:(p,s)=>`Current fringe spacing Δx = ${s.spacing.toFixed(2)} mm (target 2.95–3.05 mm). Hint: Δx = Lλ/d.`
    }
  },
  oilFilm:{
    tag:'Measuring Atoms with a Spoon',
    hook:'In 1773, Benjamin Franklin poured a teaspoon of olive oil onto a pond — a century later, that stunt helped physicists measure invisible molecules for the first time!',
    stories:[
      ['Historic Moment','Franklin marveled as a single teaspoon calmed half an acre of ripples. In 1890, Lord Rayleigh and German pioneer Agnes Pockels realized an oil film thins down to a single-molecule layer — so volume divided by area reveals molecular diameter!'],
      ['Counterintuitive Insight','At the default 50 drops per milliliter, each drop is about 0.020 mL. At 0.10% volume fraction, it holds just 0.000020 mL of pure oleic acid — yet measuring its fully spread surface area estimates molecular scale.'],
      ['Clever Science','This is high-school physics\' ultimate "macro-to-nano" trick: no electron microscope needed — just a ruler, a graduated cylinder, and a tray of water to knock on the door of the nanoscale!']
    ],
    poll:{
      q:'If you mistakenly divide the total volume of 1 drop of alcohol–oleic-acid solution by the film area, what happens to your molecular diameter estimate?',
      options:['It is wildly too large (counting all the alcohol as oleic acid)','It is wildly too small','No effect — alcohol adds no volume'],
      answer:0,
      explain:'If one drop has volume V and oleic-acid volume fraction φ, the acid volume is φV. Using V instead inflates the thickness by 1/φ — at the default φ = 0.10% = 0.001, that exaggerates diameter 1000×.'
    },
    demo:{label:'Two Dilute Drops Fully Spread (0.05% fraction)',params:{fraction:0.05,drops:50,count:2,filmProgress:100},play:false},
    mission:{
      title:'Spread a Clean 100 cm² Monolayer',
      goal:'Keep film spread at 100% and adjust concentration and drop count so the oil-film area lands between 95 and 115 cm².',
      check:(p,s)=>p.filmProgress>=100&&s.area>=95&&s.area<=115,
      hint:(p,s)=>p.filmProgress<100?'Set oil-film spread progress to 100% first.':`Current film area is ${s.area.toFixed(1)} cm² (target 95–115 cm²).`
    }
  },
  boyle:{
    tag:'Lifeline of Deep Diving',
    hook:'When scuba divers face an emergency 20 meters underwater, why is the #1 iron rule "never hold your breath while ascending"?',
    stories:[
      ['Rule of Survival','Every 10 meters of depth adds 1 atmosphere of pressure. At 20 m, pressure is 3× surface pressure; rush upward holding a full breath and, by Boyle\'s law pV = C, the air in your lungs expands toward 3× its volume!'],
      ['Historic Moment','In 1662, Robert Boyle poured mercury into a tall J-shaped glass tube to squeeze trapped air, uncovering the crisp inverse link between pressure and volume — launching quantitative chemistry and thermodynamics.'],
      ['Hidden Detail','In real Boyle\'s law setups, a tiny pocket of unseen "dead-volume air" inside the rubber tubing compresses right alongside the syringe — ignore it, and your straight p-versus-1/V line mysteriously curves!']
    ],
    poll:{
      q:'At room temperature, you slam a syringe plunger from 600 mL to 300 mL (halving volume). Right afterward, pressure briefly overshoots 2× — why?',
      options:['Fast compression has no time to shed heat, briefly warming the gas','The number of gas molecules increased','Dead-volume tubing raised the pressure'],
      answer:0,
      explain:'Boyle\'s law assumes constant temperature (isothermal change). Rapid compression does work on the gas, spiking internal energy and temperature above 2× pressure; push slowly and pause for heat to dissipate!'
    },
    demo:{label:'Deep-Sea High-Pressure Compression (220 mL, 330 K)',params:{volume:220,temp:330,deadVolume:0},play:false},
    mission:{
      title:'Dial Gas Pressure to ~100 kPa',
      goal:'Hold temperature at 300 K and dead volume at 0 mL, then tune absolute pressure into 98–105 kPa (100 kPa = 1 bar; standard atmosphere = 101.325 kPa).',
      check:(p,s)=>p.temp===300&&p.deadVolume===0&&s.pressure>=98&&s.pressure<=105,
      hint:(p,s)=>p.temp!==300||p.deadVolume!==0?'Set temperature to 300 K and tubing dead volume to 0 mL first.':`Current gas pressure is ${s.pressure.toFixed(1)} kPa (target 98–105 kPa). Try ${s.pressure<98?'compressing the volume further':'expanding the volume slightly'}.`
    }
  },
  diffraction:{
    tag:'Narrower Makes Wider',
    hook:'Close a narrow slit tighter and tighter, and instead of shrinking to a razor line, the light band on the wall suddenly explodes outward — why?',
    stories:[
      ['Counterintuitive Insight','Once a slit shrinks to tens or hundreds of optical wavelengths, light stops marching in straight lines and fans sharply around the edges: the narrower the slit, the wider the central bright band (width ∝ 1/a)!'],
      ['Everyday Mystery Solved','Why can you hear someone around a doorway yet not see them? Human speech wavelengths span decimeters to meters and bend easily around doors; visible light is half a micron wide and barely diffracts past walls!'],
      ['Astronomical Limit','Why does the James Webb Space Telescope unfold a 6.5-meter golden mirror? Every lens faces diffraction blur — only a wider aperture shrinks the diffraction spot enough to resolve galaxies billions of light-years away!']
    ],
    poll:{
      q:'Narrow a single slit from 0.20 mm down to 0.10 mm (half as wide). How does the full width of the central bright fringe change?',
      options:['Doubles in width (narrower slit, wider band)','Shrinks to half its width','Keeps the same width, only dimmer'],
      answer:0,
      explain:'Central diffraction width W = 2Lλ/a is inversely proportional to slit width a! Halving the slit doubles the diffraction angle and immediately doubles the central bright band!'
    },
    demo:{label:'Ultra-Narrow Slit "Reverse Blow-Up" (a = 0.07 mm)',params:{wavelength:650,slit:0.07,distance:1.6},play:false},
    mission:{
      title:'Spread a 15.0 mm Widescreen Diffraction Band',
      goal:'Tune slit width, wavelength, or screen distance so the central bright fringe full width lands between 14.5 and 15.5 mm.',
      check:(p,s)=>s.width>=14.5&&s.width<=15.5,
      hint:(p,s)=>`Current central band width is ${s.width.toFixed(2)} mm (target 14.5–15.5 mm). Narrowing the slit or shifting toward red light widens the band!`
    }
  },
  travelingWave:{
    tag:'How the Stadium Wave Races',
    hook:'A stadium wave rockets around a World Cup arena at exhilarating speed — even though not a single spectator ever leaves their seat!',
    stories:[
      ['Living Metaphor','A wave does not transport matter — it carries **oscillation and energy**! Each colored bead on the rope simply bobs up and down in place while the crest races forward, just like fans in the stands.'],
      ['Counterintuitive Insight','Shake a rope with twice the arm swing (doubling amplitude) — does the wave travel faster? Not at all! Wave speed is set by the medium and wave type; bigger amplitude makes taller crests, not faster travel.'],
      ['Lifesaving Warning','During an earthquake, swift longitudinal P-waves outrun destructive transverse S-waves by precious seconds — earthquake early-warning networks exploit that speed gap to alert phones ahead of the shaking!']
    ],
    poll:{
      q:'A transverse wave travels rightward along a rope tied with a green marker bead. As crests roll past to the right, how does the bead move?',
      options:['Bobs up and down at its original horizontal position without drifting right','Gets carried continuously to the right by the crests','Rolls rightward in circles'],
      answer:0,
      explain:'"Particles do not travel with the wave" is the core rule of mechanical waves! Each segment oscillates vertically around equilibrium while passing phase and energy onward.'
    },
    demo:{label:'High-Frequency Surge Wave (f = 2.0 Hz, A = 8 cm)',params:{frequency:2,lambda:0.8,amp:8},play:true},
    mission:{
      title:'Dial In an Exact 2.40 m/s Wave Speed',
      goal:'Change frequency f and wavelength λ (away from the default 1 Hz / 1 m) so wave speed v = λf lands between 2.35 and 2.45 m/s.',
      check:(p,s)=>s.velocity>=2.35&&s.velocity<=2.45,
      hint:(p,s)=>`Current wave speed v = ${s.velocity.toFixed(2)} m/s (target 2.35–2.45 m/s). Try pairing values via v = λ × f!`
    }
  },
  totalReflection:{
    tag:'Trapping Light Inside Glass',
    hook:'Light insists on traveling in straight lines — so how do subsea fiber-optic cables steer laser pulses across oceans for thousands of kilometers with barely a leak?',
    stories:[
      ['World-Changing Vision','In 1966, physicist Charles K. Kao predicted that ultra-pure silica fibers could guide light via total internal reflection — sparking the global high-speed internet and winning the 2009 Nobel Prize in Physics!'],
      ['Why Diamonds Sparkle','Why does a diamond outshine glass so dramatically? Its refractive index reaches 2.42, shrinking the critical angle to just 24.4°! Light entering the stone bounces internally off the facets and erupts back out the crown in dazzling fire!'],
      ['Counterintuitive Insight','Total internal reflection only occurs when light travels from an **optically denser medium to a rarer one** (glass → air, water → air). Shining from air into glass can never totally reflect at any angle!']
    ],
    poll:{
      q:'For light to undergo 100% total internal reflection at a glass–air boundary, which two conditions must both hold?',
      options:['Light travels from glass toward air, with incident angle ≥ critical angle','Light travels from air into glass, with incident angle > 45°','Any direction works as long as the glass is thick enough'],
      answer:0,
      explain:'Going from higher index n₁ to lower index n₂, the critical angle satisfies sin C = n₂/n₁. At angle C, the refracted ray grazes the surface; beyond C, no refracted wave enters the second medium, yielding 100% reflection at an ideal lossless boundary.'
    },
    demo:{label:'Past Critical Angle 41.8° → 100% Total Reflection',params:{angle:43,index:1.5},play:false},
    mission:{
      title:'Build a High-Index Optical Fiber Channel',
      goal:'Raise glass refractive index so the critical angle falls between 37.0° and 38.5°, then push the incident angle past critical for 100% total internal reflection!',
      check:(p,s)=>s.critical>=37&&s.critical<=38.5&&s.total&&!s.atCritical,
      hint:(p,s)=>s.critical<37||s.critical>38.5?`Current critical angle is ${s.critical.toFixed(2)}° (target 37.0°–38.5°). Raise refractive index n to around 1.62!`:`Critical angle is on target — now increase the incident angle past ${s.critical.toFixed(1)}° to trigger total reflection!`
    }
  },
  photoelectric:{
    tag:'Einstein\'s Nobel Prize',
    hook:'Many assume Einstein won the Nobel Prize for relativity — yet the 1921 citation honored one breakthrough above all: unlocking the photoelectric effect with light quanta!',
    stories:[
      ['Historic Moment','Classical wave theory insisted brighter light packs more energy and should eventually knock electrons loose. Experiments humiliated that idea: blazing searchlight-strength red light freed zero electrons, while faint violet light triggered instant current!'],
      ['Stroke of Genius','In 1905, 26-year-old Einstein proposed light arrives as discrete "photon bullets" of energy E = hν: if a single bullet falls below the metal\'s work function W, an army of bullets still cannot eject an electron — and quantum physics dawned!'],
      ['Modern Impact','From the CMOS image sensor inside your phone camera turning light into photos to the vast solar wings powering orbital space stations, the photoelectric effect works every second of the day!']
    ],
    poll:{
      q:'When incident light frequency sits below a metal\'s threshold frequency, you crank photon flux (intensity) up to 20× maximum. What happens to photocurrent?',
      options:['It stays strictly zero — single photons lack the energy to free electrons','A faint photocurrent appears','Photocurrent jumps 20×'],
      answer:0,
      explain:'Single-photon emission is an all-or-nothing knock: when hν < W, no matter how many photons strike per second, none can clear the work-function hurdle, so saturation photocurrent stays dead at zero!'
    },
    demo:{label:'Max-Intensity Red Light, Still Zero Current (ν = 4.5, max flux)',params:{frequency:4.5,work:2.3,flux:20},play:false},
    mission:{
      title:'Launch 1.00 eV Photoelectrons',
      goal:'Keep metal work function at W = 2.30 eV and adjust light frequency so maximum photoelectron kinetic energy E_k lands between 0.95 and 1.05 eV!',
      check:(p,s)=>Math.abs(p.work-2.3)<=0.02&&s.energy>=0.95&&s.energy<=1.05,
      hint:(p,s)=>Math.abs(p.work-2.3)>0.02?'Set work function back to 2.30 eV first.':`Current max kinetic energy is ${s.energy.toFixed(3)} eV (target 0.95–1.05 eV). Try tuning frequency near 8.0 × 10¹⁴ Hz!`
    }
  },
  isochoric:{
    tag:'Birth of Absolute Zero',
    hook:'No one has ever chilled matter all the way to -273.15°C — so how did physicists pinpoint the universe\'s rock-bottom temperature two centuries early?',
    stories:[
      ['Historic Moment','Jacques Charles and Joseph Louis Gay-Lussac plotted constant-volume gas pressure against Celsius temperature and extended the straight lines backward into the cold — every gas converged to zero pressure at the exact same point: -273.15°C!'],
      ['Counterintuitive Insight','Heating a sealed tank from 20°C to 40°C doubles the Celsius number, yet pressure rises under 7%! Molecular kinetic energy tracks Kelvin (293 K → 313 K), never Celsius!'],
      ['Real-World Caution','Never leave aerosol cans inside a sun-baked car or force open a pressurized cooker before venting — constant-volume heating drives steep pressure spikes, all written in p/T = C!']
    ],
    poll:{
      q:'Gas in a sealed rigid tank heats from 20°C to 40°C (doubling Celsius temperature). Roughly how much does absolute pressure increase?',
      options:['Only about 6.8% (293 K to 313 K)','100% (it doubles)','It stays unchanged'],
      answer:0,
      explain:'Gay-Lussac\'s law p ∝ T requires absolute Kelvin temperature T = t + 273.15 K. Since 313.15 / 293.15 ≈ 1.068, pressure rises only a modest 6.8%!'
    },
    demo:{label:'High-Temp Pressure Warning (140 °C, 320 mL)',params:{temp:140,volume:320},play:false},
    mission:{
      title:'Hold an Isochoric Chamber at 80 kPa',
      goal:'Lock container volume at 400 mL and tune gas temperature so absolute pressure falls neatly between 78 and 82 kPa.',
      check:(p,s)=>p.volume===400&&s.pressure>=78&&s.pressure<=82,
      hint:(p,s)=>p.volume!==400?'Set container volume to 400 mL first.':`Current pressure is ${s.pressure.toFixed(1)} kPa (target 78–82 kPa). Try ${s.pressure<78?'warming it further':'cooling it down slightly'}.`
    }
  },
  decay:{
    tag:'Atomic Hourglass of Time',
    hook:'Archaeologists can take a sesame-seed-sized fleck of charcoal from a Sanxingdui ivory relic and date it to over three millennia ago — how?',
    stories:[
      ['Archaeological Marvel','Once an organism dies, carbon exchange with the environment stops. Carbon-14 has a half-life near 5730 years; dating from the remaining ratio still requires calibration curves and reporting measurement uncertainty.'],
      ['Counterintuitive Insight','After two half-lives, each parent nucleus independently has a 1/4 chance of surviving. Starting with 1200 nuclei, the expected remainder is 300 — though actual counts fluctuate from run to run.'],
      ['Quantum Chance','No one can predict when a single nucleus will decay. Under identical conditions, starting with more parent nuclei shrinks the relative statistical fluctuation in the surviving fraction.']
    ],
    poll:{
      q:'A radioactive sample has a 4-second half-life. After 8 seconds (two half-lives), roughly what fraction of parent nuclei remain undecayed?',
      options:['About 25% (one quarter)','0% (two half-lives decay everything)','About 50%'],
      answer:0,
      explain:'The expected surviving count is N₀·(1/2)^(t/T), giving 25% after two half-lives. The bench curve shows this expectation, while finite-sample nuclear runs naturally fluctuate around it.'
    },
    demo:{label:'Rapid Exponential Avalanche (T = 2.0 s, N₀ = 1600)',params:{halfLife:2,initial:1600},play:true},
    mission:{
      title:'Catch the Two-Half-Lives Milestone',
      goal:'Set half-life to 3.0 s and initial nuclei to 1200, press play, and pause right when the remaining fraction lands between 22% and 28%, then verify!',
      check:(p,s)=>Math.abs(p.halfLife-3)<=0.05&&p.initial===1200&&s.fraction>=22&&s.fraction<=28,
      hint:(p,s)=>Math.abs(p.halfLife-3)>0.05||p.initial!==1200?'Set half-life to 3.0 s and initial nuclei to 1200 first.':`Current remaining fraction is ${s.fraction.toFixed(1)}% (target 22%–28%). Try advancing to around 6.0 s!`
    }
  },
  analogOhm:{
    tag:'Beauty of a Reversed Scale',
    hook:'Every voltmeter and ammeter reads zero on the left and full scale on the right — why does an analog ohmmeter flip to "∞ on the left, 0 on the right" with cramped left markings?',
    stories:[
      ['Clever Design','With open probes, resistance is infinite so current is zero and the needle rests at the far left (∞). Short the probes together and resistance drops to 0 Ω, driving maximum full-scale current — placing 0 Ω on the far right!'],
      ['Counterintuitive Insight','Even after you re-zero an aging battery back to 0 Ω, resistance readings turn out **systematically too high**! Lower EMF forces you to shrink internal resistance R_Ω during zeroing, so the same external resistor forms a larger share of the total — deflecting the needle less!'],
      ['Golden Reading Zone','An ohm scale spreads generously near 0 Ω and crowds tightly toward ∞. A fixed needle-reading uncertainty produces the smallest relative resistance error near mid-scale — so always pick a range that parks the pointer near center.']
    ],
    poll:{
      q:'An ohmmeter\'s aging battery drops to 1.20 V. After shorting the leads to re-zero, you measure a true 0.75 kΩ resistor. What will the dial read?',
      options:['Too high (around 0.94 kΩ)','Too low (around 0.60 kΩ)','Dead accurate because you re-zeroed it'],
      answer:0,
      explain:'When EMF E drops, re-zeroing reduces internal resistance R_Ω to preserve full-scale current. Measuring the same R_x now draws less current than with a fresh cell, swinging the needle leftward into larger dial numbers — reading too high!'
    },
    demo:{label:'Aged 1.20 V Battery Error on 0.75 kΩ Load',params:{connection:2,range:0,battery:1.2,trim:1.04,external:0.75},ohmZeroed:true,play:false},
    mission:{
      title:'Hit Center-Scale: Park Needle at 15 Div',
      goal:'On ×1 range with a 1.50 V battery, short the leads to zero first, then connect the test resistor and tune R_x until the needle settles right at center-scale (14.5–15.5 divisions — the mid-scale resistance)!',
      check:(p,s)=>p.range===0&&Math.abs(p.battery-1.5)<1e-8&&p.connection===2&&!s.needsZero&&s.divisions>=14.5&&s.divisions<=15.5,
      hint:(p,s)=>p.range!==0||Math.abs(p.battery-1.5)>=1e-8?'Select ×1 range and set battery EMF to 1.50 V first.':s.needsZero||p.connection!==2?'Short the probes to zero first, then switch to measuring the unknown resistor.':`Current needle deflection is ${s.divisions.toFixed(2)} div (target 14.5–15.5 div). Hint: center-scale resistance equals internal resistance 1.50 kΩ!`
    }
  }
};

const ALL_IDS=Object.keys(FUN_DATA);

// Active timers registry — cleared cleanly on page switch / modal close so zero idle drift, stuck UI, or audio bleed.
let activeCountdown=null, activeCountdownReset=null, activeRoll=null, activeRollReset=null;
function stopFunTimers(){
  if(activeCountdown){clearInterval(activeCountdown);activeCountdown=null;}
  if(activeCountdownReset){const fn=activeCountdownReset;activeCountdownReset=null;fn();}
  if(activeRoll){clearInterval(activeRoll);activeRoll=null;}
  if(activeRollReset){const fn=activeRollReset;activeRollReset=null;fn();}
}
function reloadFunState(){
  funState=funMarks.read();
  lastBadgeRefresh?.();
}
let lastBadgeRefresh=null;

function appendRich(node, text){
  const parts=String(text??'').split(/\*\*([^*]+)\*\*/g);
  for(let i=0;i<parts.length;i++){
    if(!parts[i])continue;
    if(i%2===1){const b=document.createElement('strong');b.textContent=parts[i];node.append(b);}
    else node.append(document.createTextNode(parts[i]));
  }
}
function el(tag,cls,text){
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text!=null){
    if(typeof text==='string'&&text.includes('**'))appendRich(n,text);
    else n.textContent=text;
  }
  return n;
}

// Reusable Live Poll + Timer + One-Click 3D Demo widget (used in both inline drawer & big-screen modal).
function buildPollWidget(kind, data, {big=false, onApplyDemo, onQuizSolved}){
  const wrap=el('div','fun-poll'+(big?' fun-poll-big':''));
  const head=el('div','fun-poll-head');
  head.append(el('span','fun-eyebrow',big?'Classroom Live Poll · Big Screen':'Quick Poll · Guess First'));

  // Built-in classroom countdown (15s / 30s / 60s)
  const timerBox=el('div','fun-timer');
  let totalSec=30, leftSec=30, running=false;
  const clockDisplay=el('output','fun-clock','00:30');
  const startBtn=el('button','fun-chip-btn','Start 30s');
  startBtn.type='button';
  const presetBtns=[15,30,60].map(sec=>{
    const b=el('button','fun-mini-btn',sec+'s');
    b.type='button';b.setAttribute('aria-pressed',String(sec===30));
    b.onclick=()=>{
      stopCountdown();totalSec=leftSec=sec;
      presetBtns.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
      syncTimer();
    };
    return b;
  });
  function syncTimer(){
    const whole=Math.max(0,Math.ceil(leftSec));
    const m=Math.floor(whole/60),s=whole%60;
    clockDisplay.textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
    clockDisplay.classList.toggle('urgent',running&&leftSec<=5&&leftSec>0);
    startBtn.textContent=running?'Pause':leftSec<=0?'Restart '+totalSec+'s':'Start '+totalSec+'s';
  }
  function stopCountdown(){
    if(activeCountdown){clearInterval(activeCountdown);activeCountdown=null;}
    activeCountdownReset=null;
    running=false;syncTimer();
  }
  startBtn.onclick=()=>{
    if(running){stopCountdown();return;}
    if(leftSec<=0)leftSec=totalSec;
    stopCountdown();
    running=true;
    activeCountdownReset=()=>{running=false;syncTimer();};
    let last=performance.now();
    syncTimer();
    activeCountdown=setInterval(()=>{
      if(!wrap.isConnected){stopCountdown();return;}
      const now=performance.now();
      leftSec=Math.max(0,leftSec-(now-last)/1000);
      last=now;
      syncTimer();
      if(leftSec<=0){
        stopCountdown();
        try{soundCue('strike');}catch{}
      }
    },200);
  };
  timerBox.append(clockDisplay,startBtn,...presetBtns);
  head.append(timerBox);
  wrap.append(head);

  wrap.append(el('p','fun-question',data.poll.q));

  // Mode toggle: self-quiz click vs teacher hand-raise tallies
  const votes=[0,0,0];
  let revealed=false, picked=-1;
  const optList=el('div','fun-options');
  const letters=['A','B','C'];
  const rows=data.poll.options.map((text,i)=>{
    const row=el('div','fun-opt');
    const bar=el('span','fun-opt-bar');
    const pickBtn=el('button','fun-opt-main');
    pickBtn.type='button';
    const badge=el('b','fun-opt-key',letters[i]);
    const label=el('span','fun-opt-text',text);
    const stat=el('em','fun-opt-stat','');
    pickBtn.append(badge,label,stat);
    pickBtn.onclick=()=>{
      picked=i;
      if(!big){revealed=true;if(i===data.poll.answer){saveFunStep('quizzes',kind);onQuizSolved?.();}}
      else{votes[i]++;}
      renderState();
    };
    const tally=el('div','fun-tally');
    const minus=el('button','fun-tally-btn','−');minus.type='button';minus.setAttribute('aria-label','Decrease votes for '+letters[i]);
    const count=el('span','fun-tally-num','0');
    const plus=el('button','fun-tally-btn','+');plus.type='button';plus.setAttribute('aria-label','Increase votes for '+letters[i]);
    minus.onclick=e=>{e.stopPropagation();votes[i]=Math.max(0,votes[i]-1);renderState();};
    plus.onclick=e=>{e.stopPropagation();votes[i]++;renderState();};
    tally.append(minus,count,plus);
    row.append(bar,pickBtn,tally);
    optList.append(row);
    return {row,bar,stat,count};
  });
  wrap.append(optList);

  const controls=el('div','fun-poll-actions');
  const revealBtn=el('button','sub-button fun-primary-btn','Reveal Answer & Why');revealBtn.type='button';
  const resetVotes=el('button','sub-button','Reset Votes');resetVotes.type='button';
  const demoBtn=el('button','sub-button fun-demo-btn','Verify in 3D · '+data.demo.label);demoBtn.type='button';
  controls.append(revealBtn,resetVotes,demoBtn);
  wrap.append(controls);

  const explainBox=el('div','fun-explain');explainBox.hidden=true;
  wrap.append(explainBox);

  function renderState(){
    const total=votes[0]+votes[1]+votes[2];
    rows.forEach((r,i)=>{
      const pct=total?Math.round(votes[i]/total*100):0;
      r.bar.style.width=pct+'%';
      r.count.textContent=String(votes[i]);
      r.stat.textContent=total?`${votes[i]} ${votes[i]===1?'vote':'votes'} · ${pct}%`:'';
      r.row.classList.toggle('is-picked',picked===i);
      r.row.classList.toggle('is-correct',revealed&&i===data.poll.answer);
      r.row.classList.toggle('is-wrong',revealed&&picked===i&&i!==data.poll.answer);
    });
    revealBtn.textContent=revealed?'Hide Answer':'Reveal Answer & Why';
    explainBox.hidden=!revealed;
    if(revealed){
      const prefix=picked===data.poll.answer?'Correct! ':picked>=0&&!big?`The answer is ${letters[data.poll.answer]}. `:`Answer: ${letters[data.poll.answer]} · `;
      explainBox.innerHTML='';
      explainBox.append(el('strong','',prefix));
      appendRich(explainBox,data.poll.explain);
    }
  }
  revealBtn.onclick=()=>{
    revealed=!revealed;
    if(revealed){stopCountdown();if(picked===data.poll.answer){saveFunStep('quizzes',kind);onQuizSolved?.();}}
    renderState();
  };
  resetVotes.onclick=()=>{votes[0]=votes[1]=votes[2]=0;picked=-1;revealed=false;renderState();};
  demoBtn.onclick=()=>{stopFunTimers();onApplyDemo?.(data.demo);};
  renderState();
  return wrap;
}

// Classroom random student number picker (1..N, no-repeat mode, zero rAF).
function buildPickerWidget(){
  const box=el('div','fun-picker');
  const head=el('div','fun-picker-head');
  head.append(el('span','fun-eyebrow','Random Picker · Call on a Student'));
  const rangeLabel=el('label','fun-picker-range','Class size ');
  const maxIn=document.createElement('input');
  maxIn.type='number';maxIn.min='5';maxIn.max='120';maxIn.value='50';maxIn.setAttribute('aria-label','Total class size');
  rangeLabel.append(maxIn);
  head.append(rangeLabel);

  const stage=el('div','fun-picker-stage');
  const numOut=el('output','fun-picker-num','—');
  const note=el('small','fun-picker-note','Click "Pick a Student" to spin the roster');
  stage.append(numOut,note);

  const picked=new Set();
  const actions=el('div','fun-picker-actions');
  const drawBtn=el('button','sub-button fun-primary-btn','Pick a Student');drawBtn.type='button';
  const resetBtn=el('button','sub-button','Reset Drawn');resetBtn.type='button';
  const hist=el('div','fun-picker-history');
  actions.append(drawBtn,resetBtn);

  function renderHistory(){
    hist.textContent=picked.size?`Drawn this round (${picked.size}): ${[...picked].map(n=>'#'+n).join(', ')}`:'';
  }
  function stopRoll(){
    if(activeRoll){clearInterval(activeRoll);activeRoll=null;}
    activeRollReset=null;
    drawBtn.disabled=false;
  }
  function pruneToMax(){
    const max=Math.max(5,Math.min(120,Math.round(Number(maxIn.value)||50)));
    maxIn.value=String(max);
    for(const n of [...picked])if(n>max)picked.delete(n);
    renderHistory();
    return max;
  }
  maxIn.onchange=pruneToMax;
  drawBtn.onclick=()=>{
    const max=pruneToMax();
    const pool=[];
    for(let i=1;i<=max;i++)if(!picked.has(i))pool.push(i);
    if(!pool.length){note.textContent='Everyone in class has been called this round. Click "Reset Drawn" to start fresh.';return;}
    stopRoll();
    drawBtn.disabled=true;
    activeRollReset=()=>{drawBtn.disabled=false;};
    let ticks=0;
    activeRoll=setInterval(()=>{
      if(!box.isConnected){stopRoll();return;}
      ticks++;
      const preview=pool[Math.floor(Math.random()*pool.length)];
      numOut.textContent='#'+preview;
      if(ticks>=12){
        stopRoll();
        const winner=pool[Math.floor(Math.random()*pool.length)];
        picked.add(winner);
        numOut.textContent='#'+winner;
        note.textContent=`Student #${winner}, share your prediction or step up to run the lab!`;
        renderHistory();
        try{soundCue('clasp');}catch{}
      }
    },65);
  };
  resetBtn.onclick=()=>{stopRoll();picked.clear();numOut.textContent='—';note.textContent='History cleared — ready to draw again.';renderHistory();};

  box.append(head,stage,actions,hist);
  return box;
}

function buildStoriesView(data, onApplyDemo){
  const wrap=el('div','fun-stories-wrap');
  const lead=el('p','fun-hook',data.hook);
  const grid=el('div','fun-stories');
  for(const [kicker,body] of data.stories){
    const card=el('article','fun-story-card');
    card.append(el('h4','',kicker),el('p','',body));
    grid.append(card);
  }
  const bar=el('div','fun-story-foot');
  const demoBtn=el('button','sub-button fun-demo-btn','Launch 3D Demo · '+data.demo.label);
  demoBtn.type='button';
  demoBtn.onclick=()=>{stopFunTimers();onApplyDemo?.(data.demo);};
  bar.append(demoBtn);
  wrap.append(lead,grid,bar);
  return wrap;
}

function buildMissionView(kind, data, {readBench, onBadgeChange}){
  const wrap=el('div','fun-mission');
  const earned=Boolean(funState.badges[kind]);
  const top=el('div','fun-mission-head');
  const title=el('strong','',data.mission.title);
  const pill=el('span','fun-badge'+(earned?' earned':''),earned?'✓ Explorer Badge Earned':'Challenge Ready');
  top.append(title,pill);
  const goal=el('p','fun-mission-goal',data.mission.goal);
  const status=el('p','fun-mission-status',earned?'Explorer badge unlocked for this lab — feel free to keep experimenting with new parameters!':'Dial in the target setup on the bench above, then click "Check My Setup".');
  status.setAttribute('role','status');
  const checkBtn=el('button','sub-button fun-primary-btn','Check My Setup');
  checkBtn.type='button';
  checkBtn.onclick=()=>{
    const snap=readBench();
    if(!snap){status.textContent='The lab bench is still loading — please try again in a moment.';return;}
    const ok=Boolean(data.mission.check(snap.params,snap.sample,snap.t));
    if(ok){
      saveFunStep('badges',kind);
      pill.textContent='✓ Explorer Badge Earned';pill.classList.add('earned');
      status.textContent=`Challenge complete! Unlocked "${data.mission.title}" (${badgeCount()} / ${ALL_IDS.length} badges).`;
      status.classList.add('ok');
      try{soundCue('switchOn');}catch{}
      onBadgeChange?.();
    }else{
      status.classList.remove('ok');
      status.textContent='Almost there: '+data.mission.hint(snap.params,snap.sample,snap.t);
    }
  };
  const prog=el('small','fun-mission-prog',`Explorer Badges: ${badgeCount()} / ${ALL_IDS.length}`);
  wrap.append(top,goal,el('div','fun-mission-actions'),status,prog);
  wrap.querySelector('.fun-mission-actions').append(checkBtn);
  return {wrap,refreshProg:()=>{prog.textContent=`Explorer Badges: ${badgeCount()} / ${ALL_IDS.length}`;}};
}

// 1. Bench bottom collapsible card (#scienceFun)
function renderScienceFun(root, kind, {readBench, applyDemo}){
  stopFunTimers();
  if(!root)return;
  const data=FUN_DATA[kind];
  root.open=false;
  root.hidden=!data;
  root.replaceChildren();
  if(!data)return;

  const summary=el('summary');
  const left=el('span','','Curiosity & Classroom Interactive');
  const meta=el('small','',`${data.tag} · Stories / Poll / Challenge · Badges ${badgeCount()}/${ALL_IDS.length}`);
  summary.append(left,meta);

  const tabs=el('div','fun-tabs');
  tabs.setAttribute('role','tablist');
  const body=el('div','fun-body');
  const tabDefs=[['stories','Physics Stories'],['poll','Live Poll & Demo'],['mission','Hands-On Challenge']];
  let currentTab='stories';
  const buttons=tabDefs.map(([id,label])=>{
    const b=el('button','fun-tab',label);
    b.type='button';b.setAttribute('role','tab');
    b.onclick=()=>{currentTab=id;renderTab();};
    tabs.append(b);
    return [id,b];
  });
  function updateMeta(){
    meta.textContent=`${data.tag} · Stories / Poll / Challenge · Badges ${badgeCount()}/${ALL_IDS.length}`;
  }
  lastBadgeRefresh=updateMeta;
  function renderTab(){
    stopFunTimers();
    buttons.forEach(([id,b])=>b.setAttribute('aria-selected',String(id===currentTab)));
    body.replaceChildren();
    if(currentTab==='stories')body.append(buildStoriesView(data,applyDemo));
    else if(currentTab==='poll')body.append(buildPollWidget(kind,data,{big:false,onApplyDemo:applyDemo}));
    else body.append(buildMissionView(kind,data,{readBench,onBadgeChange:updateMeta}).wrap);
  }
  root.ontoggle=()=>{if(!root.open)stopFunTimers();};
  root.append(summary,tabs,body);
  renderTab();
}

// 2. Full Classroom Interactive Modal (available on Bench & Lectern Projector mode!)
function openClassroomModal(kind, {showModal, closeModal, readBench, applyDemo}){
  stopFunTimers();
  const data=FUN_DATA[kind];
  if(!data)return;
  const title=labTitles[kind]||catalog[kind]?.name||kind;
  showModal(`Classroom Hub · ${title}`,'<div id="funModalRoot" class="fun-modal"></div>');
  const host=document.getElementById('funModalRoot');
  if(!host)return;

  const nav=el('div','fun-modal-tabs');
  nav.setAttribute('role','tablist');
  const stage=el('div','fun-modal-body');
  const items=[['poll','Class Poll'],['picker','Random Picker'],['stories','Physics Stories'],['mission','Hands-On Challenge']];
  let active='poll';
  const btns=items.map(([id,label])=>{
    const b=el('button','fun-tab',label);b.type='button';b.setAttribute('role','tab');
    b.onclick=()=>{active=id;render();};
    nav.append(b);return [id,b];
  });
  const runDemo=demo=>{closeModal?.();applyDemo?.(demo);};
  function render(){
    stopFunTimers();
    btns.forEach(([id,b])=>b.setAttribute('aria-selected',String(id===active)));
    stage.replaceChildren();
    if(active==='poll')stage.append(buildPollWidget(kind,data,{big:true,onApplyDemo:runDemo}));
    else if(active==='picker')stage.append(buildPickerWidget());
    else if(active==='stories')stage.append(buildStoriesView(data,runDemo));
    else stage.append(buildMissionView(kind,data,{readBench,onBadgeChange:()=>lastBadgeRefresh?.()}).wrap);
  }
  host.append(nav,stage);
  render();
}

// 3. Home Page "Daily Physics Curiosity" Editorial Card
function mountHomeFun(host, {openLabWithDemo}){
  if(!host)return {refresh(){}};
  const todayBase=(new Date().getFullYear()*31+new Date().getMonth()*12+new Date().getDate())%ALL_IDS.length;
  let idx=todayBase;
  function render(){
    const id=ALL_IDS[idx], data=FUN_DATA[id], title=labTitles[id]||catalog[id]?.name||id;
    host.replaceChildren();
    const card=el('article','home-fun-card');
    const head=el('div','home-fun-head');
    const badge=el('span','fun-eyebrow');
    badge.innerHTML=icon('spark')+' Daily Physics Curiosity · '+data.tag;
    const right=el('div','home-fun-tools');
    const medal=el('span','home-fun-medals',`${badgeCount()} / ${ALL_IDS.length} Explorer Badges`);
    const nextBtn=el('button','sub-button home-fun-next','Next Curiosity');nextBtn.type='button';
    nextBtn.onclick=()=>{idx=(idx+1)%ALL_IDS.length;render();};
    right.append(medal,nextBtn);
    head.append(badge,right);

    const h3=el('h3','home-fun-title',data.hook);
    const story=el('p','home-fun-copy',data.stories[0][1]+' '+data.stories[1][1]);

    // Interactive mini-question right on the Home page!
    const quizBox=el('div','home-fun-quiz');
    quizBox.append(el('p','home-fun-q','Quick Quiz: '+data.poll.q));
    const opts=el('div','home-fun-opts');
    const feedback=el('p','home-fun-fb');feedback.hidden=true;feedback.setAttribute('role','status');
    const letters=['A','B','C'];
    data.poll.options.forEach((txt,i)=>{
      const b=el('button','home-fun-opt',`${letters[i]}. ${txt}`);
      b.type='button';
      b.onclick=()=>{
        const ok=i===data.poll.answer;
        opts.querySelectorAll('button').forEach((node,n)=>{
          node.classList.toggle('is-correct',n===data.poll.answer);
          node.classList.toggle('is-wrong',n===i&&!ok);
        });
        feedback.hidden=false;
        feedback.replaceChildren();
        feedback.append(el('strong','',ok?'Correct! ':'Why it works: '));
        appendRich(feedback,data.poll.explain);
        if(ok){saveFunStep('quizzes',id);}
      };
      opts.append(b);
    });
    quizBox.append(opts,feedback);

    const foot=el('div','home-fun-foot');
    const goBtn=el('button','sub-button fun-primary-btn',`Verify in ${title} →`);
    goBtn.type='button';
    goBtn.onclick=()=>openLabWithDemo?.(id,data.demo);
    const plainBtn=el('button','sub-button',`Explore ${title}`);
    plainBtn.type='button';
    plainBtn.onclick=()=>openLabWithDemo?.(id,null);
    foot.append(goBtn,plainBtn);

    card.append(head,h3,story,quizBox,foot);
    host.append(card);
  }
  render();
  return {refresh:render};
}

return {renderScienceFun, openClassroomModal, mountHomeFun, stopFunTimers, reloadFunState, funMarks};
})();
