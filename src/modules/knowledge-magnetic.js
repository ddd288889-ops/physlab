modules["knowledge-magnetic.js"]=(()=>{
const {arrow, label, line, mark}=modules["insight-draw.js"];
const {fmt, head, caption, box, ring, point, curve, bars, teal, copper, violet}=modules["mock-operations-shared.js"];

const intro = 'Core Physics III';
const elective = 'Elective Physics II';
const basics = 'Intro to Electromagnetic Induction & Waves';
const forces = 'Ampere & Lorentz Forces';
const induction = 'Electromagnetic Induction';
const alternating = 'Alternating Current';
const radiation = 'Electromagnetic Oscillations & Waves';
const sensing = 'Sensors';
const rad = degrees => degrees*Math.PI/180;
const zero = value => Math.abs(value)<1e-12 ? 0 : value;
const sine = degrees => zero(Math.sin(rad(degrees)));
const cosine = degrees => zero(Math.cos(rad(degrees)));
const muted = '#8da89b';
const elementaryCharge = 1.602e-19;
const protonMass = 1.673e-27;
const atomicMass = 1.6605e-27;

const rigs = {
  'magnetic-induction-phenomenon':{type:'coil',note:'The magnet provides the field for the closed coil while the needle swings with the signed induced current.',pose:(x,y)=>({a:.5,b:(y+20)/40})},
  'magnetic-ampere-force':{type:'force',note:'Arrow angle tracks the wire angle θ and length shows Ampere force magnitude; see the diagram for into/out-of-page direction.',pose:(x,y)=>({a:x/180,b:y/.48})},
  'magnetic-lorentz-force':{type:'force',note:'Arrow angle tracks the incidence angle θ while length shows the magnetic force magnitude on a positive charge.',pose:(x,y)=>({a:x/180,b:y/3.204})},
  'magnetic-circular-motion':{type:'orbit',note:'Circular orbit radius scales with proton speed while the marker stays at a fixed observation phase.',pose:(x,y)=>({a:.23,b:y/9.4})},
  'magnetic-velocity-selector':{type:'force',note:'Arrow length shows the net vertical force at entry (electric minus magnetic); flipping direction shows sign reversal.',pose:(x,y)=>({a:y>=0?.22:.72,b:Math.abs(y)/2.403})},
  'magnetic-mass-spectrometer':{type:'orbit',note:'The orbit ring expands with singly charged ion mass; the actual detector plate records only the semicircular endpoint.',pose:(x,y)=>({a:.5,b:y/33.1})},
  'magnetic-moving-coil-meter':{type:'circuit',note:'The knob sets meter coil current while the needle reads deflection angle relative to zero.',pose:(x,y)=>({a:x/100,b:y/60})},
  'magnetic-faraday-law':{type:'circuit',note:'The input knob varies coil turns while the needle reads the total induced EMF magnitude.',pose:(x,y)=>({a:(x-20)/160,b:y/360})},
  'magnetic-lenz-law':{type:'coil',note:'The magnet represents the original field source; needle center is zero, with left and right showing opposite EMF signs.',pose:(x,y)=>({a:.55,b:y+.5})},
  'magnetic-self-inductance':{type:'circuit',note:'The knob sets the rate of current change while the center-zero needle displays signed self-induced EMF.',pose:(x,y)=>({a:(x+10)/20,b:(y+4)/8})},
  'magnetic-eddy-braking':{type:'force',note:'Arrow direction reverses with the braking force and length shows electromagnetic damping magnitude.',pose:(x,y)=>({a:y>=0?0:.5,b:Math.abs(y)/2.4})},
  'magnetic-induction-drive':{type:'force',note:'The arrow shows the direction and magnitude of induced driving force, shrinking to zero when field and conductor match speed.',pose:(x,y)=>({a:y>=0?0:.5,b:Math.abs(y)/2.4})},
  'magnetic-ac-generation':{type:'rotor',note:'The rotor turns to the selected angle at fixed radius; see the diagram for instantaneous EMF sign and value.',pose:x=>({a:x/360,b:.62})},
  'magnetic-ac-effective-value':{type:'wave',note:'The 3D wave amplitude scales with peak current while the equivalent-heating RMS value appears in the readout.',pose:x=>({a:.16,b:x/5})},
  'magnetic-ac-reactance':{type:'circuit',note:'The knob varies frequency while the needle reads RMS current in the capacitor branch; compare with the inductor branch in the diagram.',pose:(x,y)=>({a:(x-25)/175,b:y/355})},
  'magnetic-transformer':{type:'circuit',note:'The knob sets secondary turns while the needle reads secondary RMS voltage; see the diagram and linked lab for the iron core.',pose:(x,y)=>({a:(x-100)/800,b:y/21.6})},
  'magnetic-lc-oscillation':{type:'circuit',note:'The knob selects oscillation phase while the needle shows the capacitor\'s share of total energy; see the diagram for inductor energy.',pose:(x,y)=>({a:x/360,b:y/100})},
  'magnetic-wireless-communication':{type:'wave',note:'Wave amplitude indicates envelope peak; see the diagram to compare the carrier and envelope together.',pose:(x,y)=>({a:.18,b:y/2})},
  'magnetic-light-sensor':{type:'circuit',note:'The knob sets illuminance while the needle reads divider sample voltage; see the diagram for comparator and lamp states.',pose:(x,y)=>({a:x/700,b:y/5})}
};

function plotRig(axis, out, min, max, step, calc){
  const count=Math.round((max-min)/step);
  const values=Array.from({length:count+1},(_,i)=>calc(min+(max-min)*i/count));
  const low=Math.min(...values),high=Math.max(...values);
  return {
    type:'plot',note:'The 3D coordinate stage maps '+axis+' to '+out+'.',
    pose:(x,y)=>({a:(x-min)/(max-min),b:high===low?.5:(y-low)/(high-low)})
  };
}
function topic({id,book,chapter,name,formula,terms,condition,observe,lab='',axis,min,max,step,start,out,calc,steps,draw}) {
  const rig=rigs[id]||plotRig(axis,out,min,max,step,calc);
  return {
    id, book, chapter, name, formula, terms, condition, observe, lab, rig,
    spec:{title:name,axis,min,max,step,start,out,calc,principle:condition,observe},
    operation:{steps,draw}
  };
}
function fieldArrows(svg,ys,x0=30,x1=304){
  for(const y of ys)arrow(svg,x0,y,x1,y,{stroke:muted,'stroke-width':1.2});
}
function fieldMarks(svg,xs,ys,sign,color=muted){
  for(const x of xs)for(const y of ys){
    if(sign>0)point(svg,x,y,color,2.5);
    else if(sign<0){
      line(svg,x-3,y-3,x+3,y+3,{stroke:color,'stroke-width':1.2});
      line(svg,x-3,y+3,x+3,y-3,{stroke:color,'stroke-width':1.2});
    }
  }
}
function circleArrows(svg,x,y,r,sign,color=teal){
  ring(svg,x,y,r,color);
  if(!sign)return;
  for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
    const a=angle-sign*.13,b=angle+sign*.16;
    arrow(svg,x+r*Math.cos(a),y-r*Math.sin(a),x+r*Math.cos(b),y-r*Math.sin(b),{stroke:color});
  }
}
function arc(svg,x0,y0,r,angle,color=teal){
  const geometry=Array.from({length:45},(_,i)=>{
    const a=angle*i/44;
    return (x0+r*Math.sin(a)).toFixed(2)+','+(y0-r*(1-Math.cos(a))).toFixed(2);
  });
  mark(svg,'polyline',{points:geometry.join(' '),fill:'none',stroke:color,'stroke-width':2.6});
}
function resistor(svg,x,y1,y2,color=teal){
  const pts=Array.from({length:11},(_,i)=>(x+(i===0||i===10?0:i%2?5:-5))+','+(y1+(y2-y1)*i/10));
  mark(svg,'polyline',{points:pts.join(' '),fill:'none',stroke:color,'stroke-width':2});
}

const magneticKnowledge = [
  topic({
    id:'magnetic-field-lines',book:intro,chapter:basics,name:'Magnetic Fields & Field Lines',
    formula:'Compass N pole points in the local B direction',
    terms:['compass needle','magnetic field lines','right-hand grip rule','straight wire'],
    condition:'Cross-section of a long straight wire, neglecting Earth\'s field. Field lines form closed loops whose tangent gives the local B direction.',
    observe:'Reversing the current flips the tangent direction; at a given current, magnetic flux density weakens farther from the wire.',
    axis:'Current I perpendicular to page (A, + out)',min:-8,max:8,step:1,start:4,out:'Signed B at 4 cm from wire (μT, + CCW)',calc:i=>5*i,
    steps:['Locate the central wire cross-section and the circle passing through the compass.','Reverse the current and follow both the compass needle and field-line arrows.','Compare field magnitude and direction for equal positive and negative currents.'],
    draw(svg,i,b){
      head(svg,'Long straight wire cross-section');
      if(i!==0)for(let k=0;k<Math.abs(i);k++)circleArrows(svg,132,106,13+8*k,Math.sign(i),teal);
      ring(svg,132,106,7,copper,'#f5e8d9');fieldMarks(svg,[132],[106],Math.sign(i),copper);
      const uy=Math.sign(i);
      if(uy)arrow(svg,185,106+16*uy,185,106-16*uy,{stroke:violet,'stroke-width':2.6});
      caption(svg,i===0?'I = 0: no field in model':i>0?'I out of page: CCW lines':'I into page: CW lines',223,83);
      caption(svg,'|B| = '+fmt(Math.abs(b))+' μT',223,123,copper);
      caption(svg,'Violet needle arrow points to N pole');
    }
  }),
  topic({
    id:'magnetic-induction',book:intro,chapter:basics,name:'Measuring Magnetic Flux Density B',
    formula:'B = Fₘₐₓ/(IL)',
    terms:['magnetic flux density','tesla','effective length','maximum Ampere force'],
    condition:'In a uniform field, a test wire perpendicular to B feels the maximum force. B is an intrinsic property of the field, independent of I and L.',
    observe:'For the same wire length and current, a stronger magnetic field produces a proportionally larger force.',
    axis:'Measured maximum force Fₘₐₓ (N)',min:0,max:.48,step:.02,start:.24,out:'Magnetic flux density B (T)',calc:f=>f/.4,
    steps:['Orient the 0.20 m probe wire perpendicular to the magnetic field.','Hold wire current fixed at 2.0 A and measure the maximum force at another location.','Compute F/(IL) to compare B at the two locations.'],
    draw(svg,f,b){
      head(svg,'Same wire probing different field sites');
      if(b>0)fieldArrows(svg,[54,77,101,125,148].slice(0,Math.max(1,Math.round(5*b/1.2))),31,292);
      line(svg,156,48,156,153,{stroke:violet,'stroke-width':4});
      arrow(svg,156,137,156,58,{stroke:violet});
      arrow(svg,328,126,328,126-145*f,{stroke:copper,'stroke-width':2.8});
      caption(svg,'I = 2.0 A',171,81,violet);
      caption(svg,'Fₘₐₓ '+fmt(f,3)+' N',342,100,copper);
      caption(svg,'Measured B = '+fmt(b)+' T');
    }
  }),
  topic({
    id:'magnetic-flux',book:intro,chapter:basics,name:'Magnetic Flux & Area Projection',
    formula:'Φ = BS cos θ (θ: angle between B and area normal)',
    terms:['magnetic flux','weber','oriented area','surface normal'],
    condition:'Projection formula applies to a uniform field crossing a flat area; reversing the chosen normal reverses the sign of Φ.',
    observe:'Flux peaks when the normal aligns with B, vanishes when perpendicular, and becomes negative when opposite.',
    axis:'Angle θ between B and area normal (°)',min:0,max:180,step:5,start:45,out:'Signed magnetic flux (mWb)',calc:a=>12*cosine(a),
    steps:['Fix B = 0.30 T and loop area S = 0.040 m².','Rotate the frame and watch the area projected perpendicular to B.','Compare flux values at 0°, 90°, and 180°.'],
    draw(svg,a,p){
      head(svg,'Rotating loop in rightward uniform B');
      fieldArrows(svg,[68,97,126],24,297);
      const x=171,y=102,nx=Math.cos(rad(a)),ny=-Math.sin(rad(a));
      line(svg,x+43*ny,y-43*nx,x-43*ny,y+43*nx,{stroke:violet,'stroke-width':6});
      arrow(svg,x,y,x+71*nx,y+71*ny,{stroke:copper});
      box(svg,322,64,134,17,'#e8eee5');
      box(svg,322,64,134*Math.abs(Math.cos(rad(a))),17,p>=0?teal:copper,'none');
      caption(svg,'Projected area',325,53);
      caption(svg,'Φ = '+fmt(p,3)+' mWb',313,118,copper);
      caption(svg,'Copper arrow shows the chosen area normal');
    }
  }),
  topic({
    id:'magnetic-induction-phenomenon',book:intro,chapter:basics,name:'Conditions for Electromagnetic Induction',lab:'induction',
    formula:'Closed resistive loop: induced current when dΦ/dt ≠ 0',
    terms:['closed circuit','induced current','magnet and coil','flux change'],
    condition:'Self-inductance is neglected. Induced EMF depends on dΦ/dt through the coil, while induced current also requires a closed circuit.',
    observe:'Holding the magnet stationary beside the coil gives zero current even with nonzero flux; motion causes deflection.',
    axis:'Single-turn flux rate dΦ/dt (mWb/s)',min:-4,max:4,step:.2,start:2,out:'Induced current in 100-turn closed coil (mA)',calc:r=>-5*r,
    steps:['Close the loop linking the coil and sensitive galvanometer.','Vary the flux rate of change, paying attention to the zero-rate state.','Compare needle deflections when flux increases, decreases, or stays constant.'],
    draw(svg,r,i){
      head(svg,'Closed coil · 100 turns · 20 Ω');
      box(svg,47,78,62,40,'#dfbda1',copper);
      box(svg,109,78,48,40,'#b8cdc3',teal);
      caption(svg,'N',69,103);caption(svg,'S',128,103);
      if(r)arrow(svg,200,98,200+13*r,98,{stroke:copper});
      ring(svg,259,98,42,teal);ring(svg,259,98,35,teal);
      line(svg,300,99,353,99);ring(svg,385,99,33,violet,'#edf0e8');
      const a=rad(i*2.5);
      arrow(svg,385,108,385+27*Math.sin(a),108-27*Math.cos(a),{stroke:copper});
      caption(svg,'Galvanometer: '+fmt(i,2)+' mA');
    }
  }),
  topic({
    id:'magnetic-ampere-force',book:elective,chapter:forces,name:'Magnitude & Direction of Ampere Force',
    formula:'F = BIL sin θ (left-hand / I × B rule)',
    terms:['Ampere force','effective wire','uniform magnetic field','left-hand rule'],
    condition:'Straight wire fully inside a uniform field; θ is the angle between conventional current I and B.',
    observe:'Force is zero when the wire is parallel to B and maximum when perpendicular; reversing either I or B reverses F.',
    axis:'Angle θ between wire current and B (°)',min:0,max:180,step:5,start:60,out:'Ampere force magnitude (N)',calc:a=>.48*sine(a),
    steps:['Keep the uniform rightward field and active wire length fixed.','Rotate the wire to vary the angle between current direction and B.','Compare parallel and perpendicular cases, verifying force direction via I × B.'],
    draw(svg,a,f){
      head(svg,'B = 0.40 T · I = 3.0 A · L = 0.40 m');
      fieldArrows(svg,[65,100,135],27,291);
      const c=Math.cos(rad(a)),s=Math.sin(rad(a));
      line(svg,151-61*c,100+61*s,151+61*c,100-61*s,{stroke:violet,'stroke-width':4});
      arrow(svg,151,100,151+55*c,100-55*s,{stroke:violet});
      if(f>.001){
        ring(svg,353,92,14+28*f,copper);
        fieldMarks(svg,[353],[92],-1,copper);
      }
      caption(svg,f>.001?'Force into page':'Ampere force = 0',307,143,copper);
      caption(svg,'Direction via I × B; ring size scales with F');
    }
  }),
  topic({
    id:'magnetic-lorentz-force',book:elective,chapter:forces,name:'Lorentz Force & Zero Magnetic Work',
    formula:'F = |q|vB sin θ; F ⟂ v',
    terms:['Lorentz force','charge sign','zero magnetic work','instantaneous velocity'],
    condition:'Magnetic force only, non-relativistic speed. Use v directly for positive charges and reverse direction for negative charges.',
    observe:'At oblique entry, only the velocity component perpendicular to B produces magnetic force; F turns v without changing speed.',
    axis:'Angle θ between positive-charge velocity and B (°)',min:0,max:180,step:5,start:90,out:'Lorentz force (10⁻¹⁴ N)',calc:a=>elementaryCharge*1e6*.20/1e-14*sine(a),
    steps:['Place a positive charge with fixed speed inside a uniform magnetic field B.','Rotate the velocity vector without changing speed.','Compare the perpendicular velocity component and resulting magnetic force direction.'],
    draw(svg,a,f){
      head(svg,'Proton v = 1.0×10⁶ m/s, B rightward');
      fieldArrows(svg,[55,90,125,155],25,282);
      const c=Math.cos(rad(a)),s=Math.sin(rad(a)),x=147,y=108;
      point(svg,x,y,violet,8);
      arrow(svg,x,y,x+71*c,y-71*s,{stroke:violet,'stroke-width':2.7});
      if(s>.001)line(svg,x+71*c,y,x+71*c,y-71*s,{stroke:copper,'stroke-dasharray':'4 3'});
      box(svg,310,80,136,17,'#e6ebe1','none');
      box(svg,310,80,136*f/3.204,17,copper,'none');
      caption(svg,'Relative force',311,67);
      caption(svg,'F ⟂ v, ΔEₖ = 0',310,140,copper);
    }
  }),
  topic({
    id:'magnetic-circular-motion',book:elective,chapter:forces,name:'Circular Motion of Charges Perpendicular to B',
    formula:'r = mv/(|q|B), T = 2πm/(|q|B)',
    terms:['uniform circular motion','orbit radius','centripetal force','cyclotron period'],
    condition:'Particle velocity stays perpendicular to uniform B; gravity, electric fields, and relativistic effects are neglected.',
    observe:'For one particle species in a fixed B, faster speed enlarges orbit radius while the cyclotron period T stays unchanged.',
    axis:'Proton entry speed (10⁶ m/s)',min:.4,max:1.8,step:.1,start:1,out:'Orbit radius r (cm)',calc:v=>100*protonMass*v*1e6/(elementaryCharge*.2),
    steps:['Inject a proton perpendicular to a 0.20 T uniform magnetic field.','Vary entry speed and track how the circular radius changes.','Compare different orbits and verify the period of one revolution.'],
    draw(svg,v,r){
      head(svg,'B into page; proton starts rightward');
      fieldMarks(svg,[50,88,126,164,202,240],[57,95,133],-1);
      const radius=7.7*r;
      arc(svg,96,146,radius,1.65,copper);
      arrow(svg,43,146,94,146);point(svg,96,146,copper);
      line(svg,96,146,96,146-radius,{stroke:violet,'stroke-dasharray':'4 3'});
      caption(svg,'r = '+fmt(r,3)+' cm',275,89,copper);
      caption(svg,'T ≈ 0.328 μs',275,125);
    }
  }),
  topic({
    id:'magnetic-velocity-selector',book:elective,chapter:forces,name:'Velocity Selection in Crossed E and B Fields',
    formula:'Straight path: qE = qvB, so v = E/B',
    terms:['velocity selector','crossed fields','electric force','undeflected pass'],
    condition:'E, B, and initial velocity are mutually perpendicular so electric and magnetic forces oppose; forces shown are at entry.',
    observe:'Slow particles experience dominant electric force and fast ones dominant magnetic force; only v = E/B passes straight through.',
    axis:'Proton entry speed (10⁵ m/s)',min:.5,max:3.5,step:.1,start:2,out:'Net vertical entry force (10⁻¹⁵ N, + up)',calc:v=>elementaryCharge*(2e4-.1*v*1e5)/1e-15,
    steps:['Set electric field E upward and magnetic field B out of the page.','Vary horizontal entry speed and compare the two opposing force arrows.','Locate the zero-net-force speed v = E/B and compare slower and faster entries.'],
    draw(svg,v,f){
      head(svg,'E = 2.0×10⁴ V/m · B = 0.10 T');
      box(svg,58,51,230,91,'#e4ebe3','none');
      fieldMarks(svg,[84,123,162,201,240,275],[63,116],1);
      line(svg,71,94,286,94,{stroke:muted,'stroke-dasharray':'4 3'});
      point(svg,153,94,teal,6);
      arrow(svg,70,94,137,94,{stroke:violet});
      arrow(svg,153,94,153,57,{stroke:teal});
      arrow(svg,153,94,153,94+18.5*v,{stroke:copper});
      caption(svg,'Electric F upward',301,65,teal);
      caption(svg,'Magnetic F downward',301,96,copper);
      caption(svg,Math.abs(f)<1e-9?'Net force = 0':'Entry: bends '+(f>0?'up':'down'),301,136,violet);
      caption(svg,'Selected speed: v = E/B = 2.0×10⁵ m/s');
    }
  }),
  topic({
    id:'magnetic-mass-spectrometer',book:elective,chapter:forces,name:'Mass Spectrometer Sorting by Mass-to-Charge Ratio',
    formula:'mv²/2 = |q|U, r = (1/B)√(2mU/|q|)',
    terms:['mass spectrometer','accelerating voltage','mass-to-charge ratio','semicircular orbit'],
    condition:'Singly charged positive ions accelerate from rest through the same U and enter B perpendicularly; gravity and relativity ignored.',
    observe:'Under the same U, ions enter with different speeds; heavier ions of the same charge trace larger radii and strike at distance 2r.',
    axis:'Singly charged ion mass (u)',min:12,max:44,step:1,start:24,out:'Impact distance 2r from entry (cm)',calc:m=>200/.2*Math.sqrt(2*m*atomicMass*1200/elementaryCharge),
    steps:['Accelerate singly charged ions through 1200 V into a 0.20 T magnetic field.','Switch ion mass and follow the semicircular diameter on the detector plate.','Compare impact positions of two ions and explain why sorting depends on m/|q|.'],
    draw(svg,m,d){
      head(svg,'Entry & hit points on detector plate');
      box(svg,57,50,335,97,'#e3ece4','none');
      fieldMarks(svg,[109,151,193,235,277,319,361],[75,111],1);
      const x0=77,y0=148,r=d*3.15;
      const pts=Array.from({length:51},(_,i)=>{
        const a=Math.PI*i/50;
        return (x0+r*(1-Math.cos(a))).toFixed(2)+','+(y0-r*Math.sin(a)).toFixed(2);
      });
      mark(svg,'polyline',{points:pts.join(' '),fill:'none',stroke:copper,'stroke-width':2.5});
      line(svg,53,y0,438,y0,{stroke:violet,'stroke-width':2});
      point(svg,x0,y0,teal);point(svg,x0+2*r,y0,copper);
      caption(svg,'Entry',58,171);
      caption(svg,'2r = '+fmt(d,2)+' cm',264,178,copper);
    }
  }),
  topic({
    id:'magnetic-moving-coil-meter',book:elective,chapter:forces,name:'Pointer Deflection in a Moving-Coil Ammeter',lab:'analogOhm',
    formula:'NBIS = kθ (equilibrium in a radial B field)',
    terms:['meter movement','radial magnetic field','Ampere torque','hairspring','full-scale current'],
    condition:'The pole pieces create an approximately radial field and the hairspring obeys linear torsion at small angles; current scale only.',
    observe:'Deflection angle is strictly proportional to coil current; an ohmmeter resistance scale also depends on internal circuit design.',
    axis:'Meter coil current (μA)',min:0,max:100,step:2,start:60,out:'Pointer deflection from zero (°)',calc:i=>.6*i,
    steps:['Zero the unpowered meter needle on the scale.','Increase moving-coil current gradually and track pointer deflection.','Verify that half-scale and full-scale currents scale proportionally with angle.'],
    draw(svg,i,a){
      head(svg,'Linear current scale · full scale 100 μA');
      const x=235,y=157,R=108;
      const xy=deg=>[x+R*Math.cos(rad(deg)),y-R*Math.sin(rad(deg))];
      for(let k=0;k<=10;k++){
        const angle=120-6*k,[px,py]=xy(angle);
        line(svg,x+(px-x)*.9,y+(py-y)*.9,px,py,{stroke:k%5?muted:teal});
        if(k%5===0)caption(svg,String(k*10),px-8,py-8);
      }
      const [px,py]=xy(120-a);
      arrow(svg,x,y,x+.86*(px-x),y+.86*(py-y),{stroke:copper,'stroke-width':2.6});
      point(svg,x,y,violet,6);
      caption(svg,'Deflection '+fmt(a,1)+'° · I = '+fmt(i)+' μA',25,183);
    }
  }),
  topic({
    id:'magnetic-faraday-law',book:elective,chapter:induction,name:'Faraday\'s Law of Electromagnetic Induction',lab:'induction',
    formula:'ε = −N dΦ/dt; average uses ΔΦ/Δt',
    terms:['induced EMF','number of turns','rate of flux change','Faraday\'s law'],
    condition:'Every turn links the same flux. Sign follows the chosen loop orientation and normal; here we compare EMF magnitude.',
    observe:'At a fixed single-turn flux rate, adding more turns in series increases total induced EMF proportionally.',
    axis:'Number of coil turns N',min:20,max:180,step:10,start:100,out:'Induced EMF magnitude (mV)',calc:n=>2*n,
    steps:['Fix the single-turn flux change rate at 2.0 mWb/s.','Vary the number of turns N and compare total induced EMF.','Verify that doubling N doubles total EMF, distinguishing per-turn from total values.'],
    draw(svg,n,e){
      head(svg,'EMFs across turns add at fixed dΦ/dt');
      const k=n/10;
      for(let i=0;i<k;i++)mark(svg,'ellipse',{cx:66+11*i,cy:103,rx:18,ry:49,fill:'none',stroke:teal,'stroke-width':1.7});
      arrow(svg,31,102,294,102,{stroke:copper,'stroke-dasharray':'4 3'});
      caption(svg,'2.0 mV per turn',300,69);
      caption(svg,'Total '+fmt(e)+' mV',300,106,copper);
      caption(svg,'Each loop ellipse represents 10 turns');
    }
  }),
  topic({
    id:'magnetic-lenz-law',book:elective,chapter:induction,name:'Lenz\'s Law & Direction of Induced Current',lab:'induction',
    formula:'Induced B field opposes the flux change that produces it',
    terms:['Lenz\'s law','induced current direction','original field','flux change'],
    condition:'Outward flux and counterclockwise loop orientation are defined positive by the right-hand rule; loop is closed and purely resistive.',
    observe:'When outward flux increases, the induced field points inward to oppose growth; when it weakens, the induced field points outward to sustain it.',
    axis:'Single-turn flux rate dΦ/dt (mWb/s)',min:-5,max:5,step:.2,start:2,out:'Signed induced EMF in 100-turn coil (V)',calc:f=>-.1*f,
    steps:['Define outward flux and counterclockwise current as positive for the loop.','Switch original flux from increasing to decreasing.','Explain which change the induced magnetic field opposes in each case.'],
    draw(svg,f,e){
      head(svg,'Front view of closed coil');
      circleArrows(svg,132,101,59,Math.sign(e),teal);
      fieldMarks(svg,[117,132,147],[83,101,118],Math.sign(e),violet);
      caption(svg,f>0?'Outward Φ increasing':f<0?'Outward Φ decreasing':'Original Φ constant',225,67);
      caption(svg,e>0?'Induced current: CCW':e<0?'Induced current: CW':'No induced current',225,103,copper);
      caption(svg,'ε = '+fmt(e,3)+' V',225,138);
    }
  }),
  topic({
    id:'magnetic-motional-emf',book:elective,chapter:induction,name:'Motional EMF in a Moving Conductor',
    formula:'ε = ∫(v × B)·dl; |ε| = BLv when mutually perpendicular',
    terms:['cutting field lines','motional EMF','conducting rod','terminal polarity'],
    condition:'A straight rod translates across uniform B with rod, velocity, and B mutually perpendicular; voltage is read by a stationary high-R meter.',
    observe:'Reversing rod velocity swaps the polarity between its ends; motional EMF drops to zero when stationary.',
    axis:'Rod velocity v (m/s, + rightward)',min:-8,max:8,step:.5,start:4,out:'Potential difference U_top − U_bottom (V)',calc:v=>.12*v,
    steps:['Orient the conducting rod perpendicular to its motion in an into-page magnetic field.','Vary rod velocity and check the polarity of the top and bottom ends.','Compare forward motion, reverse motion, and rest.'],
    draw(svg,v,e){
      head(svg,'B = 0.30 T · L = 0.40 m');
      box(svg,39,48,274,105,'#e4ebe2','none');
      fieldMarks(svg,[57,93,129,165,201,237,273,298],[64,92,121,143],-1);
      line(svg,159,52,159,149,{stroke:violet,'stroke-width':6});
      if(v)arrow(svg,159,100,159+14*v,100,{stroke:copper,'stroke-width':2.6});
      caption(svg,e>0?'Top +, Bot −':e<0?'Top −, Bot +':'No EMF (v = 0)',328,82);
      caption(svg,'U(t−b) '+fmt(e,3)+' V',321,122,copper);
      caption(svg,'Crosses (×) indicate B into the page');
    }
  }),
  topic({
    id:'magnetic-induced-electric-field',book:elective,chapter:induction,name:'Changing Magnetic Fields & Induced Electric Field',
    formula:'∮E·dl = −dΦ/dt; |E| = r|dB/dt|/2 in uniform axisymmetric dB/dt',
    terms:['induced electric field','closed E-field loops','electromagnetic induction','flux rate'],
    condition:'Second formula holds inside the circular region of uniform axisymmetric dB/dt (outward B increasing); no wire is needed for E to exist.',
    observe:'Inside the field region, tangential induced E grows linearly with radius r; if outward B weakens, the E loops reverse.',
    axis:'Measurement radius inside changing-B region (cm)',min:2,max:15,step:.5,start:8,out:'Tangential induced E magnitude (mV/m)',calc:r=>2*r,
    steps:['Start with a uniform outward magnetic field increasing at 0.40 T/s.','Move the circular measurement path to different radii inside the region.','Compare circumference, enclosed area, and tangential induced E.'],
    draw(svg,r,e){
      head(svg,'Axisymmetric B region · dB/dt = 0.40 T/s');
      ring(svg,125,103,75,muted,'#e2ebe2');
      fieldMarks(svg,[93,125,157],[67,103,139],1);
      circleArrows(svg,125,103,4.7*r,-1,copper);
      caption(svg,'Induced E lines: clockwise',230,72,copper);
      caption(svg,'r = '+fmt(r)+' cm',230,106);
      caption(svg,'|E| = '+fmt(e)+' mV/m',230,140);
    }
  }),
  topic({
    id:'magnetic-self-inductance',book:elective,chapter:induction,name:'Self-Inductance Opposing Current Changes',
    formula:'ε_L = −L dI/dt; magnetic energy Eₗ = LI²/2',
    terms:['self-inductance','inductance L','henry','switch-off transient'],
    condition:'Coil geometry and core permeability stay constant so L is approximately constant; dI/dt and ε share the same positive loop direction.',
    observe:'Self-induced EMF opposes the change in current, not the current itself; when current falls, ε_L acts to sustain it.',
    axis:'Rate of coil current change dI/dt (A/s)',min:-10,max:10,step:.5,start:4,out:'Signed self-induced EMF (V)',calc:d=>-.4*d,
    steps:['Set coil self-inductance to L = 0.40 H.','Vary how rapidly the current rises or falls.','Compare the induced EMF arrow with the direction of current change.'],
    draw(svg,d,e){
      head(svg,'Current and self-induced EMF in one coil');
      for(let k=0;k<8;k++)mark(svg,'ellipse',{cx:112+22*k,cy:95,rx:23,ry:36,fill:'none',stroke:teal,'stroke-width':1.7});
      line(svg,49,95,83,95);line(svg,288,95,322,95);
      arrow(svg,105,45,250,45,{stroke:violet});caption(svg,'+ direction of I',298,48,violet);
      if(e)arrow(svg,168,150,168+31*e,150,{stroke:copper,'stroke-width':2.7});
      caption(svg,'ε_L = '+fmt(e,2)+' V',297,153,copper);
      caption(svg,d<0?'I decreasing: ε_L acts along +I':'Self-induced EMF opposes any change in I');
    }
  }),
  topic({
    id:'magnetic-mutual-inductance',book:elective,chapter:induction,name:'Mutual Inductance Between Coupled Coils',lab:'transformer',
    formula:'ε₂ = −M dI₁/dt (referenced to dotted terminals)',
    terms:['mutual inductance','magnetic coupling','mutual inductance M','adjacent coils'],
    condition:'Linear magnetic medium with approximately constant mutual inductance M; diagram shows positively coupled adjacent coils.',
    observe:'Steady primary current produces no sustained secondary EMF; for a given dI₁/dt, stronger coupling yields larger secondary EMF.',
    axis:'Mutual inductance M (H)',min:.02,max:.2,step:.01,start:.1,out:'Signed secondary induced EMF (V)',calc:m=>-4*m,
    steps:['Fix the primary current ramp rate at dI₁/dt = +4.0 A/s.','Vary magnetic coupling strength M between the two coils.','Compare secondary EMF and note that no wire connects the primary to the secondary.'],
    draw(svg,m,e){
      head(svg,'Two coils coupled by changing flux');
      for(let k=0;k<6;k++){
        mark(svg,'ellipse',{cx:95+13*k,cy:92,rx:16,ry:39,fill:'none',stroke:teal,'stroke-width':1.7});
        mark(svg,'ellipse',{cx:316+13*k,cy:92,rx:16,ry:39,fill:'none',stroke:violet,'stroke-width':1.7});
      }
      arrow(svg,176,92,299,92,{stroke:copper,'stroke-width':1+17*m});
      arrow(svg,376,146,376-108*m/.2,146,{stroke:copper});
      caption(svg,'Coupling',208,76,copper);
      caption(svg,'dI₁/dt = +4.0 A/s',41,180);
      caption(svg,'ε₂ = '+fmt(e)+' V',315,180);
    }
  }),
  topic({
    id:'magnetic-eddy-braking',book:elective,chapter:induction,name:'Eddy Currents & Electromagnetic Damping',
    formula:'Lenz\'s law; low-speed drag F_drag ≈ −kv',
    terms:['eddy currents','electromagnetic damping','Joule heat','magnetic braking'],
    condition:'A conducting plate moves across a localized magnetic field with closed internal current paths; modeled linearly at low speeds.',
    observe:'Both entering and leaving the field produce a braking force opposing relative motion, converting mechanical energy into Joule heat.',
    axis:'Plate velocity relative to poles (m/s, + right)',min:-6,max:6,step:.5,start:3,out:'Electromagnetic damping force (N, + right)',calc:v=>-.4*v,
    steps:['Position the conducting plate spanning the field edge with closed internal paths.','Vary plate speed and direction relative to the magnetic poles.','Compare damping force against velocity and trace mechanical-to-thermal energy transfer.'],
    draw(svg,v,f){
      head(svg,'Metal plate at magnetic field edge');
      box(svg,129,45,159,111,'#dbe9dd','none');
      fieldMarks(svg,[162,191,220,249],[60,84,108,132],-1);
      box(svg,65,81,246,47,'#cfdbd0',muted);
      if(v){
        circleArrows(svg,147,104,16,Math.sign(v),copper);
        circleArrows(svg,269,104,16,-Math.sign(v),copper);
        arrow(svg,200,62,200+17*v,62,{stroke:teal});
        arrow(svg,200,149,200+35*f,149,{stroke:copper});
      }
      caption(svg,'Velocity v',335,67,teal);
      caption(svg,'Drag '+fmt(f)+' N',329,151,copper);
      caption(svg,'Swirl arrows show local eddy currents');
    }
  }),
  topic({
    id:'magnetic-induction-drive',book:elective,chapter:induction,name:'Electromagnetic Drive Following a Moving Field',
    formula:'Low-slip model: F ≈ k(v_B − v_cond)',
    terms:['electromagnetic drive','relative motion','induction motor','slip'],
    condition:'A moving magnetic field induces currents and force in a conductor; shown as a low-slip linear analog ignoring friction and load.',
    observe:'When the field outruns the conductor, driving force pulls it along; at zero relative velocity (zero slip), sustained driving force vanishes.',
    axis:'Conductor velocity v (m/s)',min:2,max:6,step:.1,start:3,out:'Rightward induced force (N)',calc:v=>1.2*(4-v),
    steps:['Set the moving magnetic field speed to v_B = 4.0 m/s.','Vary conductor speed and watch the velocity difference and induced force.','Compare lagging, synchronous, and faster-than-field motion.'],
    draw(svg,v,f){
      head(svg,'Linear analog of field-conductor drive');
      box(svg,122,95,184,37,'#d4e1d6',teal);
      arrow(svg,105,59,233,59,{stroke:violet,'stroke-width':2.5});
      arrow(svg,105,80,105+32*v,80,{stroke:teal,'stroke-width':2.5});
      point(svg,211,114,teal,5);
      if(Math.abs(f)>.01)arrow(svg,211,146,211+37*f,146,{stroke:copper,'stroke-width':2.5});
      caption(svg,'v_B = 4.0 m/s',302,62,violet);
      caption(svg,'v_cond = '+fmt(v)+' m/s',309,88,teal);
      caption(svg,'F_ind = '+fmt(f)+' N',300,149,copper);
      caption(svg,'Zero slip when conductor matches field speed');
    }
  }),
  topic({
    id:'magnetic-ac-generation',book:elective,chapter:alternating,name:'Sinusoidal AC EMF from a Rotating Coil',
    formula:'Φ = BS cos ωt; ε = NBSω sin ωt',
    terms:['neutral plane','sinusoidal AC','instantaneous value','peak value'],
    condition:'Rigid coil rotating uniformly in a uniform field about an axis perpendicular to B; zero phase has the loop normal parallel to B.',
    observe:'In the neutral plane flux magnitude peaks while EMF is zero; where flux crosses zero, flux changes fastest and EMF peaks.',
    axis:'Coil normal rotation angle (°)',min:0,max:360,step:5,start:45,out:'Signed instantaneous EMF (V)',calc:a=>12*sine(a),
    steps:['Fix peak EMF NBSω = 12 V and locate the neutral-plane zero phase.','Rotate the coil and watch its effective projected width change.','Compare the angles of peak magnetic flux against peak induced EMF.'],
    draw(svg,a,e){
      head(svg,'Coil rotating in a uniform magnetic field');
      fieldArrows(svg,[61,86,111,136],29,265);
      const width=81*Math.abs(Math.cos(rad(a)));
      box(svg,153-width/2,55,width,88,'#b5cabd',violet);
      line(svg,153,46,153,154,{stroke:violet,'stroke-dasharray':'4 3'});
      if(Math.abs(e)>.01)arrow(svg,337,112,337+7.2*e,112,{stroke:copper});
      caption(svg,'ε = '+fmt(e,2)+' V',301,76,copper);
      caption(svg,'Φ/Φₘ = '+fmt(cosine(a),2),302,149);
    }
  }),
  topic({
    id:'magnetic-ac-effective-value',book:elective,chapter:alternating,name:'RMS (Effective) Value of Sinusoidal AC',
    formula:'I_rms = √⟨I²⟩; sine wave: I_rms = Iₘ/√2, U_rms = Uₘ/√2',
    terms:['average heating','RMS value','peak value','sinusoidal AC'],
    condition:'Defined by matching Joule heating in the same resistor over one or an integer number of periods; dividing by √2 applies only to sine waves.',
    observe:'A sine current averages to zero over a full cycle, yet the mean of I² stays positive and determines heating.',
    axis:'Sinusoidal peak current Iₘ (A)',min:.5,max:5,step:.1,start:2.8,out:'RMS current I_rms (A)',calc:i=>i/Math.sqrt(2),
    steps:['Run AC through the same resistor for one full period T.','Vary peak current Iₘ and observe both positive and negative half-cycles.','Compare the equivalent-heating DC level (RMS) with the AC peak.'],
    draw(svg,i,rms){
      const frames=Array.from({length:65},(_,k)=>[k/64,i*Math.sin(k*Math.PI/32)]);
      const points=frames.map(([t,v])=>(48+372*t).toFixed(1)+','+(107-12*v).toFixed(1)).join(' ');
      head(svg,'One AC cycle in the same resistor');
      line(svg,48,107,420,107,{stroke:muted});
      line(svg,48,107-12*rms,420,107-12*rms,{stroke:copper,'stroke-dasharray':'4 3'});
      mark(svg,'polyline',{points,fill:'none',stroke:teal,'stroke-width':2.6});
      caption(svg,'+I_rms = '+fmt(rms,3)+' A',267,42,copper);
      caption(svg,'Time 0 → T');
    }
  }),
  topic({
    id:'magnetic-ac-reactance',book:elective,chapter:alternating,name:'Inductive & Capacitive Reactance in AC',
    formula:'Xₗ = 2πfL, X꜀ = 1/(2πfC)',
    terms:['inductive reactance','capacitive reactance','low-pass inductor','high-pass capacitor','phase'],
    condition:'Ideal inductor and ideal capacitor each connected separately to a sine source of equal frequency and RMS voltage; steady-state RMS currents shown.',
    observe:'Raising frequency reduces inductor current and increases capacitor current; steady DC cannot pass through an ideal capacitor.',
    axis:'AC frequency f (Hz)',min:25,max:200,step:5,start:50,out:'Ideal capacitor branch RMS current (mA)',calc:f=>1e3*6*2*Math.PI*f*47e-6,
    steps:['Connect a 0.20 H inductor and a 47 μF capacitor separately to 6 V RMS AC sources.','Sweep the common AC frequency of both sources.','Compare the opposite frequency trends of inductive and capacitive branch currents.'],
    draw(svg,f,ic){
      head(svg,'Each element on the same RMS AC source');
      const il=1e3*6/(2*Math.PI*f*.2);
      bars(svg,[['Inductor branch',il,teal],['Capacitor branch',ic,copper]],{unit:'mA',scale:355});
      caption(svg,'f = '+fmt(f)+' Hz · branch currents are out of phase');
    }
  }),
  topic({
    id:'magnetic-transformer',book:elective,chapter:alternating,name:'Ideal Transformer Voltage & Current Ratios',lab:'transformer',
    formula:'U₁/U₂ = N₁/N₂; single load: I₁/I₂ = N₂/N₁',
    terms:['ideal transformer','turns ratio','mutual induction','energy conservation'],
    condition:'Both windings share the same alternating flux with zero flux leakage, winding resistance, or core loss; secondary drives one fixed load.',
    observe:'Changing secondary turns changes secondary voltage and, for a fixed load, load current; ideal input and output powers remain equal.',
    axis:'Secondary turns N₂',min:100,max:900,step:10,start:250,out:'Secondary RMS voltage U₂ (V)',calc:n=>12*n/500,
    steps:['Fix primary turns at N₁ = 500 and primary RMS voltage at U₁ = 12.0 V.','Vary secondary turns N₂ and read the secondary voltmeter.','Compare voltages, turns ratios, and current through the 120 Ω secondary load.'],
    draw(svg,n,u){
      head(svg,'Two isolated windings on a shared core');
      box(svg,118,49,206,91,'#d6e2d9',teal);box(svg,145,68,152,52,'#f3f5ec',muted);
      for(let k=0;k<6;k++)ring(svg,119,59+12*k,8,teal);
      for(let k=0;k<Math.round(n/100);k++)ring(svg,326,53+9*k,8,copper);
      caption(svg,'N₁ 500',40,106,teal);
      caption(svg,'N₂ '+n,351,105,copper);
      caption(svg,'U₂ '+fmt(u)+' V',28,178);
      caption(svg,'I₂ '+fmt(1000*u/120)+' mA',279,178,copper);
    }
  }),
  topic({
    id:'magnetic-transmission-loss',book:elective,chapter:alternating,name:'High-Voltage Transmission Reduces Line Loss',
    formula:'P_loss = I²R; at unity power factor, I = P_send/U_send',
    terms:['long-distance transmission','line resistance','Joule heat','transformer'],
    condition:'Fixed sending-end real power and line resistance, using RMS voltage and current at unity power factor.',
    observe:'Raising transmission voltage lowers line current proportionally and cuts line Joule loss inversely as the square of voltage.',
    axis:'Sending-end voltage U (kV)',min:2,max:10,step:.2,start:4,out:'Line resistive heat loss (kW)',calc:u=>8/(u*u),
    steps:['Fix sending-end power at 40 kW and transmission line resistance at 5 Ω.','Raise the sending voltage and follow the power-loss curve.','Compare line current and heat loss before and after doubling voltage.'],
    draw(svg,u,p){
      curve(svg,u,p,{xs:[2,10],ys:[0,2],lines:[{fn:u=>8/(u*u)}],xLabel:'Sending voltage (kV)',yLabel:'Line heat loss (kW)'});
      caption(svg,'I = '+fmt(40/u)+' A',22,186,copper);
    }
  }),
  topic({
    id:'magnetic-lc-oscillation',book:elective,chapter:radiation,name:'Electric & Magnetic Energy in LC Oscillation',
    formula:'T = 2π√(LC); E꜀ = Q²/(2C), Eₗ = LI²/2',
    terms:['LC oscillation','electric field energy','magnetic field energy','period','phase'],
    condition:'Ideal zero-resistance LC circuit; zero phase starts with the capacitor fully charged and coil current at zero.',
    observe:'Current vanishes at peak capacitor charge and peaks when capacitor charge crosses zero; total energy stays constant.',
    axis:'Oscillation phase (°)',min:0,max:360,step:5,start:60,out:'Capacitor electric energy share (%)',calc:a=>100*cosine(a)**2,
    steps:['Charge the capacitor to peak charge and connect it across the ideal inductor.','Sweep across one full oscillation cycle and compare both energy bars.','Verify that zero-charge phases coincide with peak inductor magnetic energy.'],
    draw(svg,a,e){
      head(svg,'Energy alternates in an ideal LC circuit');
      bars(svg,[['Electric energy',e,teal],['Magnetic energy',100-e,copper]],{unit:'%',scale:100});
      caption(svg,'L = 20 mH, C = 10 μF, T ≈ 2.81 ms');
    }
  }),
  topic({
    id:'magnetic-electromagnetic-wave',book:elective,chapter:radiation,name:'Changing Fields & Electromagnetic Waves',
    formula:'Vacuum c = λf; in plane waves, E, B, and propagation are mutually ⟂',
    terms:['Maxwell','Hertz','electromagnetic wave','transverse wave','speed of light'],
    condition:'Monochromatic plane wave in vacuum; the two sine curves are drawn in phase along orthogonal planes with normalized field scales.',
    observe:'Maxwell predicted EM waves and Hertz verified them experimentally; raising frequency in vacuum leaves c fixed and shortens λ.',
    axis:'Vacuum EM wave frequency (MHz)',min:50,max:150,step:5,start:100,out:'Wavelength λ (m)',calc:f=>300/f,
    steps:['Mark a 6 m span along the +x direction of wave propagation.','Vary frequency and compare the spatial period of both fields.','Verify in-phase crests/troughs and match wavelength to c/f.'],
    draw(svg,f,l){
      head(svg,'Plane EM wave propagating along +x');
      const coords=(skew,amp)=>Array.from({length:121},(_,i)=>{
        const x=6*i/120,dy=Math.sin(2*Math.PI*x/l);
        return (45+59*x+skew*dy).toFixed(1)+','+(108-amp*dy).toFixed(1);
      }).join(' ');
      arrow(svg,34,108,425,108,{stroke:muted});
      mark(svg,'polyline',{points:coords(0,47),fill:'none',stroke:teal,'stroke-width':2.4});
      mark(svg,'polyline',{points:coords(15,-19),fill:'none',stroke:copper,'stroke-width':2.4});
      caption(svg,'E in vertical plane',33,174,teal);
      caption(svg,'B perpendicular (projected)',240,174,copper);
    }
  }),
  topic({
    id:'magnetic-electromagnetic-spectrum',book:elective,chapter:radiation,name:'Electromagnetic Spectrum: Radio to Gamma Rays',lab:'',
    formula:'λ = c/f; all bands travel at c in vacuum',
    terms:['radio waves','microwaves','infrared','visible light','ultraviolet','X-rays','gamma rays'],
    condition:'Band boundaries are conventional approximations; microwaves are a subset of radio waves, and X-rays vs. gamma rays can also be distinguished by origin.',
    observe:'Higher frequency corresponds to shorter wavelength; visible light spans only a tiny slice of the full EM spectrum.',
    axis:'Log frequency exponent log₁₀(f/Hz)',min:5,max:20,step:.05,start:14.7,out:'Vacuum wavelength λ (m)',calc:k=>299792458/10**k,
    steps:['Start at the radio-wave end of the logarithmic frequency scale.','Slide the cursor across the narrow visible-light band.','Compare how unit steps in the exponent scale frequency and wavelength by factors of 10.'],
    draw(svg,k,l){
      head(svg,'EM spectrum · logarithmic frequency scale');
      const x=v=>43+(v-5)*26.2;
      const bands=[[5,8.5,'#b6cbc1'],[8.5,11.5,'#d1dbb5'],[11.5,14.60,'#e5d9b0'],[14.6,14.9,'#a983ad'],[14.9,16.5,'#c7b5d7'],[16.5,19,'#cadae1'],[19,20,'#dec3b0']];
      for(const [a,b,color] of bands)box(svg,x(a),90,x(b)-x(a),23,color,'none');
      caption(svg,'Radio / Micro',52,82,teal);
      caption(svg,'IR',232,82,copper);caption(svg,'UV',312,82);
      caption(svg,'X/γ',373,82,violet);
      arrow(svg,x(14.75),62,x(14.75),89,{stroke:violet});caption(svg,'Visible',x(14.75)-22,54,violet);
      line(svg,x(k),114,x(k),139,{stroke:copper,'stroke-width':3});point(svg,x(k),116,copper);
      for(const power of [5,10,15,20])label(svg,x(power),154,power,{'text-anchor':'middle','font-size':12});
      caption(svg,'f = 10^'+fmt(k,2)+' Hz · λ = '+l.toExponential(2)+' m');
    }
  }),
  topic({
    id:'magnetic-wireless-communication',book:elective,chapter:radiation,name:'Radio Communication & Amplitude Modulation',
    formula:'AM signal: u = U₀[1 + m cos(2πfₘt)] cos(2πf꜀t)',
    terms:['carrier wave','modulation','antenna','tuning','demodulation'],
    condition:'Illustrates standard amplitude modulation with carrier frequency far above signal frequency; for 0 ≤ m ≤ 1, the envelope traces the message.',
    observe:'Information rides in the slow amplitude envelope; a receiver tunes to the carrier frequency first, then demodulates the envelope.',
    axis:'AM modulation depth m (%)',min:0,max:100,step:5,start:60,out:'Envelope peak / unmodulated carrier amplitude',calc:p=>1+p/100,
    steps:['Observe the constant-amplitude high-frequency carrier at m = 0%.','Impose low-frequency information as amplitude modulation.','Contrast the slow message envelope recovered by the receiver with the fast carrier cycle.'],
    draw(svg,p,peak){
      head(svg,'High-frequency carrier & signal envelope');
      const samples=Array.from({length:240},(_,i)=>i/239);
      const envelope=t=>24*(1+p/100*Math.cos(2*Math.PI*t));
      const coords=f=>samples.map(t=>(41+385*t).toFixed(1)+','+(105-f(t)).toFixed(1)).join(' ');
      line(svg,39,105,431,105,{stroke:muted});
      for(const sign of [-1,1])mark(svg,'polyline',{points:coords(t=>sign*envelope(t)),fill:'none',stroke:copper,'stroke-width':1.5,'stroke-dasharray':'4 3'});
      mark(svg,'polyline',{points:coords(t=>envelope(t)*Math.cos(2*Math.PI*12*t)),fill:'none',stroke:teal,'stroke-width':1.5});
      caption(svg,'Dashed copper: envelope; teal: AM wave');
    }
  }),
  topic({
    id:'magnetic-light-sensor',book:elective,chapter:sensing,name:'Photoresistor, Voltage Divider & Auto Control',lab:'sensor',
    formula:'Uₛ = E·R_LDR/(R₀ + R_LDR); relay triggers when Uₛ > U_th',
    terms:['sensor','photoresistor (LDR)','comparator','voltage divider','relay'],
    condition:'The photoresistor forms the lower divider arm; its resistance–illuminance curve is a teaching model specific to this apparatus, not a universal law.',
    observe:'In dimmer light, LDR resistance and sample voltage rise; this circuit turns the lamp on below the illuminance threshold.',
    axis:'Illuminance (lx)',min:0,max:700,step:10,start:220,out:'Sample voltage across LDR (V)',calc:light=>5/(1+.33*(1+light/100)),
    steps:['Place the photoresistor in the lower arm with fixed upper R₀ = 3.3 kΩ and 5.0 V supply.','Vary illuminance and read the divider sample voltage.','Compare sample voltage against the 300 lx reference (~2.16 V) to verify lamp switching.'],
    draw(svg,l,u){
      head(svg,'LDR lower divider & threshold comparator');
      line(svg,77,45,106,45);line(svg,77,155,106,155);
      line(svg,106,45,106,51);resistor(svg,106,51,86,teal);
      line(svg,106,86,106,111);point(svg,106,98,teal,3.5);
      resistor(svg,106,111,145,violet);line(svg,106,145,106,155);
      line(svg,106,98,189,98);line(svg,152,115,189,115,{stroke:muted});
      box(svg,189,75,109,52,'#dbe8db',teal);
      caption(svg,'Comparator',204,102,teal);
      caption(svg,'5 V',42,49);caption(svg,'0 V',42,160);
      line(svg,298,102,344,102);
      const on=l<300;
      ring(svg,375,101,23,on?copper:muted,on?'#f4d4a1':'#e6eee3');
      for(let k=0;k<Math.round(l/100);k++)arrow(svg,39+k*6,105,53+k*6,126,{stroke:violet});
      caption(svg,'Sample '+fmt(u,2)+' V',23,183);
      caption(svg,'Ref ≈ 2.16 V · '+(on?'Lamp ON':'Lamp OFF'),242,183,copper);
    }
  })
];

return {magneticKnowledge};
})();
