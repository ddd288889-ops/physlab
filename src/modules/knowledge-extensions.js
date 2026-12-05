modules["knowledge-extensions.js"]=(()=>{
const {cosineTurns}=modules["knowledge-math.js"];
// Curriculum module references and the scope of these original models are documented in the curriculum coverage notes.
const {mark, line, arrow, label}=modules["insight-draw.js"];

const green='#276d5a',copper='#a85f37',blue='#456f90',ink='#30463e',faint='#a9baae',paper='#e4ede1';
const rad=Math.PI/180, gamma=b=>1/Math.sqrt((1-b)*(1+b)), fmt=x=>Number(x.toPrecision(4)).toString().replace('-','−');
const txt=(s,x,y,t,c=ink,anchor='middle')=>label(s,x,y,t,{'text-anchor':anchor,fill:c,'font-size':12});
const ln=(s,x,y,u,v,c=ink,w=1.7)=>line(s,x,y,u,v,{stroke:c,'stroke-width':w});
const ar=(s,x,y,u,v,c=green)=>arrow(s,x,y,u,v,{stroke:c,'stroke-width':2.3});
const ball=(s,cx,cy,r,fill=green)=>mark(s,'circle',{cx,cy,r,fill});
const circle=(s,cx,cy,r,c=green)=>mark(s,'circle',{cx,cy,r,fill:'none',stroke:c,'stroke-width':1.5});
const box=(s,x,y,width,height,fill=paper,c=ink)=>mark(s,'rect',{x,y,width,height,rx:2,fill,stroke:c,'stroke-width':1.5});
function path(s,pts,c=green,w=2){mark(s,'polyline',{points:pts.map(([a,b])=>a.toFixed(2)+','+b.toFixed(2)).join(' '),stroke:c,'stroke-width':w,fill:'none'});}
function curve(s,fn,c=green,n=64){path(s,Array.from({length:n+1},(_,i)=>fn(i/n)),c);}
function scale(s,l,r,y){ln(s,l,y,r,y);for(let i=0;i<=12;i++){const x=l+(r-l)*i/12;ln(s,x,y-3,x,y+3,faint,1);}}
function bars(s,labelA,labelB,a,b,unit){[[labelA,a,green,64],[labelB,b,copper,114]].forEach(([t,f,c,y])=>{txt(s,87,y,t,c,'end');box(s,105,y-12,300,16,'#e9eee7',faint);if(f>0)box(s,105,y-12,300*f,16,c,c);});txt(s,245,150,unit);}
const rig=(type,note,fn)=>({type,note,pose(x,y,spec){const [a,b]=fn(x,y,spec);return {a,b};}});
const chart=(note,lo,hi)=>rig('plot',note,(x,y,s)=>[(x-s.min)/(s.max-s.min),(y-lo)/(hi-lo)]);
const books=['Core Physics II','Core Physics III','Optics & Waves Track','Electromagnetism Track','Modern Physics Track'];
function model(id,b,chapter,name,formula,terms,condition,observe,title,axis,range,out,calc,principle,rig,steps,draw,lab=''){
  const [min,max,step,start]=range;
  return {id:'ex-'+id,book:books[b],chapter,name,formula,terms,condition,observe,lab,rig,
    spec:{title,axis,min,max,step,start,out,calc,principle,observe},operation:{steps:steps.split('|'),draw(s,x,y,spec,phase,ref){
      draw(s,x,y,phase);ln(s,15,171,465,171,faint,1);txt(s,17,189,['Setup','Operate','Compare'][phase],green,'start');
      txt(s,463,189,phase===2&&ref?'A '+fmt(ref.y)+' · B '+fmt(y):out+' = '+fmt(y),ink,'end');
    }}};
}
const rel='Limits of Newtonian Mechanics & Relativity',high='The High-Speed World',astro='The Cosmic World',health='Physics & Medical Technology',mat='Physics & New Materials';
const sR=6371,muEarth=398600.44,cFast=299.792458,lightCatch=b=>1/(1-b);
const gSolar=1.7505, hbarScaled=0.5272859088;
const extensionKnowledge=[
  model('limits',0,rel,'Low-Speed Limit of Newtonian Kinetic Energy','K_cl = ½mv²; K_rel = (γ − 1)mc²; γ = 1/√(1 − β²)',
    'β = v/c; m is invariant mass and c is speed of light in vacuum. The ratio of kinetic energies is dimensionless.','Inertial frame, massive particle with v < c; quantitative relativistic extension to core mechanics.','As speed climbs toward c, where does classical kinetic energy begin to noticeably underestimate?',
    'Two kinetic energy predictions for one particle','Speed ratio β = v/c',[.01,.95,.01,.50],'Relativistic / classical KE',b=>{const g=gamma(b);return 2*g*g/(g+1);},
    'Both kinetic energies are divided by rest energy mc² and plotted on the same bar scale. The leading low-speed term is exactly ½mv².',
    chart('Horizontal axis: v/c; vertical axis: ratio of relativistic to classical kinetic energy, approaching 1 at low speeds.',1,5),
    'Take one particle of fixed mass and speed.|Raise speed and compare both bars on the same mc² scale.|Return speed to 0.01c and watch the ratio approach 1.',
    (s,b)=>bars(s,'Classical','Relativistic',b*b/4.5,(gamma(b)-1)/2.25,'Same scale · Full bar = 2.25 mc²')),
  model('escape',0,'Curved Motion & Universal Gravitation','Second Cosmic Velocity & Escape Condition','½mvₑ² − GMm/r = 0; vₑ = √(2GM/r) = √2 v_orb',
    'r is distance from Earth center (km), GM = 398600.44 km³/s², and speed is in km/s.','Spherical Earth gravity only; air drag, Earth rotation, and other bodies neglected, with zero asymptotic speed at infinity.','Launching from higher altitude, how does the local speed required to escape change?',
    'Comparing orbital and escape speeds at one radius','Launch altitude (km)',[0,30000,250,1000],'Local escape speed (km/s)',h=>Math.sqrt(2*muEarth/(sR+h)),
    'Using Earth radius 6371 km, ideal surface escape speed is ≈ 11.2 km/s; third cosmic velocity also involves solar gravity and Earth orbital motion.',
    chart('Horizontal axis: launch altitude; vertical axis: local speed needed to just escape Earth gravity.',0,12),
    'Start with the launch point at the ideal Earth surface.|Move the launch marker radially outward around the same Earth.|Compare circular orbital speed and escape speed at each radius to verify the √2 factor.',
    (s,h,y)=>{ball(s,127,105,25,blue);const r=25*(sR+h)/sR;const x=127+r;ln(s,127,105,x,105,faint);ball(s,x,105,5,copper);ar(s,x,105,x,105-y*5.9);txt(s,352,70,'v_orb '+fmt(y/Math.SQRT2)+' km/s');txt(s,352,99,'vₑ '+fmt(y)+' km/s');}),
  model('light-speed',4,high,'Invariance of Light Speed & Catch-Up Timing','u = (u′ + v)/(1 + u′v/c²); u′ = c ⇒ u = c',
    'u and u′ are velocities of the same light pulse in two inertial frames; v is relative velocity between frames.','1D vacuum propagation with times and distances defined within the same inertial frame, |v| < c.','In the ground frame, does light speed change when light chases a steadily moving receiver ahead of it?',
    'Moving a receiver toward or away from a light source','Receiver speed v/c',[-.5,.8,.05,.4],'Catch-up time (μs)',lightCatch,
    'In the ground frame, the emitter and a receiver 1 light-microsecond ahead are marked simultaneously. Light travels along +x at c, closing the initial gap at rate c − v.',
    rig('track','Two markers show the initial receiver position and the light–receiver meeting point on a 5 light-μs full scale.',(b,t)=>[.2,t/5]),
    'Fix the emitter and place the receiver 1 light-μs ahead.|Vary receiver velocity and track the intersection of both worldlines.|Verify that the light ray slope stays invariant while catch-up time changes.',
    (s,b,t)=>{const X=u=>48+68*u,Y=q=>147-21*q;ar(s,45,147,424,147,ink);ar(s,48,149,48,29,ink);ln(s,X(0),Y(0),X(5),Y(5),green,2.5);ln(s,X(1),Y(0),X(1+b*t),Y(t),copper,3);ball(s,X(t),Y(t),5,blue);txt(s,409,160,'Position');txt(s,68,31,'Time');txt(s,327,36,'Green: light · Copper: receiver');}),
  model('clock',4,high,'Time Dilation & the Light Clock','Δt = γΔτ',
    'Δτ is proper time between two ticks at the same point on the clock; Δt is elapsed ground-frame time.','Clock moves at constant velocity relative to the ground with mirrors separated perpendicular to motion.','Why does the ground frame see a longer light path for the very same round-trip tick?',
    'Moving a light clock horizontally','Clock speed v/c',[0,.9,.025,.6],'Ground elapsed time (μs)',gamma,
    'One round trip takes 1 μs on the clock. Mirror spacing perpendicular to motion is unchanged, so light traces two diagonal legs in the ground frame.',
    chart('Horizontal axis: clock speed ratio v/c; vertical axis: ground-frame time for 1 μs of proper time.',1,2.3),
    'Hold the light clock at rest and record one round trip.|Move the entire clock horizontally and follow the same tick.|Compare the diagonal light path length with the ground time factor.',
    (s,b,g)=>{const start=94,dx=53*b*g,yy=126;for(const [x,y] of [[start,yy],[start+dx,yy-53],[start+2*dx,yy]])ln(s,x-12,y+2,x+12,y+2,ink,4);path(s,[[start,yy],[start+dx,yy-53],[start+2*dx,yy]],green,3);ball(s,start+dx,yy-53,4,copper);txt(s,344,74,'Clock: 1 μs');txt(s,344,101,'Ground: '+fmt(g)+' μs');}),
  model('length',4,high,'Length Contraction & Simultaneous Measurement','L = L₀/γ = L₀√(1 − v²/c²)',
    'L₀ is proper rod length in its rest frame (m); L is length measured simultaneously at both ends in the ground frame (m).','Contraction occurs only parallel to motion; rod moves steadily and both ends are marked simultaneously in the ground frame, ignoring light-travel imaging delay.','For a rod moving along its length, what spacing does the ground frame measure between both ends simultaneously?',
    'Marking both ends of a moving rod simultaneously','Rod speed v/c',[0,.95,.025,.6],'Ground-frame length (m)',b=>10/gamma(b),
    'Proper length is 10 m. The upper bar shows the rest rod; the lower bar reads both ends at the same ground-frame instant.',
    rig('measure','Two cursors mark the rod tail and nose recorded simultaneously in the ground frame, full scale 10 m.',(b,L)=>[0,L/10]),
    'Measure the 10 m proper length with a rest ruler.|Vary rod speed along its axis and mark both ends simultaneously.|Compare the two bars to verify how L/L₀ shrinks.',
    (s,b,L)=>{for(const [yy,w,col] of [[71,334,faint],[123,33.4*L,green]]){box(s,67,yy-10,w,16,col,col);for(let i=0;i<=10;i++)ln(s,67+w*i/10,yy-9,67+w*i/10,yy-3,ink,1);}txt(s,231,44,'Same rod · Top: rest · Bottom: ground sync');}),
  model('hubble',4,astro,'Galactic Redshift & Low-z Distance Law','v_r ≈ H₀d; z ≈ v_r/c; λ_obs = (1 + z)λ₀',
    'd in Mpc, instructional Hubble constant H₀ = 70 km·s⁻¹·Mpc⁻¹, z is redshift, and λ₀ = 500 nm.','Low-redshift approximation for uniform expansion; ignores peculiar velocities, and a single spectral line alone does not fix full cosmic history.','How far does a spectral line shift rightward with distance, and what evidence identifies cosmic expansion?',
    'Aligning a galaxy line with a lab reference line','Galaxy distance (Mpc)',[0,200,5,100],'Observed wavelength (nm)',d=>500*(1+70*d/299792.458),
    'Top strip shows the lab 500 nm line; bottom strip shows the same line from a distant galaxy on a zoomed wavelength scale.',
    rig('measure','Two cursors mark the lab reference line and redshifted line on a local 500 to 525 nm scale.',(d,w)=>[0,(w-500)/25]),
    'Fix the 500 nm rest line and Hubble parameter.|Increase galaxy distance and measure the shifted line position.|Compute redshift z from wavelength ratio and check the low-z linear law.',
    (s,d,w)=>{box(s,60,63,348,20,'#303f44');box(s,60,105,348,20,'#303f44');ln(s,73,65,73,81,'#a5d6b5',4);const pos=73+13*(w-500);ln(s,pos,106,pos,124,'#d29970',4);scale(s,73,398,140);txt(s,236,45,'Local wavelength scale for the same spectral line');txt(s,74,157,'500');txt(s,394,157,'525 nm');}),
  model('gravity-light',4,high,'Gravitational Light Deflection & General Relativity','α ≈ 4GM/(bc²)',
    'b is the asymptotic impact parameter and α is total deflection angle (rad); shown here in solar radii and arcseconds.','Weak-field, nearly spherical Sun for light coming from and leaving to infinity; diagram angle is exaggerated for clarity.','As starlight passes farther from the solar limb, how does its apparent gravitational deflection change?',
    'Shifting the impact parameter of background starlight','Impact parameter b/R☉',[1,5,.1,2],'Deflection angle (arcsec)',b=>gSolar/b,
    'Scaled to ≈ 1.75 arcsec at the solar limb. Comparing eclipse star positions against a reference field far from the Sun is the classic test of general relativity.',
    chart('Horizontal axis: impact parameter in solar radii; vertical axis: angle between incoming and outgoing asymptotes.',0,1.8),
    'Mark the solar center and the undeflected straight incoming ray.|Shift the background ray outward from the solar limb.|Compare outgoing directions with and without gravity to read arcsecond deflection.',
    (s,b,a)=>{const yp=114-13*b;ball(s,240,126,13,'#ce9852');ln(s,54,yp,424,yp,faint);path(s,[[54,yp],[195,yp],[240,yp+1],[289,yp+3*a],[419,yp+20*a]],green);txt(s,240,35,'Exaggerated deflection angle');}),
  model('uncertainty',4,'The Microscopic World','Position–Momentum Uncertainty Relation','σₓσₚ ≥ ℏ/2',
    'σₓ and σₚ are position and momentum standard deviations of the same quantum state (nm and 10⁻²⁵ kg·m/s).','1D canonical position and momentum; plotted for an unchirped minimum-uncertainty Gaussian state where equality holds.','When a wave packet is squeezed narrower in position, can its momentum spread shrink at the same time?',
    'Squeezing a Gaussian wave packet','Position spread σₓ (nm)',[.2,2,.05,1],'Momentum spread σₚ (10⁻²⁵)',x=>hbarScaled/x,
    'Each curve is peak-normalized on a fixed horizontal scale. The spread is intrinsic to the quantum state, not removable by sharper instruments.',
    chart('Horizontal axis: position standard deviation; vertical axis: minimum-uncertainty momentum standard deviation.',0,2.65),
    'Prepare a minimum-uncertainty Gaussian quantum state.|Narrow the position distribution on the left and watch momentum on the right.|Read both standard deviations and verify their product stays ℏ/2.',
    (s,x,p)=>{[[124,x*18,'Position dist.',green],[354,p*22,'Momentum dist.',copper]].forEach(([cx,sigma,t,c])=>{ln(s,cx-91,139,cx+91,139,faint);curve(s,q=>{const z=(q-.5)*180;return[cx+z,139-67*Math.exp(-.5*(z/sigma)**2)];},c);txt(s,cx,48,t);});}),
  model('forces',4,'Unity of the Physical World','Fundamental Interactions & Inverse-Square Scaling','F_e = ke²/r²; F_g = Gmₑmₚ/r²',
    'r is proton–electron separation; electrostatic attraction is shown in pN, with F_e/F_g ≈ 2.27 × 10³⁹.','Nearly stationary point particles in vacuum under weak gravity; strong nuclear binding and weak beta decay do not follow these two formulas.','When separation doubles, why does the ratio of electric to gravitational force stay virtually unchanged?',
    'Comparing electric and gravitational forces on one pair','Proton–electron spacing (nm)',[.5,4,.1,1],'Electrostatic pull (pN)',r=>230.707755/r**2,
    'Both long-range interactions fall off as 1/r². Gravity is far too tiny to resolve on the same arrow scale.',
    chart('Horizontal axis: proton–electron spacing; vertical axis: electrostatic attraction in pN.',0,930),
    'Separate a proton and electron by 1 nm.|Vary only separation and check the common 1/r² factor in both forces.|Compare the force ratio, and distinguish nuclear binding (strong) from beta decay (weak).',
    (s,r,F)=>{const a=87,b=132+68*r;ball(s,a,99,12,copper);ball(s,b,99,8,blue);ar(s,a,74,a+Math.min(64,F/13.8),74);ar(s,b,74,b-Math.min(64,F/13.8),74);txt(s,a,127,'Proton +e');txt(s,b,127,'Electron −e');txt(s,242,151,'F_e / F_g ≈ 2.27 × 10³⁹');}),
  model('galileo',2,'Physics & Human Understanding','Galileo\'s Double Incline & Idealized Experiment','½mv_bot² = mgh; s_up = h/sin θ',
    'h is release height above the bottom (m), s_up is distance climbed along the second slope (m), and θ is its tilt angle.','Idealized frictionless slider released from rest with a smooth lossless transition and sufficiently long second slope.','As the second incline tilts flatter, how far must the slider travel to regain its starting height?',
    'Flattening the second incline step by step','Uphill incline angle (°)',[15,75,1,45],'Uphill travel distance (m)',a=>.25/Math.sin(a*rad),
    'Released from 0.25 m height. Gentler slopes require longer climbs; letting θ → 0 leads to the idealized limit of endless frictionless horizontal motion.',
    rig('track','Two carts mark start and return-height distance along the second slope on a 1 m full scale.',(a,d)=>[0,d]),
    'Fix the left ramp and the 0.25 m release height.|Tilt the right ramp and locate where the slider regains 0.25 m.|Compare climb distance and angle to reason toward the horizontal limit.',
    (s,a,d)=>{const x=161,y=135,h=48,end=x+h/Math.tan(a*rad);path(s,[[65,y-h],[x,y],[end,y-h]],ink,3);ln(s,59,y-h,end+18,y-h,faint);ball(s,end,y-h-6,6,copper);ball(s,65,y-h-6,6,green);txt(s,293,40,'Return height fixed at 0.25 m');txt(s,301,154,'Uphill '+fmt(d)+' m');},'mechanicalEnergy'),
  model('chip',2,'Physics & Social Transformation','Dynamic Switching Energy in Microelectronics','E_cyc = CV²; P_dyn = CV²f',
    'C is effective node capacitance (F), V is supply voltage (V), and f is full charge–discharge cycles per second (Hz).','Full 0 → V → 0 cycles via resistive charging with zero final stored charge; ignores leakage, short-circuit current, and energy recovery.','At fixed switching frequency, how does halving supply voltage affect dynamic power?',
    'Tracking charge and discharge of one logic node','Logic supply voltage (V)',[.5,1.5,.05,1],'Node dynamic power (μW)',v=>2*v*v,
    'With C = 20 fF and f = 10⁸ Hz, charging draws CV² from the supply, stores ½CV², and dissipates a total of CV² over each full cycle.',
    chart('Horizontal axis: logic voltage swing; vertical axis: average dynamic power at fixed switching frequency.',0,4.5),
    'Fix node capacitance and switching cycles per second.|Vary high-level voltage and watch charge/discharge cycles.|Compare squared voltage ratios with power ratios across settings.',
    (s,v)=>{const pts=[[42,127]];for(let i=0;i<3;i++){const x=42+i*89;pts.push([x+12,127],[x+12,127-54*v],[x+59,127-54*v],[x+59,127],[x+88,127]);}path(s,pts);box(s,334,63,81,48);txt(s,374,85,'Logic node');txt(s,374,102,'20 fF');txt(s,173,153,'Fixed f · Vertical: node voltage');},'capacitor'),
  model('fiber',2,'Physics & Civic Life','Attenuation in Fiber-Optic Links','P_out/P_in = 10^(−αL/10)',
    'L is fiber length (km), α is attenuation coefficient (dB/km), and P_in, P_out share the same power unit.','Single wavelength in uniform fiber without connector loss or repeaters; total internal reflection still suffers material absorption and scattering.',
    'Does each additional span of equal fiber lose the same amount of power or the same fraction?',
    'Extending an unrepeated optical fiber','Fiber length (km)',[0,50,1,20],'Received power (μW)',L=>100*10**(-.2*L/10),
    'Launch power is 100 μW with α = 0.20 dB/km. Equal fiber lengths transmit the same constant fraction of power.',
    chart('Horizontal axis: passive fiber length; vertical axis: optical power at the receiver.',0,100),
    'Fix transmitter output at 100 μW.|Insert progressively longer spans of uniform fiber.|Record readings every 10 km and compare successive power ratios.',
    (s,L,P)=>{const x=95+5.4*L;box(s,46,74,45,30);ln(s,91,90,x,90,blue,5);box(s,x,71,37,38,'#efddc4');ball(s,x+18,90,2+7*Math.sqrt(P/100),copper);txt(s,67,129,'Source');txt(s,x+21,150,'Receiver');txt(s,234,46,'Link '+fmt(L)+' km');},'totalReflection'),
  model('echo',3,health,'Ultrasound Pulse-Echo Ranging','d = c_s Δt/2',
    'd is one-way depth from probe to interface (m); Δt is round-trip echo delay (s).','Uniform tissue phantom, normal incidence, single reflecting interface, sound speed c_s = 1540 m/s.',
    'If the echo delay grows by 10 μs, how many millimeters deeper is the reflecting interface?',
    'Moving a reflector inside a uniform phantom','Echo delay (μs)',[10,100,2,50],'Reflector depth (mm)',t=>.77*t,
    'One transducer both transmits and receives. Outgoing and return paths are offset visually here, though the real pulse retraces the same line.',
    rig('measure','Two cursors mark probe face and reflecting boundary; one-way depth scales from 0 to 77 mm.',(t,d)=>[0,d/77]),
    'Place the transmit–receive probe on the phantom surface.|Shift the internal reflector and track the round-trip echo delay.|Multiply sound speed by round-trip time and divide by 2.',
    (s,t,d)=>{const p=82+3.9*d;box(s,66,58,338,81,'#e6efec');box(s,47,69,26,57);ln(s,p,60,p,136,copper,3);ar(s,78,84,p,84);ar(s,p,114,78,114,blue);txt(s,240,152,'Single probe transmits & receives');}),
  model('doppler',3,health,'Two-Way Doppler Shift from Moving Scatterers','Δf ≈ 2f₀v cos θ/c_s',
    'f₀ = 2 MHz, v = 0.40 m/s, θ is angle between scatterer velocity and probe axis; positive shift means approaching.','Backscattering in a phantom with shared transmit/receive probe and v ≪ c_s = 1540 m/s.',
    'With scatterer speed unchanged, why does the first-order Doppler shift vanish at 90°?',
    'Rotating scatterer velocity inside a phantom','Angle to probe axis (°)',[0,180,2,60],'Echo Doppler shift (Hz)',a=>2*2e6*.4*cosineTurns(a/360)/1540,
    'Frequency shifts twice: on arrival at the moving particle and on reflection back to the probe. Only the velocity projection along the beam contributes.',
    rig('force','Fixed-length arm represents scatterer velocity rotating from 0° to 180° relative to the probe axis.',a=>[a/360,.8]),
    'Fix the probe and 2 MHz ultrasound beam in the phantom.|Rotate the scatterer velocity arrow through perpendicular (90°).|Compare shift magnitude and sign at 0°, 90°, and 180°.',
    (s,a)=>{box(s,374,88,31,34);ln(s,58,106,374,106,faint);ball(s,213,106,7,blue);const dx=74*Math.cos(a*rad),dy=-74*Math.sin(a*rad);ar(s,213,106,213+dx,106+dy);ar(s,213,127,213+dx,127,copper);txt(s,384,148,'Probe');txt(s,106,150,'Copper: axial comp.');}),
  model('ct',3,health,'CT Transmission Projections & Reconstruction','p = −ln(I/I₀) = Σ μᵢℓᵢ',
    'μ is linear attenuation coefficient (cm⁻¹), ℓ is path length through material (cm), and p is dimensionless.','Monochromatic narrow beam without scatter across a uniform cylindrical phantom; full reconstruction requires many projection angles plus calibration.',
    'As the narrow beam sweeps from phantom center toward the edge, how does transmitted intensity encode chord thickness?',
    'Scanning a uniform cylindrical phantom with a narrow beam','Beam offset from center (cm)',[-3,3,.1,1],'Transmitted ratio I/I₀',b=>Math.exp(-.22*2*Math.sqrt(Math.max(0,9-b*b))),
    'Cylinder radius is 3 cm with μ = 0.22 cm⁻¹. Attenuation integrates along the chord; one viewing angle alone cannot determine arbitrary interior structure.',
    chart('Horizontal axis: lateral detector offset; vertical axis: transmitted intensity ratio I/I₀.',0,1),
    'Fix projection direction and place the 3 cm phantom in the beam.|Translate source and detector laterally from center to rim.|Compare chord length with transmission and explain why multiple angles are required.',
    (s,b,I)=>{const cy=100,cx=227,r=54,Y=cy-18*b,dx=18*Math.sqrt(Math.max(0,9-b*b));circle(s,cx,cy,r,blue);box(s,50,Y-8,30,16);box(s,382,Y-11,27,22);ln(s,80,Y,382,Y,faint);ln(s,cx-dx,Y,cx+dx,Y,copper,4);ball(s,396,Y,2+5*Math.sqrt(I),green);txt(s,238,159,'Copper segment: chord through phantom');}),
  model('solar',1,'Energy & Sustainable Development','Solar Power & Projected Collector Area','P_el = ηGA cos θ',
    'G is direct beam irradiance (W/m²), A is panel area (m²), and θ is incidence angle from panel normal.','Direct parallel sunlight on front face at fixed efficiency; ignores temperature effects, diffuse skylight, and shading.',
    'As a solar panel tilts from face-on toward edge-on to sunlight, how does its effective capture area change?',
    'Tilting a photovoltaic panel in parallel sunlight','Incidence angle θ (°)',[0,90,1,30],'Electrical output (W)',a=>160*cosineTurns(a/360),
    '1 m² panel, 800 W/m² direct irradiance, 20% efficiency. Power output depends on both sun angle and installed area.',
    rig('force','Fixed-length arm represents the panel normal rotating from 0° to 90° relative to the beam.',a=>[a/360,1]),
    'Illuminate the 1 m² panel head-on at fixed irradiance.|Tilt the panel and watch its cross-section perpendicular to the rays.|Verify that output at 60° is exactly half of normal incidence.',
    (s,a)=>{const t=a*rad,dx=57*Math.sin(t),dy=57*Math.cos(t);for(let i=0;i<5;i++)ar(s,53,54+22*i,146,54+22*i,copper);ln(s,250-dx,99-dy,250+dx,99+dy,blue,6);ln(s,314,99-dy,314,99+dy,green,5);txt(s,314,156,'Projection');},'sensor'),
  model('wind',3,'Physics & New Energy','Wind Kinetic Energy Flux & Turbine Power','P_wind = ½ρAv³; P_mech = CₚP_wind',
    'ρ is air density (kg/m³), A is rotor swept area (m²), v is upstream wind speed (m/s), and Cₚ is power coefficient.','Uniform upstream density and speed with fixed Cₚ; real turbines also have cut-in, rated, and cut-out control limits.',
    'When wind speed doubles, how do mass flow rate and kinetic energy flux through the rotor plane change?',
    'Comparing 1 s air columns swept through a rotor','Upstream wind speed (m/s)',[2,10,.25,6],'Mechanical output (W)',v=>.5*1.2*2*.4*v**3,
    'With ρ = 1.2 kg/m³, A = 2 m², and Cₚ = 0.40, a 1 s air column has length v; power rises with both mass flow (∝ v) and specific KE (∝ v²).',
    chart('Horizontal axis: upstream wind speed; vertical axis: extracted mechanical power at fixed Cₚ.',0,480),
    'Fix rotor swept area and power coefficient.|Raise wind speed and watch the 1 s air column lengthen.|Compare the power ratio with the cube of the wind speed ratio.',
    (s,v)=>{const edge=270-20*v;box(s,edge,70,270-edge,56,'#dcebec',faint);for(let j=0;j<3;j++)ar(s,edge+3,80+j*17,edge+12+4*v,80+j*17,blue);ln(s,275,48,275,141,ink,3);ball(s,275,99,6,copper);txt(s,341,101,'Rotor plane');txt(s,202,155,'1 s air column: '+fmt(v)+' m');}),
  model('nano',3,mat,'Nanoscale Size & Specific Surface Area','S/V = 6/a; for fixed volume, S_tot = 6V_tot/a',
    'a is cube edge length (nm); surface-to-volume ratio S/V has units of nm⁻¹.','Assumes fully separated identical cubic grains with all faces exposed; pure geometry, not a direct quantitative predictor of chemical reactivity.','With total material volume unchanged, why does finer subdivision expose dramatically more surface?',
    'Subdividing an 80 nm cube into smaller cubes','Subdivisions per edge n',[1,8,1,4],'Specific area S/V (nm⁻¹)',n=>6*n/80,
    'Cutting each edge into n parts yields n³ cubes of size 80/n nm. The diagram shows one face grid and one sample grain; calculation includes all n³ grains.',
    chart('Horizontal axis: subdivisions per edge; vertical axis: total surface area per unit volume.',0,.6),
    'Start with one intact 80 nm cube.|Increase edge subdivisions n and separate all resulting cubes.|Compare unchanged total volume with total exposed surface to find S/V.',
    (s,n)=>{const side=91;box(s,112,51,side,side);for(let i=1;i<n;i++){const d=side*i/n;ln(s,112+d,51,112+d,142,faint);ln(s,112,51+d,203,51+d,faint);}box(s,320,142-side/n,side/n,side/n,'#e8d6bf',copper);txt(s,163,158,'Cut cross-section');txt(s,339,159,'Single grain');}),
  model('super',3,mat,'Superconducting Zero Resistance & Persistent Current','I(t) = I₀ exp(−Rt/L); for R = 0, I(t) = I₀',
    'L is loop inductance (H), R is resistance (Ω), I is current (A), and t is time (s).','Compares single-turn equivalent closed loops; superconductor remains below critical temperature, field, and current, ignoring joints and flux creep.',
    'After removing the external drive, why does current decay in a normal loop yet persist in an ideal superconducting loop?',
    'Comparing current decay in two closed loops','Time after drive cutoff (s)',[0,10,.2,4],'Normal loop current (A)',t=>Math.exp(-.4*t),
    'Both loops start at 1 A; the normal loop has L = 0.5 H and R = 0.2 Ω while the superconducting loop has R = 0. Persistent current is distinct from the Meissner effect.',
    chart('Horizontal axis: time after drive removal; vertical axis: normal-loop current while superconducting loop holds 1 A.',0,1),
    'Establish the same 1 A initial current in two closed loops.|Remove the drive and compare current arrows over time.|Check when the normal loop drops to 1/e of I₀ versus the superconducting loop.',
    (s,t,I)=>{for(const [cx,j,c,tag] of [[128,I,copper,'Normal loop'],[336,1,green,'Superconducting loop']]){circle(s,cx,94,34,c);ar(s,cx-32*j,60,cx+32*j,60,c);txt(s,cx,149,tag);}},'induction'),
  model('gnss',3,'Physics & Information Technology','GNSS Pseudorange & Receiver Clock Bias','ρ = R + cδt',
    'ρ is pseudorange, R is true geometric satellite–receiver range, and δt is receiver clock fast bias relative to system time (s).','One-way timestamping with corrected satellite clock, using vacuum c and neglecting atmospheric, orbital, and relativistic errors.',
    'If a navigation receiver clock runs 1 μs fast, how many meters too long is the measured range?',
    'Adding receiver clock bias to a satellite timing signal','Receiver clock bias (μs)',[-2,2,.05,.5],'Pseudorange bias (m)',dt=>cFast*dt,
    'With geometric range fixed, only receiver clock bias varies. 3D positioning typically requires at least 4 well-spaced satellites to solve for x, y, z, and δt together.',
    rig('measure','Two cursors mark true calibrated range and biased pseudorange on a ±600 m magnified error scale.',(dt,y)=>[.5,.5+y/1200]),
    'Fix emission time and receiver location using system time as reference.|Shift the receiver clock ahead or behind by microseconds.|Read the signed range bias and explain why receivers must also solve for clock offset.',
    (s,dt,y)=>{const p=239+dt*82;scale(s,75,404,111);ln(s,239,85,239,129,green,3);ar(s,p,61,p,102,copper);txt(s,239,44,'Magnified pseudorange error scale');txt(s,78,145,'−600 m');txt(s,239,145,'0');txt(s,405,145,'+600 m');})
];

return {extensionKnowledge};
})();
