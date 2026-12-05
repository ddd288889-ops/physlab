modules["probe-optics.js"]=(()=>{
const {interferenceIntensity, diffractionIntensity, sinc}=modules["slit-physics.js"];
const {arrow, label, line, mark}=modules["insight-draw.js"];

const pi=Math.PI, tau=2*pi, rad=pi/180;
const ink='#2d443e', green='#216857', copper='#aa5434', blue='#426a85', grey='#5d7069', guide='#b8c5bb';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const fmt=(v,n=2)=>Number(v.toFixed(n)).toString();
const text=(g,x,y,t,anchor='start',color=ink,size=13)=>label(g,x,y,t,{'text-anchor':anchor,fill:color,'font-size':size});
const stroke=(g,x,y,X,Y,color=grey,dash='')=>line(g,x,y,X,Y,{stroke:color,'stroke-width':1.4,...(dash?{'stroke-dasharray':dash}:{})});
const dot=(g,x,y,color=green,r=4)=>mark(g,'circle',{cx:x,cy:y,r,fill:color,stroke:'#fff','stroke-width':1});
const box=(g,x,y,width,height,fill)=>mark(g,'rect',{x,y,width,height,fill});
function trace(g,fn,x0,x1,px,py,color=green,dash='',count=180){
  const pts=[];
  for(let j=0;j<=count;j++){const x=x0+(x1-x0)*j/count;pts.push(px(x).toFixed(2)+','+py(fn(x)).toFixed(2));}
  mark(g,'polyline',{points:pts.join(' '),fill:'none',stroke:color,'stroke-width':2,'stroke-linejoin':'round',...(dash?{'stroke-dasharray':dash}:{})});
}
function panel(g,title){
  stroke(g,343,18,343,194,guide);text(g,360,32,title,'start',grey,13);
}
const control=(label,unit,min,max,step,start)=>({label,unit,min,max,step,start});
const result=(value,unit,label,explain)=>({value,unit,label,explain});

const slab={
  id:'slab-shift',title:'Lateral Shift Through a Glass Slab',question:'With parallel faces, how do the emergent ray\'s direction and position change as the slab thickens?',
  control:control('Slab thickness','mm',0,30,.5,16),
  condition:'Air–glass–air using the bench incident angle and refractive index. Central ray crosses a parallel slab, neglecting multiple reflections and dispersion; d = 0 is the no-slab limit.',
  observe(p,s,d){
    const i=p.angle*rad,r=s.refracted*rad;
    return result(d*Math.sin(i-r)/Math.cos(r),'mm','Perpendicular ray offset','Lateral shift = d sin(i − r)/cos r. The emergent angle equals the incident angle, and shift scales linearly with thickness.');
  },
  draw(g,p,s,d){
    const i=p.angle*rad,r=s.refracted*rad,X=92,Y=79,h=2*d,end=[X+h*Math.tan(r),Y+h];
    const ux=Math.sin(i),uy=Math.cos(i),shift=slab.observe(p,s,d).value*2;
    box(g,16,Y,310,h,'#dceae0');stroke(g,16,Y,326,Y,grey);
    if(h>0)stroke(g,16,Y+h,326,Y+h,grey);
    stroke(g,X,30,X,178,guide,'4 4');
    const foot=[end[0]+shift*uy,end[1]-shift*ux];
    // Draw the undeviated ray in the true direction at every incidence angle.
    const reach=Math.min(195,104/uy);
    stroke(g,X,Y,X+reach*ux,Y+reach*uy,copper,'5 4');
    arrow(g,X-49*ux,Y-49*uy,X,Y,{stroke:copper});
    stroke(g,X,Y,...end,green);
    const tail=Math.min(74,(180-end[1])/uy);
    arrow(g,...end,end[0]+tail*ux,end[1]+tail*uy,{stroke:green});
    if(shift>.05){stroke(g,...end,...foot,blue);dot(g,...foot,blue,3);}
    dot(g,...end,green,3);panel(g,'Normal thickness');
    text(g,360,62,fmt(d)+' mm','start',ink,20);
    text(g,360,95,'Incident '+fmt(p.angle,1)+'°');text(g,360,120,'Refracted '+fmt(s.refracted,1)+'°');
    text(g,360,153,'Emergent '+fmt(p.angle,1)+'°','start',green);
    text(g,16,207,'Dashed orange: undeviated path; blue: shift normal to emergent ray.','start',ink,12);
  }
};

const visibility={
  id:'phase-coherence',title:'Phase Jitter & Fringe Visibility',question:'Both slits emit steadily, so why can interference fringes fade in a long exposure?',
  control:control('Relative phase swing','°',0,90,1,40),
  condition:'Equal-intensity, same-frequency, co-polarized narrow double slits. Relative phase stays at +α for half the exposure and −α for the other half while the detector time-averages intensity. Two-state model of phase coherence.',
  observe(p,s,a){return result(100*Math.cos(a*rad),'%','Fringe visibility','V = (Iₘₐₓ − Iₘᵢₙ)/(Iₘₐₓ + Iₘᵢₙ) = cos α. Mean irradiance stays constant; at α = 90° the two patterns cancel.');},
  draw(g,p,s,a){
    const V=Math.cos(a*rad),px=q=>22+(q+1.5)*101,py=v=>162-92*v;
    text(g,16,23,'Time-averaged I / coherent peak');
    for(const val of [0,.5,1])stroke(g,22,py(val),325,py(val),guide,'3 4');
    trace(g,q=>(1+V*Math.cos(tau*q))/2,-1.5,1.5,px,py);
    for(const q of [-1,0,1])text(g,px(q),183,fmt(q*s.spacing)+' mm','middle',grey,12);
    panel(g,'Phase in one exposure');
    const dy=32*a/90;
    stroke(g,359,100,535,100,guide,'3 3');
    stroke(g,362,100-dy,442,100-dy,blue);
    stroke(g,442,100-dy,442,100+dy,blue);
    stroke(g,442,100+dy,521,100+dy,blue);
    text(g,360,62,'1st half: +'+fmt(a)+'°');text(g,360,156,'2nd half: −'+fmt(a)+'°');
    text(g,17,208,'Horizontal axis is screen position; green curve is the average of both halves.','start',ink,12);
  }
};
const phasePlate={
  id:'double-slit-phase-plate',title:'Tracking One Interference Order',question:'After adding fixed optical path to one slit, where does the zeroth-order bright fringe shift?',
  control:control('Added optical path in one arm','nm',-700,700,10,180),
  condition:'Equal-intensity narrow double slits in the paraxial far-field approximation. Geometric path difference is dy/L, with signed added path δ; wavelength, slit gap, and screen distance stay synced with the bench.',
  observe(p,s,delta){return result(-delta*s.spacing/p.wavelength,'mm','Zeroth-order fringe position','Zero order obeys dy/L + δ = 0. Positive added path shifts zero order toward negative y, while fringe spacing stays λL/d.');},
  draw(g,p,s,delta){
    const q0=-delta/p.wavelength,px=q=>176+q*54,py=v=>161-78*v;
    text(g,16,25,'Screen intensity · dashed = original');
    stroke(g,30,161,321,161,guide);stroke(g,px(0),57,px(0),167,guide,'3 3');
    trace(g,q=>interferenceIntensity(pi*q),-2.65,2.65,px,py,grey,'4 4');
    trace(g,q=>interferenceIntensity(pi*(q-q0)),-2.65,2.65,px,py,green);
    dot(g,px(q0),py(1),copper,4.5);
    if(Math.abs(q0)>.025)arrow(g,px(0),63,px(q0),63,{stroke:copper});
    for(const q of [-2,0,2])text(g,px(q),182,fmt(s.spacing*q)+' mm','middle',grey,12);
    panel(g,'Shift of zero order');
    text(g,360,68,fmt(q0*s.spacing,3)+' mm','start',green,20);
    text(g,360,103,'Spacing '+fmt(s.spacing,3)+' mm');
    text(g,360,137,'Phase shift '+fmt(360*delta/p.wavelength,1)+'°');
    text(g,17,207,'Orange dot tracks zero total path difference even when crossing adjacent fringes.','start',ink,12);
  }
};

const fringeDetector={
  id:'double-slit-detector-width',title:'Finite-Width Detector',question:'Centered on a theoretical dark fringe, why does the reading rise as the detector widens?',
  control:control('Detector aperture full width','mm',0,12,.05,1),
  condition:'Coherent, co-polarized, equal-intensity narrow double slits in the paraxial far field. Uniform rectangular window reports window-averaged intensity over ideal peak; w = 0 is the point limit. Integrates wave intensity spatially rather than binning geometric rays.',
  observe(p,s,w){
    const a=sinc(pi*w/s.spacing);
    return result(50*(1-a),'%','Window mean at 1st dark fringe','I(y)/Iₚₑₐₖ = cos²(πy/Δ). Averaging over width w multiplies the cosine term by sinc(πw/Δ), whose magnitude gives the scanning visibility.');
  },
  draw(g,p,s,w){
    const period=s.spacing,center=period/2,a=sinc(pi*w/period);
    const span=Math.max(1.5*period,w/2+period*.35),px=y=>175+146*(y-center)/span,py=v=>159-100*v;
    const dark=(1-a)/2,bright=(1+a)/2;
    text(g,16,23,'Window centered on 1st dark fringe');
    box(g,px(center-w/2),46,px(center+w/2)-px(center-w/2),113,'#dde9e2');
    stroke(g,26,159,324,159,guide);
    trace(g,y=>interferenceIntensity(pi*y/period),center-span,center+span,px,py,grey,'',Math.max(200,Math.ceil(36*span/period)));
    for(const edge of [center-w/2,center+w/2])stroke(g,px(edge),46,px(edge),161,blue,'4 3');
    stroke(g,px(center-w/2),py(dark),px(center+w/2),py(dark),copper);
    dot(g,px(center),py(dark),copper,4);
    text(g,175,184,'Center y = '+fmt(center,3)+' mm','middle',grey,12);
    panel(g,'Same window width');
    text(g,360,66,'Dark ctr '+fmt(100*dark,2)+'%','start',copper,15);
    text(g,360,96,'Bright ctr '+fmt(100*bright,2)+'%','start',green);
    text(g,360,129,'Scan vis. '+fmt(100*Math.abs(a),2)+'%');
    text(g,360,158,'Ideal point dark: 0%');
    text(g,17,208,'Curve: point intensity; orange: window mean. At w = Δ, scan contrast vanishes.','start',grey,12);
  }
};
function collectedPower(x,minimum){
  const end=pi*x/minimum;
  if(!end)return 0;
  const n=2*Math.ceil(Math.max(20,6*end)),h=end/n;
  let sum=1+diffractionIntensity(end);
  for(let j=1;j<n;j++)sum+=(j%2?4:2)*diffractionIntensity(j*h);
  return 2*h*sum/(3*pi);
}
const detector={
  id:'slit-aperture-power',title:'Power Collected by a Finite Aperture',question:'If you block side lobes and collect only the central maximum, do you capture all the light?',
  control:control('Detector half-width','mm',0,30,.25,4.5),
  condition:'Uniformly illuminated long single slit in the 1D paraxial Fraunhofer model. Detector is centered and collects fully along slit length. Denominator integrates over the whole screen; local peak differs from total power.',
  observe(p,s,x){return result(100*collectedPower(x,s.minimum),'%','Collected power fraction','Integrates intensity from −b to +b. Reaching the first dark minima captures about 90.28%; the rest sits in the side lobes.');},
  draw(g,p,s,x){
    const span=Math.max(2.4*s.minimum,1.14*x),px=v=>175+148*v/span,py=v=>165-102*v;
    const intensity=v=>diffractionIntensity(pi*v/s.minimum);
    text(g,16,24,'Single-slit intensity & aperture');
    box(g,px(-x),52,px(x)-px(-x),113,'#dceae0');
    stroke(g,23,165,327,165,grey);
    trace(g,intensity,-span,span,px,py,green,'',Math.max(240,Math.ceil(28*span/s.minimum)));
    for(const edge of [-x,x])stroke(g,px(edge),49,px(edge),169,blue);
    text(g,175,186,'Aperture ±'+fmt(x)+' mm','middle',blue,12);panel(g,'Cumulative power');
    const eta=collectedPower(x,s.minimum);
    text(g,360,66,fmt(100*eta,2)+'%','start',green,20);
    box(g,360,90,166,13,'#d9dfd6');box(g,360,90,166*eta,13,green);
    text(g,360,133,'1st dark ±'+fmt(s.minimum,3)+' mm');
    text(g,360,161,'Full width '+fmt(2*x)+' mm');
    text(g,17,208,'Collected power never decreases as the detector widens; growth is slowest near minima.','start',ink,12);
  }
};

const transit={
  id:'wave-transit',title:'Two-Probe Arrival Time Delay',question:'As you slide the second probe right, how does the arrival delay of the same crest change?',
  control:control('Probe separation','m',0,2,.05,.5),
  condition:'Uniform, reflection-free sinusoidal transverse wave traveling along +x. Probe A sits at x = 0 and B sits to the right; tracks the same crest from A to B even past one full period.',
  observe(p,s,x){return result(x/s.velocity,'s','Same-crest arrival delay','Transit delay Δt = Δx/(λf). From periodic waveforms alone, you must still count how many whole cycles elapsed.');},
  draw(g,p,s,x){
    const T=s.period,delay=x/s.velocity,span=1.15*T+delay,px=t=>34+t*283/span,ya=v=>79-18*v,yb=v=>144-18*v;
    text(g,16,25,'Displacement traces at probes A & B');text(g,13,82,'A','start',copper);text(g,13,146,'B','start',blue);
    stroke(g,33,79,318,79,guide);stroke(g,33,144,318,144,guide);
    trace(g,t=>Math.sin(tau*t/T),0,span,px,ya,copper);
    trace(g,t=>Math.sin(tau*(t-delay)/T),0,span,px,yb,blue);
    const tA=T/4,tB=tA+delay;
    dot(g,px(tA),ya(1),copper);dot(g,px(tB),yb(1),blue);
    stroke(g,px(tA),ya(1)+4,px(tA),174,guide,'3 3');stroke(g,px(tB),yb(1)+4,px(tB),174,guide,'3 3');
    stroke(g,px(tA),174,px(tB),174,grey);text(g,32,193,'0 s');text(g,318,193,fmt(span)+' s','end');
    panel(g,'Crest arrival times');text(g,360,73,'A  '+fmt(tA,3)+' s','start',copper);
    text(g,360,108,'B  '+fmt(tB,3)+' s','start',blue);
    text(g,360,147,'Speed '+fmt(s.velocity,3)+' m/s');
    text(g,17,214,'Dots mark the same crest arriving at A and B on a shared clock.','start',grey,12);
  }
};
const reflectedWave={
  id:'wave-end-reflection',title:'Fixed End, Free End & Standing Waves',question:'How must the reflected wave behave to turn the endpoint into a node or antinode?',
  control:control('Displacement reflection coeff. r','',-1,1,.05,-1),
  condition:'Incident wave arrives from the left toward the boundary at x = 0. Signed real reflection coefficient r (negative = phase inversion) with matching wavelength and frequency. Ideal boundary comparison model.',
  observe(p,s,r){return result((1+r)*p.amp,'cm','Boundary resultant amplitude','Fixed end (r = −1): boundary stays still; free end (r = +1): amplitude doubles. At r = 0, only the traveling wave remains.');},
  draw(g,p,s,r){
    const px=u=>24+(u+1.5)*199,py=v=>113-v*33,phase=tau*p.frequency*s.t;
    const sum=u=>Math.sin(phase-tau*u)+r*Math.sin(phase+tau*u);
    const env=u=>Math.sqrt(Math.max(0,1+r*r+2*r*Math.cos(2*tau*u)));
    text(g,16,25,'Superposed wave & amplitude envelope');
    stroke(g,24,113,322,113,guide);stroke(g,322,40,322,184,grey);
    for(const sign of [-1,1])trace(g,u=>sign*env(u),-1.5,0,px,py,grey,'4 3');
    trace(g,sum,-1.5,0,px,py,green);dot(g,px(0),py(sum(0)),copper);
    text(g,24,196,'−'+fmt(1.5*p.lambda)+' m');text(g,322,196,'End 0 m','end');
    panel(g,'Max end displacement');text(g,360,67,fmt(p.amp*(1+r))+' cm','start',green,20);
    text(g,360,101,'Incident '+fmt(p.amp)+' cm');
    text(g,360,131,'Reflected '+fmt(p.amp*Math.abs(r))+' cm');
    text(g,360,163,r<0?'Inverted reflection':r>0?'In-phase reflection':'No reflection','start',copper);
    text(g,17,216,'Green: current bench time; dashed curves mark local max/min envelopes.','start',grey,12);
  }
};

const vacuumNm=550;
function decayRate(p){
  const q=p.index*Math.sin(p.angle*rad);
  return tau/vacuumNm*Math.sqrt(Math.max(0,q*q-1));
}
const evanescent={
  id:'evanescent-decay',title:'Evanescent Field Beyond TIR Interface',question:'When no transmitted beam propagates into air, can an electric field still exist outside the interface?',
  control:control('Normal distance from interface','nm',0,600,5,100),
  condition:'Monochromatic s-polarized plane wave (λ₀ = 550 nm in vacuum) from glass into semi-infinite lossless air. Compares |E(z)|²/|E(0)|², which does not equal normal power flux across the boundary.',
  observe(p,s,z){
    const k=decayRate(p);
    return result(100*Math.exp(-2*k*z),'%','Relative local |E|²',k>0?'Under TIR, |E(z)|²/|E(0)|² = e⁻²κᶻ with κ = (2π/λ₀)√(n²sin²i − 1).':'A propagating wave in uniform lossless air keeps constant amplitude; at the critical angle, normal wavenumber is zero with no exponential decay.');
  },
  draw(g,p,s,z){
    const k=decayRate(p),field=d=>Math.exp(-2*k*d),px=d=>40+d*275/600,py=v=>168-107*v;
    text(g,16,23,'Air-side |E(z)|² / interface value');stroke(g,40,51,40,169,grey);stroke(g,40,168,320,168,grey);
    text(g,31,66,'1','end');text(g,31,172,'0','end');
    trace(g,field,0,600,px,py,green);stroke(g,px(z),py(field(z)),px(z),168,blue,'3 3');dot(g,px(z),py(field(z)),copper);
    text(g,39,189,'Interface');text(g,317,189,'600 nm','end');panel(g,'Probe depth');
    text(g,360,65,'z = '+fmt(z)+' nm','start',blue,18);text(g,360,100,k>0?'Evanescent field':'No exponential decay','start',green);
    text(g,360,133,'Critical '+fmt(s.critical,2)+'°');
    text(g,17,211,'Orange dot marks local field at depth z, normalized to the air-side interface.','start',ink,12);
  }
};
function transmitted(n1,n2,i){
  const sinR=n1*Math.sin(i)/n2;
  if(sinR>=1)return 0;
  const ci=Math.cos(i),cr=Math.sqrt(Math.max(0,1-sinR*sinR));
  // Transmitted power includes the normal-energy-flux factor n₂ cos r/(n₁ cos i).
  const Ts=4*n1*n2*ci*cr/(n1*ci+n2*cr)**2;
  const Tp=4*n1*n2*ci*cr/(n2*ci+n1*cr)**2;
  return (Ts+Tp)/2;
}
const contact={
  id:'interface-contact',title:'Transmitted Power When Replacing Air',question:'Pressing a transparent medium onto the glass without moving the source—does TIR still hold?',
  control:control('Contact medium index n₂','',1,1.8,.01,1.33),
  condition:'Glass directly contacts another semi-infinite lossless medium with no air gap; unpolarized plane wave incident from glass. Compares normal transmitted power to incident power per unit interface area.',
  observe(p,s,n2){const eta=transmitted(p.index,n2,p.angle*rad);return result(100*eta,'%','Transmitted power fraction','At fixed incidence angle, an evanescent field requires n₂ < n₁ sin i; at equality the wave skims the interface with zero normal power. Matching indices eliminates reflection.');},
  draw(g,p,s,n2){
    const i=p.angle*rad,q=p.index*Math.sin(i),trans=transmitted(p.index,n2,i),cx=151,cy=111,L=72;
    box(g,18,cy,308,72,'#d7e7e2');box(g,18,36,308,cy-36,'#eee8db');
    stroke(g,18,cy,326,cy,ink);stroke(g,cx,37,cx,183,guide,'4 3');
    arrow(g,cx-L*Math.sin(i),cy+L*Math.cos(i),cx,cy,{stroke:copper,'stroke-width':2.8});
    if(trans<1-1e-8)arrow(g,cx,cy,cx+L*Math.sin(i),cy+L*Math.cos(i),{stroke:blue,'stroke-width':1+3*(1-trans)});
    if(n2>=q){const r=Math.asin(clamp(q/n2,-1,1));arrow(g,cx,cy,cx+L*Math.sin(r),cy-L*Math.cos(r),{stroke:green,'stroke-width':1+3*trans});}
    text(g,26,58,'Medium n₂');text(g,26,178,'Glass n₁');panel(g,'Normal power split');
    text(g,360,68,'Trans. '+fmt(100*trans,1)+'%','start',green,18);
    text(g,360,98,'Refl. '+fmt(100*(1-trans),1)+'%','start',blue);
    box(g,360,119,168,12,blue);box(g,360,119,168*trans,12,green);
    text(g,360,160,'Cutoff n₁ sin i = '+fmt(q,3));
    text(g,17,209,'Orange: incident · Blue: reflected · Green: refracted. Bench settings unchanged.','start',ink,12);
  }
};
const opticalProbes={
  refraction:[slab],doubleSlit:[visibility,phasePlate,fringeDetector],diffraction:[detector],
  travelingWave:[transit,reflectedWave],totalReflection:[evanescent,contact]
};

return {opticalProbes};
})();
