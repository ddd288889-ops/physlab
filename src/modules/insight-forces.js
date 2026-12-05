modules["insight-forces.js"]=(()=>{
const {arrow, label, line, mark}=modules["insight-draw.js"];

const ink='#253f38', green='#246f5c', purple='#745d8b', copper='#9b572f', faint='#b8c7bd';
const fine={fill:'#50675d','font-size':12.5};
const center={...fine,'text-anchor':'middle'};
const right={...fine,'text-anchor':'end'};
const dashed={stroke:faint,'stroke-width':1,'stroke-dasharray':'4 3'};
const digits=(x,n=2)=>Number(x.toFixed(n)).toString().replace('-','−');
const circle=(svg,x,y,r,color)=>mark(svg,'circle',{cx:x,cy:y,r,fill:color});
function value(svg,x,y,title,v,color=ink){
  label(svg,x,y,title,fine);
  label(svg,x,y+22,v,{fill:color,'font-weight':650,'font-size':18});
}
function tapeWindow(p,s) {
  const dt=Math.min(s.t,p.interval);
  return {dt,start:s.t-dt,frequency:p.tapeFrequency||50};
}
function paper(svg,p,s) {
  const {dt,start,frequency}=tapeWindow(p,s);
  const pos=t=>p.initial*t+p.acceleration*t*t/2;
  const left=Math.max(0,s.t-Math.max(1.5*p.interval,4/frequency));
  const rightTime=Math.max(s.t,left+2/frequency);
  const x=t=>32+492*(pos(t)-pos(left))/(pos(rightTime)-pos(left));
  const xA=x(start),xB=x(s.t);
  label(svg,24,23,'Ticker tape · '+frequency+' Hz', {fill:ink});
  label(svg,535,23,'Equal-time dots spaced by position',right);
  mark(svg,'rect',{x:24,y:44,width:512,height:56,rx:3,fill:'#e6e9dd',stroke:faint});
  mark(svg,'rect',{x:xA,y:45,width:Math.max(0,xB-xA),height:54,fill:'#c9ded0'});
  for(let j=Math.ceil(left*frequency-1e-8);j<=Math.floor(s.t*frequency+1e-8);j++){
    circle(svg,x(j/frequency),72,2.7,ink);
  }
  line(svg,xA,41,xA,103,{stroke:green,'stroke-width':2});
  line(svg,xB,41,xB,103,{stroke:copper,'stroke-width':2});
  if(dt>0){
    const mid=x((start+s.t)/2);
    line(svg,mid,57,mid,88,{stroke:purple,'stroke-dasharray':'2 3'});
    label(svg,24,123,'Window '+digits(start,3)+' to '+digits(s.t,3)+' s',fine);
    label(svg,535,123,'Δx = '+digits(s.dx,3)+' cm',right);
    label(svg,24,152,'Midpoint v  '+digits(s.mean,3)+' m/s',{fill:purple});
    label(svg,317,152,'End speed  '+digits(s.speed,3)+' m/s',{fill:copper});
    label(svg,24,182,'Purple: time midpoint. Under uniform a, mean velocity equals v there.',fine);
  } else {
    label(svg,24,137,'Two distinct dot times are needed to compute interval mean velocity.',fine);
    label(svg,24,169,'Initial speed  '+digits(s.speed,3)+' m/s',{fill:ink});
  }
}
function coil(svg,x,top,bottom,color){
  const points=[[x,top],[x,top+3]];
  for(let i=0;i<15;i++)points.push([x+(i%2===0?9:-9),top+3+(bottom-top-6)*(i+1)/16]);
  points.push([x,bottom-3],[x,bottom]);
  mark(svg,'polyline',{points:points.map(pt=>pt.join(',')).join(' '),fill:'none',stroke:color,'stroke-width':2});
}
function elastic(svg,p,s) {
  const top=36,scale=109/(p.natural+.300*9.8/p.stiffness*100);
  const y0=top+s.natural*scale,y1=top+s.length*scale;
  line(svg,47,top,265,top,{stroke:ink,'stroke-width':3});
  coil(svg,92,top,y0,purple);coil(svg,205,top,y1,green);
  line(svg,62,y0,281,y0,dashed);
  line(svg,184,y1,281,y1,{stroke:green,'stroke-width':1.5});
  if(s.extension>.001){line(svg,266,y0,266,y1,{stroke:copper,'stroke-width':2});}
  if(p.mass>0)mark(svg,'rect',{x:195,y:y1,width:20,height:9,rx:2,fill:copper});
  label(svg,92,173,'Natural L₀',center);label(svg,206,173,'Equilibrium L',center);
  value(svg,310,34,'Natural L₀ / Loaded L',digits(s.natural)+' / '+digits(s.length)+' cm');
  value(svg,310,89,'Extension L − L₀',digits(s.extension)+' cm',copper);
  value(svg,310,144,'At equilibrium kΔL = mg',digits(s.force)+' N',green);
}
function vectorSum(svg,p,s){
  const rad=p.angle*Math.PI/180, bx=p.second*Math.cos(rad),by=p.second*Math.sin(rad);
  const minX=Math.min(0,bx,s.horizontal),maxX=Math.max(p.first,bx,s.horizontal);
  const unit=Math.min(32,275/(maxX-minX),110/Math.max(1,by));
  const ox=35-unit*minX,oy=145, x=v=>ox+v*unit,y=v=>oy-v*unit;
  line(svg,25,oy,318,oy,{stroke:faint,'stroke-width':1});
  line(svg,ox,28,ox,158,{stroke:faint,'stroke-width':1});
  line(svg,x(p.first),oy,x(s.horizontal),y(by),dashed);
  line(svg,x(bx),y(by),x(s.horizontal),y(by),dashed);
  // At collinearity, keep the three directed segments independently visible.
  const offset=Math.abs(by)<1e-8?4:0;
  arrow(svg,ox,oy-offset,x(p.first),oy-offset,{stroke:green,'stroke-width':3});
  arrow(svg,ox,oy+offset,x(bx),y(by)+offset,{stroke:purple,'stroke-width':3});
  arrow(svg,ox,oy,x(s.horizontal),y(by),{stroke:copper,'stroke-width':2.5});
  circle(svg,ox,oy,2.7,ink);
  label(svg,27,181,'F₁  '+digits(p.first)+' N',{fill:green});
  label(svg,116,181,'F₂  '+digits(p.second)+' N',{fill:purple});
  label(svg,204,181,'Angle  '+digits(p.angle)+'°',fine);
  value(svg,348,38,'Horizontal / Vertical',digits(s.horizontal)+' / '+digits(s.vertical)+' N');
  value(svg,348,97,'Resultant',digits(s.resultant)+' N',copper);
  label(svg,348,169,s.resultant>1e-9?'Direction  '+digits(s.direction,1)+'°':'Forces cancel; angle undefined.',fine);
}
function alongForces(p,s){
  const drive=p.calibration?0:p.force;
  const down=p.mass*9.8*Math.sin((p.tilt??2)*Math.PI/180);
  const net=s.acceleration*p.mass;
  return {drive,down,net,resist:drive+down-net};
}
function newtonView(svg,p,s){
  const {drive,down,net,resist}=alongForces(p,s);
  label(svg,25,21,p.calibration?'Pull disconnected · gentle push':'Pull attached · downhill positive',{fill:ink});
  const x0=273, span=147/Math.max(.2,Math.abs(drive),Math.abs(down),Math.abs(net),Math.abs(resist));
  line(svg,x0,30,x0,153,dashed);
  [['Pull',drive,green],['Gravity comp.',down,purple],['Resistance',-resist,copper],['Net force',net,ink]].forEach(([title,f,color],i)=>{
    const y=48+i*30;
    label(svg,25,y+5,title,{fill:color,'font-size':14});
    if(Math.abs(f)>1e-8)arrow(svg,x0,y,x0+f*span,y,{stroke:color,'stroke-width':3});
    else circle(svg,x0,y,2.5,color);
    label(svg,530,y+5,digits(f,3)+' N',right);
  });
  label(svg,25,183,s.finished&&s.acceleration<0&&s.speed<1e-8?'Cart just stopped: forces shown are right before stopping.':'F_net = ma    m = '+digits(p.mass)+' kg    a = '+digits(s.acceleration,3)+' m/s²',fine);
}
function turning(svg,p,s){
  const cx=149,cy=96,r=140*p.radius,theta=p.omega*s.t,dx=Math.cos(theta),dy=-Math.sin(theta);
  const bx=cx+r*dx,by=cy+r*dy;
  mark(svg,'circle',{cx,cy,r,fill:'none',stroke:faint,'stroke-width':1.8,'stroke-dasharray':'4 3'});
  circle(svg,cx,cy,3,ink);
  arrow(svg,bx,by,cx,cy,{stroke:copper,'stroke-width':3});
  arrow(svg,bx,by,bx+38*dy,by-38*dx,{stroke:green,'stroke-width':3});
  circle(svg,bx,by,5,ink);
  label(svg,35,190,'Top view: arrows show direction',fine);
  value(svg,289,35,'Tangential velocity',digits(s.speed,3)+' m/s',green);
  value(svg,289,90,'Center-seeking force',digits(s.force,3)+' N',copper);
  label(svg,289,164,'v ⟂ F    F = mv²/r', {fill:ink});
  label(svg,289,185,'Force turns velocity; instant power = 0.',fine);
}
const toolTitles=['Millimeter Ruler','10-Div Vernier Caliper','Micrometer Screw Gauge'];
function instrument(svg,p,s){
  const mode=Math.round(p.tool),reading=s.reading;
  label(svg,24,23,toolTitles[mode],{fill:ink});
  label(svg,534,23,'Resolution '+digits(s.resolution)+' mm',right);
  if(mode===0){
    const x=mm=>38+mm*27;
    for(let i=0;i<=18;i++){
      line(svg,x(i),78,x(i),i%5===0?103:93,{stroke:ink});
      if(i%2===0)label(svg,x(i),122,String(i),center);
    }
    line(svg,x(0),78,x(18),78,{stroke:ink});
    mark(svg,'rect',{x:x(0),y:51,width:p.width*27,height:19,rx:2,fill:'#b8cec2'});
    line(svg,x(p.width),44,x(p.width),106,{stroke:copper,'stroke-width':2});
    label(svg,25,166,'1 mm division; estimating one extra digit gives '+reading.toFixed(1)+' mm.',fine);
  }else if(mode===1){
    const base=Math.floor(p.width), aligned=Math.round((reading-base)*10);
    const x=mm=>54+(mm-base)*29, xZero=x(p.width);
    for(let i=Math.max(0,base-1);i<=base+11;i++){
      line(svg,x(i),65,x(i),88,{stroke:i===base+aligned?copper:ink});
      if(i===base||i===base+5||i===base+10)label(svg,x(i),56,String(i),center);
    }
    line(svg,x(Math.max(0,base-1)),66,x(base+11),66,{stroke:ink});
    for(let j=0;j<=10;j++){
      const xx=xZero+29*.9*j;
      line(svg,xx,94,xx,j%5===0?121:112,{stroke:j===aligned?copper:green,'stroke-width':j===aligned?3:1.5});
      if(j%5===0)label(svg,xx,139,String(j),center);
    }
    line(svg,xZero,121,xZero+261,121,{stroke:green});
    line(svg,xZero+26.1*aligned,89,xZero+26.1*aligned,94,{stroke:copper});
    value(svg,415,71,'Closest aligned',aligned+' div',copper);
    label(svg,25,179,'Main '+base+' mm + '+aligned+' × 0.1 mm = '+reading.toFixed(1)+' mm',fine);
  }else{
    const micrometres=Math.round(reading*1000),half=Math.floor(micrometres/500)/2,division=(micrometres%500)/10;
    const minimum=Math.max(0,half-2.5);
    const x=mm=>38+(mm-minimum)*75;
    const lip=x(reading);
    line(svg,29,93,lip+64,93,{stroke:ink,'stroke-width':2});
    for(let n=Math.round(minimum*2);n<=Math.round(half*2);n++){
      const mm=n/2,xx=x(mm);
      line(svg,xx,93,xx,n%2?111:73,{stroke:ink});
      if(n%2===0)label(svg,xx,64,String(mm),center);
    }
    mark(svg,'rect',{x:lip,y:38,width:74,height:111,rx:3,fill:'#e4e9dd',stroke:faint});
    const nearest=Math.round(division);
    for(let d=-3;d<=3;d++){
      const idx=(nearest+d+50)%50,yy=93-(nearest+d-division)*14;
      line(svg,lip,yy,lip+(d===0?45:22),yy,{stroke:d===0?copper:green,'stroke-width':d===0?2.5:1});
      if(d===0||idx%5===0)label(svg,lip+48,yy+4,String(idx),fine);
    }
    value(svg,390,57,'Last sleeve mark',digits(half,1)+' mm');
    value(svg,390,113,'Thimble datum',division.toFixed(1)+' div',copper);
    label(svg,25,182,'0.50 mm / rev (50 div). Reading: '+digits(half)+' + '+division.toFixed(1)+' × 0.01 = '+reading.toFixed(3)+' mm.',fine);
  }
}
function frictionView(svg,p,s){
  const max=Math.max(8.2,s.threshold*1.1),x=f=>44+276*f/max,y=f=>144-104*f/max;
  const muK=.8*s.threshold;
  line(svg,44,144,329,144,{stroke:ink});line(svg,44,144,44,32,{stroke:ink});
  const edge=Math.min(s.threshold,8);
  line(svg,x(0),y(0),x(edge),y(edge),{stroke:green,'stroke-width':2.5});
  if(s.threshold<=8){
    circle(svg,x(s.threshold),y(s.threshold),3,green);
    if(s.threshold<8){
      line(svg,x(s.threshold),y(muK),x(8),y(muK),{stroke:purple,'stroke-width':2.5});
      mark(svg,'circle',{cx:x(s.threshold),cy:y(muK),r:3,fill:'#fff',stroke:purple});
    }
  }
  line(svg,x(p.pull),144,x(p.pull),y(s.friction),dashed);
  circle(svg,x(p.pull),y(s.friction),4.5,copper);
  label(svg,21,20,'Friction |f| / N',fine);label(svg,44,161,'0',center);label(svg,324,162,'Pull / N',right);
  label(svg,23,186,'Starts from rest; solid dot = current reading.',fine);
  value(svg,361,43,p.pull>s.threshold?'Kinetic friction':'Static friction',digits(s.friction,3)+' N',copper);
  value(svg,361,100,'Breakaway threshold',digits(s.threshold,3)+' N',green);
  label(svg,361,172,'a = '+digits(s.acceleration,3)+' m/s²',fine);
}
const forceInsights={
  instantVelocity:{title:'Tape Time Window & Instantaneous Velocity',describe(p,s){const w=tapeWindow(p,s);return w.dt>0?'Window '+digits(w.dt,3)+' s, span '+digits(s.dx,3)+' cm, midpoint velocity '+digits(s.mean,3)+' m/s.':'Cart has not moved yet; waiting for two distinct dot times.';},draw:paper},
  hooke:{title:'Natural Length, Equilibrium & Extension',describe(p,s){return 'Spring stretches from '+digits(s.natural)+' cm to '+digits(s.length)+' cm; equilibrium tension is '+digits(s.force)+' N.';},draw:elastic},
  forceAddition:{title:'Component Translation & Resultant Projections',describe(p,s){return 'Component along F₁: '+digits(s.horizontal)+' N, perpendicular: '+digits(s.vertical)+' N; '+(s.resultant<1e-9?'resultant is zero (direction undefined).':'resultant is '+digits(s.resultant)+' N.');},draw:vectorSum},
  newton:{title:'Three Track Forces & Acceleration',describe(p,s){const f=alongForces(p,s);return 'Downhill positive. Pull '+digits(f.drive,3)+' N, gravity component '+digits(f.down,3)+' N, resistance magnitude '+digits(f.resist,3)+' N, net force '+digits(f.net,3)+' N.';},draw:newtonView},
  centripetal:{title:'Radial Force & Tangential Velocity',describe(p,s){return 'Orbit radius '+digits(p.radius)+' m, tangential speed '+digits(s.speed,3)+' m/s, centripetal force '+digits(s.force,3)+' N.';},draw:turning},
  lengthTools:{title:'Where Each Tool\'s Reading Comes From',describe(p,s){const mode=Math.round(p.tool);return toolTitles[mode]+' resolution '+digits(s.resolution)+' mm; model reading '+s.reading.toFixed(mode===2?3:1)+' mm.';},draw:instrument},
  friction:{title:'Friction Near the Breakaway Threshold',describe(p,s){return 'Pull '+digits(p.pull)+' N, max static friction '+digits(s.threshold,3)+' N; '+(p.pull>s.threshold?'past threshold, kinetic friction = ':'at rest, static friction = ')+digits(s.friction,3)+' N.';},draw:frictionView}
};

return {forceInsights};
})();
