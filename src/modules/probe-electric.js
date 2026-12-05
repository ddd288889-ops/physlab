modules["probe-electric.js"]=(()=>{
const {line, arrow, mark, label}=modules["insight-draw.js"];
const {electricity}=modules["electricity.js"];

const ink='#273d37', guide='#768a82', jade='#24765e', amber='#a24c25', blue='#34678a';
const clamp=(v,low,high)=>Math.max(low,Math.min(high,v));
function fmt(n,digits=3) {
  if (n===0) return '0';
  if (Math.abs(n)<.001) return n.toExponential(1).replace('e-','×10^−');
  return String(Number(n.toFixed(digits)));
}
function txt(g,x,y,str,color=ink,size=13,anchor='middle') {
  label(g,x,y,str,{fill:color,'font-size':size,'text-anchor':anchor});
}
function rect(g,x,y,w,h,fill,stroke='none',rx=0) {
  return mark(g,'rect',{x,y,width:w,height:h,fill,stroke,rx});
}
function dot(g,x,y,color,r=4) {mark(g,'circle',{cx:x,cy:y,r,fill:color});}
function path(g,points,color,width=2,dash) {
  mark(g,'polyline',{points:points.map(a=>a.join(',')).join(' '),stroke:color,'stroke-width':width,fill:'none',...(dash?{'stroke-dasharray':dash}:{})});
}
function xy(g,x,y,w,h,xlabel,ylabel) {
  arrow(g,x,y,x+w+8,y,{stroke:guide});
  arrow(g,x,y,x,y-h-8,{stroke:guide});
  txt(g,x+w+5,y+19,xlabel,ink,12,'end');
  txt(g,x-3,y-h-13,ylabel,ink,12,'start');
}
function tick(g,x,y,value,left=false) {
  if (left) {
    line(g,x-3,y,x+2,y,{stroke:guide,'stroke-width':1});
    txt(g,x-6,y+4,value,guide,11,'end');
  } else {
    line(g,x,y-2,x,y+3,{stroke:guide,'stroke-width':1});
    txt(g,x,y+16,value,guide,11);
  }
}
function head(g,left,right) {
  txt(g,140,23,left,ink,15);
  txt(g,422,23,right,ink,15);
  line(g,282,12,282,202,{stroke:'#d7dfd7','stroke-width':1});
}
function bar(g,x,y,w,name,value,max,color,unit) {
  txt(g,x,y,name,ink,12,'start');
  txt(g,x+w,y,fmt(value)+' '+unit,color,12,'end');
  rect(g,x,y+6,w,8,'#e0e7e1','none',3);
  const used=w*clamp(value/max,0,1);
  if(used>0)rect(g,x,y+6,used,8,color,'none',3);
}
const setting=(label,unit,min,max,step,start)=>({label,unit,min,max,step,start});
const result=(label,value,unit,explain)=>({label,value,unit,explain});

function energy(p,s,x) {
  // mF × V² gives mJ. The decaying resistor voltage is E−Uc or −Uc.
  const tau=p.resistor*p.capacitance, target=p.mode?0:6;
  const moved=-Math.expm1(-x/tau), u=s.voltage+(target-s.voltage)*moved;
  const heat=.5*p.capacitance*(target-s.voltage)**2*(-Math.expm1(-2*x/tau));
  const e0=.5*p.capacitance*s.voltage**2, e1=.5*p.capacitance*u*u;
  return {e0,e1,heat,work:target*p.capacitance*(target-s.voltage)*moved,u};
}
const energyMode={
  id:'rc-energy',title:'Keeping an Energy Ledger for a Capacitor',question:'How much of the supply\'s energy stays in the electric field, and how much becomes heat?',
  control:setting('Elapsed time from now','s',0,20,.1,3),
  condition:'Starts from the bench capacitor voltage, keeping switch position, R, and C fixed. Ideal 6 V charging supply; disconnected during discharge.',
  observe(p,s,x) {
    const q=energy(p,s,x);
    return result('Resistor Joule heat',q.heat,'mJ','Initial stored '+fmt(q.e0)+' mJ + supply work '+fmt(q.work)+' mJ = final stored '+fmt(q.e1)+' mJ + heat. Stored energy W = CU²/2; heat integrates I²R dt.');
  },
  draw(g,p,s,x) {
    const q=energy(p,s,x), full=18*p.capacitance;
    head(g,'Capacitor Voltage','Energy Over Same Span');
    xy(g,39,160,201,91,'Delay / s','U / V');
    tick(g,139.5,160,'10');tick(g,39,69,'6',true);
    const pos=t=>[39+201*t/20,160-91*energy(p,s,t).u/6];
    path(g,Array.from({length:65},(_,i)=>pos(20*i/64)),jade);
    const point=pos(x);
    line(g,point[0],point[1],point[0],160,{stroke:amber,'stroke-dasharray':'3 3'});dot(g,...point,amber);
    txt(g,143,201,'Now '+fmt(s.voltage)+' V → '+fmt(q.u)+' V',jade);
    bar(g,309,52,219,'Initial stored',q.e0,2*full,blue,'mJ');
    bar(g,309,90,219,'Supply work',q.work,2*full,amber,'mJ');
    bar(g,309,128,219,'Final stored',q.e1,2*full,jade,'mJ');
    bar(g,309,166,219,'Resistor heat',q.heat,2*full,amber,'mJ');
    txt(g,419,204,'All four bars share one scale',guide,12);
  }
};

function contactRead(p,s,x) {
  return {two:s.resistance+x,four:s.resistance,drop:p.testCurrent*x,
    bias:100*x/s.resistance};
}
const contacts={
  id:'wire-contacts',title:'Eliminating Lead & Contact Voltage Drop',question:'For the exact same wire, why is the 2-wire resistance larger than the 4-wire reading?',
  control:setting('Total lead & contact resistance','Ω',0,2,.02,.50),
  condition:'Same constant current flows through the wire and end contact resistances. 4-wire sensing puts an independent high-impedance voltmeter at the wire ends with negligible sense current.',
  observe(p,s,x) {
    const v=contactRead(p,s,x);
    return result('2-wire relative error',v.bias,'%','2-wire includes an extra '+fmt(v.drop)+' mV drop, yielding '+fmt(v.two)+' Ω. 4-wire reads '+fmt(1000*s.voltage)+' mV across the span, yielding '+fmt(v.four)+' Ω.');
  },
  draw(g,p,s,x) {
    const q=contactRead(p,s,x);
    head(g,'Current & Sense Contacts','Resistance at Same Current');
    const wireY=116;
    line(g,22,wireY,260,wireY,{stroke:ink,'stroke-width':2.5});
    rect(g,42,106,28,20,'#edd7bd',amber);rect(g,213,106,28,20,'#edd7bd',amber);
    rect(g,91,111,102,10,'#bf8061');dot(g,91,wireY,jade);dot(g,193,wireY,jade);
    path(g,[[91,111],[91,71],[126,71]],jade);path(g,[[193,111],[193,71],[157,71]],jade);
    mark(g,'circle',{cx:142,cy:71,r:16,fill:'#f0f6ed',stroke:jade});
    txt(g,142,76,'V',jade,14);
    arrow(g,23,140,69,140,{stroke:blue});
    txt(g,143,160,'Active span '+fmt(p.length)+' m',ink);
    txt(g,143,198,'Each shaded end = '+fmt(x/2)+' Ω',amber);
    const max=s.resistance+2;
    bar(g,307,71,220,'2-wire',q.two,max,amber,'Ω');
    bar(g,307,120,220,'4-wire',q.four,max,jade,'Ω');
    txt(g,417,178,'2-wire − 4-wire = '+fmt(q.two-q.four)+' Ω',ink);
  }
};
const wireDiameter={
  id:'wire-zero',title:'How Diameter Zero Error Enters Resistivity',question:'If a diameter reading is 1% high, is the calculated resistivity only 1% high too?',
  control:setting('Diameter zero offset','μm',-40,40,1,10),
  condition:'Holds R and L of the measured span fixed, adding a single uniform zero offset to every diameter reading. Assumes a circular cross section.',
  observe(p,s,x) {
    const d=p.diameter+x/1000, computed=s.rho*(d/p.diameter)**2;
    return result('Resistivity from reading',computed,'μΩ·m','True diameter '+fmt(p.diameter)+' mm vs. read '+fmt(d)+' mm. By ρ = Rπd²/(4L), relative error is '+fmt(100*(computed/s.rho-1),2)+'%.');
  },
  draw(g,p,s,x) {
    const d=p.diameter+x/1000, scale=73, cx=143,cy=113;
    head(g,'Wire Cross Section','Diameter vs. Area Ratio');
    mark(g,'circle',{cx,cy,r:p.diameter*scale,fill:'#e1eee4',stroke:jade,'stroke-width':2});
    mark(g,'circle',{cx,cy,r:d*scale,fill:'none',stroke:amber,'stroke-width':2,'stroke-dasharray':'4 3'});
    line(g,cx-d*scale,cy,cx+d*scale,cy,{stroke:amber,'stroke-width':1.5});
    txt(g,cx,198,'Solid: true · Dashed: reading',guide,12);
    bar(g,305,75,222,'Diameter read / true',100*d/p.diameter,150,amber,'%');
    bar(g,305,124,222,'Area calc / true',100*(d/p.diameter)**2,150,jade,'%');
    txt(g,416,182,'True reference = 100%',guide,12);
  }
};

function powerLoad(p,x) {
  const r=p.internal, load=x*r, current=p.source/(r+load);
  return {load,current,out:current*current*load,loss:current*current*r,eff:x/(1+x),peak:p.source*p.source/(4*r)};
}
const matching={
  id:'source-match',title:'Maximum Output Power vs. Efficiency',question:'When the load receives the most power, is the power source also at maximum efficiency?',
  control:setting('Load-to-internal ratio R/r','',0,6,.05,1),
  condition:'Keeps bench EMF and internal resistance fixed while swapping an external test load. Zero load represents the mathematical short-circuit limit.',
  observe(p,s,x) {
    const z=powerLoad(p,x);
    return result('Power delivered to load',z.out,'W','R = '+fmt(z.load)+' Ω, I = '+fmt(z.current)+' A, internal loss = '+fmt(z.loss)+' W, efficiency = '+fmt(100*z.eff,1)+'%. P = E²R/(R+r)² peaks at R = r with '+fmt(z.peak)+' W (bench load delivers '+fmt(s.power)+' W).');
  },
  draw(g,p,s,x) {
    const z=powerLoad(p,x);
    head(g,'Load Power vs. R/r','Power & Efficiency at Load');
    xy(g,40,161,206,93,'R/r','Output / W');
    const pos=v=>[40+206*v/6,161-93*powerLoad(p,v).out/z.peak];
    path(g,Array.from({length:73},(_,i)=>pos(i/12)),jade);
    const peak=pos(1), cur=pos(x);
    line(g,peak[0],peak[1],peak[0],161,{stroke:guide,'stroke-dasharray':'3 3'});
    dot(g,...peak,jade,3);dot(g,...cur,amber);txt(g,peak[0],178,'1',guide,11);txt(g,143,202,'Dashed line: R = r',guide,12);
    bar(g,309,58,217,'Load output',z.out,4*z.peak,jade,'W');
    bar(g,309,108,217,'Internal heat',z.loss,4*z.peak,amber,'W');
    bar(g,309,158,217,'Efficiency',100*z.eff,100,blue,'%');
  }
};

function inducedCharge(p,x) {
  const t=10*x/(100*p.speed);
  const a=electricity.induction.sample(p,0),b=electricity.induction.sample(p,t);
  // mV s / Ω = mC when flux is reported in mWb.
  return {t,a,b,q:-100*(b.flux-a.flux)/20};
}
const pulse={
  id:'induction-charge',title:'Total Charge Flowing Through the Meter',question:'Over the same magnet stroke, does moving faster push more total charge through the coil?',
  control:setting('Fraction of stroke completed','%',0,100,1,60),
  condition:'Accumulates from the start of the bench pole and direction. 100-turn coil, 20 Ω loop, neglecting self-inductance; clockwise viewed from the magnet is positive.',
  observe(p,s,x) {
    const z=inducedCharge(p,x);
    return result('Cumulative signed charge',z.q,'mC','Δt = '+fmt(z.t)+' s; single-turn flux moves from '+fmt(z.a.flux)+' to '+fmt(z.b.flux)+' mWb. q = ∫I dt = −NΔΦ/R. Speed alters pulse height and duration, but matching endpoints transfer equal charge. Bench gap = '+fmt(s.distance,1)+' cm.');
  },
  draw(g,p,s,x) {
    const z=inducedCharge(p,x),end=10/p.speed,endQ=inducedCharge(p,100).q;
    head(g,'Signed Area Under I–t','Flux Change to Endpoint');
    // The last path point represents the left-hand limit just before the magnet stops.
    const peak=Math.max(...Array.from({length:101},(_,i)=>Math.abs(electricity.induction.sample(p,end*i/101).current)));
    const graph=t=>[39+207*t/end,113-55*electricity.induction.sample(p,Math.min(t,end*(1-1e-10))).current/peak];
    const chosen=Array.from({length:51},(_,i)=>graph(z.t*i/50));
    const last=chosen[chosen.length-1];
    mark(g,'polygon',{points:[[39,113],...chosen,[last[0],113]].map(a=>a.join(',')).join(' '),fill:'#d7e9db'});
    arrow(g,35,113,256,113,{stroke:guide});arrow(g,39,174,39,42,{stroke:guide});
    txt(g,40,40,'I / mA',ink,11,'start');txt(g,248,134,'t / s',ink,11,'end');
    path(g,Array.from({length:81},(_,i)=>graph(end*i/80)),jade);
    line(g,246,graph(end)[1],246,113,{stroke:jade,'stroke-width':1});
    line(g,last[0],50,last[0],169,{stroke:amber,'stroke-dasharray':'3 3'});
    txt(g,139,191,'Full stroke '+fmt(end)+' s',guide,12);
    txt(g,420,58,'Start Φ = '+fmt(z.a.flux)+' mWb',blue);
    txt(g,420,88,'End Φ = '+fmt(z.b.flux)+' mWb',jade);
    const start=420,tip=start+100*z.q/Math.abs(endQ);
    line(g,316,133,523,133,{stroke:'#c7d4c9'});line(g,start,124,start,144,{stroke:guide});
    arrow(g,start,133,tip,133,{stroke:amber,'stroke-width':3});
    txt(g,420,171,'q = '+fmt(z.q)+' mC',amber);
    txt(g,420,196,'Right arrow = positive flow',guide,12);
  }
};

function reflected(p,s,x) {
  const n=p.primary/p.secondary, loadI=s.voltage/x;
  return {r:n*n*x,i2:loadI,i1:loadI/n,power:s.voltage*loadI};
}
const reflectedLoad={
  id:'transformer-load',title:'The Load "Seen" by the Primary Coil',question:'Keep the secondary resistor fixed and change turns ratio—what input resistance appears at the primary?',
  control:setting('Test secondary load R₂','Ω',10,300,5,100),
  condition:'Ideal transformer with purely resistive load, RMS AC quantities, neglecting winding loss and magnetizing current. Main bench load is fixed at 100 Ω.',
  observe(p,s,x) {
    const z=reflected(p,s,x);
    return result('Primary input resistance',z.r,'Ω','R_in = U₁/I₁ = (N₁/N₂)²R₂. Secondary current = '+fmt(1000*z.i2,2)+' mA, primary = '+fmt(1000*z.i1,2)+' mA; active power on both sides is '+fmt(z.power)+' W.');
  },
  draw(g,p,s,x) {
    const z=reflected(p,s,x);
    head(g,'Primary Input & Load','Load Reflected to Primary');
    rect(g,111,63,52,75,'none','#7a8781',5);rect(g,120,72,34,57,'none','#7a8781',3);
    for(const [left,n,color] of [[true,p.primary,amber],[false,p.secondary,jade]]){
      const count=Math.round(n/50);
      for(let i=0;i<count;i++){
        const cy=75+49*i/Math.max(1,count-1);
        mark(g,'path',{d:left?'M 119 '+cy+' q -25 5 0 10':'M 155 '+cy+' q 25 5 0 10',fill:'none',stroke:color,'stroke-width':2.4});
      }
    }
    path(g,[[155,75],[230,75],[230,88]],jade);path(g,[[155,134],[230,134],[230,120]],jade);
    rect(g,222,88,16,32,'#f0e1ce',amber);
    path(g,[[119,75],[55,75],[55,90]],blue);path(g,[[119,134],[55,134],[55,116]],blue);
    mark(g,'circle',{cx:55,cy:103,r:13,fill:'#edf1ef',stroke:blue});
    mark(g,'path',{d:'M 47 103 q 4 -9 8 0 t 8 0',fill:'none',stroke:blue,'stroke-width':1.4});
    txt(g,230,159,fmt(x)+' Ω',amber);txt(g,55,159,fmt(p.input)+' V',blue);
    txt(g,139,195,'Turns '+p.primary+' : '+p.secondary,ink);
    const max=Math.max(x,z.r)*300/x;
    bar(g,309,74,216,'Secondary R₂',x,max,amber,'Ω');
    bar(g,309,126,216,'Primary R_in',z.r,max,jade,'Ω');
    txt(g,418,183,'Ratio '+fmt(z.r/x)+' = (N₁/N₂)²',guide);
  }
};

function disturbed(p,x) {
  const threshold=x?(p.threshold-p.light)/x:0;
  const duty=x===0?Number(p.light<p.threshold):threshold<=-1?0:threshold>=1?1:.5+Math.asin(threshold)/Math.PI;
  return {duty,lux:f=>clamp(p.light+x*Math.sin(2*Math.PI*f),0,1000)};
}
const flicker={
  id:'sensor-duty',title:'Lamp On-Time Under Flickering Light',question:'With average illuminance fixed, does periodic shading make the comparator chatter on and off?',
  control:setting('Sinusoidal light amplitude','lx',0,500,5,150),
  condition:'Adds A sin(2πt/T) to current illuminance L, clamped to 0–1000 lx with T = 4 s. Zero-hysteresis comparator and instant relay; lamp lights only while L(t) < L₀.',
  observe(p,s,x) {
    const {duty}=disturbed(p,x);
    return result('Lamp on-time per cycle',4*duty,'s','Bench lamp current is '+fmt(s.current)+' mA. Duty cycle here is '+fmt(100*duty,1)+'%, drawing '+fmt(10*p.supply)+' mA when lit. Duty depends on time spent below threshold, not just starting illuminance.');
  },
  draw(g,p,s,x) {
    const z=disturbed(p,x),px=f=>51+467*f,py=l=>138-91*l/1000;
    txt(g,277,23,'Top: illuminance vs. threshold · Bottom: relay ON intervals',ink,14);
    xy(g,51,138,467,91,'','E / lx');
    const threshold=py(p.threshold);
    line(g,51,threshold,521,threshold,{stroke:amber,'stroke-dasharray':'5 4'});
    path(g,Array.from({length:101},(_,i)=>[px(i/100),py(z.lux(i/100))]),jade);
    txt(g,522,36,'Dashed threshold '+p.threshold+' lx',amber,12,'end');
    rect(g,51,163,467,15,'#e1e6df');
    // Split at the exact threshold crossings to preserve very short pulses.
    const boundaries=[0,1], level=x?(p.threshold-p.light)/x:0;
    if(x>0&&level>=-1&&level<=1) {
      const a=Math.asin(level)/(2*Math.PI);
      boundaries.push((a+1)%1,(1.5-a)%1);
    }
    boundaries.sort((a,b)=>a-b);
    for(let i=1;i<boundaries.length;i++){
      const a=boundaries[i-1],b=boundaries[i];
      if(b>a&&z.lux((a+b)/2)<p.threshold)rect(g,px(a),163,467*(b-a),15,jade);
    }
    txt(g,51,200,'0 s',guide,12);txt(g,518,200,'4 s',guide,12);
    txt(g,282,201,'Shaded: lamp ON, total '+fmt(4*z.duty)+' s',jade);
  }
};

function differential(p,s,x) {
  const other=electricity.lamp.sample({...p,voltage:x},s.t);
  const same=Math.abs(x-p.voltage)<1e-10;
  // R = Rc + kU⁰·⁶⁵; dI/dU = [Rc + (1−0.65)(R−Rc)] / R², valid at U=0 by continuity.
  const rc=3.8*p.coldRatio/p.ratedI, slope=s.resistance**2/(rc+.35*(s.resistance-rc));
  return {other,same,dR:same?slope:(x-p.voltage)/(other.current-s.current)};
}
const filamentSlope={
  id:'lamp-increment',title:'Static vs. Small-Signal Resistance',question:'Does ΔU/ΔI between two nearby points equal the single-point static resistance U/I?',
  control:setting('Second steady voltage','V',0,3.8,.05,2.65),
  condition:'Waits for filament thermal equilibrium after each change along the same steady-state curve. When points coincide, takes the tangent limit rather than an instantaneous cold/hot step.',
  observe(p,s,x) {
    const z=differential(p,s,x);
    return result(z.same?'Steady differential resistance':'Secant differential resistance',z.dR,'Ω','Point A: '+fmt(p.voltage)+' V, '+fmt(1000*s.current,2)+' mA; Point B: '+fmt(x)+' V, '+fmt(1000*z.other.current,2)+' mA. '+(z.same?'Points coincide, taking dU/dI.':'Secant takes ΔU/ΔI.')+' At A, '+(p.voltage?'static U/I = ':'cold limit = ')+fmt(s.resistance)+' Ω.');
  },
  draw(g,p,s,x) {
    const z=differential(p,s,x), px=v=>43+206*v/3.8,py=i=>163-98*i/p.ratedI;
    head(g,'Two Points on I–U Curve','Origin Chord vs. Local Slope');
    xy(g,43,163,206,98,'U / V','I / A');
    tick(g,146,163,'1.9');tick(g,43,65,fmt(p.ratedI),true);
    path(g,Array.from({length:51},(_,i)=>{const v=3.8*i/50;return [px(v),py(electricity.lamp.sample({...p,voltage:v},s.t).current)];}),jade);
    const a=[px(p.voltage),py(s.current)],b=[px(x),py(z.other.current)];
    path(g,[[43,163],a],blue,1.5,'4 3');
    if(z.same) {
      const v0=Math.max(0,x-.45),v1=Math.min(3.8,x+.45);
      path(g,[[px(v0),py(s.current+(v0-x)/z.dR)],[px(v1),py(s.current+(v1-x)/z.dR)]],amber);
    } else {
      path(g,[a,[b[0],a[1]],b],guide,1.2,'3 3');path(g,[a,b],amber,2.3);
    }
    dot(g,...a,blue,5);dot(g,...b,amber,3);
    txt(g,141,200,'Blue A: bench · Orange B: 2nd point',guide,12);
    txt(g,420,69,'ΔU = '+fmt(x-p.voltage)+' V',ink);
    txt(g,420,99,'ΔI = '+fmt((z.other.current-s.current)*1000)+' mA',ink);
    txt(g,420,138,'Static R at A = '+fmt(s.resistance)+' Ω',blue);
    txt(g,420,171,(z.same?'Tangent ':'Secant ')+fmt(z.dR)+' Ω',amber);
  }
};

function loadedMeter(p,x) {
  const open=p.supply*(p.polarity?-1:1), read=open*10/(10+x);
  const count=Math.round(Math.abs(read)*100);
  const display=(read<0&&count?'−':'')+(count/100).toFixed(2);
  return {open,read,display,error:100*x/(10+x)};
}
const loading={
  id:'dmm-loading',title:'Even a 10 MΩ Voltmeter Loads a Source',question:'When measuring a high-impedance source on DC V, how much lower is the reading than open-circuit voltage?',
  control:setting('Source internal resistance','MΩ',0,20,.1,2),
  condition:'Separate test circuit with source energized, meter in parallel across terminals, fixed to VΩ jack and 20 V DC range. Keeps bench supply voltage and lead polarity; no other parallel load.',
  observe(p,s,x) {
    const z=loadedMeter(p,x);
    return result('Voltage magnitude drop on connect',z.error,'%','Open-circuit voltage '+fmt(z.open)+' V drops to U = E·10/(10 + R_s) = '+fmt(z.read)+' V (R_s in MΩ). 20 V range displays '+z.display+' V; main bench reads '+s.dialText+'.');
  },
  draw(g,p,s,x) {
    const z=loadedMeter(p,x);
    head(g,'Source Driving Voltmeter','Terminal Voltage Magnitude');
    path(g,[[54,82],[90,82],[90,68],[139,68]],ink);
    rect(g,139,59,47,18,'#ead9c7',amber);
    path(g,[[186,68],[224,68],[224,93]],ink);
    path(g,[[224,127],[224,154],[54,154],[54,130]],ink);
    mark(g,'circle',{cx:54,cy:106,r:24,fill:'#eff2e9',stroke:blue});
    txt(g,54,104,'+',blue,14);txt(g,54,119,'−',blue,14);
    mark(g,'circle',{cx:224,cy:110,r:17,fill:'#edf4eb',stroke:jade});
    txt(g,224,115,'V',jade,15);txt(g,165,48,fmt(x)+' MΩ',amber,12);
    txt(g,140,194,'Meter input R = 10 MΩ',jade);
    bar(g,305,71,223,'Open-circuit |U|',Math.abs(z.open),p.supply,blue,'V');
    bar(g,305,124,223,'Loaded |U|',Math.abs(z.read),p.supply,jade,'V');
    txt(g,417,181,(p.polarity?'Reversed':'Normal')+' leads · Reads '+z.display+' V',ink);
  }
};

const electricProbes={
  capacitor:[energyMode],resistivity:[contacts,wireDiameter],emf:[matching],induction:[pulse],
  transformer:[reflectedLoad],sensor:[flicker],lamp:[filamentSlope],multimeter:[loading]
};

return {electricProbes};
})();
