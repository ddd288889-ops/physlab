modules["knowledge-waves.js"]=(()=>{
const {cosineTurns, sineTurns}=modules["knowledge-math.js"];
const {mark, line, arrow, label}=modules["insight-draw.js"];

const book='Elective Physics I';
const momentum='Conservation of Momentum', vibration='Mechanical Oscillations', waves='Mechanical Waves', optics='Optics';
const ink='#29463e', jade='#247156', blue='#3c7092', copper='#ab583c', grey='#677b70', faint='#aebfb3', paper='#f8faf2';
const pi=Math.PI, radians=pi/180;
const clamp=(v,low,high)=>Math.min(high,Math.max(low,v));
const fmt=v=>Math.abs(v)<1e-9?'0':Number(v.toPrecision(4)).toString();
function tx(g,x,y,s,c=ink,size=13,anchor='middle'){label(g,x,y,s,{fill:c,'font-size':size,'text-anchor':anchor});}
function wire(g,x,y,X,Y,c=ink,width=1.8,dash=''){line(g,x,y,X,Y,{stroke:c,'stroke-width':width,'stroke-dasharray':dash});}
function vec(g,x,y,X,Y,c=jade){arrow(g,x,y,X,Y,{stroke:c,'stroke-width':2.4});}
function circle(g,x,y,r,fill=paper,c=ink){mark(g,'circle',{cx:x,cy:y,r,fill,stroke:c,'stroke-width':1.6});}
function box(g,x,y,w,h,fill=paper,c=ink,r=2){mark(g,'rect',{x,y,width:w,height:h,rx:r,fill,stroke:c,'stroke-width':1.6});}
function path(g,pts,c=ink,width=2,fill='none',dash=''){mark(g,'polyline',{points:pts.map(p=>p.join(',')).join(' '),fill,stroke:c,'stroke-width':width,'stroke-linejoin':'round','stroke-dasharray':dash});}
function curve(g,fn,c=blue,n=70){path(g,Array.from({length:n+1},(_,i)=>fn(i/n)),c,2);}
function spring(g,x,y,X,Y){const dx=X-x,dy=Y-y,l=Math.hypot(dx,dy)||1,pts=[[x,y]];for(let i=1;i<20;i++){const off=i%2?4:-4;pts.push([x+dx*i/20-dy/l*off,y+dy*i/20+dx/l*off]);}pts.push([X,Y]);path(g,pts,grey,1.7);}
function cart(g,x,y,caption,c=jade,w=43){box(g,x-w/2,y-18,w,18,'#e1e8df',c,3);circle(g,x-w*.28,y+4,4,c,c);circle(g,x+w*.28,y+4,4,c,c);tx(g,x,y-5,caption,c,12);}
function pair(g,v1,v2,p,label='Post-Collision Velocities'){
  wire(g,24,119,281,119,ink,2.5);cart(g,94,111,'A',jade);cart(g,210,111,'B',blue);
  if(v1)vec(g,94,78,94+v1*24,78,jade);if(v2)vec(g,210,78,210+v2*24,78,blue);
  tx(g,150,45,label,ink,14);if(p>0)tx(g,150,157,'A: '+fmt(v1)+' m/s   B: '+fmt(v2)+' m/s',grey,13);
}
function rails(g,x){wire(g,30,113,277,113,ink,2.5);wire(g,37,59,37,113,ink,3);spring(g,38,90,x-15,90);box(g,x-15,78,30,24,'#d6e4db',jade,3);wire(g,146,56,146,129,faint,1,'3 3');tx(g,146,146,'Equilibrium',grey,12);}
function dim(g,x,y,X,Y,str,dx=0,dy=-7){wire(g,x,y,X,Y,grey,1);const h=Math.hypot(X-x,Y-y)||1,a=3*(Y-y)/h,b=3*(x-X)/h;for(const [u,v]of [[x,y],[X,Y]])wire(g,u-a,v-b,u+a,v+b,grey,1.1);tx(g,(x+X)/2+dx,(y+Y)/2+dy,str,grey,12);}
function record(chapter,id,name,formula,terms,condition,observe,lab,control,measure,calc,steps,draw){
  const [axis,min,max,step,start]=control,[out,unit]=measure;
  const spec={title:name,axis,min,max,step,start,out:out+(unit?' ('+unit+')':''),calc,principle:condition,observe};
  const operation={steps,draw(svg,x,y,spec,phase,reference){
    svg.replaceChildren();draw(svg,x,y,phase);
    wire(svg,303,24,303,178,'#c2d0c4',1);tx(svg,318,53,out,grey,14,'start');tx(svg,318,88,fmt(y)+(unit?' '+unit:''),jade,21,'start');
    if(phase===2&&reference&&Number.isFinite(reference.y)){tx(svg,318,122,'Ref: '+fmt(reference.y),grey,13,'start');tx(svg,318,149,'Diff: '+fmt(y-reference.y),copper,13,'start');}
  }};
  return {id,book,chapter,name,formula,terms,condition,observe,lab,spec,operation};
}
const models=[];
function put(...args){models.push(record(...args));}

put(momentum,'momentum-vector','Magnitude & Direction of Momentum','p⃗ = mv⃗','m is mass (kg), v is velocity (m/s), and momentum is measured in kg·m/s.','In classical mechanics, momentum equals mass times instantaneous velocity in a single frame. Example cart: 0.80 kg, positive to the right.','Reverse the sign of velocity and the momentum arrow reverses too. At zero velocity, momentum is zero.','momentum',
 ['Signed cart velocity (m/s)',-2,2,.1,1.2],['Signed momentum','kg·m/s'],v=>.8*v,
 ['Take right as positive and place the cart on a level track.','Adjust velocity and watch the cart\'s momentum vector.','Compare momentum magnitude and direction for a pair of opposite velocities.'],(g,x,y,p)=>{wire(g,24,123,279,123,ink,3);cart(g,147,115,'0.8 kg',jade,65);if(y)vec(g,147,73,147+65*y,73,copper);tx(g,149,45,'Momentum p⃗',copper);if(p>0)tx(g,150,160,'v = '+fmt(x)+' m/s',grey);});
put(momentum,'force-impulse','Impulse of a Variable Force','J = ∫F dt','J is impulse (N·s), F is the force component along a chosen axis (N), and t is time (s).','Integrate a force over its contact duration. Here the contact force rises linearly to 12 N and falls linearly to zero.','With peak force fixed, doubling contact duration doubles the triangle area and the impulse.','momentum',
 ['Contact duration (s)',.1,.8,.02,.4],['Contact impulse','N·s'],t=>6*t,
 ['Set t = 0 at initial contact and mark the peak on the F-t graph.','Lengthen the contact interval while keeping the peak at 12 N.','Measure base and height of the triangle to compare signed areas.'],(g,x,y,p)=>{const base=141,w=259*x/.9;vec(g,31,base,283,base,ink);vec(g,31,base,31,34,ink);path(g,[[31,base],[31+w/2,54],[31+w,base],[31,base]],jade,2,p?'#bad8c8':'#e4eee1');tx(g,34,24,'F / N',ink,12);tx(g,280,160,'t / s',ink,12);tx(g,31+w/2,44,'12 N',grey,12);dim(g,31,178,31+w,178,fmt(x)+' s');});
put(momentum,'impulse-theorem','Impulse-Momentum Theorem & Reversal','Δp⃗ = J⃗ₙₑₜ','Δp is final minus initial momentum; Jₙₑₜ is the vector sum of external impulses, both in N·s.','System is a 0.40 kg cart with initial velocity −2.0 m/s acted on by a rightward net impulse.','The net impulse first cancels the initial leftward momentum; only beyond that does the cart move right.','momentum',
 ['Rightward net impulse (N·s)',0,1.6,.04,1.2],['Final velocity','m/s'],j=>-2+j/.4,
 ['Draw the initial momentum vector from the origin.','Attach the net impulse vector head-to-tail to initial momentum.','Read final momentum at the tip and check reversal near J = 0.80 N·s.'],(g,x,y,p)=>{const origin=150,k=95;wire(g,31,137,273,137,grey,1);vec(g,origin,62,origin-.8*k,62,blue);if(x)vec(g,origin-.8*k,93,origin+(.4*y)*k,93,copper);if(y)vec(g,origin,135,origin+.4*y*k,135,jade);wire(g,origin,42,origin,151,faint,1,'3 4');tx(g,222,65,'Initial p⃗',blue);tx(g,253,97,'Net J⃗',copper);if(p>0)tx(g,148,175,'Green arrow: final p⃗',jade);});
put(momentum,'isolated-momentum','Momentum Conservation in a Two-Cart System','m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂','u₁, u₂ are pre-collision velocities and v₁, v₂ are post-collision velocities, all signed.','Net external impulse along the track is negligible during impact. Cart A (0.40 kg) starts at 1.80 m/s; Cart B (0.60 kg) starts at rest.','The more momentum Cart A keeps, the less transfers to Cart B. Total momentum remains 0.72 kg·m/s.','momentum',
 ['Cart A post-collision v₁ (m/s)',-.36,.72,.03,.3],['Cart B velocity','m/s'],v=>(.72-.4*v)/.6,
 ['Group Carts A and B into one system and record initial total momentum.','Vary Cart A\'s post-collision velocity and watch Cart B\'s velocity compensate.','Sum both signed momenta and check against the initial total.'],(g,x,y,p)=>pair(g,x,y,p));
put(momentum,'elastic-impact','1D Elastic Head-On Collision','v₁ = (m₁−m₂)u/(m₁+m₂), v₂ = 2m₁u/(m₁+m₂)','u is Cart A\'s incident velocity; Cart B starts at rest. Both total momentum and total kinetic energy are conserved.','Collinear head-on impact with negligible external impulse; deformation energy is fully restored before separation. Example: u = 2.0 m/s.','As mass ratio crosses 1, Cart A reverses from forward to backward; equal masses exchange velocities.','momentum',
 ['Mass ratio m₂/m₁',.25,3,.05,1],['Cart A velocity','m/s'],r=>2*(1-r)/(1+r),
 ['Fix Cart A\'s incident speed with Cart B initially at rest.','Vary the mass ratio m₂/m₁ and observe separation directions.','Compare lighter, equal-mass, and heavier target carts.'],(g,r,y,p)=>pair(g,y,4/(1+r),p,'Elastic · m₂/m₁ = '+fmt(r)));
put(momentum,'inelastic-impact','Energy Loss in Completely Inelastic Collision','v = (m₁u₁+m₂u₂)/(m₁+m₂), ΔEₖ = ½μ(u₁−u₂)²','v is the common velocity, μ = m₁m₂/(m₁+m₂) is reduced mass, and ΔEₖ is kinetic energy converted out of the system (J).','Negligible external impulse along the track; two 0.50 kg carts stick together after impact, with Cart B initially at rest.','Doubling incident speed doubles the common velocity and quadruples the kinetic energy lost.','momentum',
 ['Cart A incident speed (m/s)',0,3,.1,2],['Converted KE','J'],u=>u*u/8,
 ['Use two equal-mass carts with Cart B initially at rest.','Vary Cart A\'s incident speed and let the carts stick together.','Compare pre- and post-collision KE bars and read their length difference.'],(g,u,y,p)=>{wire(g,19,112,275,112,ink,2.5);cart(g,p?126:82,105,'A',jade);cart(g,p?170:189,105,'B',blue);if(u)vec(g,p?149:82,67,(p?149:82)+(p?20:30)*u,67,copper);const w=20*u*u;box(g,67,138,w,10,'#a9c9bb',jade);box(g,67,157,w/2,10,'#b4cbd5',blue);tx(g,44,148,'Before',jade,11);tx(g,44,167,'After',blue,11);});
put(momentum,'recoil-carts','Spring Release & Recoil','m₁v₁ = −m₂v₂','v₁ and v₂ are the signed separation velocities of Carts A and B; right is positive.','Two carts hold a compressed spring at rest with negligible horizontal external impulse. m₁ = 1.20 kg, m₂ = 0.60 kg.','Kinetic energy comes from the spring. Both carts carry equal and opposite momenta; lighter Cart B moves faster.','momentum',
 ['Cart B recoil speed (m/s)',0,2.5,.1,1.4],['Cart A velocity','m/s'],v=>-.5*v,
 ['Treat both carts and the compressed spring as one isolated system.','Vary Cart B\'s separation speed and observe Cart A recoiling opposite.','Verify m₁v₁ + m₂v₂ = 0 across both carts.'],(g,x,y,p)=>{pair(g,y,x,p,'Carts After Spring Release');if(!p)spring(g,116,98,188,98);});

put(vibration,'harmonic-phase','SHM Displacement, Velocity & Acceleration','x = A cos ωt, v = −Aω sin ωt, a = −ω²x','A is amplitude, ω = 2π/T is angular frequency, and T is period. Timing begins at the positive endpoint.','Ideal linear restoring force with negligible damping. Demo: A = 8.0 cm, T = 2.0 s.','At endpoints, velocity is zero and acceleration peaks; at equilibrium, velocity peaks and acceleration is zero.','spring',
 ['Elapsed time (s)',0,2,.025,.5],['Displacement','cm'],t=>8*cosineTurns(t/2),
 ['Pull the oscillator to the positive endpoint and release from rest.','Advance time to watch slider position alongside velocity and acceleration arrows.','Inspect both arrows at the endpoints and at equilibrium.'],(g,t,y,p)=>{const x=146+9*y;rails(g,x);const v=-Math.sin(pi*t),a=-Math.cos(pi*t);if(Math.abs(v)>1e-8)vec(g,x,49,x+39*v,49,blue);if(p&&Math.abs(a)>1e-8)vec(g,x,68,x+35*a,68,copper);tx(g,151,178,'Blue: v  ·  Red: a',grey);});
put(vibration,'restoring-force','Restoring Force & Equilibrium','F = −kx, a = −kx/m','F is the restoring force (net force along oscillation axis), x is displacement from equilibrium, and k is effective spring constant (N/m).','Frictionless horizontal ideal spring, k = 30 N/m, within the elastic limit.','Reversing displacement reverses the restoring force. The minus sign means F always points toward equilibrium.','spring',
 ['Displacement x (cm)',-8,8,.25,4],['Restoring force','N'],x=>-30*x/100,
 ['Mark the zero-net-force equilibrium position on the rail.','Shift the block to either side and observe spring length and force vector.','Test symmetric displacements to verify force magnitude and direction.'],(g,x,y,p)=>{const pos=146+9*x;rails(g,pos);if(y)vec(g,pos,62,pos+24*y,62,copper);if(p&&x)dim(g,146,158,pos,158,fmt(Math.abs(x))+' cm',0,16);});
put(vibration,'oscillator-energy','Kinetic & Potential Energy of a Spring Oscillator','E = ½kA², Eₚ = ½kx², Eₖ = ½k(A²−x²)','A is amplitude and x is current displacement (m). Elastic potential energy is zero at natural spring length.','Frictionless horizontal light spring, k = 40 N/m, amplitude 0.10 m.','Total energy bar length stays constant. Positions ±x share identical KE, though velocity direction depends on phase.','spring',
 ['Displacement x (cm)',-10,10,.25,6],['Kinetic energy','J'],x=>.002*(10-x)*(10+x),
 ['Fix the amplitude and set natural spring length as x = 0.','Move the block and watch how total energy splits between the two colors.','Compare kinetic and elastic potential energy at endpoints and center.'],(g,x,y)=>{rails(g,146+8*x);const a=clamp(220*y/.2,0,220);box(g,42,159,220,16,'#d4a88b',copper,0);if(a>0)box(g,42,159,a,16,'#9fc8b5',jade,0);tx(g,152,193,'Green: KE  ·  Brown: Elastic PE',grey,12);});
put(vibration,'spring-period','Natural Period of a Spring-Mass Oscillator','T = 2π√(m/k)','m is effective oscillating mass (kg), k is spring constant (N/m), and T is the time for one complete cycle.','Linear massless spring with a block; spring mass, friction, and air drag negligible. Here k = 20 N/m.','Quadrupling mass doubles the period. Within the ideal linear regime, changing amplitude does not change period.','spring',
 ['Oscillating mass (kg)',.1,1.6,.05,.4],['Natural period','s'],m=>2*pi*Math.sqrt(m/20),
 ['Keep the spring fixed and apply the same initial displacement.','Vary mass and compare cycle counts in the same time window.','Compare 4× mass and measure consecutive same-direction zero crossings.'],(g,m,T,p)=>{wire(g,25,88,281,88,faint,1);curve(g,t=>[27+249*t,88-36*Math.cos(2*pi*2.4*t/T)],jade,150);tx(g,150,34,'Displacement in a 2.40 s window',grey);if(p)dim(g,27,155,27+249*T/2.4,155,'1 period');});
put(vibration,'pendulum-period','Small-Angle Simple Pendulum Period','T ≈ 2π√(ℓ/g)','ℓ is distance from pivot to bob center of mass (m); g is local gravitational acceleration.','Light inextensible string, point-like bob, small angle, negligible air drag. Demo: 5° initial angle, g = 9.80 m/s².','Lengthening the string increases the period. At a fixed location and length, bob mass does not enter the formula.','pendulum',
 ['Pendulum length (m)',.2,1.8,.05,1],['Pendulum period','s'],l=>2*pi*Math.sqrt(l/9.8),
 ['Measure ℓ from pivot to bob center and set a small release angle.','Vary pendulum length while keeping the pivot and local g unchanged.','Record periods for two lengths and compare the ratio T²/ℓ.'],(g,l,T,p)=>{const ox=149,oy=29,R=77*l,A=5*radians;wire(g,99,oy,198,oy,ink,3);wire(g,ox,oy,ox,oy+R,grey,1,'3 3');curve(g,t=>[ox+R*Math.sin((2*t-1)*A),oy+R*Math.cos((2*t-1)*A)],faint);const X=ox+R*Math.sin(A),Y=oy+R*Math.cos(A);wire(g,ox,oy,X,Y,ink,2);circle(g,X,Y,8,'#d7b88f',copper);if(p)dim(g,118,oy,118,oy+R,'ℓ = '+fmt(l)+' m',-38,3);});
put(vibration,'damped-vibration','Amplitude Decay in Damped Oscillation','x(t) = A₀e⁻ᵝᵗ cos(ωdt + φ)','β is the damping constant (s⁻¹), the envelope bounds the decaying amplitude, and ωd is damped angular frequency.','Underdamped linear viscous drag. Envelope begins at A₀ = 6.0 cm and decays with β = 0.25 s⁻¹.','Successive peaks shrink exponentially. The envelope marks amplitude, distinct from instantaneous displacement (which may be zero).','spring',
 ['Elapsed time (s)',0,8,.1,3],['Envelope amplitude','cm'],t=>6*Math.exp(-.25*t),
 ['Draw the equilibrium line and initial amplitude.','Advance observation time and compare the oscillating trace against upper and lower envelopes.','Compare amplitude ratios across equal time intervals.'],(g,t,A,p)=>{const X=v=>28+30*v,Y=v=>95-9*v;wire(g,25,95,279,95,faint,1);for(const dir of [-1,1])curve(g,u=>[X(8*u),Y(dir*6*Math.exp(-2*u))],faint);curve(g,u=>[X(8*u),Y(6*Math.exp(-2*u)*Math.cos(8*pi*u))],jade,150);wire(g,X(t),Y(A),X(t),Y(-A),copper,1.7);circle(g,X(t),Y(A),3,copper,copper);if(p)tx(g,150,177,'Envelope & trace share y-axis',grey);});
put(vibration,'driven-resonance','Forced Oscillation & Resonance','A = (F₀/m)/√[(ω₀²−ω²)²+(2βω)²]','ω is driving angular frequency and ω₀ is undamped natural angular frequency. Amplitude is normalized by static deflection under F₀.','Linear oscillator under harmonic drive in steady state after transients decay. Damping ratio β/ω₀ = 0.10.','Amplitude rises sharply near natural frequency. With finite damping, the displacement peak sits slightly below ω/ω₀ = 1.','spring',
 ['Frequency ratio ω/ω₀',.35,1.8,.01,1],['Relative amplitude',''],r=>1/Math.hypot(1-r*r,.2*r),
 ['Keep the same oscillator and driving-force amplitude.','Vary driving frequency and read the steady-state extreme position.','Sweep across ω/ω₀ = 1 to distinguish driving frequency from peak response.'],(g,r,A,p)=>{const cx=144,eq=109,L=10.5*A;wire(g,73,31,208,31,ink,3);spring(g,cx,31,cx,eq+L-10);box(g,cx-13,eq+L-10,26,20,'#c5dacf',jade,3);wire(g,92,eq,215,eq,faint,1,'3 3');wire(g,102,eq-L,195,eq-L,blue,1,'3 3');if(p)dim(g,200,eq-L,200,eq+L,'2A',22,4);tx(g,150,186,'Freq. ratio ω/ω₀ = '+fmt(r),grey);});

put(waves,'wave-graph-time-space','Wave Profile vs. Vibration Graph','y(x,t) = A cos(2πx/λ − 2πt/T)','A wave profile fixes t to compare positions (m); a vibration graph fixes x to track one particle over time (s).','Sinusoidal transverse wave traveling in +x with A = 4.0 cm, λ = 2.0 m, T = 1.0 s. Tracking particle P at x = 0.','The whole waveform shifts right with time while P only moves up and down, synced with the time cursor below.','travelingWave',
 ['Elapsed time (s)',0,2,.025,.25],['Displacement at P','cm'],t=>4*cosineTurns(t),
 ['Fix P at x = 0 using the same positive displacement axis in both plots.','Advance time and follow P in the top profile and bottom vibration graph together.','Check phase after one full period, then compare displacement at half a period.'],(g,t,y,p)=>{const top=65,bottom=134,P=68;for(const yy of [top,bottom])wire(g,38,yy,276,yy,faint,1);curve(g,u=>{const X=38+235*u;return[X,top-19*Math.cos(2*pi*((X-P)/116-t))];},jade,100);circle(g,P,top-19*y/4,3.5,copper,copper);tx(g,39,30,'Wave profile · x-axis = space',grey,12,'start');curve(g,u=>[38+235*u,bottom-19*Math.cos(4*pi*u)],blue,90);const x=38+235*t/2;wire(g,x,bottom-24,x,bottom+24,faint,1,'3 2');circle(g,x,bottom-19*y/4,3.5,copper,copper);tx(g,39,182,'P vibration · x-axis = time',grey,12,'start');});
put(waves,'wave-speed','Wave Speed, Wavelength & Frequency','v = λf = λ/T','v is wave speed (m/s), λ is distance between adjacent in-phase points (m), and f is frequency (Hz).','Fixed wave speed v = 3.0 m/s on a nearly nondispersive string; source frequency sets cycles per second.','Raising source frequency packs crests closer while wave speed stays unchanged. Wave speed differs from particle oscillation speed.','travelingWave',
 ['Source frequency (Hz)',1,4,.1,2],['Wavelength','m'],f=>3/f,
 ['Keep the medium fixed and start at the first crest on the left.','Adjust frequency and locate the next in-phase crest to the right.','Measure crest-to-crest spacing and verify that λf stays constant.'],(g,f,L,p)=>{const k=70;wire(g,25,95,278,95,faint,1);curve(g,t=>[28+249*t,95-32*Math.cos(2*pi*249*t/(k*L))],jade,160);for(const xx of [28,28+k*L])circle(g,xx,63,3.5,copper,copper);if(p)dim(g,28,146,28+k*L,146,'Wavelength λ');tx(g,151,181,'Fixed medium · v = 3.0 m/s',grey);});
put(waves,'wave-phase-ambiguity','Phase Difference & Wavelength Multiplicity','Δφ = 2πΔx/λ; crest-to-trough: Δx = (n+½)λ','Δx is separation between two observation points (m); n = 0, 1, 2... counts full wavelengths between them.','At one instant, A and B separated by 0.60 m along propagation sit at a crest and trough, with intermediate crests unspecified.','Changing integer n preserves both endpoint states yet yields different wavelengths; two points alone cannot uniquely determine λ.','travelingWave',
 ['Full wavelengths between n',0,5,1,1],['Possible wavelength','m'],n=>.60/(Math.round(n)+.5),
 ['Fix A and B with A at a crest and B at a trough.','Insert another complete wavelength while keeping both endpoint states fixed.','Step through integer n values and compare all compatible wavelengths λ.'],(g,n,y,p)=>{wire(g,32,95,275,95,faint,1);curve(g,t=>[38+226*t,95-34*Math.cos(2*pi*(Math.round(n)+.5)*t)],blue,160);circle(g,38,61,4,copper,copper);circle(g,264,129,4,copper,copper);tx(g,38,43,'A');tx(g,264,152,'B');dim(g,38,173,264,173,'0.60 m');});
put(waves,'coherent-interference','Coherent Wave Interference & Path Difference','Δφ = 2πΔr/λ, I/Iₘₐₓ = cos²(πΔr/λ)','Δr is path-length difference between the two waves; I is average intensity, proportional to squared resultant amplitude.','Two in-phase equal-frequency point sources with approximately equal amplitudes in the observation zone, ignoring geometric spreading and reflections.','Integer-wavelength path differences reinforce; half-odd-integer wavelengths cancel. Stable interference requires constant phase difference.','travelingWave',
 ['Path difference Δr/λ',0,2,.025,.5],['Relative intensity',''],x=>cosineTurns(x/2)**2,
 ['Place initial observation point P midway between the two in-phase sources.','Move P along the source line and read the path-length difference.','Compare resultant amplitude at integer- and half-wavelength path differences.'],(g,x,y,p)=>{const l=37,r=261,c=149+28*x;wire(g,l,76,r,76,faint);for(const xx of [l,r])circle(g,xx,76,9,'#cadbd2',jade);circle(g,c,76,5,copper,copper);tx(g,l,51,'S₁');tx(g,r,51,'S₂');tx(g,c,102,'P',copper);dim(g,l,122,c,122,'r₁');dim(g,c,144,r,144,'r₂');if(p)box(g,69,166,162*y,10,'#99c5b1',jade);});
put(waves,'standing-wave','Standing Wave Nodes & Antinodes','y = 2A sin(kx)cos(ωt), A(x) = 2A|sin(kx)|','k = 2π/λ. Nodes have zero amplitude; points within one loop move in phase while adjacent loops are out of phase.','Two equal-amplitude, equal-frequency counter-propagating transverse waves (A = 2.0 cm each) with a node at the origin.','One wavelength spans two antinode loops. Adjacent nodes are λ/2 apart; node to nearest antinode is λ/4.','travelingWave',
 ['Probe position x/λ',0,1,.025,.25],['Local amplitude','cm'],x=>4*Math.abs(sineTurns(x)),
 ['Set two equal counter-propagating waves and mark the node at x = 0.','Slide the probe along the string to compare its two extreme positions.','Read local amplitude at nodes and antinodes, and measure node spacing.'],(g,x,A,p)=>{const X=t=>35+231*t,Y=t=>95-36*Math.sin(2*pi*t);wire(g,30,95,273,95,faint,1);curve(g,t=>[X(t),Y(t)],jade);curve(g,t=>[X(t),190-Y(t)],blue);const q=X(x);wire(g,q,95-9*A,q,95+9*A,copper,2);circle(g,q,Y(x),4,copper,copper);for(const q of [0,.5,1])circle(g,X(q),95,3,ink,ink);tx(g,150,171,'Curves show string half a period apart',grey,12);});
put(waves,'wave-aperture','Aperture Width & Mechanical Wave Diffraction','sin θ₁ = λ/a (a ≥ λ)','a is slit width along one axis; θ₁ is the angle from center to the first diffraction minimum.','Monochromatic plane wave normally incident on a long straight slit; far-field spread shown for a > λ.','As slit width nears one wavelength, the central lobe widens strongly; waves bend around obstacles as well.','diffraction',
 ['Slit-to-wavelength ratio a/λ',1.05,6,.05,2],['First-min angle','°'],r=>Math.asin(1/r)/radians,
 ['Send plane waves normally toward the slotted barrier.','Vary slit width and compare the opening with the far-field central lobe angle.','Compare diffraction spread when a is close to λ versus a ≫ λ.'],(g,r,a,p)=>{const c=109,k=6*r;for(let xx=24;xx<94;xx+=17)wire(g,xx,39,xx,151,'#9ebbb0',1.5);wire(g,102,26,102,c-k,ink,4);wire(g,102,c+k,102,176,ink,4);const angle=a*radians;const RR=Math.min(145,70/Math.sin(angle));for(const sign of [-1,1])wire(g,104,c,104+RR*Math.cos(angle),c+sign*RR*Math.sin(angle),copper,1.5);for(const radius of [30,55,80])curve(g,t=>[104+radius*Math.cos((2*t-1)*angle),c+radius*Math.sin((2*t-1)*angle)],jade,35);tx(g,191,184,'Far-field central lobe',grey,12);});
put(waves,'doppler-source','Doppler Effect of a Moving Source','f′ = f₀c/(c − vₛ)','c is speed of sound in air, vₛ is source velocity toward a stationary listener (positive approaching, negative receding), and f′ is heard frequency.','Source moves steadily along the line to a stationary listener in still air: c = 340 m/s, f₀ = 440 Hz.','When the source approaches, wavefronts bunch closer ahead of it and the perceived pitch rises.','travelingWave',
 ['Source speed toward listener (m/s)',-70,70,2,34],['Heard frequency','Hz'],v=>440*340/(340-v),
 ['Place a stationary detector on the right in the medium frame.','Vary source speed and direction while displaying successive wavefronts.','Compare right-side wavefront spacing for approaching, stationary, and receding sources.'],(g,v,y,p)=>{const ox=135,cy=99;for(let j=1;j<=4;j++){const R=j*17,X=ox-R*v/340;circle(g,X,cy,R,'none','#9ab6a8');}circle(g,ox,cy,6,copper,copper);if(v)vec(g,ox,cy-14,ox+.55*v,cy-14,copper);box(g,248,83,13,31,'#cfdbd4',ink);tx(g,252,145,'Listener',ink);tx(g,150,181,'Circles centered at emission points',grey,12);});
put(waves,'longitudinal-wave','Particle Motion in Transverse & Longitudinal Waves','Longitudinal: ξ ∥ v⃗, Transverse: ξ ⊥ v⃗','ξ is particle displacement from equilibrium; waves transfer energy and phase through neighboring particles.','Comparison of two small-amplitude sinusoidal waves traveling in +x (A = 1.0 cm); thin ticks mark longitudinal equilibrium positions.','Compressions and rarefactions travel forward in a longitudinal wave, while each marked particle oscillates about its own equilibrium.','travelingWave',
 ['Elapsed cycles t/T',0,1,.025,.25],['Marked particle ξ','cm'],t=>cosineTurns(t),
 ['Align equilibrium positions of both rows and highlight the 7th particle.','Advance phase to compare vertical (top) and horizontal (bottom) particle oscillations.','Track the highlighted dot to distinguish particle motion from wave propagation.'],(g,t,y,p)=>{for(let i=0;i<15;i++){const q=31+i*17,d=Math.cos(2*pi*((i-6)/8-t)),c=i===6?copper:jade;wire(g,q,117,q,139,faint,1);circle(g,q,66-16*d,3.2,c,c);circle(g,q+8*d,128,3.2,c,c);}vec(g,179,25,250,25,ink);tx(g,72,28,'Transverse',grey);tx(g,72,109,'Longitudinal',grey);tx(g,151,174,'Red dots mark the same equilibrium',grey,12);});

function interfaceRays(g,angle,reflected,refracted,fromGlass=false){
  const x=148,y=102,r=74;
  box(g,22,fromGlass?23:y,255,fromGlass?y-23:71,'#dbece8','none',0);
  wire(g,20,y,281,y,grey,2);wire(g,x,20,x,179,faint,1.2,'4 4');
  let a=angle*radians;
  vec(g,x-r*Math.sin(a),y-r*Math.cos(a),x,y,copper);
  if(reflected)vec(g,x,y,x+r*Math.sin(a),y-r*Math.cos(a),blue);
  if(refracted!=null){a=refracted*radians;vec(g,x,y,x+r*Math.sin(a),y+r*Math.cos(a),jade);}
  tx(g,48,43,fromGlass?'Glass':'Air',grey,12);tx(g,48,158,fromGlass?'Air':'Glass',grey,12);
}
put(optics,'light-reflection','Law of Reflection','i′ = i','Both angle of incidence i and angle of reflection i′ are measured from the surface normal. Incident ray, reflected ray, and normal are coplanar.','Specular reflection from a smooth plane mirror in a uniform medium with a fixed normal.','Any change in incidence angle produces an equal change in reflection angle. Rotating the mirror requires redrawing the normal.','refraction',
 ['Angle of incidence (°)',0,75,1,35],['Reflection angle','°'],i=>i,
 ['Fix the plane mirror and draw the normal at the point of incidence.','Vary the incidence angle on the left and observe the reflected ray on the right.','Compare both angles from the normal and check ray reversibility.'],(g,i,y,p)=>{const cx=146,cy=125,r=90,a=i*radians;wire(g,33,cy,271,cy,ink,3);for(let j=0;j<14;j++)wire(g,39+16*j,cy+3,32+16*j,cy+11,grey,1);wire(g,cx,23,cx,cy,faint,1,'4 3');vec(g,cx-r*Math.sin(a),cy-r*Math.cos(a),cx,cy,copper);vec(g,cx,cy,cx+r*Math.sin(a),cy-r*Math.cos(a),blue);if(p&&i>0)curve(g,t=>[cx+23*Math.sin((2*t-1)*a),cy-23*Math.cos((2*t-1)*a)],grey);tx(g,148,169,'Plane mirror',grey);});
put(optics,'light-refraction','Snell\'s Law of Refraction','n₁ sin i = n₂ sin r','n₁ and n₂ are refractive indices of the two media; i and r are angles from the interface normal.','Monochromatic light entering uniform glass (n₂ = 1.50) obliquely from air (n₁ = 1.00), ignoring surface scattering.','Entering a higher-index medium bends the ray toward the normal. Compare the ratio of sines, not the ratio of angles.','refraction',
 ['Incidence angle in air (°)',0,78,1,45],['Refraction angle','°'],i=>Math.asin(Math.sin(i*radians)/1.5)/radians,
 ['Draw the air-glass interface, normal, and incident ray.','Vary the incidence angle in air and track the refracted ray in glass.','Measure both angles and compute sin i / sin r.'],(g,x,y)=>interfaceRays(g,x,false,y));
put(optics,'critical-angle','Critical Angle & Total Internal Reflection','sin C = n₂/n₁ (n₁ > n₂); TIR for i > C','C is the critical angle. At i = C the refracted ray grazes the interface; for i > C, total internal reflection (TIR) leaves no transmitted ray.','Light travels from uniform glass (n₁ = 1.50) into air (n₂ = 1.00). Ray arrows indicate direction only, not relative intensity.','Raise incidence toward ~41.8° to watch the refracted ray hug the boundary, then observe the ray paths past the critical angle.','totalReflection',
 ['Incidence angle in glass (°)',0,75,.1,41.8],['Margin i − C','°'],i=>i-Math.asin(1/1.5)/radians,
 ['Confirm light travels from glass toward air and mark the normal.','Gradually increase incidence angle and follow the green ray in air.','Compare ray paths just below and above the critical angle.'],(g,i,y,p)=>{const s=1.5*Math.sin(i*radians);interfaceRays(g,i,true,s<=1?Math.asin(s)/radians:null,true);if(p)tx(g,148,192,s>1?'Total internal reflection':'Refracted ray present',s>1?blue:jade,12);});
put(optics,'medium-wavelength','Frequency, Speed & Wavelength Across Media','v = c/n, λ = λ₀/n, f = const','c is vacuum speed of light, n is medium refractive index, λ₀ is vacuum wavelength, and λ is medium wavelength.','Monochromatic light at normal incidence into a stationary medium, λ₀ = 600 nm, steady propagation on both sides.','Higher refractive index reduces both wavelength and speed together; frequency is set by the source.','refraction',
 ['Refractive index n',1,2,.02,1.5],['Medium wavelength','nm'],n=>600/n,
 ['Use normal incidence so ray direction stays straight.','Change the medium\'s refractive index on the right and observe crest spacing.','Compare distance traveled per cycle on both sides to verify the wavelength ratio.'],(g,n,y,p)=>{const split=142,cy=95;box(g,split,40,139,106,'#dfebe7','none',0);wire(g,split,32,split,154,grey);wire(g,26,cy,279,cy,faint,1);curve(g,t=>{const x=26+(split-26)*t;return[x,cy-28*Math.cos(2*pi*(x-split)/55)];},blue);curve(g,t=>{const x=split+135*t;return[x,cy-28*Math.cos(2*pi*(x-split)*n/55)];},jade,100);tx(g,79,170,'Vacuum',grey);tx(g,212,170,'Medium n = '+fmt(n),grey);});
put(optics,'prism-dispersion','Prism Dispersion & Minimum Deviation','δₘᵢₙ = 2 arcsin[n sin(A/2)] − A','A is prism apex angle, n is refractive index for the chosen wavelength, and δₘᵢₙ is deviation angle for symmetric passage.','60° prism in air, retuned to minimum deviation for each chosen n. Under normal dispersion, violet has a larger n than red.','Increasing n bends light further toward the prism base. Different wavelengths reach minimum deviation at slightly different incidences.','refraction',
 ['Refractive index n',1.48,1.64,.005,1.52],['Min. deviation','°'],n=>2*Math.asin(n*.5)/radians-60,
 ['Draw a 60° prism with the internal ray parallel to the base.','Vary n while adjusting incidence to maintain symmetric entry and exit.','Compare deviation angles across n and link them to the red-to-violet spectrum.'],(g,n,d,p)=>{const apex=142,top=29,base=151,yy=98,dx=(yy-top)/Math.sqrt(3),xl=apex-dx,xr=apex+dx,half=d*radians/2;path(g,[[apex,top],[apex+(base-top)/Math.sqrt(3),base],[apex-(base-top)/Math.sqrt(3),base],[apex,top]],grey,1.6,'#dceae5');vec(g,xl-70*Math.cos(half),yy+70*Math.sin(half),xl,yy,copper);vec(g,xl,yy,xr,yy,jade);vec(g,xr,yy,xr+75*Math.cos(half),yy+75*Math.sin(half),blue);if(p)wire(g,xr,yy,xr+63*Math.cos(half),yy-63*Math.sin(half),faint,1,'3 3');tx(g,144,182,'Symmetric path (minimum deviation)',grey,12);});
put(optics,'young-fringes','Double-Slit Interference Fringe Spacing','Δx = λL/d','λ is monochromatic wavelength, d is slit center-to-center spacing, L is slit-to-screen distance, and Δx is adjacent fringe spacing.','Both slits illuminated coherently by one monochromatic wave with L ≫ d (paraxial limit); λ = 600 nm, L = 1.20 m, ignoring single-slit envelope.','Increasing slit separation narrows fringe spacing. Measuring across several bright fringes and dividing reduces reading error.','doubleSlit',
 ['Slit separation d (mm)',.15,.6,.01,.3],['Fringe spacing','mm'],d=>.72/d,
 ['Illuminate both slits coherently and align the zeroth-order bright fringe at center.','Vary slit separation d and compare adjacent bright fringes on the screen.','Measure total span across several bright fringes to compute mean spacing.'],(g,d,spacing,p)=>{
   const mid=91,half=d*40,mmHeight=6;
   for(const y of [mid-half,mid+half])wire(g,70,y,148,mid,'#b89c83',1);
   for(const [lo,hi] of [[32,mid-half-2],[mid-half+2,mid+half-2],[mid+half+2,150]])wire(g,70,lo,70,hi,ink,3);
   wire(g,148,35,148,148,ink,2);
   if(p)dim(g,48,mid-half,48,mid+half,'d',-11,3);
   tx(g,98,174,'Slits & screen',grey,12);
   box(g,173,28,47,126,'#111921',ink,2);
   // Incoherent display pixels average a narrow segment of the monochromatic irradiance.
   // Convert relative radiant intensity to sRGB only for presentation on a monitor.
   for(let row=0;row<124;row+=2){
     const y=mid-62+row,position=(mid-y-1)/mmHeight;
     const phase=2*pi*position/spacing,halfWindow=pi*2/(mmHeight*spacing);
     const intensity=(1+Math.cos(phase)*Math.sin(halfWindow)/halfWindow)/2;
     const srgb=intensity<=.0031308?12.92*intensity:1.055*intensity**(1/2.4)-.055;
     const color='rgb('+[255,155,45].map(c=>Math.round(c*srgb)).join(',')+')';
     mark(g,'rect',{x:175,y,width:43,height:2,fill:color});
   }
   for(const mm of [-10,-5,0,5,10]){
     const y=mid-mm*mmHeight;wire(g,221,y,227,y,ink,1);tx(g,230,y+4,String(mm),grey,10,'start');
   }
   tx(g,204,174,'Screen y / mm',grey,12);
 });
put(optics,'single-slit-central','Central Maximum of Single-Slit Diffraction','w ≈ 2λL/a','a is slit width; central bright fringe width w is the distance between left and right first dark minima on the screen.','Uniform monochromatic plane wave normally incident on a single slit in the far-field paraxial limit; λ = 600 nm, L = 1.50 m.','The central bright band is widest. Narrowing the slit pushes the first dark minima farther from center.','diffraction',
 ['Slit width a (mm)',.1,.65,.01,.3],['Central width','mm'],a=>1.8/a,
 ['Center the far-field viewing screen directly opposite the slit.','Adjust slit width and watch the central peak and first dark minima.','Measure central width between minima and verify its inverse relation with a.'],(g,a,w,p)=>{const cx=149,base=130,k=4.9,min=k*w/2;wire(g,23,base,282,base,faint,1);curve(g,t=>{const X=24+250*t,z=pi*(X-cx)/min,amp=z===0?1:Math.sin(z)/z;return[X,base-83*amp*amp];},copper,320);for(const dir of [-1,1])wire(g,cx+dir*min,60,cx+dir*min,142,faint,1,'4 3');if(p)dim(g,cx-min,153,cx+min,153,'Central maximum',0,17);tx(g,148,34,'Screen intensity profile',grey);});
put(optics,'linear-polarizers','Polarization & Malus\'s Law','I = I₀ cos²θ','I₀ is incident linearly polarized intensity; θ is the angle between incident polarization and the analyzer\'s transmission axis.','Steady linearly polarized light through an ideal analyzer with fixed vertical incident polarization, neglecting absorption losses.','Transmission peaks when axes are parallel and extinguishes at 90°. Intensity repeats every 180°.','',
 ['Analyzer angle θ (°)',0,180,1,45],['Transmitted I/I₀',''],a=>cosineTurns(a/360)**2,
 ['Fix the incident polarization direction and mark the analyzer\'s transmission axis.','Rotate the analyzer and compare axis alignment with the intensity bar on the right.','Compare readings at 0°, 45°, 90°, and 180°.'],(g,x,y,p)=>{const cx=118,cy=91,r=49,a=x*radians;circle(g,cx,cy,r,'#e0ebe1',ink);wire(g,cx,cy-r,cx,cy+r,blue,1.7,'4 3');wire(g,cx-r*Math.sin(a),cy+r*Math.cos(a),cx+r*Math.sin(a),cy-r*Math.cos(a),copper,3);box(g,209,51,27,84,paper,ink,1);if(y>1e-9)box(g,210,134-81*y,25,81*y,'#d8b774','none',0);tx(g,224,158,'Transmitted I',grey,12);tx(g,118,176,'Blue: incident  ·  Red: axis',grey,12);});
put(optics,'laser-direction','Laser Directionality & Diffraction-Limited Spot','θ ≈ 1.22λ/D, d ≈ 2Lθ','D is circular aperture diameter, θ is half-angle to the first dark ring, and d is that dark ring\'s diameter.','Uniform expanded red beam illuminates a circular aperture, viewed at a lens focal plane (λ = 633 nm, L = 1.00 m, negligible aberrations).','Wider aperture yields a smaller central spot. This models the aperture diffraction limit; actual laser beam profile also affects spot size.','diffraction',
 ['Aperture diameter D (mm)',.4,2.5,.05,1],['1st dark ring d','mm'],D=>2*1.22*.633/D,
 ['Project the aperture\'s far-field pattern onto the focal plane with a lens of known focal length.','Vary the illuminated aperture diameter and watch the central spot.','Measure the first dark ring diameter across different apertures.'],(g,D,y,p)=>{const r=y*12;box(g,25,80,53,29,'#d3dfd5',ink,3);tx(g,51,99,'Source',ink,12);wire(g,78,94,112,94,copper,2);const gap=3+2.5*D;wire(g,111,49,111,94-gap,ink,3);wire(g,111,94+gap,111,140,ink,3);mark(g,'ellipse',{cx:146,cy:94,rx:4,ry:23,fill:'#d9e8e4',stroke:jade});wire(g,112,94,184,94,copper,1);circle(g,228,95,53,'#384d46',ink);if(r*1.36<51)circle(g,228,95,r*1.36,'none','#a96b54');if(r*1.82<51)circle(g,228,95,r*1.82,'none','#796758');circle(g,228,95,Math.max(.8,r),'#d88d73','#251e1c');if(p)wire(g,228-r,95,228+r,95,'#ead7bb',1);tx(g,149,180,'Focal-plane pattern · 1st dark ring',grey,12);});

put('Thin-Lens Imaging (Extension)','thin-convex-lens','Thin Convex Lens Imaging & Focal Point','1/u + 1/v = 1/f, m = −v/u',
 'u is object distance (positive for real objects); v is image distance (light travels left to right: positive for real images, negative for virtual); m is signed lateral magnification.',
 'Paraxial rays through an ideal thin convex lens in air, f = 6.0 cm; axial distances measured from the optical center.',
 'Move the object across 2f and f. Which image can be projected onto a screen? At u = f, emerging rays run parallel.','',
 ['Object distance u (cm)',3,18,.5,12],['Reciprocal 1/v','m⁻¹'],u=>100*(1/6-1/u),
 ['Compare the heights and orientations of both arrows at u = 12 cm.','Move the object closer and inspect the image on both sides of u = 6 cm.','Use real intersections vs. dashed extensions to tell where a screen captures an image.'],(g,u,inv)=>{
   const f=6, infinite=Math.abs(inv)<1e-10, v=infinite?null:100/inv;
   const lo=Math.min(-2*f,-u,v===null?0:v)-1,hi=Math.max(2*f,v===null?0:v)+1;
   const k=250/(hi-lo),px=x=>27+(x-lo)*k;
   const axis=101,oh=Math.min(16,49/Math.max(1,v===null?1:Math.abs(v/u))),ox=px(-u),cx=px(0);
   wire(g,18,axis,286,axis,grey,1);
   for(const x of [-f,f]){circle(g,px(x),axis,2.2,ink,ink);tx(g,px(x),axis+16,'F',grey,11);}
   mark(g,'ellipse',{cx,cy:axis,rx:3,ry:34,fill:'#dceef0',stroke:blue,'stroke-width':1.4});
   vec(g,ox,axis,ox,axis-oh,ink);
   const end=Math.min(hi,Math.max(f+1,Math.min(hi,44/oh*f)));
   wire(g,ox,axis-oh,cx,axis-oh,copper);wire(g,cx,axis-oh,px(end),axis-oh+oh*end/f,copper);
   wire(g,ox,axis-oh,cx,axis,jade);wire(g,cx,axis,px(end),axis+oh*end/u,jade);
   if(infinite){tx(g,151,33,'Parallel rays · no finite image',blue,13);}
   else{
     const x=px(v),y=axis+oh*v/u;
     if(v<0){wire(g,cx,axis-oh,x,y,copper,1.3,'4 3');wire(g,cx,axis,x,y,jade,1.3,'4 3');}
     vec(g,x,axis,x,y,blue);tx(g,150,32,(v>0?'Inverted real':'Upright virtual')+' · v = '+fmt(v)+' cm',blue,13);
   }
   tx(g,150,174,'Equal object/image scale · auto-zoom',grey,12);
 });

// A fixed channel keeps the actual controlled quantity constant, e.g. the same oscillator mass.
// The quantitative diagram retains its own physical units; only the teaching rig needs normalized coordinates.
const unit=(v,low,high)=>clamp((v-low)/(high-low),0,1);
const turn=cycles=>((cycles%1)+1)%1;
const slider=(x,spec)=>unit(x,spec.min,spec.max);
const rigs={};
function rig(id,type,note,pose){rigs[id]={type,note,pose};}
function plot(id,note,low,high){rig(id,'plot',note,(x,y,s)=>({a:slider(x,s),b:unit(y,low,high)}));}
function afterCollision(v1,v2){return {a:clamp(.38+.06*v1,0,1),b:clamp(.62+.06*v2,0,1)};}
rig('momentum-vector','force','The 3D arrow represents momentum: reversing direction flips its sign, and length indicates magnitude.',(v,p)=>({a:v<0?.5:0,b:Math.abs(p)/1.6}));
plot('force-impulse','Horizontal axis is contact duration; vertical axis is the force-time triangle area, i.e., contact impulse.',0,4.8);
rig('impulse-theorem','force','The arrow represents final momentum after impulse, pointing along final velocity; its length vanishes at zero momentum.',(j,v)=>({a:v<0?.5:0,b:Math.abs(v)/2}));
rig('isolated-momentum','track','Both carts are shown after the same brief post-collision interval; greater speed produces greater displacement from contact.',(v1,v2)=>afterCollision(v1,v2));
rig('elastic-impact','track','Both carts separate over an equal interval; against a heavier target, Cart A rebounds opposite its original direction.',(r,v1)=>afterCollision(v1,4/(1+r)));
rig('inelastic-impact','track','Both carts stick together after impact and travel equal distances at their common speed over the same short interval.',u=>({a:.25+.12*u,b:.43+.12*u}));
rig('recoil-carts','track','After spring release, the two carts recoil in opposite directions; equal timing compares their respective displacements.',(v2,v1)=>afterCollision(v1,v2));
rig('harmonic-phase','spring','Block mass stays fixed while spring extension shows the oscillator\'s signed displacement at the current instant.',(t,x)=>({a:unit(x,-8,8),b:.5}));
rig('restoring-force','force','The arrow shows the restoring force: it flips direction across equilibrium, with length proportional to displacement.',(x,F)=>({a:F<0?.5:0,b:Math.abs(F)/2.4}));
rig('oscillator-energy','spring','Spring extension shows current displacement with mass and amplitude fixed, matching the kinetic and potential energy bars.',x=>({a:unit(x,-10,10),b:.5}));
rig('spring-period','spring','Block size reflects oscillating mass; all masses start from the same initial displacement from equilibrium.',(m,T,s)=>({a:.68,b:slider(m,s)}));
rig('pendulum-period','pendulum','String length scales with actual pendulum length, comparing periods at the same small release angle.',(l,T,s)=>({a:.5+5/120,b:slider(l,s)}));
rig('damped-vibration','wave','The 3D wave bench acts as an oscilloscope: phase tracks oscillation time while amplitude decays along the exponential envelope.',(t,A)=>({a:turn(t/2-.25),b:A/6}));
rig('driven-resonance','spring','Shows the steady-state extreme position on one side; farther from equilibrium indicates larger forced-oscillation amplitude.',(r,A)=>({a:.5+.48*A/5.03,b:.5}));
rig('wave-graph-time-space','wave','The wave bench shows the same forward-traveling string wave; phase realigns every full period.',t=>({a:turn(t-.25),b:.65}));
plot('wave-speed','Horizontal axis is source frequency and vertical axis is crest-to-crest wavelength, with medium wave speed held constant.',.75,3);
plot('wave-phase-ambiguity','Horizontal axis steps through integer waves between crest and trough; vertical axis shows wavelengths compatible with 0.60 m.',.60/5.5,1.20);
rig('coherent-interference','wave','The wave bench shows the superposed local oscillation at P: height equals resultant amplitude, and intensity scales with its square.',(x,I)=>({a:turn(-.25-Math.atan2(-Math.sin(2*pi*x),1+Math.cos(2*pi*x))/(2*pi)),b:Math.sqrt(I)}));
rig('standing-wave','wave','The 3D wave shows local oscillation at the probe: amplitude vanishes at nodes and flips phase across adjacent loops.',(x,A)=>({a:Math.sin(2*pi*x)<0?.25:.75,b:A/4}));
plot('wave-aperture','Horizontal axis is slit-width-to-wavelength ratio a/λ; vertical axis is half-angle to the first central minimum.',Math.asin(1/6)/radians,Math.asin(1/1.05)/radians);
plot('doppler-source','Rightward on the horizontal axis means the source approaches the stationary listener; vertical axis shows the heard frequency for fixed f₀.',440*340/410,440*340/270);
rig('longitudinal-wave','wave','The wave bench displays the upper transverse wave at fixed amplitude as time advances, for comparison with the longitudinal particles below.',t=>({a:turn(t-.25),b:.65}));
rig('light-reflection','optics','Screen stays fixed while lamp arm angle tracks incidence; see the ray diagram for exact angles and reflected path.',(i,y,s)=>({a:.5+.5*slider(i,s),b:.6}));
rig('light-refraction','optics','Lamp arm rotation tracks incidence angle in air with screen fixed; use the ray diagram to compare angles in air and glass.',(i,y,s)=>({a:.5+.5*slider(i,s),b:.6}));
rig('critical-angle','optics','Lamp arm rotation tracks incidence angle in glass with screen fixed; refer to the diagram for the critical angle and ray paths.',(i,y,s)=>({a:.5+.5*slider(i,s),b:.6}));
rig('medium-wavelength','measure','The two cursors span one wavelength in the medium: the first stays fixed while the second tracks crest spacing.',(n,L)=>({a:.15,b:.15+.70*L/600}));
rig('prism-dispersion','optics','Starting from incidence at minimum n, the lamp arm shows the extra tilt needed to maintain a symmetric path; screen stays fixed.',(n,d)=>({a:.5+((60+d)/2-Math.asin(.74)/radians)/60,b:.65}));
rig('young-fringes','measure','One cursor sits on the central bright fringe and the other on the adjacent bright fringe; their separation represents fringe spacing.',(d,L)=>({a:.20,b:.20+.63*L/4.8}));
rig('single-slit-central','measure','The two cursors mark the first dark minima flanking the central bright band; their gap equals the measured width.',(a,w)=>({a:.5-.4*w/18,b:.5+.4*w/18}));
plot('linear-polarizers','Horizontal axis is analyzer angle and vertical axis is transmitted intensity ratio; check transmission axis orientation on the right.',0,1);
rig('laser-direction','measure','The two cursors sit at opposite edges of the first dark ring on the focal plane, comparing spot width across apertures.',(D,w)=>({a:.5-.4*w/(2*1.22*.633/.4),b:.5+.4*w/(2*1.22*.633/.4)}));

plot('thin-convex-lens','Horizontal axis is object distance u; vertical axis is signed reciprocal image distance 1/v, where zero corresponds to parallel rays.',-100/6,100/6);

const wavesKnowledge=models.map(item=>({...item,rig:rigs[item.id]}));

return {wavesKnowledge};
})();
