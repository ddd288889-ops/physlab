modules["insight-electric.js"]=(()=>{
const {line, arrow, mark, label}=modules["insight-draw.js"];

const ink='#243b37', muted='#546861', jade='#256559', copper='#9b4a31';
const blue='#36668a', pale='#e3ebe4', neutral='#b8c5bf';

function number(value,digits=3) {
  if(value===0)return '0';
  const rounded=Number(value.toFixed(digits));
  return rounded===0?value.toExponential(1):String(rounded);
}
function signed(value,digits=3) {
  return value>0?'+'+number(value,digits):number(value,digits).replace('-','−');
}
function text(svg,x,y,value,options={}) {
  label(svg,x,y,value,{fill:ink,'font-size':14,'text-anchor':'middle',...options});
}
function box(svg,x,y,width,height,fill,options={}) {
  mark(svg,'rect',{x,y,width,height,fill,...options});
}
function ring(svg,x,y,r,stroke,options={}) {
  mark(svg,'circle',{cx:x,cy:y,r,fill:'none',stroke,'stroke-width':2,...options});
}
function capacitorDescription(p,s) {
  return 'Left plate carries '+signed(s.charge)+' mC, right plate '+signed(-s.charge)+' mC. Plate voltage Q/C = '+number(s.voltage)+' V. With current into the left plate positive, the ammeter reads '+signed(s.current)+' mA.';
}
function drawCapacitor(svg,p,s) {
  const amount=Math.max(0,Math.min(1,s.voltage/6));
  const chargeLevel=Math.min(5,5*Math.abs(s.charge)/60);
  const current=s.current;
  const conductor={stroke:ink,'stroke-width':2.4};
  text(svg,195,23,'Plate cross section',{fill:muted});
  line(svg,25,94,125,94,conductor);
  line(svg,273,94,351,94,conductor);
  ring(svg,23,94,3.5,ink,{fill:'#fff'});
  ring(svg,354,94,3.5,ink,{fill:'#fff'});
  box(svg,125,39,10,111,'#ad785b',{rx:2});
  box(svg,264,39,10,111,'#7894a7',{rx:2});
  // Across the full experiment, the largest charge is 10 mF × 6 V = 60 mC.
  // The field responds to voltage at the schematic plate separation, not to capacitance.
  if(amount>0){
    for(let i=0;i<5;i++){
      const y=51+i*21;
      const opacity=Math.min(1,Math.max(.35,chargeLevel-i));
      if(chargeLevel<=i)continue;
      text(svg,145,y+5,'+',{fill:copper,'font-weight':700,'font-size':16,opacity});
      text(svg,253,y+5,'−',{fill:blue,'font-weight':700,'font-size':16,opacity});
    }
    for(const y of [61,94,127]){
      arrow(svg,163,y,238,y,{stroke:jade,'stroke-width':1.5+1.35*amount,opacity:.2+.8*amount});
    }
  } else text(svg,199,100,'E = 0',{fill:muted,'font-size':17});
  if(current!==0){
    const style={stroke:copper,'stroke-width':2.7,opacity:.32+.68*Math.min(1,Math.abs(current)*p.resistor/6)};
    if(current>0){arrow(svg,46,94,102,94,style);arrow(svg,288,94,335,94,style);}
    else {arrow(svg,102,94,46,94,style);arrow(svg,335,94,288,94,style);}
  }
  text(svg,76,77,'I',{fill:copper,'font-size':16,'font-style':'italic'});
  text(svg,122,171,'Left '+signed(s.charge)+' mC',{fill:copper});
  text(svg,273,171,'Right '+signed(-s.charge)+' mC',{fill:blue});
  line(svg,374,29,374,166,{stroke:neutral,'stroke-width':1});
  text(svg,392,56,p.mode?'Discharging':'Charging',{fill:jade,'font-weight':700,'text-anchor':'start','font-size':16});
  text(svg,392,86,'U = '+number(s.voltage)+' V',{'text-anchor':'start'});
  text(svg,392,113,'I = '+signed(current)+' mA',{'text-anchor':'start'});
  text(svg,392,141,'τ = '+number(s.tau)+' s',{'text-anchor':'start',fill:muted});
  text(svg,280,193,'Green arrows: electric field · Copper arrows: wire current',{fill:muted,'font-size':13});
}

function inductionDescription(p,s) {
  const rate=-s.emf/100;
  const direction=s.current===0?'Needle returns to zero':s.current>0?'Positive deflection (clockwise current)':'Negative deflection (counterclockwise current)';
  return 'Single-turn Φ = '+signed(s.flux)+' mWb, dΦ/dt = '+signed(rate)+' mWb/s. 100 turns give ε = '+signed(s.emf)+' mV; across 20 Ω, I = '+signed(s.current)+' mA. '+direction+'.';
}
function drawInduction(svg,p,s) {
  const right=213-9*(s.distance-2);
  const left=right-74, cy=92;
  const north=!p.pole, moving=!s.finished;
  const fieldOpacity=.35+.65*Math.min(1,Math.abs(s.flux)/.65);
  text(svg,143,22,'Side view · magnet & coil',{fill:muted});
  box(svg,left,cy-14,37,28,north?blue:copper,{rx:2});
  box(svg,left+37,cy-14,37,28,north?copper:blue,{rx:2});
  text(svg,left+18.5,cy+6,north?'S':'N',{fill:'#fff','font-weight':700,'font-size':16});
  text(svg,left+55.5,cy+6,north?'N':'S',{fill:'#fff','font-weight':700,'font-size':16});
  if(moving){
    const a=left+14,b=right-14;
    arrow(svg,p.motion?b:a,55,p.motion?a:b,55,{stroke:ink,'stroke-width':2.1});
    text(svg,(a+b)/2,45,p.motion?'Receding':'Approaching',{fill:muted,'font-size':12});
  }else text(svg,(left+right)/2,57,'Stopped',{fill:muted,'font-size':13});
  for(const y of [82,102]){
    const a=right+5,b=246;
    arrow(svg,north?a:b,y,north?b:a,y,{stroke:blue,'stroke-width':1.8,opacity:fieldOpacity});
  }
  for(let i=0;i<4;i++){
    mark(svg,'ellipse',{cx:252+i*4.5,cy,rx:6,ry:31,fill:'none',stroke:'#86654d','stroke-width':1.6});
  }
  line(svg,right,121,right,136,{stroke:neutral});
  line(svg,252,126,252,136,{stroke:neutral});
  line(svg,right,133,252,133,{stroke:muted,'stroke-width':1});
  text(svg,151,158,'Pole-to-coil z = '+number(s.distance,2)+' cm',{fill:ink});
  text(svg,151,183,'Blue arrows: external B-field',{fill:blue,'font-size':13});
  line(svg,305,24,305,176,{stroke:neutral,'stroke-width':1});
  text(svg,426,22,'End view from magnet',{fill:muted});
  const cx=426,r=45;
  ring(svg,cx,cy,r,neutral,{'stroke-width':4});
  if(s.current!==0){
    // Increasing polar angle is clockwise in SVG's downward-positive screen coordinates.
    const sense=Math.sign(s.current),start=-135*Math.PI/180,end=start+sense*3*Math.PI/2;
    const at=a=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];
    const a=at(start),b=at(end);
    mark(svg,'path',{d:'M '+a.join(' ')+' A '+r+' '+r+' 0 1 '+(sense>0?1:0)+' '+b.join(' '),fill:'none',stroke:jade,'stroke-width':3});
    const tx=-sense*Math.sin(end),ty=sense*Math.cos(end);
    const base=[b[0]-10*tx,b[1]-10*ty];
    mark(svg,'polygon',{points:[b,[base[0]-5*ty,base[1]+5*tx],[base[0]+5*ty,base[1]-5*tx]].map(pt=>pt.join(',')).join(' '),fill:jade});
    ring(svg,cx,cy,12,copper);
    if(sense>0){
      line(svg,cx-5.5,cy-5.5,cx+5.5,cy+5.5,{stroke:copper,'stroke-width':2});
      line(svg,cx-5.5,cy+5.5,cx+5.5,cy-5.5,{stroke:copper,'stroke-width':2});
    }else mark(svg,'circle',{cx,cy,r:3.7,fill:copper});
    text(svg,cx,157,sense>0?'CW · induced B into page':'CCW · induced B out of page',{fill:jade,'font-size':13});
  }else{
    text(svg,cx,cy+5,'I = 0',{fill:muted,'font-size':16});
    text(svg,cx,157,'No induced current',{fill:jade});
  }
  text(svg,cx,182,'Galvanometer '+signed(s.current)+' mA',{fill:ink,'font-size':14});
}

function transformerDescription(p,s) {
  const perTurn=1000*p.input/p.primary;
  return 'The iron core couples one alternating magnetic flux to both windings. Induced RMS voltage per turn is '+number(perTurn)+' mV. With '+p.secondary+' secondary turns, the voltmeter reads '+number(s.voltage)+' V and the 100 Ω load draws '+number(s.secondaryI)+' mA.';
}
function drawnWinding(svg,x,n,color) {
  // Real turn counts are labeled. Copper lines are a scaled schematic winding.
  const count=Math.max(2,Math.round(n/40));
  for(let i=0;i<count;i++){
    const y=66+i*65/(count-1);
    mark(svg,'path',{d:'M '+(x-18)+' '+(y+3)+' Q '+x+' '+(y+9)+' '+(x+18)+' '+(y-2),
      fill:'none',stroke:color,'stroke-width':3.1,'stroke-linecap':'round'});
  }
}
function drawTransformer(svg,p,s) {
  const wire={stroke:ink,'stroke-width':1.9};
  text(svg,142,21,'Primary '+p.primary+' T',{fill:copper});
  text(svg,403,21,'Secondary '+p.secondary+' T',{fill:blue});
  box(svg,149,46,246,101,'none',{rx:16,stroke:'#bac6c0','stroke-width':17});
  box(svg,149,46,246,101,'none',{rx:16,stroke:'#7f958c','stroke-width':1,'stroke-dasharray':'4 3'});
  drawnWinding(svg,149,p.primary,copper);
  drawnWinding(svg,395,p.secondary,blue);
  line(svg,52,69,131,69,wire);line(svg,52,134,131,134,wire);
  line(svg,413,64,506,64,wire);line(svg,413,129,506,129,wire);
  line(svg,52,69,52,83,wire);line(svg,52,118,52,134,wire);
  ring(svg,52,101,17,ink);
  mark(svg,'path',{d:'M 40 101 Q 46 87 52 101 T 64 101',fill:'none',stroke:copper,'stroke-width':2});
  line(svg,506,64,506,84,wire);line(svg,506,117,506,129,wire);
  box(svg,499,84,14,33,pale,{stroke:ink,'stroke-width':1.6});
  text(svg,504,157,'100 Ω',{fill:muted});
  // No phase or frequency is specified by the RMS transformer model.
  // Opposed arrows indicate reversal over an AC cycle, not an instantaneous field.
  text(svg,273,21,'Flip every ½ cycle',{fill:muted,'font-size':12});
  for(const [y,start,end] of [[46,244,302],[147,302,244]]){
    arrow(svg,start,y-4,end,y-4,{stroke:jade,'stroke-width':2});
    arrow(svg,end,y+4,start,y+4,{stroke:blue,'stroke-width':1.25,'stroke-dasharray':'4 2'});
  }
  text(svg,273,91,'Alternating flux',{fill:jade,'font-size':15,'font-weight':700});
  text(svg,273,113,'U₂/U₁ = '+number(s.ratio,3),{fill:ink,'font-size':14});
  text(svg,75,181,'U₁ = '+number(p.input)+' V',{fill:copper});
  text(svg,275,181,'AC meters read RMS',{fill:muted,'font-size':13});
  text(svg,471,181,'U₂ = '+number(s.voltage)+' V',{fill:blue});
}

const electricInsights = {
  capacitor:{title:'Electric Field & Surface Charge on Plates',describe:capacitorDescription,draw:drawCapacitor},
  induction:{title:'Changing Magnetic Flux & Induced Current',describe:inductionDescription,draw:drawInduction},
  transformer:{title:'Alternating Magnetic Flux in the Core',describe:transformerDescription,draw:drawTransformer}
};

return {electricInsights};
})();
