modules["probe-mechanics.js"]=(()=>{
// All lengths and speeds used in equations are SI. Diagram coordinates are illustrative.
const {arrow, label, line, mark}=modules["insight-draw.js"];
const {simulate}=modules["physics.js"];

const rad = Math.PI / 180;
const green = '#226956', violet = '#76578c', amber = '#976319', grey = '#768b83';
const control = (label, unit, min, max, step, start) => ({label, unit, min, max, step, start});
const result = (label, value, unit, explain) => ({label, value, unit, explain});
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const fmt = (value, digits = 2) => (Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value).toFixed(digits);
function dot(svg, x, y, radius, fill) {
  return mark(svg, 'circle', {cx:x, cy:y, r:radius, fill});
}
function caption(svg, x, y, text, color=green, anchor='start') {
  return label(svg, x, y, text, {fill:color,'text-anchor':anchor,'font-size':14});
}
function guideLine(svg, x1, y1, x2, y2) {
  return line(svg,x1,y1,x2,y2,{stroke:grey,'stroke-width':1,'stroke-dasharray':'4 4'});
}
function rule(svg, x1, x2, y, ticks=10) {
  line(svg,x1,y,x2,y,{stroke:grey});
  for(let i=0;i<=ticks;i++){
    const x=x1+(x2-x1)*i/ticks;
    line(svg,x,y,x,y+(i%5===0?8:4),{stroke:grey,'stroke-width':1});
  }
}
function ballOnString(svg, cx, cy, radius, angle, color) {
  const x=cx+radius*Math.sin(angle),y=cy+radius*Math.cos(angle);
  line(svg,cx,cy,x,y,{stroke:color,'stroke-width':2.5});
  dot(svg,cx,cy,3,grey);
  dot(svg,x,y,7,color);
  return {x,y};
}

// Keep this counterfactual from repeatedly invalidating the main pendulum's shape cache.
let timedAngle, unitPeriod;
function timedPeriod(p,angle){
  if(timedAngle!==angle){
    unitPeriod=simulate('pendulum',{length:1,gravity:1,angle},0).period;
    timedAngle=angle;
  }
  return unitPeriod*Math.sqrt(p.length/p.gravity);
}
const pendulumPeriod = {
  id:'period-bias', title:'How Does a Large Release Angle Bias g?',
  question:'If you time the real period and plug it into the small-angle formula, which way does g shift?',
  control:control('Test release angle','°',5,45,1,25),
  condition:'Holds the bench length and local g fixed. Virtual stopwatch times ten complete swings released from rest at the test angle, neglecting air drag and reaction error.',
  observe(p,s,x){
    const period=timedPeriod(p,x);
    const measured=4*Math.PI**2*p.length/period**2;
    return result('Small-angle formula g',measured,'m/s²',
      '10 periods = '+fmt(10*period,3)+' s, T = '+fmt(period,4)+' s. Compared with true '+fmt(p.gravity)+' m/s², this underestimates g by '+fmt(100*(1-measured/p.gravity))+'%.');
  },
  draw(svg,p,s,x){
    const period=timedPeriod(p,x);
    guideLine(svg,134,31,134,159);
    ballOnString(svg,134,31,110,p.angle*rad,grey);
    ballOnString(svg,134,31,110,x*rad,green);
    caption(svg,28,178,'Bench angle '+fmt(p.angle,0)+'°',grey);
    caption(svg,28,200,'Test angle '+fmt(x,0)+'°',green);
    const small=2*Math.PI*Math.sqrt(p.length/p.gravity);
    const limit=10*period*1.06;
    caption(svg,259,38,'Same length · 10-period timing');
    [[small,'Small-angle',violet],[period,'Actual swing',green]].forEach(([t,name,color],i)=>{
      const y=75+63*i, end=264+243*(10*t/limit);
      caption(svg,259,y,name+'  '+fmt(10*t,3)+' s',color);
      line(svg,264,y+16,end,y+16,{stroke:color,'stroke-width':4});
      for(let j=0;j<=10;j++)dot(svg,264+(end-264)*j/10,y+16,2.3,color);
    });
    caption(svg,259,196,'Each gap between dots = 1 period',grey);
  }
};

function radialLoad(p,s,advance){
  const instant=simulate('pendulum',p,s.t+s.period*advance/100);
  const radialWeight=p.gravity*Math.cos(instant.angle*rad);
  const curvature=instant.speed**2/p.length;
  return {instant,radialWeight,curvature,load:radialWeight+curvature};
}
const pendulumTension = {
  id:'radial-load',title:'How Much Does Tension Exceed Weight?',
  question:'At the lowest point and turning points, can string tension always be replaced by mg?',
  control:control('Advance from bench time','% period',0,100,1,25),
  condition:'Starts from the current bench time and samples along the same ideal swing. Inextensible string; displays force per unit mass with radial positive toward the pivot.',
  observe(p,s,x){
    const v=radialLoad(p,s,x);
    return result('Tension / bob mass',v.load,'N/kg','T/m = g cosθ + v²/L. Radial weight magnitude is '+fmt(v.radialWeight)+' N/kg; curved motion requires an extra '+fmt(v.curvature)+' N/kg.');
  },
  draw(svg,p,s,x){
    const v=radialLoad(p,s,x), ang=v.instant.angle*rad;
    const b=ballOnString(svg,145,28,111,ang,grey);
    const u=Math.sin(ang),w=Math.cos(ang);
    arrow(svg,b.x,b.y,b.x-70*u,b.y-70*w,{stroke:green,'stroke-width':3});
    arrow(svg,b.x,b.y,b.x,b.y+43,{stroke:amber,'stroke-width':2.5});
    caption(svg,25,194,'+ toward pivot · arrows = dir.');
    caption(svg,279,47,'Radial weight g cosθ',amber);
    caption(svg,279,105,'Centripetal accel. v²/L',violet);
    const scale=185/(p.gravity*(3-2*Math.cos(p.angle*rad)));
    line(svg,282,67,282+scale*v.radialWeight,67,{stroke:amber,'stroke-width':8});
    line(svg,282,124,282+scale*v.curvature,124,{stroke:violet,'stroke-width':8});
    caption(svg,279,165,'Angle '+fmt(v.instant.angle,1)+'° · Speed '+fmt(v.instant.speed)+' m/s');
    caption(svg,279,193,'Sum of both bars = T/m',grey);
  }
};

function strobe(p,s,x){
  const end=Math.sqrt(2*p.height/p.gravity),dt=end*x/100;
  const center=clamp(s.t,dt,end-dt);
  const points=[center-dt,center,center+dt].map(t=>({t,x:p.speed*t,drop:p.gravity*t*t/2}));
  return {end,dt,points};
}
const projectile = {
  id:'flash-second-difference',title:'Reading g From Three Strobe Frames',
  question:'With equal horizontal spacing across three frames, how much farther does the ball drop in the second span?',
  control:control('Flash interval (% of flight)','%',5,45,1,25),
  condition:'No air resistance. Takes three equal-time exposures near the bench clock, shifting all three into the flight window if they hit launch or impact. Axes scale independently.',
  observe(p,s,x){
    const {dt,points:[a,b,c]}=strobe(p,s,x);
    const difference=(c.drop-b.drop)-(b.drop-a.drop);
    return result('Difference of adjacent drops',100*difference,'cm','Both horizontal spans equal '+fmt(p.speed*dt,3)+' m. Dividing the vertical second difference by (Δt)² gives '+fmt(difference/dt**2,3)+' m/s².');
  },
  draw(svg,p,s,x){
    const {end,dt,points}=strobe(p,s,x);
    const px=t=>35+305*t/end,py=d=>37+130*d/p.height;
    let d='';
    for(let i=0;i<=40;i++){const t=end*i/40;d+=(i?' L ':'M ')+px(t)+' '+py(p.gravity*t*t/2);}
    mark(svg,'path',{d,fill:'none',stroke:grey,'stroke-width':2});
    rule(svg,32,349,171);
    points.forEach((v,i)=>{
      const x1=px(v.t),y1=py(v.drop);
      guideLine(svg,x1,y1,354,y1);dot(svg,x1,y1,4.7,i===1?violet:green);
      caption(svg,x1,y1-9,'ABC'[i],green,'middle');
    });
    for(let i=0;i<2;i++){
      const from=points[i].drop,to=points[i+1].drop;
      arrow(svg,365+12*i,py(from),365+12*i,py(to),{stroke:i?green:violet});
      caption(svg,392,72+i*45,(i?'BC  ':'AB  ')+fmt(100*(to-from),2)+' cm',i?green:violet);
    }
    caption(svg,35,203,'Flash interval Δt = '+fmt(dt,3)+' s');
  }
};

function section(p,x){
  const q=x/100,omega=Math.sqrt(p.k/p.mass),vmax=omega*p.amplitude;
  return {q,omega,vmax,v:vmax*Math.sqrt(Math.max(0,1-q*q)),gap:2*(Math.PI-Math.acos(q))/omega};
}
const spring = {
  id:'phase-section',title:'Why Two Velocities at One Position?',
  question:'Place a virtual photogate at one spot in the oscillation—what two velocities appear in one cycle?',
  control:control('Gate position (% of +A)','%',-100,100,1,40),
  condition:'Equilibrium is zero, downward positive, and the photogate is infinitely narrow. Phase space is normalized by A and ωA so ideal SHM forms a circle.',
  observe(p,s,x){
    const v=section(p,x);
    return result('Speed at gate position',v.v,'m/s',
      Math.abs(x)===100?'At a turning point the mass pauses instantaneously before reversing, so both branches merge.':
      'Signed gate velocities are −'+fmt(v.v,3)+' and +'+fmt(v.v,3)+' m/s. Negative-to-positive return takes '+fmt(v.gap,3)+' s; both share acceleration '+fmt(-(v.omega**2)*p.amplitude*v.q,3)+' m/s².');
  },
  draw(svg,p,s,x){
    const v=section(p,x),cx=159,cy=101,r=69;
    line(svg,cx-r-15,cy,cx+r+15,cy,{stroke:grey});line(svg,cx,cy-r-12,cx,cy+r+12,{stroke:grey});
    mark(svg,'circle',{cx,cy,r,fill:'none',stroke:grey,'stroke-width':1.8});
    const gate=cx+r*v.q, dy=r*v.v/v.vmax;
    guideLine(svg,gate,cy-r-7,gate,cy+r+7);
    dot(svg,gate,cy+dy,5,violet);dot(svg,gate,cy-dy,5,green);
    dot(svg,cx+r*s.displacement/p.amplitude,cy-r*s.velocity/v.vmax,3.5,amber);
    caption(svg,178,29,'v/(ωA)',grey);caption(svg,245,104,'x/A',grey);
    caption(svg,307,54,'Gate x = '+fmt(p.amplitude*v.q,3)+' m');
    caption(svg,307,89,'Positive v = +'+fmt(v.v,3)+' m/s',green);
    caption(svg,307,122,'Negative v = −'+fmt(v.v,3)+' m/s',violet);
    caption(svg,307,162,'Gold dot = bench state',amber);
    caption(svg,37,203,'Phase plot: horizontal = x/A, vertical = signed v/(ωA).');
  }
};

function tapePair(p,s,x){
  const f=p.tapeFrequency||50;
  const last=Math.floor((2*3.1/(p.initial+Math.sqrt(p.initial**2+2*p.acceleration*3.1)))*f+1e-8);
  const ticks=clamp(Math.round(p.interval*f),1,last);
  const end=clamp(Math.floor(s.t*f+1e-8),ticks,last);
  const begin=end-ticks;
  const time=(begin+(end-begin)*x/100)/f;
  const pos=t=>p.initial*t+p.acceleration*t*t/2;
  const a=pos(begin/f),b=pos(end/f),mean=(b-a)/((end-begin)/f);
  return {f,ticks,begin,end,time,pos,a,b,mean,bias:mean-(p.initial+p.acceleration*time)};
}
const instantVelocity = {
  id:'time-assignment',title:'Which Timestamp Fits Average Velocity?',
  question:'Assigning one tape segment\'s average speed to A, B, or in between—how big is the systematic bias?',
  control:control('Assigned timestamp along AB','%',0,100,1,80),
  condition:'Uses the complete ticker segment nearest the bench clock (or the first segment at t = 0). A and B are true dot times while the label moves continuously; ruler estimation error neglected.',
  observe(p,s,x){
    const v=tapePair(p,s,x);
    return result('Mean speed minus tagged v(t)',v.bias,'m/s','v̄ = '+fmt(v.mean,3)+' m/s at tagged t = '+fmt(v.time,3)+' s. Bias = a(½ − fraction)Δt; under uniform acceleration, tagging the time midpoint gives zero bias.');
  },
  draw(svg,p,s,x){
    const v=tapePair(p,s,x), map=z=>48+459*(z-v.a)/(v.b-v.a);
    mark(svg,'rect',{x:31,y:72,width:495,height:47,rx:4,fill:'#e7e7d7',stroke:grey});
    for(let i=v.begin;i<=v.end;i++){dot(svg,map(v.pos(i/v.f)),95,i===v.begin||i===v.end?4:2.3,green);}
    const cursor=map(v.pos(v.time)),mid=map(v.pos((v.begin+v.end)/(2*v.f)));
    arrow(svg,cursor,42,cursor,81,{stroke:violet});
    arrow(svg,mid,144,mid,109,{stroke:amber});
    caption(svg,34,33,'Purple: assigned timestamp',violet);
    caption(svg,34,164,'Gold: time midpoint (lags spatial midpoint when accelerating)',amber);
    caption(svg,34,199,'A  '+fmt(v.a*100,2)+' cm');caption(svg,513,199,'B  '+fmt(v.b*100,2)+' cm',green,'end');
  }
};

function rulerPair(p,s,error){
  const secondMass=p.mass===0?100:0;
  const secondForce=secondMass*9.8/1000;
  const secondLength=p.natural+100*secondForce/p.stiffness;
  return {secondMass,secondForce,lengths:[s.length+error,secondLength+error],ideal:[s.length,secondLength]};
}
const hooke = {
  id:'ruler-zero',title:'Can a Zero-Offset Ruler Still Measure k?',
  question:'If both length readings shift by the same offset, how do single-reading force and ΔF/ΔL change?',
  control:control('Ruler zero offset','cm',-3,3,.1,1),
  condition:'Fixes the real apparatus and true natural length. Reads the bench load and unloaded state (or 100 g if already unloaded) using the same virtual ruler with a fixed zero offset.',
  observe(p,s,x){
    const v=rulerPair(p,s,x),k=(s.force-v.secondForce)/((v.lengths[0]-v.lengths[1])/100);
    return result('Force bias using true L₀',p.stiffness*x/100,'N','Using F = k(L_read − L₀) folds the fixed offset into force. Still, the difference between readings stays '+fmt(v.lengths[0]-v.lengths[1],3)+' cm, keeping ΔF/ΔL = '+fmt(k,2)+' N/m.');
  },
  draw(svg,p,s,x){
    const v=rulerPair(p,s,x),lo=Math.min(...v.ideal)-4,hi=Math.max(...v.ideal)+4;
    const position=n=>62+341*(n-lo)/(hi-lo);
    for(let i=0;i<2;i++){
      const y=64+85*i;
      caption(svg,31,y-24,(i?'Ref.  '+v.secondMass:'Bench  '+p.mass)+' g');
      rule(svg,58,408,y);guideLine(svg,position(v.ideal[i]),y-16,position(v.ideal[i]),y+13);
      arrow(svg,position(v.lengths[i]),y-23,position(v.lengths[i]),y-1,{stroke:violet});
      caption(svg,424,y+5,fmt(v.lengths[i],2)+' cm',violet);
    }
    caption(svg,31,202,'Dashed: true length · Purple arrow: ruler reading',grey);
  }
};

function projectedForces(p,angle){
  return {a:p.first*Math.cos(angle*rad),b:p.second*Math.cos((p.angle-angle)*rad)};
}
const forceAddition = {
  id:'rotating-axis',title:'Measuring Resultant Along Any Axis',
  question:'Rotate a directed axis by any angle—do the two component projections still sum to the resultant projection?',
  control:control('Axis angle from F₁','°',-180,180,1,90),
  condition:'Both bench forces and their included angle stay fixed; only the virtual projection axis rotates. Positive along the axis arrow, negative opposite.',
  observe(p,s,x){
    const {a,b}=projectedForces(p,x);
    return result('Resultant projection on axis',a+b,'N','F₁ projection = '+fmt(a,3)+' N, F₂ projection = '+fmt(b,3)+' N. Their algebraic sum equals the resultant\'s projection on this axis.');
  },
  draw(svg,p,s,x){
    const cx=139,cy=105,scale=65/Math.max(p.first,p.second,s.resultant);
    const u=Math.cos(x*rad),v=-Math.sin(x*rad), {a,b}=projectedForces(p,x);
    guideLine(svg,cx-78*u,cy-78*v,cx+78*u,cy+78*v);
    arrow(svg,cx,cy,cx+82*u,cy+82*v,{stroke:amber,'stroke-width':3.5});
    arrow(svg,cx,cy,cx+scale*p.first,cy,{stroke:green});
    arrow(svg,cx,cy,cx+scale*p.second*Math.cos(p.angle*rad),cy-scale*p.second*Math.sin(p.angle*rad),{stroke:violet});
    dot(svg,cx,cy,4,grey);
    [[a,'F₁',green],[b,'F₂',violet],[a+b,'Net',amber]].forEach(([q,name,color],i)=>{
      const y=53+i*48, origin=385,k=112/(p.first+p.second);
      caption(svg,255,y+5,name,color);line(svg,origin,y-7,origin,y+7,{stroke:grey});
      arrow(svg,origin,y,origin+k*q,y,{stroke:color,'stroke-width':3});
      if(Math.abs(q)<1e-9)dot(svg,origin,y,3,color);
    });
    caption(svg,30,200,'Gold arrow = +axis',amber);caption(svg,260,200,'Left −, right + · shared force scale',grey);
  }
};

function coast(p,dt){
  const tilt=(p.tilt??2)*rad;
  const gAlong=9.8*Math.sin(tilt), friction=9.8*Math.tan(2*rad)*Math.cos(tilt);
  const right=.35*dt+(gAlong-friction)*dt**2/2;
  const left=-.35*dt+(gAlong+friction)*dt**2/2;
  return {right,left,mid:(left+right)/2,gAlong,friction};
}
const newton = {
  id:'bidirectional-coast',title:'Separating Gravity & Drag by Two Pushes',
  question:'Push a cart uphill and downhill from the same mark—why does the midpoint reveal track tilt?',
  control:control('Shared reading time after push','s',.02,.25,.01,.20),
  condition:'Keeps the bench track tilt; both virtual runs disconnect the pull and launch at 0.35 m/s in opposite directions using the same drag model. Neither reverses within the window. Downhill is positive.',
  observe(p,s,x){
    const q=coast(p,x);
    return result('Midpoint offset of two runs',q.mid*1000,'mm','Downhill displacement = '+fmt(1000*q.right,2)+' mm, uphill = '+fmt(1000*q.left,2)+' mm. Averaging cancels initial velocity and opposing friction, leaving ½g sinθ·t².');
  },
  draw(svg,p,s,x){
    const q=coast(p,x),origin=286,k=1600;
    for(let i=0;i<2;i++){
      const y=62+62*i;
      caption(svg,27,y-15,i?'Uphill push':'Downhill push',i?violet:green);
      rule(svg,88,495,y);guideLine(svg,origin,y-24,origin,y+4);
      const pos=origin+k*(i?q.left:q.right);
      mark(svg,'rect',{x:pos-9,y:y-16,width:18,height:12,rx:3,fill:i?violet:green});
      dot(svg,pos-5,y-3,2.8,grey);dot(svg,pos+5,y-3,2.8,grey);
    }
    const l=origin+k*q.left,r=origin+k*q.right,m=origin+k*q.mid;
    line(svg,l,162,r,162,{stroke:grey});dot(svg,l,162,3,violet);dot(svg,r,162,3,green);
    arrow(svg,m,187,m,163,{stroke:amber});
    caption(svg,31,205,'Dashed: shared start · Gold: midpoint · same scale',grey);
  }
};

const mechanicalEnergy = {
  id:'potential-datum',title:'Shifting the Zero-Potential Reference',
  question:'If the zero-PE plane moves above the ball, can mechanical energy turn negative? What about energy loss?',
  control:control('Zero plane (% of release h)','%',-50,100,1,50),
  condition:'Freezes and compares the release point against the current bench state from the same drop. Ground remains true height zero; only the gravitational PE datum shifts. Tape drag stays unchanged.',
  observe(p,s,x){
    const offset=p.mass*p.gravity*p.height*x/100;
    return result('Current E on new datum',s.energy-offset,'J','Release mechanical energy on the new datum is '+fmt(p.mass*p.gravity*p.height-offset,3)+' J. Both states shift by −mg·h₀, so mechanical loss stays '+fmt(Math.max(0,s.loss),3)+' J.');
  },
  draw(svg,p,s,x){
    const y=h=>138-96*h/p.height,ref=p.height*x/100,erg=p.mass*p.gravity*p.height;
    const before=erg*(1-x/100),after=s.energy-erg*x/100;
    guideLine(svg,121,32,121,181);
    line(svg,30,138,214,138,{stroke:grey});caption(svg,30,157,'Ground',grey);
    const refy=y(ref);
    line(svg,30,refy,214,refy,{stroke:violet,'stroke-dasharray':'5 3'});
    mark(svg,'circle',{cx:121,cy:y(p.height),r:8,fill:'none',stroke:grey,'stroke-width':2});
    dot(svg,121,y(s.height),6,green);
    caption(svg,232,37,'Mechanical energy on same datum');
    [[before,'Release',grey],[after,'Current',green]].forEach(([energy,name,color],i)=>{
      const bar=68+61*i,origin=283,scale=144/erg;
      caption(svg,232,bar,name,color);
      line(svg,origin,bar+14,origin+energy*scale,bar+14,{stroke:color,'stroke-width':6});
      line(svg,origin,bar+7,origin,bar+21,{stroke:grey});
      caption(svg,469,bar,fmt(energy,2)+' J',color);
    });
    caption(svg,30,207,'Purple dashed: zero-PE plane',violet);
    caption(svg,232,192,'Bar going left = negative',grey);
  }
};

function velocityChord(p,s,x){
  const sweep=x*rad, dt=sweep/p.omega, speed=p.radius*p.omega;
  return {sweep,dt,speed,mid:s.t*p.omega,delta:2*speed*Math.sin(sweep/2)};
}
const centripetal = {
  id:'velocity-chord',title:'Centripetal Acceleration From Two Arrows',
  question:'Speed is constant in circular motion. Bring two tangent velocity arrows together—what does Δv/Δt give?',
  control:control('Arc central angle','°',2,180,1,90),
  condition:'Centers the chosen arc on the current bench phase at constant angular speed. Left shows positions; right translates both velocity vectors to a common origin on its own scale.',
  observe(p,s,x){
    const q=velocityChord(p,s,x);
    return result('Average |a| over arc',q.delta/q.dt,'m/s²','|Δv| = '+fmt(q.delta,3)+' m/s, Δt = '+fmt(q.dt,3)+' s. Shrinking the arc drives average acceleration to instantaneous ω²r = '+fmt(s.acceleration,3)+' m/s².');
  },
  draw(svg,p,s,x){
    const q=velocityChord(p,s,x),cx=135,cy=105,r=54,ox=388,oy=109;
    const endpoints=[q.mid-q.sweep/2,q.mid+q.sweep/2];
    mark(svg,'circle',{cx,cy,r,fill:'none',stroke:grey,'stroke-width':1.7});
    dot(svg,cx,cy,3,grey);dot(svg,ox,oy,3,grey);
    const tips=endpoints.map((a,i)=>{
      const px=cx+r*Math.cos(a),py=cy-r*Math.sin(a),dx=-Math.sin(a),dy=-Math.cos(a);
      const color=i?green:violet;
      line(svg,cx,cy,px,py,{stroke:color,'stroke-dasharray':'4 3'});
      dot(svg,px,py,4,color);arrow(svg,px,py,px+29*dx,py+29*dy,{stroke:color});
      const tx=ox+65*dx,ty=oy+65*dy;
      arrow(svg,ox,oy,tx,ty,{stroke:color,'stroke-width':2.7});
      return {x:tx,y:ty};
    });
    arrow(svg,tips[0].x,tips[0].y,tips[1].x,tips[1].y,{stroke:amber,'stroke-width':3.4});
    caption(svg,38,200,'Tangent v · purple then green',grey);
    caption(svg,293,200,'Gold Δv: earlier tip to later tip',amber);
  }
};

function collisionFrames(p,x){
  const m1=p.firstMass,m2=p.secondMass,m=m1+m2,ui=p.initial;
  const center=m1*ui/m,frame=center*x/100;
  const before=[ui-frame,-frame];
  const after=[(m1-m2)*ui/m-frame,2*m1*ui/m-frame];
  return {m1,m2,center,frame,before,after,total:m1*before[0]+m2*before[1]};
}
const momentum = {
  id:'moving-observer',title:'Watching a Collision From a Moving Cart',
  question:'Total momentum is positive on the ground. Ride with the center of mass—how does momentum stay conserved?',
  control:control('Observer speed (% of v_cm)','%',0,160,1,100),
  condition:'Rightward is positive along the track; observer glides at constant velocity relative to ground. Compares instants just before and after an ideal 1D elastic collision via v′ = v − u.',
  observe(p,s,x){
    const q=collisionFrames(p,x);
    return result('System momentum in observer frame',q.total,'kg·m/s','Observer speed u = '+fmt(q.frame,3)+' m/s. Both pre- and post-impact totals equal p_ground − (m₁+m₂)u; in the CM frame the two momenta stay equal and opposite.');
  },
  draw(svg,p,s,x){
    const q=collisionFrames(p,x);
    const vals=[...q.before,...q.after],scale=58/Math.max(p.initial,...vals.map(v=>Math.abs(v)));
    caption(svg,24,31,'Arrows: velocities relative to observer · shared scale');
    const actual=s.t+1e-10>=1.06/p.initial?'post-impact':'pre-impact';
    [q.before,q.after].forEach((row,i)=>{
      const y=80+70*i;
      caption(svg,25,y+5,i?'After':'Before');
      row.forEach((vel,j)=>{
        const cx=j?365:169,color=j?violet:green;
        mark(svg,'rect',{x:cx-18,y:y+3,width:36,height:12,rx:3,fill:color});
        dot(svg,cx-11,y+17,3,grey);dot(svg,cx+11,y+17,3,grey);
        if(Math.abs(vel)>1e-10)arrow(svg,cx,y-1,cx+scale*vel,y-1,{stroke:color,'stroke-width':3});
        else dot(svg,cx,y-1,3,color);
        caption(svg,cx,y-13,fmt(vel,3)+' m/s',color,'middle');
      });
    });
    caption(svg,25,202,'Bench is '+actual+' · CM ground speed '+fmt(q.center,3)+' m/s',grey);
  }
};

const testDuration=.30;
function frictionStarts(p,launch){
  const threshold=p.mass*9.8*p.coefficient,kinetic=.8*threshold;
  const slidingA=(p.pull-kinetic)/p.mass;
  const movingTime=slidingA<0?Math.min(testDuration,-launch/slidingA):testDuration;
  const moving=launch*movingTime+slidingA*movingTime**2/2;
  const resting=p.pull>threshold ? slidingA*testDuration**2/2 : 0;
  return {threshold,kinetic,slidingA,moving,resting,final:Math.max(0,launch+slidingA*movingTime)};
}
const friction = {
  id:'two-initial-states',title:'Same Pull, Two Starting States',
  question:'Apply the same pull to an already sliding block and a resting block—do they end up at the same spot?',
  control:control('Initial speed of sliding block','m/s',.05,1.50,.05,.40),
  condition:'Two identical blocks start at the same mark: one released from rest, one nudged right, both under the bench pull for 0.30 s. If the sliding block stops first, static friction applies again. μₖ = 0.8μₛ.',
  observe(p,s,x){
    const q=frictionStarts(p,x);
    return result('Position lead at 0.30 s',100*(q.moving-q.resting),'cm','Sliding block final speed = '+fmt(q.final,3)+' m/s. '+
      (p.pull>q.threshold?'Pull exceeds max static friction, so both experience kinetic friction.':p.pull>q.kinetic?'Pull lies between kinetic and max static friction: the resting block stays put while the sliding block accelerates.':Math.abs(p.pull-q.kinetic)<1e-10?'Pull just balances kinetic friction: the resting block stays put while the sliding block glides steadily.':'Pull is below kinetic friction: the resting block stays put while the sliding block slows down.'));
  },
  draw(svg,p,s,x){
    const q=frictionStarts(p,x),scale=326/Math.max(.12,q.moving,q.resting);
    [q.resting,q.moving].forEach((z,i)=>{
      const y=75+70*i;
      caption(svg,25,y-23,i?'Nudged right':'From rest',i?violet:green);
      rule(svg,105,486,y);guideLine(svg,124,y-29,124,y+5);
      const pos=124+z*scale, color=i?violet:green;
      mark(svg,'rect',{x:pos-12,y:y-16,width:24,height:16,rx:2,fill:color});
      caption(svg,491,y-14,fmt(z*100,1)+' cm',color,'end');
    });
    caption(svg,25,193,'Dashed: shared start · Both rulers share adaptive scale',grey);
  }
};

const mechanicsProbes = {
  pendulum:[pendulumPeriod,pendulumTension],projectile:[projectile],spring:[spring],
  instantVelocity:[instantVelocity],hooke:[hooke],forceAddition:[forceAddition],newton:[newton],
  mechanicalEnergy:[mechanicalEnergy],centripetal:[centripetal],momentum:[momentum],friction:[friction]
};

return {mechanicsProbes};
})();
