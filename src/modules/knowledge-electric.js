modules["knowledge-electric.js"]=(()=>{
const {cosineTurns}=modules["knowledge-math.js"];
// Core Physics III · Physical schematic relations. All inset values are computed from the same parameter set.
const {mark, line, arrow, label}=modules["insight-draw.js"];

const charge='Electrostatic Fields & Applications',potential='Energy in Electrostatic Fields',circuit='Electric Circuits & Applications',energy='Electric Energy & Conservation of Energy',magnet='Intro to Electromagnetic Induction & Waves';
const green='#1b7056',blue='#426388',red='#a44c2e',ink='#28483d',grey='#627369',pale='#ced8cb',cream='#f5edda',wash='#e2eee7',white='#fffdf5';
const pi=Math.PI,e=1.602176634e-19;
const fmt=n=>Number((Math.abs(n)<1e-10?0:n).toPrecision(4)).toString();
const doc=(s,x,y,v,color=ink,size=12,anchor='start')=>label(s,x,y,v,{fill:color,'font-size':size,'text-anchor':anchor});
const middle=(s,x,y,v,c=ink)=>doc(s,x,y,v,c,12,'middle');
const L=(s,x,y,X,Y,color=ink,w=2,dash='')=>line(s,x,y,X,Y,{stroke:color,'stroke-width':w,'stroke-dasharray':dash});
const A=(s,x,y,X,Y,color=green,w=2)=>arrow(s,x,y,X,Y,{stroke:color,'stroke-width':w});
const C=(s,x,y,r,fill,stroke='none')=>mark(s,'circle',{cx:x,cy:y,r,fill,stroke,'stroke-width':1.65});
const box=(s,x,y,w,h,fill=wash,stroke=ink,rx=2)=>mark(s,'rect',{x,y,width:w,height:h,rx,fill,stroke,'stroke-width':1.4});
const path=(s,d,color=ink,w=2,fill='none',dash='')=>mark(s,'path',{d,fill,stroke:color,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round','stroke-dasharray':dash});
function curve(s,points,color=green,w=2,dash=''){path(s,'M'+points.map(p=>p.join(' ')).join(' L'),color,w,'none',dash);}
function samples(fn,n=50){return Array.from({length:n+1},(_,i)=>fn(i/n));}
function sphere(s,x,y,r,sign){
  C(s,x,y,r,sign>0?'#f0d7bb':sign<0?'#ccdfea':wash,ink);
  if(sign)middle(s,x,y+4,sign>0?'+':'−',sign>0?red:blue);
}
function resistor(s,x,y,w=43,name='R'){
  box(s,x,y-7,w,14,cream);if(name)middle(s,x+w/2,y+4,name);
}
function cell(s,x,y){
  L(s,x-12,y,x-4,y);L(s,x-4,y-11,x-4,y+11,red);L(s,x+4,y-6,x+4,y+6,ink);L(s,x+4,y,x+12,y);
}
function gauge(s,x,y,f,name){
  C(s,x,y,16,white,blue);const a=(150-120*Math.min(1,Math.max(0,f)))*pi/180;
  const cx=x,cy=y+5;A(s,cx,cy,cx+11*Math.cos(a),cy-11*Math.sin(a),red,1.75);if(name)middle(s,x,y+32,name);
}
function field(s,a,b,y,d=14,n=4){
  for(let i=0;i<n;i++)A(s,a,y+i*d,b,y+i*d,pale,1.5);
}
function platePair(s,cx,cy,gap,span=57){
  L(s,cx-gap/2,cy-span/2,cx-gap/2,cy+span/2,red,3.5);
  L(s,cx+gap/2,cy-span/2,cx+gap/2,cy+span/2,blue,3.5);
}
function branch(s,a,b,cy,cy2){
  path(s,'M'+a+' '+cy+' V'+cy2+' H'+b+' V'+cy,ink,1.65);
}
function scaledBar(s,x,y,v,max,w,color=green){
  box(s,x,y,w,6,pale,'none',2);box(s,x,y,Math.max(0,Math.min(1,v/max))*w,6,color,'none',2);
}
function labels(s,v){doc(s,23,34,v,grey,12);}
function lesson(id,chapter,name,formula,terms,condition,observe,lab,input,output,range,calc,steps,scene){
  const [min,max,step,start]=range;
  const spec={title:name,axis:input,min,max,step,start,out:output,calc,principle:condition,observe};
  return {id:'elec-'+id,rig:rigs[id],book:'Core Physics III',chapter,name,formula,terms,condition,observe,lab,spec,
    operation:{steps,draw(svg,x,y,model,phase=0,reference=null){
      box(svg,4,5,472,189,white,pale,8);L(svg,315,15,315,183,pale,1);
      scene(svg,x,y,phase,reference);
      doc(svg,328,29,['Setup','Adjust','Compare'][phase]||'Observe',blue,14);
      doc(svg,328,55,input,grey,12);doc(svg,328,79,fmt(x),phase===1?red:ink,19);
      doc(svg,328,109,output,grey,12);doc(svg,328,133,fmt(y),phase===2?green:ink,19);
      if(reference&&Number.isFinite(reference.y))doc(svg,328,159,'Diff  '+fmt(y-reference.y),green,13);
    }}};
}


function instrument(type,note,coordinates){
  return {type,note,pose(x,y,spec){const [a,b]=coordinates(x,y,spec);return {a,b};}};
}
const normal=(v,low,high)=>Math.min(1,Math.max(0,(v-low)/(high-low)));
const dial=(note,reading)=>instrument('circuit',note,(x,y,s)=>[normal(x,s.min,s.max),reading(x,y)]);
const plot=(note,low,high)=>instrument('plot',note,(x,y,s)=>[normal(x,s.min,s.max),normal(y,low,high)]);
const rigs={
  charge:instrument('plates','Two insulated conductors are shown as metal plates at fixed spacing; opposite net charge markers grow as electrons transfer.',x=>[.62,x/12]),
  shielding:instrument('plates','The two plates represent opposite faces of one conductor at fixed spacing; induced charge markers scale with |E_ext|.',x=>[.55,Math.abs(x)/6]),
  coulomb:instrument('particles','The spacing between two point charges varies with the scale reading, with a fixed reference tracer.',x=>[normal(x,2,16),.5]),
  'test-field':instrument('force','The arrow shows the force on the test charge; sign sets direction and length scales with force magnitude.',(x,y)=>[x<0?1:0,Math.abs(y)/12]),
  'field-sum':instrument('force','The arrow shows net field strength normalized to full scale and reverses across the null point.',(x,y)=>[y<0?1:0,Math.abs(y)/(35.96/.05**2-8.99/.25**2)]),
  equipotential:instrument('particles','Vary the radial distance from the positive point charge to compare electric potential across radii.',x=>[normal(x,5,20),normal(x,5,20)]),
  'electric-work':plot('The coordinate stage plots the electron end potential against field work, with positive and negative work on opposite sides of zero.',-8,4),
  'field-voltage':instrument('force','The arrow acts as a fixed-length displacement vector whose rotation sets its angle to the electric field.',x=>[x/180,1]),
  acceleration:instrument('plates','At fixed plate spacing, surface charge markers scale with accelerating voltage; see the linked readout for proton exit speed.',x=>[.6,x/240]),
  deflection:instrument('plates','At fixed plate spacing, charge markers scale with |U|; see the side view for polarity and electron deflection.',x=>[.6,Math.abs(x)/6]),
  capacitance:instrument('plates','At fixed test voltage and spacing, changing the dielectric alters capacitance and scales surface charge proportionally.',x=>[.6,x/6]),
  'capacitor-constraints':instrument('plates','The 3D view shows the powered capacitor (constant U, decreasing Q as gap grows); compare with the isolated pair in the diagram.',x=>[normal(x,1,5),1/x]),
  drift:instrument('particles','Average carrier spacing stays constant while the tracer tracks net drift direction and distance over a fixed interval.',(x,y)=>[.6,normal(y,-.368,.368)]),
  resistance:instrument('measure','One contact stays at zero while the other slides along the copper wire; their separation is the active circuit length.',x=>[0,x/2]),
  lamp:dial('The voltage knob adjusts lamp voltage while the needle reads steady current up to 0.30 A full scale.',(x,y)=>y/.30),
  series:dial('The knob varies the second series resistor while the needle shows its voltage share of the 12 V supply.',(x,y)=>y/12),
  parallel:dial('The knob varies the second branch resistance while the main needle reads total branch current up to 1.5 A full scale.',(x,y)=>y/1.5),
  'meter-range':dial('The knob selects the range multiplier while the needle shows the normalized series multiplier resistance.',(x,y)=>y/1900),
  'wire-measure':instrument('measure','Two anvils flank the wire cross-section and move together or apart to indicate the measured diameter.',x=>[.5-x/1.8,.5+x/1.8]),
  'meter-error':dial('The knob sets the true resistance while the needle reads the external-ammeter U/I ratio up to 100 Ω full scale.',(x,y)=>y/100),
  'joule-motor':dial('The knob sets armature current while the needle displays mechanical output power up to 18 W peak.',(x,y)=>y/18),
  source:dial('The knob sets discharge current while the needle reads terminal voltage relative to the 6 V EMF.',(x,y)=>y/6),
  'source-power':dial('The knob adjusts load resistance while the needle reads load power, peaking at 4.5 W when matched.',(x,y)=>y/4.5),
  'source-fit':plot('The horizontal axis sets the second terminal voltage and the vertical axis plots internal resistance inferred from two points.',.25,1.5),
  multimeter:plot('The horizontal axis steps through six range/wiring cases while 1 and 0 mark pass or fault; rewire freely in the multimeter lab.',0,1),
  'ohm-zero':dial('The knob selects test resistance while the needle follows the original linear meter deflection, reaching full scale on short circuit.',(x,y)=>y),
  safety:dial('The knob adds parallel loads while the ammeter needle scales to the total current of up to six appliances.',(x,y)=>y/(3000/220)),
  'energy-use':plot('The coordinate stage plots operating time against useful thermal output, measuring cumulative energy in kWh.',0,8),
  compass:instrument('force','The arrow shows the horizontal net magnetic field with north centered; reversing current deflects it to the opposite side.',(x,y)=>[(90-y)/180,Math.hypot(30,10*x)/Math.hypot(30,50)]),
  flux:plot('Plots the area-normal angle against signed magnetic flux; flux drops to zero at 90°.',-4,4),
  radio:instrument('wave','Tracks phase lag 1 m from the source: higher wave frequency increases phase lag while amplitude stays constant.',x=>[x/299.792458,.75])
};

const electricKnowledge=[
  lesson('charge',charge,'Electron Transfer & Charge Conservation','q = ne, qA + qB = const.','e = 1.602176634×10⁻¹⁹ C. n is the signed integer number of elementary charges in the net charge.','Two initially neutral conductors are insulated from the surroundings. Electrons move from A to B while total electron count stays constant.','Each transferred electron gives A one unit of positive charge and B an equal unit of negative charge.','','Electrons moved','Net qA (10⁻¹⁹ C)',[0,12,1,4],x=>1.602176634*x,
    ['Insulate two electrically neutral conductors from their surroundings.','Transfer electrons one by one from A to B and watch the net charge marks.','Check the algebraic sum of the net charges on A and B.'],(s,x)=>{
      labels(s,'Each mark = 1 net elementary charge');for(const [cx,sign,n] of [[89,1,'A'],[224,-1,'B']]){
        C(s,cx,102,43,n==='A'?cream:wash,ink);middle(s,cx,160,n);
        for(let i=0;i<x;i++){const px=cx-18+12*(i%4),py=85+14*Math.floor(i/4);L(s,px-3,py,px+3,py,sign>0?red:blue,1.6);if(sign>0)L(s,px,py-3,px,py+3,red,1.6);}
      }A(s,132,101,177,101,blue);middle(s,156,88,'e⁻');
    }),
  lesson('shielding',charge,'Electrostatic Induction, Equilibrium & Shielding','E_inside = E_ext + E_ind = 0','Free charges redistribute on the conductor surface; in equilibrium the conductor is equipotential and E = 0 inside the metal.','A neutral isolated conductor sits in an external electrostatic field. Arrows separate external and induced fields inside; a closed hollow conductor with no inner charge also shields external fields.','Reversing the external field swaps the induced surface charges; opposite charges remain equal so total charge stays zero.','','Ext. E (kV/m)','Ind. E (kV/m)',[-6,6,.25,3],x=>-x,
    ['Place a neutral metal conductor in a horizontal external electric field.','Vary field magnitude and direction and observe induced charges on both faces.','Verify the vector sum of external and induced fields inside the conductor.'],(s,x,y)=>{
      labels(s,'Fields sum to zero inside conductor');box(s,58,56,200,83,wash,ink,4);
      for(let i=0;i<Math.round(Math.abs(x));i++){const v=68+i*12;for(const [p,sign] of [[72,-x],[243,x]]){const color=sign>0?red:blue;L(s,p-3,v,p+3,v,color,1.5);if(sign>0)L(s,p,v-3,p,v+3,color,1.5);}}
      A(s,151,84,151+11*x,84,red);A(s,151,113,151+11*y,113,blue);
      doc(s,41,166,'Orange: external E, Blue: induced E',grey);
    }),
  lesson('coulomb',charge,'Coulomb\'s Inverse-Square Law','F = k|q₁q₂|/r²','r is the distance between point charges, and k ≈ 8.99×10⁹ N·m²/C².','Stationary point charges in vacuum, fixed at +4 nC and −2 nC with r substituted in meters.','Doubling the separation reduces the attractive force on both charges to one-fourth.','','Distance r (cm)','Attraction (μN)',[2,16,.25,8],x=>719.2/(x*x),
    ['Place two oppositely charged point charges along the scale.','Vary their separation and note that both force arrows stay equal and opposite.','Double the distance and verify the ratio of attractive forces.'],(s,x,y)=>{
      const l=83,r=l+9*x,scale=y>80?100:y>20?50:y>5?10:5,len=45*y/scale;labels(s,'Opposite charges attract (shared scale)');
      L(s,220,51,265,51,grey,1.8);middle(s,242,68,fmt(scale)+' μN');
      sphere(s,l,103,9,1);sphere(s,r,103,9,-1);A(s,l,79,l+len,79,red);A(s,r,125,r-len,125,blue);
      L(s,l,148,r,148,grey,1);middle(s,(l+r)/2,165,fmt(x)+' cm');
    }),
  lesson('test-field',charge,'Electric Field Strength & Test Charge','F = qE; E = F/q (q ≠ 0)','E is a property of the field itself (in N/C), directed along the force on a positive test charge.','Uniform horizontal electric field pointing right, E = 3000 N/C, neglecting any perturbation from the test charge.','Flipping the test charge sign reverses the force; at q = 0 the force vanishes while the field remains.','','Test q (nC)','Right force (μN)',[-4,4,.25,2],x=>3*x,
    ['Display the rightward field lines and place a test charge in the middle.','Sweep the test charge smoothly from positive to negative and watch the force direction.','Compare forces at +2 nC, −2 nC, and 0 nC.'],(s,x,y)=>{
      labels(s,'Faint arrows: external E field');field(s,39,269,64,22);sphere(s,152,98,12,x);
      A(s,152,124,152+8*y,124,red,2.6);middle(s,153,157,'Force on test charge');
    }),
  lesson('field-sum',charge,'Superposition of Two Point-Charge Fields','E_net = E₁ + E₂ (vector sum)','Rightward is taken positive along the line joining the charges; between them, the two fields oppose each other.','Point charges +4 nC and +1 nC are fixed 30 cm apart in vacuum; only the observation point moves.','At 20 cm from the left charge, E_net cancels to zero while electric potential remains positive.','forceAddition','From left q (cm)','Net E (N/C)',[5,25,.25,20],x=>35.96/(x*.01)**2-8.99/((30-x)*.01)**2,
    ['Fix the two positive charges at 0 cm and 30 cm on the scale.','Move the observation point and draw both field vectors from the same origin.','Locate the point where the two opposing field vectors have equal length.'],(s,x,y)=>{
      const p=43+7.5*x,a=35.96/(x*.01)**2,b=8.99/((30-x)*.01)**2,k=74/Math.max(a,b);
      labels(s,'Same scale for E₁, E₂, and net E');L(s,43,99,268,99,pale);sphere(s,43,99,9,1);sphere(s,268,99,9,1);C(s,p,99,4,ink);
      A(s,p,70,p+a*k,70,red);A(s,p,86,p-b*k,86,blue);A(s,p,124,p+y*k,124,green);
      middle(s,43,156,'+4 nC');middle(s,268,156,'+1 nC');doc(s,46,176,'Orange: left E₁, Blue: right E₂',grey);
    }),
  lesson('equipotential',potential,'Field Lines, Equipotentials & Electric Potential','φ = kQ/r, UAB = φA − φB','Radial arrows are field lines and concentric circles are equipotential cross-sections, with φ = 0 at infinity.','Fixed +1 nC point charge in vacuum. Field lines cross equipotentials perpendicularly toward decreasing potential.','Moving along one circle keeps potential constant; increasing radius lowers the potential.','','Radius r (cm)','Potential φ (V)',[5,20,.5,10],x=>899/x,
    ['Draw radial electric field lines outward from the positive point charge.','Expand the observation circle and compare potentials at different radii.','Pick another point on the same circle and compare their potential difference.'],(s,x)=>{
      const cx=148,cy=102,r=3.1*x;for(let a=0;a<2*pi;a+=pi/4){const c=Math.cos(a),d=Math.sin(a);A(s,cx+10*c,cy+10*d,cx+68*c,cy+68*d,pale,1.6);}
      for(const q of [17,37,58])C(s,cx,cy,q,'none',pale);C(s,cx,cy,r,'none',green);sphere(s,cx,cy,7,1);C(s,cx+r,cy,3.7,red);C(s,cx,cy-r,3.7,red);
      labels(s,'Both orange dots: same equipotential');
    }),
  lesson('electric-work',potential,'Electric Field Work & Potential Energy','WAB = q(φA − φB) = −ΔEp, Ep = qφ','1 eV is the energy change of an elementary charge across a 1 V potential difference. Electrostatic work is path-independent.','An electron (charge −e) moves from starting potential φA = 4 V to a chosen end potential φB.','When an electron moves to higher potential, the field does positive work and its potential energy decreases.','','End φ (V)','Work W (eV)',[-4,8,.5,6],x=>x-4,
    ['Fix starting point A at 4 V on the potential axis.','Move endpoint B to potentials higher or lower than A.','Compare initial and final potential energy and verify ΔEp = −WAB.'],(s,x,y)=>{
      const p=v=>47+17*(v+4);labels(s,'Potential scale (not spatial distance)');L(s,43,107,275,107,grey);
      for(let i=-4;i<=8;i+=2){L(s,p(i),101,p(i),113,grey,1);middle(s,p(i),131,i);}
      A(s,p(4),82,p(x),82,green);sphere(s,p(x),82,7,-1);middle(s,p(4),150,'A');doc(s,35,169,'ΔEp = '+fmt(-y)+' eV',blue);
    }),
  lesson('field-voltage',potential,'Uniform Electric Field & Displacement Projection','UAB = Ed cos θ','θ is the angle between displacement AB and the field E; d is the distance between A and B.','Uniform field E = 120 V/m and segment length AB = 5.0 cm. Only the component along E determines UAB.','When displacement is perpendicular to E, UAB = 0; past 90°, the potential difference reverses sign.','','Angle θ (°)','UAB (V)',[0,180,1,60],x=>6*cosineTurns(x/360),
    ['Draw uniform rightward field lines and fix point A.','Rotate the fixed-length displacement vector around A.','Measure the projection of B along E and compare with UAB.'],(s,x)=>{
      const a=x*pi/180,ox=150,oy=132,bx=ox+73*Math.cos(a),by=oy-73*Math.sin(a);
      field(s,32,282,72,24);A(s,ox,oy,bx,by,red);L(s,bx,by,bx,oy,blue,1,'3 2');L(s,ox,oy+7,bx,oy+7,green,2);
      C(s,ox,oy,3,ink);middle(s,ox,161,'A');middle(s,bx,by-9,'B');labels(s,'Green segment: projection along E');
    }),
  lesson('acceleration',potential,'Electrostatic Acceleration of Charged Particles','qU = ΔEk, v = √(2qU/m)','U is the accelerating voltage; proton mass is 1.673×10⁻²⁷ kg.','A proton starts from rest under only the electrostatic force, using non-relativistic kinetic energy.','Quadrupling the accelerating voltage doubles the proton exit speed.','','Accel. U (V)','Exit v (km/s)',[0,240,2,60],x=>Math.sqrt(2*e*x/1.6726219e-27)/1000,
    ['Place a proton at rest at the entry of the accelerating region.','Increase the potential difference across the plates and watch the exit velocity arrow.','Compare the exit speeds at 60 V and 240 V.'],(s,x,y)=>{
      labels(s,'Proton moves from + plate to lower φ');platePair(s,124,99,91,69);box(s,165,94,9,10,white,'none');if(x)field(s,88,158,77,19,3);
      sphere(s,79,99,5,1);C(s,177,99,4,red);A(s,177,99,177+y*.44,99,green,2.8);middle(s,124,155,'Accel. zone');
    }),
  lesson('deflection',potential,'Charged Particle Deflection in Parallel Plates','y = qEᵧL²/(2mvₓ²), Eᵧ = −U/d','Horizontal initial velocity, +y upward, U = φ_top − φ_bottom. Positive U gives downward E, deflecting negative electrons upward.','An electron enters horizontally at 5.0×10⁶ m/s; L = 4.0 cm, d = 1.0 cm. Edge fields and gravity are ignored; the beam clears the plates.','Higher top-plate potential creates downward E and bends the electron upward; reversing polarity flips the path.','','Top−bottom U (V)','Exit shift y (mm)',[-6,6,.25,3],x=>.5*e*x/(9.1093837e-31*.01)*(.04/5e6)**2*1000,
    ['Launch an electron horizontally along the midline at fixed entry speed.','Vary the plate voltage and polarity to see which plate the trajectory curves toward.','Read the vertical exit deflection and compare equal opposite voltages.'],(s,x,y)=>{
      const topColor=x>0?red:x<0?blue:grey,bottomColor=x>0?blue:x<0?red:grey;
      L(s,77,57,231,57,topColor,4);L(s,77,137,231,137,bottomColor,4);
      L(s,36,97,266,97,pale,1,'4 3');A(s,33,97,72,97,blue);
      doc(s,64,61,x>0?'+':x<0?'−':'0',topColor);doc(s,64,141,x>0?'−':x<0?'+':'0',bottomColor);
      if(x!==0){
        const sign=Math.sign(x),half=4+1.3*Math.abs(x);
        for(const xx of [105,145,185])A(s,xx,83-sign*half,xx,83+sign*half,blue,1.4);
        A(s,216,110+sign*half,216,110-sign*half,red,2.1);
      }
      curve(s,samples(t=>[77+154*t,97-8*y*t*t]),green,2.5);C(s,231,97-8*y,3.5,green);
      labels(s,'L = 4.0 cm, d = 1.0 cm (y magnified)');
      middle(s,155,163,x===0?'Equipotential plates: straight path':'Blue: E, Red: Fₑ, Green: e⁻ path');
    }),
  lesson('capacitance',potential,'Capacitance & Parallel-Plate Dielectrics','C = Q/U, C = ε₀εrS/d','C is in farads (F), Q is the charge magnitude on one plate, and εr is relative permittivity. C = Q/U requires U ≠ 0, yet C still exists when uncharged.','Plate area S = 0.010 m², spacing d = 2.0 mm, completely filled with a uniform dielectric; edge effects neglected.','Capacitance depends on geometry and dielectric; at fixed voltage, larger C stores more charge.','capacitor','Dielectric εr','Capacitance (pF)',[1,6,.25,2],x=>8.8541878128*.01/.002*x,
    ['Fix the overlapping plate area and gap, starting with air (εr ≈ 1).','Replace the full-gap dielectric material and compare capacitance values.','Holding voltage constant, check how the stored charge per plate changes.'],(s,x)=>{
      box(s,101,61,105,78,wash,'none');platePair(s,153.5,100,105,82);
      for(let row=0;row<3;row++)for(let i=0;i<5;i++){const x0=112+19*i,y0=76+22*row,d=(x-1)*1.1;C(s,x0-d,y0,2.2,blue);C(s,x0+d,y0,2.2,red);}
      labels(s,'Dielectric polarization (bound charges)');middle(s,153,164,'Fixed gap d');
    }),
  lesson('capacitor-constraints',potential,'Constant Voltage vs. Constant Charge','Connected: U const.; Isolated: Q const.; E = U/d','Both capacitors start at d₀ = 2 mm and U₀ = 6 V with identical area and dielectric.','Slowly separate the plates: one stays on an ideal constant-voltage source while the other is disconnected and isolated.','In the isolated pair, U rises with d while E stays 3 kV/m; in the powered pair, E drops and charge returns to the source.','capacitor','Plate gap d (mm)','Isolated U (V)',[1,5,.1,2],x=>3*x,
    ['Charge two identical capacitors to 6 V, then disconnect one from the supply.','Change both plate spacings together and contrast how charge and voltage behave.','Return to the initial spacing and check field strength and voltage in both pairs.'],(s,x,y)=>{
      for(const [cy,tag,isFixed] of [[73,'Source',true],[129,'Isolated',false]]){
        const g=27*x;platePair(s,159,cy,g,35);doc(s,20,cy+4,tag,grey,12);
        const n=isFixed?Math.max(1,Math.round(12/x)):6;
        for(let i=0;i<n;i++){const a=cy-14+28*(i+.5)/n;C(s,159-g/2-3,a,1.7,red);C(s,159+g/2+3,a,1.7,blue);}
        doc(s,236,cy+4,(isFixed?'6':fmt(y))+' V',ink,13);
      }doc(s,22,172,'Powered group: E = '+fmt(6/x)+' kV/m',green);
    }),
  lesson('drift',circuit,'Electric Current & Carrier Drift','I = ΔQ/Δt; |I| = n|q|Sv_d','n is free-electron density, S is cross-sectional area, and v_d is drift speed.','Copper wire with n = 8.5×10²⁸ m⁻³ and S = 1.0 mm²; rightward current and rightward electron velocity are positive.','In metals, electrons drift opposite to conventional current; drift speed is distinct from signal propagation speed.','resistivity','Current I (A)','Drift v (mm/s)',[-5,5,.25,2],x=>-x/(8.5e28*e*1e-6)*1000,
    ['Mark a fixed cross-section in the copper wire and define the positive direction.','Reverse the current and compare electron arrows with the conventional current arrow.','Double the current and compare net charge crossing per unit time.'],(s,x,y)=>{
      labels(s,'Net drift velocity only');box(s,35,77,245,52,wash,grey,18);L(s,156,67,156,140,grey,1,'4 3');
      for(let i=0;i<5;i++){const q=63+43*i;C(s,q,104,3.8,blue);A(s,q,105,q+61*y,105,blue,1.4);}
      A(s,150,54,150+16*x,54,red);middle(s,152,163,'Cross-section');
    }),
  lesson('resistance',circuit,'Conductor Resistance & Resistivity','R = ρL/S, R = U/I (I ≠ 0)','ρ is material resistivity at a given temperature (Ω·m); 1 mm² = 10⁻⁶ m².','Uniform copper wire at constant temperature: ρ = 1.70×10⁻⁸ Ω·m, S = 0.20 mm².','Doubling length doubles resistance; for the same material and length, doubling cross-sectional area halves resistance.','resistivity','Wire length (m)','Resistance (Ω)',[.2,2,.05,1],x=>.085*x,
    ['Clamp the uniform copper wire between a fixed terminal and a sliding contact.','Slide the contact and measure the active length between terminals.','Compare R/L at two settings to verify it stays constant.'],(s,x)=>{
      const a=43,b=a+109*x;L(s,a,99,279,99,pale,5);L(s,a,99,b,99,red,4);
      for(const p of [a,b]){box(s,p-4,89,8,20,cream);C(s,p,85,3,ink);}
      L(s,a,139,b,139,grey,1);labels(s,'Orange segment is in the circuit');middle(s,(a+b)/2,159,fmt(x)+' m');
    }),
  lesson('lamp',circuit,'Nonlinear I–U Characteristic of a Filament Lamp','R_op = U/I, P = UI','U/I at an operating point is static resistance; for nonlinear elements, local slope dU/dI can differ from U/I.','3.8 V, 0.30 A filament lamp with cold resistance 0.20× hot resistance; read after temperature stabilizes.','As voltage rises, the filament heats up and resistance grows; current rises more slowly than linearly.','lamp','Lamp U (V)','Steady I (A)',[0,3.8,.1,2.4],x=>x/((3.8/.3)*(.2+.8*(x/3.8)**.65)),
    ['Connect an ammeter in series with the lamp and a voltmeter across the lamp.','Slowly raise voltage from zero and read current once filament temperature stabilizes.','Pick two nonzero operating points and compare their static resistance U/I.'],(s,x,y)=>{
      const heat=x*y/1.14;path(s,'M49 99 V149 H78 M102 149 H264 V99 H236 M204 99 H147 M101 99 H49',ink);cell(s,90,149);C(s,124,99,23+8*heat,'#f8edcc',grey);path(s,'M112 119 V103 l4 -8 l4 8 l4 -8 l4 8 l4 -8 l4 8 V119',heat>.5?red:ink,1.8+2*heat);
      branch(s,91,157,99,59);gauge(s,124,59,x/3.8,'');L(s,55,99,101,99);L(s,147,99,207,99);gauge(s,221,99,y/.30,'A');
      labels(s,'V across lamp, A in series');if(x)doc(s,25,176,'Operating R = '+fmt(x/y)+' Ω',green);
    }),
  lesson('series',circuit,'Series Circuits & Voltage Division','I₁ = I₂, U₂/U = R₂/(R₁ + R₂)','Total series resistance is the sum of parts; carrying the same current, a larger resistor takes a larger voltage share.','Ideal 12 V source with fixed R₁ = 20 Ω and adjustable R₂ connected in series.','At R₂ = 20 Ω each resistor takes 6 V; increasing R₂ lowers total current while raising U₂.','multimeter','R₂ (Ω)','Voltage U₂ (V)',[0,80,1,20],x=>12*x/(20+x),
    ['Wire the fixed resistor and variable resistor into a single series path.','Adjust R₂ and measure the voltage across its terminals.','Verify equal voltage sharing (6 V each) at R₂ = 20 Ω.'],(s,x,y)=>{
      path(s,'M46 131 V81 H95 M139 81 H178 M226 81 H264 V131 H168 M144 131 H46');cell(s,156,131);
      resistor(s,95,81,44,'20 Ω');resistor(s,178,81,48,'R₂');A(s,173+48*x/80,108,180+43*x/80,88,red,1.5);
      scaledBar(s,46,153,12-y,12,99,blue);scaledBar(s,155,153,y,12,99,green);labels(s,'Blue: U₁, Green: U₂ (same scale)');
    }),
  lesson('parallel',circuit,'Parallel Circuits & Current Division','U₁ = U₂, I = I₁ + I₂, I₁/I₂ = R₂/R₁','Reciprocal resistances add in parallel; total resistance is smaller than any finite positive branch resistance.','Ideal 6.0 V source across two parallel branches: fixed R₁ = 20 Ω and adjustable R₂.','Decreasing R₂ increases its branch current while the 20 Ω branch stays at 0.30 A.','multimeter','Branch R₂ (Ω)','Total I (A)',[5,60,1,20],x=>.3+6/x,
    ['Identify the common pair of nodes and connect both resistor branches across them.','Adjust branch resistance R₂ and compare the two branch current arrows.','Add both branch currents and compare with the main-line total current.'],(s,x,y)=>{
      const a=64,b=253;L(s,a,67,a,127);L(s,b,67,b,127);middle(s,a,153,'6 V');middle(s,b,153,'0 V');
      for(const [h,tag,v] of [[67,'20 Ω',.3],[127,'R₂',6/x]]){
        L(s,a,h,137,h);resistor(s,137,h,41,tag);L(s,178,h,b,h);A(s,74,h-10,74+65*v,h-10,green);
      }A(s,27,98,27+25*y,98,red);labels(s,'Same voltage; orange: total current');
    }),
  lesson('meter-range',circuit,'Meter Conversion & Range Extension','Voltmeter: Rs = (n − 1)Rg; Ammeter: Rsh = Rg/(n − 1)','Meter movement has full-scale current Ig = 1.0 mA and internal resistance Rg = 100 Ω; n is the range multiplier.','Meter and added resistors are ideal constants: series resistance extends voltage range, shunt resistance extends current range.','Raising n increases Rs and decreases Rsh, while the movement still hits full scale at the same Ig.','analogOhm','Range factor n','Series Rs (Ω)',[2,20,1,10],x=>(x-1)*100,
    ['Check the galvanometer movement full-scale current Ig and resistance Rg.','For the same multiplier n, compare series voltage-divider and parallel shunt setups.','Compare both added resistors and confirm the movement current limit stays unchanged.'],(s,x,y)=>{
      labels(s,'Top: series divider, Bottom: shunt');L(s,39,67,263,67);gauge(s,86,67,1,'');resistor(s,148,67,66,'Rs');
      L(s,42,130,246,130);gauge(s,111,130,1,'');branch(s,67,159,130,154);resistor(s,91,154,45,'Rsh');
      A(s,174,140,174+4*x,140,green);doc(s,179,171,fmt(100/(x-1))+' Ω',green,12);
    }),
  lesson('wire-measure',circuit,'Measuring Resistivity from Diameter & U–I','ρ = (U/I)·πd²/(4L)','d is wire diameter. Always check zero error and average diameter readings at multiple positions.','Uniform alloy wire of length L = 1.00 m with U = 1.40 V and I = 0.20 A; slider varies the substituted diameter reading.','A +1% overestimate in diameter yields roughly a +2% overestimate in cross-sectional area and resistivity.','resistivity','Diameter d (mm)','ρ (10⁻⁶ Ω·m)',[.20,.8,.01,.40],x=>7*pi*x*x/4,
    ['Measure active wire length between clamps and record U and I.','Close the micrometer lightly onto the wire, read diameter d, and compute area.','Recompute ρ after shifting d by one division to inspect error propagation.'],(s,x)=>{
      const cx=149,cy=100,r=49*x;C(s,cx,cy,r,cream,red);
      for(const [end,side] of [[cx-r,-1],[cx+r,1]]){L(s,end,67,end,132,blue,4);L(s,end,100,end+side*46,100,grey,6);}
      labels(s,'Magnified wire cross-section & anvils');middle(s,cx,157,'d = '+fmt(x)+' mm');
    }),
  lesson('meter-error',circuit,'Systematic Error: Internal vs. External Ammeter','Internal: R_meas = Rx + RA; External: R_meas = RxRV/(Rx + RV)','Internal connection includes RA in the voltmeter reading; external connection includes voltmeter current in the ammeter reading.','With RA = 1.0 Ω and RV = 1000 Ω, compare systematic errors of both circuits at the same true Rx.','Internal connection reads high and external reads low; both errors match in magnitude near 32.1 Ω here.','resistivity','True Rx (Ω)','Ext. Rmeas (Ω)',[3,100,1,32],x=>x*1000/(x+1000),
    ['Distinguish ammeter resistance RA from voltmeter resistance RV and trace each current path.','Vary Rx and compare both measured values against the true resistance.','Identify whether low or high resistance favors internal versus external connection.'],(s,x,y)=>{
      for(const [h,isInner] of [[68,true],[128,false]]){
        const col=isInner?blue:green,left=isInner?54:134;
        L(s,40,h,231,h,grey);resistor(s,141,h,38,'Rx');
        C(s,90,h,9,white,col);middle(s,90,h+4,'A');
        branch(s,left,209,h,h-22);C(s,162,h-22,9,white,col);middle(s,162,h-18,'V');
        for(const j of [left,209])C(s,j,h,2.4,col);
        doc(s,17,h+4,isInner?'Int':'Ext',col);
        const error=isInner?1:y-x;
        doc(s,240,h+4,(error>0?'+':'')+fmt(error)+' Ω',col,12);
        L(s,236,h+13,298,h+13,pale,1);L(s,266,h+9,266,h+17,grey,1);
        L(s,266,h+13,266+3*error,h+13,col,3);
      }
      doc(s,240,41,'Bias error',grey,12);
      const better=x-y<1?'external':'internal';
      middle(s,155,170,'True '+fmt(x)+' Ω: '+better+' has less error');
    }),
  lesson('joule-motor',energy,'Non-Ohmic Loads & Joule Heating','W_elec = UIt, Q = I²rt, W_mech = W_elec − Q','Electrical input power is UI and winding Joule heat is I²r; not all UI becomes heat in a running motor.','DC motor at U = 12 V with winding resistance r = 2 Ω, neglecting other losses over 0 ≤ I ≤ 6 A.','At I = 6 A (stall), back-EMF and mechanical output drop to zero and all input power turns into winding heat.','','Armature I (A)','Mech. out (W)',[0,6,.1,2],x=>12*x-2*x*x,
    ['Note terminal voltage and winding resistance, splitting input into mechanical output and heat.','Vary operating current and compare total input UI with winding heat I²r.','Contrast the stall limit (6 A) with intermediate operating points.'],(s,x,y)=>{
      C(s,100,95,25,wash,ink);middle(s,100,99,'M');L(s,125,95,148,95,grey,4);
      doc(s,161,68,'Elec. input',grey);scaledBar(s,161,75,12*x,72,115,blue);doc(s,161,103,'Mech. output',grey);scaledBar(s,161,110,y,72,115,green);
      doc(s,161,138,'Winding heat',grey);scaledBar(s,161,145,2*x*x,72,115,red);labels(s,'All three power bars share one scale');
    }),
  lesson('source',energy,'EMF, Internal Resistance & Terminal Voltage','ε = W_non/q, U = ε − Ir, I = ε/(R + r)','EMF ε is work done by non-electrostatic forces per unit positive charge inside the source; r is internal resistance.','Linear source with ε = 6.0 V and r = 1.5 Ω; I = 0 is open circuit and I = 4 A is the ideal short-circuit endpoint.','At open circuit U = ε; higher discharge current increases internal drop Ir and lowers terminal voltage.','emf','Current I (A)','Terminal U (V)',[0,4,.1,1],x=>6-1.5*x,
    ['Represent the real source as an ideal EMF ε in series with internal resistance r.','Increase model current from open circuit and read terminal voltage.','Add internal drop Ir and terminal voltage U to verify their sum equals ε.'],(s,x,y)=>{
      box(s,43,52,176,65,'none',pale,6);L(s,34,82,83,82);cell(s,94,82);L(s,106,82,145,82);resistor(s,145,82,43,'r');L(s,188,82,257,82);
      C(s,33,82,4,red);C(s,258,82,4,blue);branch(s,33,258,82,148);gauge(s,153,148,y/6,'');
      L(s,33,112,82,112);if(x){L(s,82,112,189,112);}else{L(s,82,112,99,101,grey);L(s,106,112,189,112);}
      if(x===4)L(s,189,112,230,112);else resistor(s,189,112,41,'Rext');L(s,230,112,258,112);
      labels(s,'Box encloses the power source');doc(s,36,171,'Internal drop: '+fmt(1.5*x)+' V',red);
    }),
  lesson('source-power',energy,'Maximum Power Transfer & Efficiency','P_out = ε²R/(R + r)², η = R/(R + r)','P_out is power delivered to the external load R, and η is its fraction of total source power εI.','Source ε = 6 V, r = 2 Ω connected to a single variable pure resistive load.','P_out peaks at R = r = 2 Ω with 50% efficiency; larger R raises efficiency but lowers output power.','emf','Load R (Ω)','Output P (W)',[0,18,.25,2],x=>36*x/(x+2)**2,
    ['Connect a variable resistive load across the source to separate output power from internal loss.','Sweep load resistance across 2 Ω and watch both power bars.','Check efficiency at maximum power transfer and compare with larger load values.'],(s,x,y)=>{
      const loss=72/(x+2)**2;labels(s,'Green: load power; Orange: internal heat');
      box(s,46,63,78,59,wash,grey);middle(s,85,98,'ε, r');L(s,124,92,170,92);resistor(s,170,92,61,'R');path(s,'M231 92 H251 V117 H124',ink);
      scaledBar(s,46,136,y,18,218,green);scaledBar(s,46,153,loss,18,218,red);doc(s,170,67,'η = '+fmt(100*x/(x+2))+'%',green);
    }),
  lesson('source-fit',energy,'Finding EMF & Internal Resistance from U–I','r = (U₁ − U₂)/(I₂ − I₁), ε = U₁ + I₁r','On a U–I graph, the vertical intercept gives ε and the magnitude of the slope gives internal resistance r.','Fixed first point I₁ = 0.10 A, U₁ = 1.40 V; second current I₂ = 0.50 A with adjustable U₂, ignoring meter loading.','Lowering U₂ steepens the slope magnitude; in practice, fitting many points reduces random error.','emf','Second U₂ (V)','Inferred r (Ω)',[.80,1.30,.01,1.00],x=>(1.40-x)/.4,
    ['Adjust load resistance to record a first steady pair (I₁, U₁).','Plot the second reading (I₂, U₂) on the U–I axes and draw the line through both points.','Read internal resistance from the slope magnitude and extend to I = 0 for ε.'],(s,x,y)=>{
      const X=i=>51+359*i,Y=v=>154-(v-.73)*101;A(s,51,154,275,154,grey);A(s,51,154,51,40,grey);
      const em=1.4+.1*y;curve(s,[[X(0),Y(em)],[X(.55),Y(em-.55*y)]],green);C(s,X(.1),Y(1.4),4,blue);C(s,X(.5),Y(x),4,red);
      labels(s,'Two-point fit (U-axis zoomed)');doc(s,275,165,'I',grey);doc(s,30,65,'U',grey);
    }),
  lesson('multimeter',circuit,'Multimeter Wiring & Protection','V mode: parallel; A mode: series; Ω mode: power off','Black lead goes to COM; red lead goes to VΩ or A depending on mode. DC sign depends on lead polarity and current direction.','Three valid setups and three fault cases on a 3 V, 150 Ω circuit with a fused current path.','Check mode, jack, test points, polarity, and supply state. Ohm mode uses an internal battery; start high if range is unknown.','multimeter','Case (1–6)','Pass=1 / Fault=0',[1,6,1,1],x=>x<=3?1:0,
    ['Identify the COM, VΩ, and A jacks and choose the quantity to measure.','Step through the three valid connections and three faults: wrong jack, parallel ammeter, and live ohmmeter.','Open the multimeter lab to swap modes and jacks interactively and observe feedback.'],(s,x)=>{
      const m=Math.round(x),isA=m===2||m===5,isOhm=m===3||m===6,off=m===3;
      labels(s,['','DC voltage: parallel','DC current: series','Power off: measure R','V mode: wrong A jack','A mode: across source','Ω mode: live circuit'][m]);
      box(s,32,52,90,102,wash,ink,6);box(s,42,61,70,20,white,grey);middle(s,77,76,m<=3?['','3.0 V','20 mA','150 Ω'][m]:'Check!',m<=3?green:red);
      for(const [a,n] of [[52,'A'],[76,'COM'],[103,'VΩ']]){C(s,a,126,4,white,ink);doc(s,a,146,n,grey,10,'middle');}
      const redJack=isA||m===4?52:103,tp='M'+redJack+' 126 V110 H';
      resistor(s,190,96,43,'Rx');L(s,160,96,190,96);L(s,233,96,263,96);
      if(!off){path(s,'M160 96 V145 H193 M217 145 H263 V96',ink);cell(s,205,145);}
      if(m===2){box(s,163,93,20,7,white,'none');path(s,tp+'162 V96',red);path(s,'M76 126 V119 H185 V96',ink);}
      else{path(s,tp+'160 V96',red);path(s,'M76 126 V119 H263 V96',ink);}
      doc(s,150,166,isOhm?'Ω mode: internal battery':isA?'Very low internal R':'Very high internal R',grey);
    }),
  lesson('ohm-zero',circuit,'Analog Ohmmeter Zeroing & Mid-Scale Value','I/Ig = R_int/(R_int + Rx); half-scale when Rx = R_int','The needle sweeps from ∞ on the left to 0 Ω on the right on a nonlinear scale; short the leads to zero it.','Series ohmmeter with fresh 1.50 V cell, Ig = 1.00 mA, and zeroed internal resistance 1.50 kΩ; re-zero after changing range or cell.','Rx = 1.50 kΩ gives half deflection. As a cell weakens and is re-zeroed, R_int = E/Ig shifts, introducing systematic scale error.','analogOhm','Test Rx (kΩ)','Meter I (mA)',[0,9,.1,1.5],x=>1.5/(1.5+x),
    ['Select Ω mode, short the test leads, and adjust the needle to 0 Ω on the right.','Connect standard resistors in turn and read deflection on the shared dial.','Verify half-scale deflection at 1.50 kΩ and note how high-Ω ticks crowd together.'],(s,x,y)=>{
      const cx=148,cy=144,r=72,to=(q=0)=>{const a=(145-q*110)*pi/180;return [cx+r*Math.cos(a),cy-r*Math.sin(a)];};
      curve(s,samples(t=>to(t)),ink);for(const v of [0,.5,1.5,3,6,15,Infinity]){
        const a=Number.isFinite(v)?1.5/(1.5+v):0,p=to(a);L(s,p[0],p[1],p[0]+(cx-p[0])*.10,p[1]+(cy-p[1])*.10,grey,1);
      }A(s,cx,cy,...to(y),red,2.4);C(s,cx,cy,4,ink);middle(s,72,108,'∞');middle(s,224,108,'0');middle(s,148,62,'1.50 kΩ');labels(s,'Classic series ohmmeter scale');
    }),
  lesson('safety',energy,'Parallel Loads & Electrical Safety','I_total = ΣP/U, line loss P_line = I²R_line','Household branch outlets run in parallel; breakers, wire ampacity, and RCDs serve distinct protection roles.','Resistive 500 W appliances rated at 220 V on one 10 A branch circuit; thermal trip delay is not modeled here.','Adding parallel loads raises total current; exceeding 10 A overloads the branch, while an RCD detects live-neutral current imbalance.','','Active loads','Total I (A)',[0,6,1,3],x=>500*x/220,
    ['Identify the 10 A branch circuit with all loads rated at 220 V.','Switch appliances on one by one and watch total current against the 10 A marker.','Compare branch loading with four versus five appliances active.'],(s,x,y)=>{
      labels(s,'Parallel loads (rated comparison only)');L(s,41,66,272,66,red);L(s,41,128,272,128,blue);
      for(let i=0;i<6;i++){const p=59+i*39;L(s,p,66,p,128,grey,1);C(s,p,96,10,i<x?'#efce79':white,grey);if(i>=x){box(s,p-2,70,5,14,white,'none');L(s,p,82,p+6,74,grey,1.3);}}
      scaledBar(s,47,151,y,15,215,y>10?red:green);L(s,47+215*10/15,147,47+215*10/15,164,ink,1.3);
    }),
  lesson('energy-use',energy,'Electric Energy, Power & Utilization','E_elec = Pt, E_useful = ηPt, 1 kWh = 3.6×10⁶ J','kW measures power while kWh measures energy. Evaluating energy systems requires comparing input, losses, and service time.','A 2.0 kW appliance runs steadily with 80% useful thermal output and 20% lost to air. Real energy plans also weigh primary sources, reliability, and impact.','Doubling runtime doubles both meter usage and useful output; efficiency governs how input energy splits.','','Run time (h)','Useful out (kWh)',[0,5,.1,2],x=>1.6*x,
    ['Zero the initial energy meter reading and hold input power fixed at 2.0 kW.','Advance operating time and read input energy, useful output, and heat loss.','Convert kWh to joules and verify total energy balance.'],(s,x,y)=>{
      labels(s,'Shared energy scale');box(s,33,61,80,54,white,grey);middle(s,73,84,fmt(2*x));middle(s,73,103,'kWh');
      doc(s,137,69,'Useful output',green);scaledBar(s,137,77,y,10,144,green);doc(s,137,112,'Heat lost to air',red);scaledBar(s,137,120,.4*x,10,144,red);
      A(s,74,121,74,121+6*x,grey);doc(s,28,168,'Input power: 2.0 kW',grey);
    }),
  lesson('compass',magnet,'Magnetic Effect of Current & Compass','B_net = B_Earth + B_wire (vector), tan θ = B_wire/B_Earth','A compass aligns with the net field; a long straight wire creates concentric circular field lines given by the right-hand rule.','Demo calibration: positive current gives an eastward wire field of 10 μT per A, while Earth\'s horizontal field is 30 μT north.','Reversing current deflects the needle to the opposite side; at zero current it points magnetic north.','','Wire I (A)','East angle (°)',[-5,5,.1,2],x=>Math.atan(x/3)*180/pi,
    ['Align a north–south wire directly above the compass and note its zero-current heading.','Vary and reverse the current, watching the needle deflect from magnetic north.','Compare deflection angles for equal positive and negative currents.'],(s,x,y)=>{
      const cx=156,cy=105,a=y*pi/180;C(s,cx,cy,46,white,grey);L(s,cx,cy-51,cx,cy+51,pale,1,'4 3');
      A(s,cx,cy,cx+39*Math.sin(a),cy-39*Math.cos(a),red,2.8);L(s,cx,cy,cx-31*Math.sin(a),cy+31*Math.cos(a),blue,2.4);
      middle(s,cx,47,'N');middle(s,218,cy+4,'E');L(s,60,63,60,146,ink,2);A(s,60,102,60,102+6*x,green);
      doc(s,26,168,'Wire above compass (layered view)',grey);
    }),
  lesson('flux',magnet,'Magnetic Flux & Condition for Induction','Φ = BS cos θ; changing Φ in a closed loop induces current','θ is the angle between B and the area normal; magnetic flux is measured in webers (Wb) and can be positive or negative.','Uniform field B = 0.20 T through a single closed loop of area S = 0.020 m²; readings show static flux at each angle.','A steady field or nonzero flux produces no current while stationary; changing flux during rotation induces current.','induction','Angle θ (°)','Flux Φ (mWb)',[0,180,1,45],x=>4*cosineTurns(x/360),
    ['Place a closed loop with a marked front face in a uniform magnetic field.','Rotate the loop normal from parallel to B until B lies along the loop plane.','Compare static flux at two angles and distinguish rotation from resting states.'],(s,x,y)=>{
      labels(s,'Green: area normal; B points right');field(s,38,275,75,20);const a=x*pi/180,cx=144,cy=105;
      const dx=44*Math.sin(a),dy=44*Math.cos(a);L(s,cx-dx,cy-dy,cx+dx,cy+dy,blue,4);
      A(s,cx,cy,cx+46*Math.cos(a),cy-46*Math.sin(a),green,2.2);C(s,cx,cy,3,red);doc(s,22,169,'Blue line: edge view of loop plane',grey);
    }),
  lesson('radio',magnet,'Electromagnetic Wave Propagation & Wavelength','c = λf','In vacuum c ≈ 3.00×10⁸ m/s, with wavelength λ in meters and frequency f in hertz.','Monochromatic radio waves in vacuum shown as an instantaneous spatial electric-field snapshot at constant amplitude.','Higher frequency gives shorter wavelength in the same medium; radio waves, visible light, and X-rays share the EM spectrum.','','Radio f (MHz)','Vacuum λ (m)',[50,200,1,100],x=>299.792458/x,
    ['Fix two antenna endpoints and display the instantaneous electric field between them.','Raise transmitter frequency and count wave crests over the same distance.','Compare wavelength and wave speed at 50 MHz and 100 MHz.'],(s,x,y)=>{
      labels(s,'Horizontal: distance; curve: instant E');const ox=43,scale=36,cy=108;
      L(s,ox,cy,283,cy,pale,1.5);curve(s,samples(t=>[ox+229*t,cy-26*Math.sin((229*t/scale)*2*pi/y)],120),green,2);
      L(s,ox,140,ox+scale*y,140,red,1.6);middle(s,ox+scale*y/2,157,'λ');A(s,223,58,265,58,grey,1.6);
    })
];

return {electricKnowledge};
})();
