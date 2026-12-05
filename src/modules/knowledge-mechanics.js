modules["knowledge-mechanics.js"]=(()=>{
const {cosineTurns}=modules["knowledge-math.js"];
const {mark, line, arrow, label}=modules["insight-draw.js"];

const green='#236c57', brown='#9a552d', blue='#386b91', ink='#30483e', pale='#e0eade', faint='#a2b4a8';
const degree=Math.PI/180;
const show=n=>Number(n.toFixed(4)).toString().replace('-','−');
const text=(s,x,y,t,c=ink,anchor='middle')=>label(s,x,y,t,{fill:c,'font-size':12,'text-anchor':anchor});
const stroke=(s,x,y,u,v,c=ink,w=1.8)=>line(s,x,y,u,v,{stroke:c,'stroke-width':w});
const vector=(s,x,y,u,v,c=green)=>arrow(s,x,y,u,v,{stroke:c,'stroke-width':2.8});
const rect=(s,x,y,width,height,fill=pale,c=ink)=>mark(s,'rect',{x,y,width,height,rx:2,fill,stroke:c,'stroke-width':1.5});
const dot=(s,cx,cy,r=4,fill=green)=>mark(s,'circle',{cx,cy,r,fill});
const poly=(s,pts,fill='none',color=green)=>mark(s,fill==='none'?'polyline':'polygon',{
  points:pts.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' '),fill,stroke:color,'stroke-width':2,'stroke-linejoin':'round'
});
function track(s,yy=120){stroke(s,28,yy,453,yy);for(let n=34;n<451;n+=21)stroke(s,n,yy,n-5,yy+5,faint,1);}
function cart(s,x,yy=120,color=pale,w=38){rect(s,x-w/2,yy-24,w,16,color);dot(s,x-w*.29,yy-5,5,ink);dot(s,x+w*.29,yy-5,5,ink);}
function bracket(s,x1,x2,y,t,c=brown){
  stroke(s,x1,y,x2,y,c,1.5);[x1,x2].forEach(x=>stroke(s,x,y-4,x,y+4,c,1.5));text(s,(x1+x2)/2,y+16,t,c);
}
function dial(s,cx,cy,r,fraction,t,unit=''){
  mark(s,'circle',{cx,cy,r,fill:'#f3f4e9',stroke:ink,'stroke-width':1.6});
  const pos=(f,radius)=>[cx+radius*Math.sin(f*2*Math.PI),cy-radius*Math.cos(f*2*Math.PI)];
  for(let i=0;i<12;i++)stroke(s,...pos(i/12,r-4),...pos(i/12,r),ink,1);
  vector(s,cx,cy,...pos(fraction,r-7),brown);dot(s,cx,cy,2,ink);
  text(s,cx,cy+r+16,t+unit);
}
function coil(s,x1,y1,x2,y2,color=ink){
  const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1,pts=[[x1,y1]];
  for(let i=1;i<16;i++){const f=i/16,h=i%2?5:-5;pts.push([x1+dx*f-h*dy/d,y1+dy*f+h*dx/d]);}
  pts.push([x2,y2]);poly(s,pts,'none',color);
}
function graph(s,tMax,yMin,yMax,axis,unit){
  const X=t=>53+350*t/tMax,Y=y=>146-109*(y-yMin)/(yMax-yMin);
  for(let i=0;i<=4;i++){const t=tMax*i/4;stroke(s,X(t),37,X(t),146,'#d1ded3',1);text(s,X(t),162,show(t));}
  const zero=Y(0);vector(s,49,zero,420,zero,ink);vector(s,53,149,53,28,ink);
  text(s,43,42,show(yMax),ink,'end');if(yMin!==0)text(s,43,147,show(yMin),ink,'end');
  text(s,13,21,unit,ink,'start');text(s,450,zero+3,axis,ink,'end');
  return {X,Y,curve(fn,to=tMax,col=green){poly(s,Array.from({length:43},(_,i)=>[X(to*i/42),Y(fn(to*i/42))]),'none',col);}};
}
function block(s,x,y,w,h,title){rect(s,x,y,w,h);text(s,x+w/2,y+h/2+4,title);}
const chapters=['Describing Motion','Uniformly Accelerated Linear Motion','Interactions & Forces','Laws of Motion','Measurement & Units'];
function entry(id,ch,name,formula,terms,condition,observe,lab,title,axis,range,out,calc,principle,steps,painter){
  const [min,max,step,start]=range;
  return {id:'b1-'+id,rig:rigs[id],book:'Core Physics I',chapter:chapters[ch],name,formula,terms,condition,observe,lab,
    spec:{title,axis,min,max,step,start,out,calc,principle,observe},operation:{steps:steps.split('|'),
      draw(s,x,y,spec,phase,reference){
        painter(s,x,y,phase);
        stroke(s,18,170,462,170,'#c7d4c8',1);
        text(s,19,189,['Setup','Operate','Compare'][phase],green,'start');
        text(s,459,189,phase===2&&reference?'Ref '+show(reference.y)+' · Now '+show(y):spec.out+' = '+show(y),ink,'end');
      }
    }};
}
const labs={motion:'instantVelocity',energy:'mechanicalEnergy',force:'forceAddition',spring:'hooke',newton:'newton',friction:'friction',measure:'lengthTools'};
const fall=t=>4.9*t*t;
const readings=[10.22,10.18,10.21,10.19,10.20,10.23,10.17,10.20];
const mean=n=>readings.slice(0,n).reduce((a,b)=>a+b,0)/n;


function rig(type,note,axes){
  return {type,note,pose(x,y,spec){const [a,b]=axes(x,y,spec);return {a,b};}};
}
const norm=(x,lo,hi)=>(x-lo)/(hi-lo);
const plot=(note,xMax,yMin,yMax,xMin=0)=>rig('plot',note,(x,y)=>[norm(x,xMin,xMax),norm(y,yMin,yMax)]);
const rigs={
  reference:rig('track','Both carts start at the same position; markers show ground displacements of A and B over 2 s.',v=>[5/8,v/8]),
  particle:plot('The coordinate table plots route length against train-to-route ratio; the train stays 100 m long.',2000,5,50,200),
  interval:rig('measure','Two vernier cursors act as time markers pointing to start and end instants on a 0 to 12 s scale.',t=>[3/12,t/12]),
  path:rig('track','Marks the starting point and post-turnaround endpoint on a position scale from −3 m to +6 m.',r=>[1/3,(9-r)/9]),
  average:plot('Horizontal axis: stop duration; vertical axis: overall average velocity including waiting time.',6,0,2/3),
  instant:plot('Horizontal axis: sampling window; vertical axis: window average velocity, approaching 4 m/s as the window shrinks.',2,4,6,.05),
  acceleration:rig('plot','Horizontal axis marks final velocity from −4 to 8 m/s; vertical axis marks average acceleration over 2 s.',(v,a)=>[(v+4)/12,(a+3.5)/6]),
  xt:rig('track','Two model carts mark initial and final positions on a track scaled from −6 to 10 m.',x=>[.5,(x+6)/16]),
  'vt-slope':plot('Horizontal axis: time to reach 7 m/s; vertical axis: acceleration for the same 6 m/s velocity change.',6,0,6,1),
  'vt-area':rig('track','Markers show the t = 0 starting point and net final position; the cart reverses after 2 s.',t=>[5/9,(5+4*t-t*t)/9]),
  'v-time':rig('track','Two carts show the starting point and current position; the cart reaches 9 m and reverses at 3 s.',t=>[0,(6*t-t*t)/9]),
  'x-time':rig('track','Two carts show displacement from t = 0 to the current instant on a 12 m full scale.',(t,d)=>[0,d/12]),
  'v-distance':rig('track','One cart marks braking onset and the other marks full stop on a 12.5 m full scale.',(v,d)=>[0,d/12.5]),
  freefall:rig('fall','The moving ball falls freely from the top while the reference marker stays at release; tube height 19.6 m.',(t,h)=>[1-h/19.6,1]),
  throw:rig('fall','The moving ball height follows vertical upward launch; the fixed marker marks the 4.9 m apex.',t=>[(9.8*t-fall(t))/4.9,1]),
  tape:rig('measure','Two cursors mark distances from tick 0 to ticks 3 and 6 along the same 0.90 m scale.',a=>[(.09+.045*a)/.90,(.18+.18*a)/.90]),
  weight:rig('spring','With fixed mass, the static extension of a linear spring displays local weight on a 6 N full scale.',(g,F)=>[F/6,.5]),
  hooke:rig('spring','Spring length tracks deformation from natural length (negative: compression, positive: extension); end mass is fixed.',d=>[(d+6)/16,.45]),
  normal:rig('slope','Incline angle varies from 0° to 55°; the cart stays at the same spot under a normal force perpendicular to the surface.',a=>[a/60,.5]),
  'static-friction':plot('Horizontal axis marks signed applied push; vertical axis marks opposing static friction needed to stay at rest.',5,-5,5,-5),
  'kinetic-friction':plot('Horizontal axis: extra downward load; vertical axis: kinetic friction magnitude for the same sliding pair.',16,0,6.45),
  resultant:rig('force','Measured from the 4 N force direction, the arrow shows true resultant direction and magnitude on a 7 N scale.',(a,F)=>[Math.atan2(3*Math.sin(a*degree),4+3*Math.cos(a*degree))/(2*Math.PI),F/7]),
  components:rig('force','Total force length stays fixed as the arrow rotates from 0° to 180°, tracking its horizontal projection.',a=>[a/360,1]),
  equilibrium:rig('force','Turn angle matches each string angle above horizontal; arrow length shows required tension on a 16 N scale.',(a,T)=>[a/360,T/16]),
  inertia:rig('track','Two carts mark the force-cutoff point and current frictionless coasting position; separation grows linearly with time.',(t,d)=>[0,d/12]),
  newton2:rig('track','Two carts mark the rest start and final position after 1 s under a fixed 3 N net force, 3 m full scale.',(m,a)=>[0,a/6]),
  newton3:plot('Horizontal axis marks mutual force magnitude; vertical axis marks the resulting acceleration of the 0.50 kg light cart.',8,0,16),
  system:plot('Horizontal axis: rear cart mass; vertical axis: string tension accelerating the rear cart under a fixed 6 N external pull.',4,0,6,.5),
  scale:plot('Horizontal axis: signed elevator acceleration; vertical axis: scale normal force, dropping to 0 N in free fall.',4.2,0,28,-9.8),
  units:rig('track','Two carts mark the same vehicle before and after 1 s of travel on a 30 m full scale.',(v,u)=>[0,u/30]),
  dimension:rig('pendulum','Keeping the same small release angle, vary pendulum length to see how characteristic time scales with √L.',L=>[.5+(.16/degree)/120,(L-.25)/2]),
  repeat:rig('measure','Two magnified cursors locate the latest reading and cumulative mean on a 10.16 to 10.24 cm scale.',(n,m)=>{const r=readings[Math.max(0,Math.min(readings.length-1,Math.round(n)-1))];return [(r-10.16)/.08,(m-10.16)/.08];}),
  bias:rig('measure','One cursor is fixed at the 20.00 mm gauge block; the other shifts from 19 to 21 mm with zero error.',d=>[.5,(d+1)/2]),
  significant:rig('measure','On a magnified single-division scale, compare the rounded displayed mark against the true standard length.',(n,v)=>[.5,.5+(12.346-v)/10**(-n)])
};

const mechanicsKnowledge=[
  entry('reference',0,'Reference Frames & Relative Velocity','x_A/B = x_A − x_B; v_A/B = v_A − v_B',
    'x is position along the same axis (m); v is velocity along the axis (m/s).','Same instant, same positive axis direction, classical 1D translation.','When both cars move forward, when does Car A see Car B moving backward?',labs.motion,
    'Observers in parallel lanes','Car B ground velocity (m/s)',[0,8,.25,3],'Velocity of A rel. to B (m/s)',v=>5-v,
    'Both cars start side by side; Car A moves at +5 m/s relative to the ground. The diagram shows the ground view after 2 s, with the lower arrow giving the displacement of A relative to B.',
    'Mark the shared starting line on the ground.|Hold Car A at 5 m/s and vary Car B ground velocity.|Compare the longitudinal gap after 2 s to determine the sign of relative velocity.',
    (s,v,y)=>{const a=52+5*42,b=52+v*42;track(s,68);track(s,112);cart(s,a,68);cart(s,b,112,'#ecd8bc');text(s,35,40,'A');text(s,35,86,'B');vector(s,b,138,a,138,brown);text(s,240,159,'Displacement of A rel. to B: '+show(2*y)+' m');}),
  entry('particle',0,'Point-Particle Model & Scale Comparison','ε = L/d',
    'L is the object length and d is the route distance in matching units; ε is dimensionless.','Valid for translational motion when shape, orientation, and internal size are negligible for the required precision.','If the locomotive nose reaching the finish represents the whole train, how does the relative difference change over longer routes?','',
    'Train length as a fraction of the route','Route length (m)',[200,2000,25,800],'Train-to-route ratio (%)',d=>100*100/d,
    'The train is 100 m long. Scaling every route to the same diagram width shows how the body fraction shrinks with distance; crossing a bridge still requires counting train length.',
    'Scale the route from start to finish to a fixed diagram span.|Keep the actual train length at 100 m and vary route length.|Read the train-length percentage to judge whether the point-particle model meets your precision needs.',
    (s,d,y)=>{const w=355*y/100;track(s);cart(s,405-w/2,120,pale,w);stroke(s,50,48,50,132,faint);stroke(s,405,48,405,132,brown);text(s,50,40,'Start');text(s,405,40,'End');bracket(s,50,405,142,show(d)+' m');}),
  entry('interval',0,'Instant & Time Interval','Δt = t₂ − t₁',
    't₁ and t₂ are start and end instants on the same clock (s); Δt is elapsed duration (s).','Readings share the same clock reference with t₂ ≥ t₁.','If the start marker is placed at 3 s, does the end clock reading equal the elapsed time?',labs.motion,
    'Pressing two timing markers','End instant (s)',[3,12,.25,8],'Elapsed time (s)',t=>t-3,
    'Each schematic clock face completes one revolution in 12 s; each division on the timeline below is 1 s.',
    'Fix the first timing marker at 3 s.|Turn the end pointer to move the second marker along the timeline.|Count the intervals between the two markers to check the elapsed duration.',
    (s,t,y)=>{dial(s,123,70,32,3/12,'Start 3 s');dial(s,340,70,32,t/12,'End '+show(t)+' s');stroke(s,42,132,438,132);for(let i=0;i<=12;i++)stroke(s,42+i*33,128,42+i*33,136,faint);bracket(s,141,42+33*t,141,show(y)+' s');}),
  entry('path',0,'Displacement & Distance','Δx = x_f − x_i; s = Σ |Δxᵢ|',
    'Δx is signed 1D displacement (m); s is nonnegative path distance (m).','Split the path into segments without reversal when summing distance.','After moving 6 m right and turning back, can displacement become negative while distance keeps growing?',labs.motion,
    'Marking turnaround and endpoint','Return distance left (m)',[0,9,.25,4],'Net displacement (m)',r=>6-r,
    'Right is positive. The first leg goes 6 m right, the second goes left, and the turnaround point stays fixed.',
    'Set the start at 0 m and mark the turnaround 6 m to the right.|Slide the endpoint leftward to trace outbound and return paths.|Compare the direct start-to-end vector with the sum of both path lengths.',
    (s,r,y)=>{const O=165,F=375,E=O+35*y;vector(s,O,66,F,66);vector(s,F,90,E,90,brown);dot(s,O,66);dot(s,E,90,5,brown);text(s,O,50,'Start');text(s,F,50,'Turn');vector(s,O,120,E,120,blue);text(s,240,154,'Distance '+show(6+r)+' m · Displacement '+show(y)+' m');}),
  entry('average',0,'Average Velocity & Average Speed','v̄ = Δx/Δt; avg speed = s/Δt',
    'Δx is displacement (m), s is total distance (m), and Δt is total elapsed time (s).','Applies to the same motion interval with Δt > 0, including any stationary pauses.','How do average velocity and average speed change if you pause longer at the turnaround?',labs.motion,
    'Round trip with a pause','Stop duration (s)',[0,6,.25,2],'Avg velocity (m/s)',h=>4/(6+h),
    'Move 8 m right in 4 s, pause, then move 4 m left in 2 s. The flat segment on the x-t graph marks the stop; net displacement is 4 m and distance is 12 m.',
    'Plot the 8 m rightward leg and the 4 m leftward leg.|Extend the pause to widen the flat segment on the position graph.|Divide both 4 m and 12 m by total elapsed time.',
    (s,h,y)=>{const g=graph(s,12,0,8,'t/s','x/m');poly(s,[[0,0],[4,8],[4+h,8],[6+h,4]].map(([a,b])=>[g.X(a),g.Y(b)]));dot(s,g.X(6+h),g.Y(4),5,brown);text(s,290,24,'Avg speed '+show(3*y)+' m/s');}),
  entry('instant',0,'Instantaneous Velocity & Finite-Window Measurement','v(t) = lim[Δt→0] Δx/Δt',
    'Δx is displacement (m), Δt is duration (s), and v is velocity (m/s).','Trajectory is differentiable at the chosen instant; small experimental windows yield an approximation.','As the timing window narrows, what value does the interval average velocity approach?',labs.motion,
    'Shortening the delay to the second reading','Sampling window (s)',[.05,2,.05,1],'Window avg velocity (m/s)',h=>4+h,
    'For x = t² (SI units), a window starts at t = 2 s, where the exact instantaneous velocity is 4 m/s.',
    'Pin the first sample point at t = 2 s on the x-t curve.|Move the second sample closer to shrink the timing window.|Compare the copper secant with the blue tangent at 2 s to read the limiting slope.',
    (s,h)=>{const g=graph(s,4,0,16,'t/s','x/m');g.curve(t=>t*t);stroke(s,g.X(1),g.Y(0),g.X(4),g.Y(12),blue);stroke(s,g.X(2),g.Y(4),g.X(2+h),g.Y((2+h)**2),brown,3);dot(s,g.X(2),g.Y(4));dot(s,g.X(2+h),g.Y((2+h)**2),4,brown);text(s,270,22,'Blue: tangent · Copper: secant');}),
  entry('acceleration',0,'Acceleration & Velocity Change','ā = Δv/Δt = (v₂ − v₁)/Δt',
    'v₁ and v₂ are signed velocities (m/s); ā is average acceleration (m/s²).','Compare in the same inertial frame and positive direction; equals instantaneous acceleration when uniform.','Can acceleration point left while velocity still points right?',labs.newton,
    'Aligning velocity arrows at a shared origin','Final velocity after 2 s (m/s)',[-4,8,.25,5],'Avg acceleration (m/s²)',v=>(v-3)/2,
    'Initial velocity is +3 m/s with right positive. The vector from the initial tip to the final tip gives Δv.',
    'Draw the initial velocity arrow at +3 m/s.|Vary the magnitude and direction of velocity after 2 s.|Read Δv from the tip of v₁ to the tip of v₂.',
    (s,v,y)=>{const x=184,k=28;stroke(s,x,38,x,142,faint);vector(s,x,60,x+3*k,60,blue);vector(s,x,95,x+v*k,95,green);vector(s,x+3*k,130,x+v*k,130,brown);text(s,28,64,'v₁',ink,'start');text(s,28,99,'v₂',ink,'start');text(s,28,134,'Δv',ink,'start');text(s,250,155,'Δv = '+show(2*y)+' m/s');}),
  entry('xt',0,'Slope of a Position–Time Graph','v = dx/dt; at constant v, v = (x₂ − x₁)/(t₂ − t₁)',
    'Horizontal axis is t (s), vertical axis is x (m), and slope has units of m/s.','A straight line has constant velocity; a curved line has tangent slope equal to instantaneous velocity.','When an x-t line slopes downward, is the object necessarily moving downward in space?',labs.motion,
    'Moving the second position marker','Position at 4 s (m)',[-6,10,.25,6],'Constant velocity (m/s)',x=>(x-2)/4,
    'A cart starts at x = 2 m on a horizontal track. Moving the final position changes only its horizontal direction and speed.',
    'Fix the cart position at 2 m at t = 0 s.|Move the t = 4 s position and connect both points with a straight line.|Divide the signed vertical change by 4 s.',
    (s,x)=>{const g=graph(s,4,-6,10,'t/s','x/m');stroke(s,g.X(0),g.Y(2),g.X(4),g.Y(2),faint);stroke(s,g.X(4),g.Y(2),g.X(4),g.Y(x),brown);stroke(s,g.X(0),g.Y(2),g.X(4),g.Y(x),green,3);dot(s,g.X(4),g.Y(x),4,brown);}),
  entry('vt-slope',0,'Slope of a Velocity–Time Graph','a = dv/dt; for uniform a, a = Δv/Δt',
    'Horizontal axis is t (s), vertical axis is v (m/s), and slope has units of m/s².','The vertical coordinate gives velocity at each instant; local slope gives acceleration.','If the same velocity change takes longer, how does the graph line change?',labs.newton,
    'Holding velocity gain fixed','Acceleration time (s)',[1,6,.25,3],'Acceleration (m/s²)',t=>6/t,
    'Velocity rises uniformly from 1 m/s to 7 m/s; varying the base of the slope triangle keeps the rise fixed at 6 m/s.',
    'Fix initial velocity at 1 m/s and final velocity at 7 m/s.|Shift the endpoint horizontally to change when 7 m/s is reached.|Compare the triangle base and acceleration across settings.',
    (s,t)=>{const g=graph(s,6,0,8,'t/s','v/(m/s)');poly(s,[[g.X(0),g.Y(1)],[g.X(t),g.Y(1)],[g.X(t),g.Y(7)]],'#e9eee1',faint);stroke(s,g.X(0),g.Y(1),g.X(t),g.Y(7),green,3);dot(s,g.X(t),g.Y(7),5,brown);}),
  entry('vt-area',0,'Signed Area Under a Velocity–Time Graph','Δx = ∫v dt; s = ∫|v| dt',
    'Area units are (m/s)·s = m.','1D motion. Areas above and below the time axis contribute opposite signs to displacement.','After velocity crosses zero, do displacement and distance still grow together?',labs.motion,
    'Sweeping time under a v-t line','End instant (s)',[0,5,.1,3],'Net displacement (m)',t=>4*t-t*t,
    'Velocity follows v = 4 − 2t and reverses at 2 s; green area is positive, copper area is negative, and the sum of their magnitudes gives distance.',
    'Start the sweep line at 0 s.|Sweep past the 2 s reversal point and watch both shaded regions.|Subtract the negative area magnitude from the positive area to check net displacement.',
    (s,t)=>{const g=graph(s,5,-6,4,'t/s','v/(m/s)'),a=Math.min(2,t),X=g.X,Y=g.Y;
      poly(s,[[X(0),Y(0)],[X(0),Y(4)],[X(a),Y(4-2*a)],[X(a),Y(0)]],'#bcd8c8',green);
      if(t>2)poly(s,[[X(2),Y(0)],[X(t),Y(4-2*t)],[X(t),Y(0)]],'#e8c9a9',brown);
      g.curve(i=>4-2*i);stroke(s,X(t),Y(-6),X(t),Y(4),blue);}),
  entry('v-time',1,'Velocity–Time Relation in Uniform Acceleration','v = v₀ + at',
    'v₀ and v are initial and final velocities (m/s), a is signed acceleration (m/s²), and t is elapsed time (s).','1D motion with constant acceleration.','Under constant reverse acceleration, does the cart acceleration vanish at the instant it turns around?',labs.newton,
    'Cart under reverse acceleration','Elapsed time (s)',[0,5,.1,2],'Instantaneous v (m/s)',t=>6-2*t,
    'v₀ = +6 m/s and a = −2 m/s²; velocity passes through zero and turns negative while acceleration stays constant.',
    'Place the cart at the origin with +6 m/s rightward velocity.|Advance time while keeping the leftward acceleration fixed.|Compare the velocity and acceleration arrows before and after 3 s.',
    (s,t,v)=>{const X=62+33*(6*t-t*t);track(s);cart(s,X);vector(s,X,77,X+v*18,77,green);vector(s,X,48,X-42,48,brown);text(s,40,51,'a');text(s,40,80,'v');text(s,238,151,'Position '+show(6*t-t*t)+' m');}),
  entry('x-time',1,'Displacement–Time Relation in Uniform Acceleration','Δx = v₀t + ½at² = ½(v₀ + v)t',
    'Δx is displacement (m), v and v₀ are velocities (m/s), t is in s, and a is in m/s².','1D constant acceleration with algebraic values along one chosen positive direction.','Does the cart cover the same distance during each consecutive second?',labs.motion,
    'Leaving 1 s strobe marks along the track','Elapsed time (s)',[0,4,.1,2],'Total displacement (m)',t=>t+.5*t*t,
    'Initial velocity is 1 m/s and acceleration is 1 m/s². Whole-second marks spread farther apart; the copper arrow shows the ½at² term.',
    'Start the cart with 1 m/s initial velocity and constant acceleration.|Increase elapsed time and watch the 1 s marks spread along the track.|Add the uniform-velocity term and the acceleration term to verify final position.',
    (s,t,y)=>{const X=u=>46+31*(u+.5*u*u);track(s);for(let i=0;i<=Math.floor(t);i++){dot(s,X(i),126,3,blue);text(s,X(i),150,i+' s');}cart(s,X(t));vector(s,46,64,46+31*t,64,blue);vector(s,46+31*t,64,X(t),64,brown);text(s,243,42,'Blue: v₀t · Copper: ½at² · Total '+show(y)+' m');}),
  entry('v-distance',1,'Velocity–Displacement Relation','v² − v₀² = 2aΔx',
    'v and v₀ are in m/s; a is in m/s²; Δx is in m.','1D constant acceleration; squaring velocities does not by itself specify final direction.','At fixed braking deceleration, how many times longer is the stopping distance when initial speed doubles?',labs.newton,
    'Stopping distance on a level track','Initial braking speed (m/s)',[0,10,.25,6],'Stopping distance (m)',v=>v*v/8,
    'Moving right with braking acceleration a = −4 m/s². Only the motion up to the first complete stop is tracked.',
    'Start the cart moving right with constant −4 m/s² braking.|Vary the initial speed and watch the stop marker move.|Compare the ratio of initial speeds with the ratio of stopping distances.',
    (s,v,d)=>{const F=63+28*d;track(s);cart(s,63);cart(s,F,120,'#e9cfb4');vector(s,63,65,63+14*v,65);stroke(s,F,75,F,124,brown);bracket(s,63,F,140,'Stop '+show(d)+' m');}),
  entry('freefall',1,'Free Fall','v = gt; h = ½gt²; v² = 2gh',
    'Downward is positive; g = 9.8 m/s², h is drop distance (m), and t is time (s).','Released from rest with negligible air drag in a uniform gravitational field before impact.','How do the spacings between position marks compare across equal time intervals?',labs.energy,
    'Releasing a ball inside a vacuum drop tube','Fall time (s)',[0,2,.05,1],'Fall distance (m)',fall,
    'Released from rest in a 19.6 m vacuum tube with position marks every 0.4 s; t = 0 is the release instant.',
    'Release the ball from the top of the tube with downward positive.|Increase fall time and watch the strobe spacing grow.|Compare drop distance and speed before and after doubling the fall time.',
    (s,t,h)=>{const Y=q=>38+5.7*fall(q);rect(s,171,32,57,127,'#ebf3f0',faint);for(let i=0;i<=Math.floor(t/.4+1e-8);i++)dot(s,194,Y(i*.4),2.5,blue);dot(s,202,Y(t),6,brown);vector(s,258,38,258,Y(t),green);text(s,324,77,'h = '+show(h)+' m');text(s,324,103,'v = '+show(9.8*t)+' m/s');}),
  entry('throw',1,'Vertical Upward Launch & Apex','h = v₀t − ½gt²; v = v₀ − gt; h_max = v₀²/(2g)',
    'Upward is positive; v₀ and v are in m/s; h is height above the launch point (m).','Negligible air drag and uniform g; plotted until the ball returns to launch height.','What are the velocity and acceleration right at the highest point?',labs.energy,
    'Tracking ascent, apex, and descent','Time after launch (s)',[0,2,.05,1],'Vertical velocity (m/s)',t=>9.8-9.8*t,
    'Launched straight up at 9.8 m/s; reaches 4.9 m at 1 s and returns at 2 s with downward acceleration throughout.',
    'Set zero height at launch with upward positive.|Advance time past the apex and watch the velocity arrow flip.|Compare the two arrows at equal heights during ascent and descent.',
    (s,t,v)=>{const h=9.8*t-fall(t),y=138-h*18;track(s,147);stroke(s,160,50,266,50,faint);dot(s,206,y,7,brown);vector(s,226,y,226,y-v*4.1,green);vector(s,267,y,267,y+20,brown);text(s,353,70,'Height '+show(h)+' m');text(s,353,99,'a = −9.8 m/s²');}),
  entry('tape',1,'Ticker-Tape Ticks & Successive-Difference Method','T = n/f; a = [(s₄+s₅+s₆) − (s₁+s₂+s₃)]/(9T²)',
    'f is ticker frequency (Hz), n is periods per counting tick, and sᵢ is segment i length (m).','Equal time intervals and 1D uniform acceleration in one direction; averages three 3-interval differences.','When acceleration increases, how much longer are the last three segments than the first three?',labs.motion,
    'Finding acceleration from six tape segments','Set cart acceleration (m/s²)',[0,4,.1,2],'Calculated a (m/s²)',a=>{
      const p=i=>.30*.1*i+.5*a*(.1*i)**2;return (p(6)-2*p(3)+p(0))/.09;
    },'50 Hz ticker with one counting tick every 5 periods (T = 0.10 s) and v₀ = 0.30 m/s, drawn to a single length scale.',
    'Number seven counting ticks 0 through 6 from the start.|Vary cart acceleration and check whether spacing grows uniformly.|Compare ticks 0–3 with ticks 3–6 and divide the difference by 9T².',
    (s,a)=>{const X=i=>45+430*(.30*i*.1+.5*a*(.1*i)**2);rect(s,32,65,417,42,'#f0e6ca',faint);for(let i=0;i<=30;i++)dot(s,X(i/5),86,i%5?1.4:3,i%5?faint:ink);for(let i=0;i<=6;i++)text(s,X(i),58,i);bracket(s,X(0),X(3),119,'First 3',blue);bracket(s,X(3),X(6),143,'Last 3',brown);}),
  entry('weight',2,'Weight & Center of Gravity','G = mg',
    'm is mass (kg), g is local gravitational acceleration (m/s²), and G is weight magnitude (N).','Uniform local gravitational field; weight acts effectively straight down at the center of gravity.','With mass held constant, how does local g affect weight?',labs.spring,
    'Moving the same mass to different gravity fields','Local g (m/s²)',[1,12,.1,9.8],'Weight (N)',g=>.5*g,
    'Mass is fixed at 0.50 kg; the arrow points downward from the center of gravity with length proportional to weight.',
    'Hang a 0.50 kg mass and locate its center of gravity.|Vary local gravitational acceleration while keeping mass fixed.|Read weight G and compare G/m with g.',
    (s,g,G)=>{stroke(s,186,39,272,39,ink,4);stroke(s,229,39,229,65);block(s,201,65,56,32,'0.5 kg');dot(s,229,84,2,brown);vector(s,229,84,229,84+12*G,brown);text(s,318,90,'G = '+show(G)+' N');}),
  entry('hooke',2,'Elastic Force & Hooke\'s Law','F_s = −kΔl; |F_s| = k|Δl|',
    'Δl = l − l₀ is axial deformation (m); k is spring constant (N/m).','Ideal massless spring within its elastic limit; F_s is the restoring force exerted by the spring on the free end.','How does the restoring force change direction as the free end passes natural length?',labs.spring,
    'Stretching and compressing one spring','Extension from rest (cm)',[-6,10,.25,4],'Restoring force (N)',d=>-25*d/100,
    'Fixed on the left with right positive and k = 25 N/m. The solid block marks the free end; the vertical line marks natural length.',
    'Mark the free end when the spring is at natural length.|Compress left or stretch right within the linear range.|Compare the restoring force arrow with the signed deformation.',
    (s,d,F)=>{stroke(s,84,54,84,130,ink,5);stroke(s,239,48,239,139,faint);const x=239+10*d;coil(s,84,94,x,94);block(s,x,79,32,30,'');vector(s,x+16,70,x+16+F*28,70,brown);bracket(s,239,x,143,show(d)+' cm');}),
  entry('normal',2,'Direction & Magnitude of Normal Force','N = mg cos θ',
    'N is the normal support force (N), θ is incline angle, and m is object mass (kg).','Fixed straight incline; no other normal forces besides weight and contact force, with zero normal acceleration.','As the incline steepens, how do weight and normal force each change?',labs.friction,
    'Tilting an incline and tracking the normal','Incline angle (°)',[0,55,1,30],'Normal force (N)',a=>9.8*Math.cos(a*degree),
    'A 1 kg block rests on a straight incline; the normal force always points perpendicular to the contact surface.',
    'Place the 1 kg block on a level board.|Gradually increase the incline angle, turning both board and normal.|Compare the constant vertical weight with the changing normal force.',
    (s,a,N)=>{const t=a*degree,c=Math.cos(t),h=Math.sin(t),cx=206,cy=101;
      stroke(s,cx-60*c,cy+60*h,cx+89*c,cy-89*h,ink,4);dot(s,cx-7*h,cy-7*c,8,brown);
      vector(s,cx,cy,cx-7*N*h,cy-7*N*c,green);vector(s,cx,cy,cx,cy+50,brown);text(s,349,80,'N ⊥ incline',green);text(s,349,107,'G straight down',brown);}),
  entry('static-friction',2,'Static Friction & Maximum Static Friction','|f_s| ≤ f_s,max; at rest f_s,x = −Fₓ',
    'f_s is tangential contact friction and f_s,max is the impending-slip limit (N).','No relative slipping; only one horizontal external push acts on a stationary level surface.','Before the block starts moving, does increasing the push fix friction at its maximum value?',labs.friction,
    'Pushing a non-slipping block left or right','Applied push (N)',[-5,5,.25,3],'Static friction (N)',F=>-F,
    'Maximum static friction is 5 N and the block starts at rest; throughout this range it stays stationary, reaching the slip threshold at both ends.',
    'Set the block on a level table with right positive.|Adjust the push left or right without exceeding the 5 N limit.|Compare the opposing arrows and locate the impending-slip boundary.',
    (s,F,f)=>{track(s,121);block(s,195,78,72,42,'Block');vector(s,230,69,230+26*F,69,brown);vector(s,230,117,230+26*f,117,green);text(s,240,44,'Copper: applied push · Green: static friction');text(s,240,151,Math.abs(F)===5?'At maximum static friction':'At rest relative to table');}),
  entry('kinetic-friction',2,'Kinetic Friction','f_k = μₖN',
    'μₖ is the coefficient of kinetic friction (dimensionless); N and f_k are in N.','Surfaces slide relative to each other under Coulomb friction; friction opposes relative sliding motion.','As a block slides right across a table, how does pressing down harder change friction?',labs.friction,
    'Pressing down on a steadily sliding block','Extra downward load (N)',[0,16,.5,6],'Kinetic friction (N)',P=>.25*(9.8+P),
    'A 1 kg block with μₖ = 0.25 is pulled at constant speed; normal force equals weight plus the extra downward load.',
    'Slide the block steadily rightward across a fixed table.|Increase the downward load and watch the normal reaction grow.|Compare leftward friction with normal force to verify their constant ratio.',
    (s,P,f)=>{track(s,123);block(s,197,87,70,35,'1 kg');vector(s,230,83-(P*2),230,83,brown);vector(s,251,119,251,119-(9.8+P)*2.7,blue);vector(s,207,119,207-13*f,119,green);vector(s,268,103,268+13*f,103,brown);text(s,338,152,'N = '+show(9.8+P)+' N');}),
  entry('resultant',2,'Force Addition & Parallelogram Rule','F = √(F₁² + F₂² + 2F₁F₂ cos θ)',
    'F₁ and F₂ are magnitudes of two concurrent forces (N); θ is the angle between them (0° to 180°).','Both forces act on the same object and add as vectors.','With both force magnitudes fixed, how does the angle between them govern the resultant?',labs.force,
    'Rotating one pull on a force table','Angle between forces (°)',[0,180,1,60],'Resultant force (N)',a=>Math.sqrt(25+24*Math.cos(a*degree)),
    'Green 4 N points right while blue 3 N rotates counterclockwise. The copper diagonal from the shared tail is the resultant.',
    'Place the tails of the 4 N and 3 N forces together on the force board.|Rotate the 3 N pull and complete the parallelogram.|Read the diagonal length for parallel, perpendicular, and antiparallel cases.',
    (s,a)=>{const O=168,B=133,dx=77*Math.cos(a*degree),dy=-77*Math.sin(a*degree),l=4*77/3;
      stroke(s,O+l,B,O+l+dx,B+dy,faint);stroke(s,O+dx,B+dy,O+dx+l,B+dy,faint);
      vector(s,O,B,O+l,B,green);vector(s,O,B,O+dx,B+dy,blue);vector(s,O,B,O+dx+l,B+dy,brown);dot(s,O,B,3);
      text(s,309,31,'Resultant of 4 N & 3 N');}),
  entry('components',2,'Orthogonal Components & Component Signs','Fₓ = F cos θ; Fᵧ = F sin θ',
    'θ is measured counterclockwise from +x. F is nonnegative magnitude; Fₓ and Fᵧ are signed (N).','Uses perpendicular axes; components replace the original force and are never added on top of it.','When a force rotates into Quadrant II, which component changes sign?',labs.force,
    'Rotating a force vector and projecting onto axes','Angle from +x axis (°)',[0,180,1,45],'Horizontal comp. (N)',a=>6*cosineTurns(a/360),
    'A fixed 6 N force rotates through the upper half-plane; the two colored projections show its orthogonal components.',
    'Set horizontal and vertical axes at the point of application.|Rotate the 6 N vector counterclockwise across 90°.|Project the tip onto both axes and compare component directions and signs.',
    (s,a,Fx)=>{const O=235,B=132,dx=95*Math.cos(a*degree),dy=-95*Math.sin(a*degree);
      vector(s,97,B,374,B,ink);vector(s,O,151,O,24,ink);stroke(s,O+dx,B,O+dx,B+dy,faint);stroke(s,O,B+dy,O+dx,B+dy,faint);
      vector(s,O,B,O+dx,B,blue);vector(s,O,B,O,B+dy,brown);vector(s,O,B,O+dx,B+dy);text(s,397,B+3,'x');text(s,252,27,'y');text(s,94,42,'Fₓ '+show(Fx)+' N');}),
  entry('equilibrium',2,'Equilibrium of Concurrent Forces','ΣF = 0; ΣFₓ = 0 and ΣFᵧ = 0',
    'Algebraic sums of all force components acting on the same object vanish along each axis.','Particle equilibrium (rest or constant velocity); rigid bodies free to rotate also require zero net torque.','As two symmetric suspension strings become nearly horizontal, how does each string tension change?',labs.force,
    'Hanging a load from two symmetric strings','String angle above horiz. (°)',[15,75,1,45],'String tension (N)',a=>8/(2*Math.sin(a*degree)),
    'An 8 N load hangs from two light symmetric strings. Each string supports 4 N vertically while horizontal components cancel.',
    'Hang the 8 N load at the junction of two equal-angle strings.|Move both anchors symmetrically to vary the angle.|Verify that the two vertical tension components always sum to 8 N.',
    (s,a,T)=>{const c=Math.cos(a*degree),h=Math.sin(a*degree),x=238,y=119;
      for(const sign of [-1,1]){stroke(s,x,y,x+sign*105*c,y-105*h,faint);dot(s,x+sign*105*c,y-105*h,4,ink);vector(s,x,y,x+sign*8*T*c,y-8*T*h,green);}
      vector(s,x,y,x,y+38,brown);dot(s,x,y,6,ink);text(s,369,151,'G = 8 N');}),
  entry('inertia',3,'Inertia & Newton\'s First Law','ΣF = 0 ⇒ v⃗ = const; x = x₀ + vt',
    'ΣF is net external force (N); velocity vector v⃗ stays constant, with rest as the v = 0 special case.','In an inertial frame, removing the push also requires excluding drag and other unbalanced forces.','After the push is removed, does a cart need any force to keep moving at constant velocity?',labs.newton,
    'Ideal air track after force cutoff','Time since cutoff (s)',[0,6,.1,2],'Displacement from cutoff (m)',t=>2*t,
    'On a frictionless level air track at 2 m/s, horizontal net force is zero and gravity balances normal force. Equal-time marks stay evenly spaced.',
    'Remove all horizontal forces once the cart reaches 2 m/s.|Advance time and observe the position marked every second.|Verify equal step spacings and an unchanged velocity arrow.',
    (s,t,d)=>{const X=54+29*d;track(s);for(let i=0;i<=Math.floor(t);i++)dot(s,54+58*i,124,3,blue);cart(s,X);vector(s,X,74,X+38,74,green);text(s,237,150,'ΣFₓ = 0 · v = +2 m/s');}),
  entry('newton2',3,'Newton\'s Second Law','ΣF⃗ = ma⃗; aₓ = ΣFₓ/m',
    'F is net external force (N), m is mass (kg), and a is acceleration (m/s²); 1 N = 1 kg·m/s².','Inertial frame with constant mass; vector equality holds independently along each orthogonal axis.','With net force fixed, how does doubling mass change displacement over the same duration?',labs.newton,
    'Loading masses onto an air-track cart','Total cart & load mass (kg)',[.5,3,.05,1],'Horizontal accel. (m/s²)',m=>3/m,
    'Starting from rest under a fixed 3 N horizontal net force, displacement after 1 s is a/2. The copper force arrow stays fixed while load mass and position change.',
    'Hold net force at 3 N and start the cart from rest.|Vary the added mass and watch where the cart reaches after 1 s.|Deduce acceleration from displacement and check m·a.',
    (s,m,a)=>{const X=58+105*a/2;track(s,130);cart(s,X,130);rect(s,X-12,104-12*m,24,12*m,'#ddc7a1',brown);vector(s,X,66,X+48,66,brown);bracket(s,58,X,143,'1 s disp. '+show(a/2)+' m');}),
  entry('newton3',3,'Newton\'s Third Law','F⃗_AB = −F⃗_BA',
    'F⃗_AB (force of A on B) and F⃗_BA (force of B on A) are simultaneous same-type interaction forces acting on two different bodies (N).','Draw separate free-body diagrams; an action–reaction pair never cancels on one single object.','When two carts of different masses push off each other with equal forces, are their accelerations also equal?',labs.newton,
    'Reading mutual push forces on two carts','Mutual force magnitude (N)',[0,8,.25,3],'Light cart accel. (m/s²)',F=>F/.5,
    'Cart A (0.50 kg) and Cart B (1.00 kg) interact only with each other horizontally. Each force arrow acts on its receiving cart; accelerations scale inversely with mass.',
    'Place two unequal-mass carts side by side on an air track.|Vary the instantaneous push force and inspect each cart force.|Divide the equal force magnitude by each mass to compare accelerations.',
    (s,F,a)=>{track(s,124);cart(s,185,124,pale,53);cart(s,287,124,'#e9d3b9',70);vector(s,183,77,183-13*F,77,blue);vector(s,289,77,289+13*F,77,brown);text(s,177,52,'F on A (by B)');text(s,302,52,'F on B (by A)');text(s,165,151,'a_A = '+show(a)+' m/s²');text(s,330,151,'a_B = '+show(a/2)+' m/s²');}),
  entry('system',3,'System & Isolation Methods','a = F_ext/(m_front + m_rear); T = m_rear·a',
    'F_ext is horizontal net external force (N), T is connecting-string tension (N), and both carts share acceleration a.','Frictionless horizontal track; a taut inextensible light string links both carts while F_ext pulls only the front cart.','Why does string tension drop out for the combined system yet appear when isolating the rear cart?',labs.newton,
    'Pulling two carts linked by a light string','Rear cart mass (kg)',[.5,4,.1,1.5],'String tension (N)',m=>6*m/(1.5+m),
    'The front cart is fixed at 1.5 kg and pulled right with 6 N. The dashed box marks the system boundary where internal tension pairs cancel.',
    'Link both carts with a taut light string and pull only the front cart with 6 N.|Vary the rear cart mass while watching the opposing internal tension arrows.|Find shared a for the whole system, then isolate the rear cart to find tension T.',
    (s,m,T)=>{mark(s,'rect',{x:106,y:54,width:257,height:79,rx:8,fill:'none',stroke:faint,'stroke-dasharray':'5 4'});track(s,122);stroke(s,169,99,304,99);cart(s,150,122,pale,46);cart(s,317,122,'#ebd6bc',46);rect(s,140,95-6*m,20,6*m,'#e8d5b5');vector(s,154,77,154+11*T,77);vector(s,313,77,313-11*T,77);vector(s,317,100,395,100,brown);text(s,240,153,'Both carts: a = '+show(6/(1.5+m))+' m/s²');}),
  entry('scale',3,'Apparent Weight & Weightlessness','N − mg = ma; N = m(g + a)',
    'Upward is positive; N is normal force from the scale (N), and a is vertical acceleration (m/s²).','Object moves with the platform. At a = −g, N = 0; a scale cannot pull downward for larger downward accelerations.','Can the scale reading alone tell whether the elevator is moving upward or downward?',labs.newton,
    'Reading a scale inside an elevator','Elevator vertical accel. (m/s²)',[-9.8,4.2,.2,0],'Scale normal force (N)',a=>2*(9.8+a),
    'Mass is 2 kg with g = 9.8 m/s². Acceleration governs the reading; in free fall gravity still acts while normal force drops to zero.',
    'Set a 2 kg mass on the elevator scale with upward positive.|Sweep from upward acceleration to downward acceleration and free fall.|Compare the constant gravity arrow against the changing normal force arrow.',
    (s,a,N)=>{rect(s,145,34,173,117,'none',faint);block(s,201,92,62,28,'2 kg');rect(s,185,122,95,10,'#b8c7bf');vector(s,212,113,212,113-2.6*N,green);vector(s,253,90,253,90+2.6*19.6,brown);vector(s,342,89,342,89-5.5*a,blue);text(s,361,55,'a');text(s,231,160,'Normal force & weight');}),
  entry('units',4,'SI Units & Speed Conversion','1 km/h = (1000 m)/(3600 s) = 1/3.6 m/s',
    'SI base units are meter (m) for length and second (s) for time; km/h and m/s describe the same speed.','Changing units alters only the numerical value; quantities must share units before addition or subtraction.','How many meters does a car travel each second at 72 km/h?',labs.motion,
    'Checking a speedometer against 1 s distance','Speedometer reading (km/h)',[0,108,3.6,72],'SI speed (m/s)',v=>v/3.6,
    'With a fixed 1 s observation window, the distance on the ground scale gives meters per second for the exact same motion.',
    'Set the speedometer in km/h and fix a 1 s observation window.|Vary speed and read the 1 s travel distance along the meter scale.|Divide distance by 1 s and compare with speedometer value divided by 3.6.',
    (s,v,u)=>{track(s,120);const x=52+12*u;cart(s,x);for(let i=0;i<=30;i+=5){stroke(s,52+12*i,124,52+12*i,132);text(s,52+12*i,149,i+' m');}text(s,235,53,show(v)+' km/h  ↔  '+show(u)+' m/s');}),
  entry('dimension',4,'Dimensions & Characteristic Time','[L] = L; [g] = LT⁻²; [√(L/g)] = T',
    'L is pendulum length (m), g is gravitational acceleration (m/s²), and τ = √(L/g) has units of s.','Dimensional analysis fixes the power-law scaling from L and g alone; dimensionless prefactors (like 2π) require dynamics.','When length quadruples, can dimensional analysis alone tell how the time scale changes?','pendulum',
    'Choosing a time scale for a small-angle pendulum','Pendulum length (m)',[.25,2.25,.05,1],'Characteristic time τ (s)',L=>Math.sqrt(L/9.8),
    'With g fixed, τ = √(L/g) sets the time scale; small-angle period T = 2πτ includes a dimensionless 2π factor.',
    'Align the length ruler zero with the pivot in a fixed gravity field.|Vary string length while keeping the same small swing angle.|Compare the ratio of τ values with the square root of the length ratio.',
    (s,L,tau)=>{const x=182,y=35,len=55*L;stroke(s,155,34,211,34,ink,4);stroke(s,x,y,x+len*Math.sin(.16),y+len*Math.cos(.16));dot(s,x+len*Math.sin(.16),y+len*Math.cos(.16),7,brown);text(s,336,72,'L = '+show(L)+' m');text(s,336,100,'τ = '+show(tau)+' s');}),
  entry('repeat',4,'Repeated Measurements & Random Error','x̄ = Σxᵢ/n; σ(x̄) = σ/√n',
    'xᵢ are individual readings, x̄ is their arithmetic mean (same units), and σ is single-trial standard deviation.','σ/√n assumes independent, identically distributed readings with finite variance; averaging does not remove shared systematic bias.','As readings are added one by one, does the running mean always approach the reference monotonically?',labs.measure,
    'Adding repeated readings of one part','Included readings n',[1,8,1,4],'Mean length (cm)',mean,
    'Using a fixed dataset recorded to 0.01 cm, each dot shows one trial and the copper line marks the cumulative mean (keeping extra calculation digits).',
    'Measure the same part repeatedly with the same tool under steady conditions.|Include trials one by one and watch the scatter and mean line.|Compare successive means to see whether convergence is strictly monotonic.',
    (s,n,m)=>{const Y=v=>139-(v-10.16)*1350;stroke(s,45,34,45,143);stroke(s,45,143,445,143);text(s,66,29,'Length / cm');for(let i=0;i<n;i++){const x=69+49*i;dot(s,x,Y(readings[i]),5,blue);text(s,x,158,i+1);}stroke(s,52,Y(m),435,Y(m),brown,2.5);text(s,342,30,'Mean '+m.toFixed(4)+' cm');}),
  entry('bias',4,'Systematic Bias, Absolute & Relative Error','δ = x_meas − x_ref; rel. error = |δ|/|x_ref| × 100%',
    'δ is signed measurement error; |δ| shares the units of x, while relative error is dimensionless.','Requires a reliable nonzero reference value; a stable zero offset can be corrected by calibration.','If repeated readings all run consistently high, can simple averaging eliminate zero bias?',labs.measure,
    'Checking zero error with a gauge block','Zero offset (mm)',[-1,1,.05,.4],'Relative error (%)',d=>Math.abs(d)/20*100,
    'The reference block is 20.00 mm and reading = reference + zero offset. Subtracting the signed zero offset restores calibration.',
    'Clamp the 20.00 mm gauge block in the instrument.|Adjust the signed zero offset and watch the pointer on the magnified scale.|Subtract reference from reading, then divide the magnitude of δ by the reference value.',
    (s,d)=>{const Y=108;stroke(s,66,Y,414,Y);for(let i=-4;i<=4;i++){let x=240+i*40;stroke(s,x,Y-6,x,Y+6);if(i%2===0)text(s,x,136,show(20+i*.25));}vector(s,240+160*d,56,240+160*d,100,brown);stroke(s,240,91,240,121,green,2);text(s,235,41,'Magnified scale reading / mm');}),
  entry('significant',4,'Resolution, Last Digit & Significant Figures','d = adjacent display step; reading ≈ d · round(L/d)',
    'd and L share the same units. Trailing zeros indicating resolution are significant; retain guard digits during intermediate steps.','Models an ideal rounding digital readout; real accuracy also depends on calibration, specs, and measurement conditions.','Which final digits change when the same length is shown on displays of different resolution?',labs.measure,
    'Switching display decimal places','Decimal places n',[0,3,1,1],'Displayed length (cm)',n=>Number((12.346).toFixed(n)),
    'The standard length is 12.346 cm. Each added decimal place cuts display step d by a factor of 10; the magnified division below compares true position against the rounded tick.',
    'Place the 12.346 cm standard in the digital gauge.|Change the number of decimal places and inspect the trailing digits.|Compare the true arrow against the rounded tick inside one magnified division.',
    (s,n,y)=>{const d=10**(-n),r=(12.346-y)/d;
      rect(s,113,32,255,51,'#d9e5d7');text(s,239,63,y.toFixed(n)+' cm');
      stroke(s,66,124,414,124);for(const z of [-.5,0,.5]){const x=240+320*z;stroke(s,x,118,x,131);text(s,x,149,z===0?'Displayed':'Boundary');}
      vector(s,240+320*r,98,240+320*r,119,brown);text(s,241,164,'One division = '+show(d)+' cm');})
];

return {mechanicsKnowledge};
})();
