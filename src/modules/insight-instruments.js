modules["insight-instruments.js"]=(()=>{
const {mark, line, arrow, label}=modules["insight-draw.js"];
const {electricity}=modules["electricity.js"];
const {meterState}=modules["meter-lab.js"];
const {ohmRangeSpec}=modules["analog-ohm.js"];

const ink='#263e37', jade='#286b59', copper='#a55437', blue='#3a6888', muted='#576c62', faint='#becbc3';
function fmt(x,digits=3) {
  if(x===Infinity)return '∞';
  if(x===0)return '0';
  const rounded=Number(x.toFixed(digits));
  return rounded===0?x.toExponential(1):String(rounded);
}
function tx(g,x,y,v,attrs={}) {
  return label(g,x,y,v,{fill:ink,'font-size':14,'text-anchor':'middle',...attrs});
}
function wire(g,x,y,x2,y2,attrs={}) {return line(g,x,y,x2,y2,{stroke:ink,'stroke-width':1.8,...attrs});}
function rect(g,x,y,w,h,stroke=ink,fill='white',attrs={}) {
  return mark(g,'rect',{x,y,width:w,height:h,stroke,fill,'stroke-width':1.7,...attrs});
}
function dot(g,x,y,r=3,fill=ink) {return mark(g,'circle',{cx:x,cy:y,r,fill});}
function split(g,x) {wire(g,x,26,x,166,{stroke:faint,'stroke-width':1});}

function describeWire(p,s) {
  return 'Voltage contacts are '+fmt(p.length)+' m apart with cross-sectional area '+fmt(s.area,4)+' mm². With '+fmt(p.testCurrent)+' mA flowing through this span, the voltmeter reads '+fmt(s.voltage)+' V, giving resistivity (U/I)S/L = '+fmt(s.rho)+' μΩ·m.';
}
function wireSection(g,p,s) {
  const left=39,end=left+247*p.length,h=3+10*p.diameter/.8;
  tx(g,156,23,'Active span between voltage taps',{fill:muted});
  wire(g,18,88,297,88,{stroke:'#bdc7c0','stroke-width':h});
  wire(g,left,88,end,88,{stroke:copper,'stroke-width':h});
  for(const x of [left,end]){
    mark(g,'path',{d:'M '+(x-4)+' 57 L '+(x+4)+' 57 L '+x+' 78 Z',fill:ink});
    wire(g,x,97,x,121,{stroke:faint});
  }
  wire(g,left,117,end,117,{stroke:ink,'stroke-width':1});
  arrow(g,21,48,51,48,{stroke:jade});tx(g,64,53,'I',{fill:jade});
  tx(g,156,147,'L = '+fmt(p.length)+' m',{fill:copper});
  tx(g,156,178,'U/L = '+fmt(s.voltage/p.length)+' V/m',{fill:jade});
  split(g,309);
  tx(g,429,22,'Cross section ⟂ current',{fill:muted});
  const r=42*p.diameter/.8,cx=428,cy=86;
  mark(g,'circle',{cx,cy,r,stroke:copper,fill:'#e9d2bf','stroke-width':2});
  wire(g,cx-r,cy,cx+r,cy,{stroke:ink,'stroke-width':1.1});
  dot(g,cx,cy,1.8);
  tx(g,cx,151,'Diameter '+fmt(p.diameter)+' mm');
  tx(g,cx,178,'S = πd²/4 = '+fmt(s.area,4)+' mm²',{fill:jade});
}

const meterStatus={ok:'Normal reading',off:'External supply OFF',open:'Current path open',range:'Overrange',fuse:'mA fuse blown',jack:'Mode/jack mismatch',liveOhm:'External supply LIVE',openOhm:'Ohm path open',floating:'Voltage input floating',seriesV:'Voltmeter in series',shunt:'Ammeter across load'};
function meterInfo(input,s) {
  const p=meterState(input);
  let name='Open input',info='Mode does not engage an active measurement path',resistance='',open=true;
  if(p.jack===1 || p.jack===2){
    const isMA=p.jack===1;
    name=isMA?'mA shunt path':'10 A shunt path';
    resistance=isMA?'1 Ω':'0.02 Ω';
    open=isMA && Boolean(s.fuse);
    info=open?'Fuse blown; shunt current is zero':'Current through meter path: '+fmt(1000*s.meterCurrent)+' mA';
  }else if(p.mode===0){
    name='High-Z voltage input';resistance='10 MΩ';open=false;
    info='DC reading takes red lead positive relative to black';
  }else if(p.mode===2){
    name='Internal test current';open=p.power||p.wiring!==0;
    resistance=p.range?'0.1 mA':'1 mA';
    info=open?'No closed internal test-current loop':'Supplies '+resistance+' test current to unknown R';
  }
  const range=p.mode===0?(p.range?'20 V':'2 V'):p.mode===2?(p.range?'2000 Ω':'200 Ω'):p.jack===2?'10 A':p.range?'200 mA':'20 mA';
  return {p,name,info,resistance,open,range};
}
function describeMeter(p,s) {
  const q=meterInfo(p,s);
  return q.name+'. '+q.info+'. '+q.range+' range displays '+s.dialText+'. '+(s.status==='ok'?'':meterStatus[s.status]+'. ')+'Load A-to-B voltage is '+fmt(s.voltage)+' V; external supply total current is '+fmt(s.current)+' mA.';
}
function meterPath(g,p,s) {
  const q=meterInfo(p,s);p=q.p;
  tx(g,155,22,'Inside DMM · '+q.name,{fill:muted,'font-size':13});
  tx(g,39,63,['VΩ','mA','10 A'][p.jack],{fill:copper});
  tx(g,279,63,'COM',{fill:ink});
  dot(g,36,94,5,copper);dot(g,279,94,5);
  wire(g,36,94,68,94);wire(g,96,94,113,94);wire(g,207,94,279,94);
  if(q.open){
    wire(g,68,94,94,78,{stroke:copper});
    dot(g,96,94,2,copper);
  }else{wire(g,68,94,96,94,{stroke:jade});}
  rect(g,113,79,94,30,q.open?faint:jade,'#eff4ef');
  tx(g,160,100,q.resistance||'Open',{fill:q.open?muted:jade});
  tx(g,158,143,q.open?'Input path open':q.name==='Internal test current'?'Computes U/I from known I':'Input path closed',{fill:q.open?copper:jade});
  tx(g,158,174,['Parallel across load','In series with supply & load','External leads disconnected'][p.wiring],{fill:muted,'font-size':13});
  split(g,305);
  tx(g,430,24,'Range: '+q.range,{fill:muted});
  rect(g,335,45,187,55,ink,'#edf2e7',{rx:4});
  tx(g,429,81,s.dialText,{'font-size':24,'font-family':'monospace','font-weight':600});
  tx(g,430,135,meterStatus[s.status]||'Live reading',{fill:s.hasWarning?copper:jade});
  tx(g,430,169,s.sourceLimited?'Supply current-limited (2 A)':'External supply '+(p.power?'ON':'OFF'),{fill:muted,'font-size':13});
}

function describeSource(p,s) {
  return 'Each coulomb gains '+fmt(p.source)+' J from the source, loses '+fmt(s.drop)+' J across internal resistance, and delivers '+fmt(s.voltage)+' J externally. Ammeter reads '+fmt(s.current)+' A; voltmeter reads E − Ir = '+fmt(s.voltage)+' V.';
}
function sourceDrop(g,p,s) {
  tx(g,149,23,'Terminal voltage vs. load current',{fill:muted});
  const x=57,y=148,w=187,h=91;
  arrow(g,x,y,269,y,{stroke:ink});arrow(g,x,y,x,34,{stroke:ink});
  tx(g,36,38,'U/V',{fill:muted});tx(g,276,171,'I/A',{fill:muted});
  tx(g,36,y-h+4,fmt(p.source),{fill:copper});
  tx(g,x+w,y+18,fmt(p.source/p.internal,2),{'font-size':12,fill:muted});
  wire(g,x,y-h,x+w,y,{stroke:jade,'stroke-width':2.2});
  const xx=x+w*s.drop/p.source,yy=y-h*s.voltage/p.source;
  wire(g,xx,yy,xx,y,{stroke:faint,'stroke-dasharray':'3 3'});dot(g,xx,yy,4.5,copper);
  tx(g,145,191,'Dot = current operating point',{fill:muted,'font-size':12});
  split(g,298);
  tx(g,426,24,'Energy split per coulomb',{fill:muted});
  const width=211,inside=width*s.drop/p.source;
  rect(g,319,54,width,22,'none','#d7dfd8');
  rect(g,319,54,inside,22,'none',copper);rect(g,319+inside,54,width-inside,22,'none',jade);
  tx(g,426,105,'Internal heat  '+fmt(s.drop)+' J/C',{fill:copper});
  tx(g,426,134,'Terminal out  '+fmt(s.voltage)+' J/C',{fill:jade});
  tx(g,426,169,'E = U + Ir = '+fmt(p.source)+' V');
}

function describeSensor(p,s) {
  return 'Lower-leg photoresistor is '+fmt(s.resistance)+' kΩ, divider voltage Uₛ = '+fmt(s.signal)+' V, reference U₀ = '+fmt(s.reference)+' V. '+(s.current?'Since Uₛ > U₀, the relay closes and lamp current is '+fmt(s.current)+' mA.':s.signal===s.reference?'Both voltages match, so the relay stays open with zero lamp current.':'Since Uₛ < U₀, the relay opens and lamp current is zero.');
}
function lightDivider(g,p,s) {
  tx(g,100,23,'LDR voltage divider',{fill:muted});
  tx(g,51,48,'+'+fmt(p.supply)+' V',{fill:copper});
  wire(g,51,52,51,62);rect(g,43,62,16,25);wire(g,51,87,51,111);dot(g,51,95,3.3);
  rect(g,43,111,16,27,blue,'#e5edf2');wire(g,51,138,51,153);wire(g,39,153,63,153);
  tx(g,104,72,'3.3 kΩ');tx(g,105,134,fmt(s.resistance)+' kΩ',{fill:blue});
  tx(g,99,181,fmt(p.light)+' lx · lower leg',{fill:blue});
  wire(g,51,95,173,95);wire(g,173,95,173,80);wire(g,173,80,232,80);
  tx(g,126,89,'Uₛ '+fmt(s.signal)+' V',{fill:jade,'font-size':12});
  mark(g,'path',{d:'M 232 55 L 232 139 L 306 97 Z',fill:'#e8f1e9',stroke:jade,'stroke-width':2});
  tx(g,245,85,'+',{fill:jade});tx(g,245,123,'−',{fill:jade});
  wire(g,189,119,232,119);
  tx(g,186,147,'U₀ '+fmt(s.reference)+' V',{fill:copper,'font-size':12});
  tx(g,268,180,'Comparator',{fill:muted});
  wire(g,306,97,333,97);
  rect(g,333,81,46,32,jade,'#eef3ea');tx(g,356,102,'Drive',{'font-size':12,fill:jade});
  const closed=s.current>0;
  wire(g,408,96,433,96);wire(g,433,96,462,closed?96:76,{stroke:closed?jade:copper,'stroke-width':2.3});
  wire(g,462,96,506,96);dot(g,433,96,2.8);dot(g,462,96,2.8);
  wire(g,379,97,427,97,{stroke:muted,'stroke-dasharray':'3 3','stroke-width':1});
  tx(g,456,57,closed?'Contacts closed':'Contacts open',{fill:closed?jade:copper});
  tx(g,457,137,'Lamp '+fmt(s.current)+' mA',{fill:closed?jade:muted});
  tx(g,457,178,'Threshold '+p.threshold+' lx',{fill:muted});
}

function describeLamp(p,s) {
  const cold=3.8*p.coldRatio/p.ratedI;
  return p.voltage===0?'Both voltmeter and ammeter read zero, so filament dissipation is zero. Model cold resistance is '+fmt(cold)+' Ω, which cannot be computed from 0/0.':
    'Operating voltage '+fmt(p.voltage)+' V, ammeter '+fmt(s.current)+' A, steady filament resistance U/I = '+fmt(s.resistance)+' Ω (above cold '+fmt(cold)+' Ω). Input power is '+fmt(s.power)+' W; absolute temperature is not modeled.';
}
function filament(g,p,s) {
  tx(g,141,23,'Steady thermal dissipation',{fill:muted});
  const ratio=s.power/(3.8*p.ratedI);
  const red=Math.round(94+121*ratio),green=Math.round(82+52*ratio),blueChannel=Math.round(70-20*ratio);
  const color='rgb('+red+','+green+','+blueChannel+')';
  let shape='M 41 96 L 57 96';
  for(let i=0;i<13;i++)shape+=' q 4 -34 8 0 t 8 0';
  wire(g,21,96,57,96);wire(g,257,96,281,96);
  mark(g,'path',{d:shape,fill:'none',stroke:color,'stroke-width':2.5,'stroke-linecap':'round'});
  if(ratio>0)for(const x of [86,146,206]){
    const wave='M '+x+' 66 q -5 -5 0 -10 t 0 -10';
    mark(g,'path',{d:wave,fill:'none',stroke:copper,'stroke-width':1.5,opacity:.18+.82*ratio});
  }
  tx(g,151,140,'Power P = '+fmt(s.power)+' W',{fill:copper});
  tx(g,151,171,'R = '+fmt(s.resistance)+' Ω',{fill:ink});
  split(g,299);
  tx(g,427,23,'Filament I–U characteristic',{fill:muted});
  const x=340,y=154,w=170,h=101;
  arrow(g,x,y,537,y,{stroke:ink});arrow(g,x,y,x,36,{stroke:ink});
  tx(g,325,39,'I/A',{fill:muted,'font-size':12});tx(g,527,172,'U/V',{fill:muted,'font-size':12});
  let curve='';
  for(let i=0;i<=50;i++){
    const voltage=3.8*i/50,current=electricity.lamp.sample({...p,voltage},s.t).current;
    curve+=(i?' L ':'M ')+(x+w*i/50)+' '+(y-h*current/p.ratedI);
  }
  mark(g,'path',{d:curve,fill:'none',stroke:jade,'stroke-width':2});
  dot(g,x+w*p.voltage/3.8,y-h*s.current/p.ratedI,4.5,copper);
  tx(g,430,188,'Dot = current steady point',{fill:muted,'font-size':12});
}

function describeOhm(p,s) {
  const shunt=1000*s.current-s.coilCurrent;
  const route=s.multiplier===100?'Shunt branch is open; all loop current flows through the coil.':'Loop current splits into '+fmt(s.coilCurrent)+' μA through the coil and '+fmt(shunt)+' μA through the shunt.';
  return route+' 10 μA gives 30 full-scale divisions; current pointer is at '+fmt(s.divisions,2)+' div. '+s.dialText+'.';
}
function ohmBranches(g,p,s) {
  const spec=ohmRangeSpec(p.range),shunt=spec.shuntResistance;
  tx(g,158,23,'Two current paths in ohmmeter',{fill:muted});
  dot(g,79,94,3);dot(g,258,94,3);wire(g,27,94,79,94);wire(g,258,94,288,94);
  wire(g,79,62,79,126);wire(g,258,62,258,126);
  wire(g,79,62,113,62);wire(g,223,62,258,62);
  rect(g,113,48,110,28,jade,'#edf4ee');
  tx(g,168,68,'Coil 15 kΩ',{fill:jade});
  if(Number.isFinite(shunt)){
    wire(g,79,126,113,126);wire(g,223,126,258,126);
    rect(g,113,112,110,28,blue,'#e8edf1');
    tx(g,168,131,'Shunt '+fmt(shunt,4)+' kΩ',{'font-size':12,fill:blue});
  }else{
    wire(g,79,126,149,126);wire(g,149,126,182,108,{stroke:copper});wire(g,184,126,258,126);
    dot(g,149,126,2.7);dot(g,184,126,2.7);
  }
  tx(g,158,155,Number.isFinite(shunt)?'Shunt branch '+fmt(1000*s.current-s.coilCurrent)+' μA':'Shunt branch open',{fill:blue});
  tx(g,158,183,'Coil branch '+fmt(s.coilCurrent)+' μA',{fill:jade});
  split(g,306);
  tx(g,434,24,s.rangeLabel+' · '+['Leads open','Zero short','Unknown R'][p.connection],{fill:muted});
  const x=335,w=174,y=69;
  wire(g,x,y,x+w,y,{stroke:faint,'stroke-width':3});
  for(let i=0;i<=30;i++){
    wire(g,x+w*i/30,y-2,x+w*i/30,y+(i%5===0?9:4),{stroke:muted,'stroke-width':1});
  }
  const tip=x+w*s.divisions/30;
  mark(g,'polygon',{points:tip+','+(y-2)+' '+(tip-4)+','+(y-13)+' '+(tip+4)+','+(y-13),fill:copper});
  tx(g,x,98,'0 div',{'font-size':12});tx(g,x+w,98,'30 div',{'font-size':12});
  tx(g,427,126,'I_loop = '+fmt(s.current,4)+' mA');
  const status=p.connection===0?'Open · ∞':s.overrange?'Coil overrange':p.connection===1?(s.physZeroed?(s.needsZero?'At 0 mark · confirm':'Zeroed'):'Keep zeroing'):s.needsZero?'Range not zeroed':'Dial '+fmt(s.indicated,2)+' kΩ';
  tx(g,427,160,status,{fill:s.overrange||s.needsZero?copper:jade});
  tx(g,427,184,'Full-scale coil current 10 μA',{fill:muted,'font-size':12});
}

const instrumentInsights={
  resistivity:{title:'Wire Cross Section & Active Span',describe:describeWire,draw:wireSection},
  multimeter:{title:'Internal Input Path of a Digital Multimeter',describe:describeMeter,draw:meterPath},
  emf:{title:'Internal Resistance & Energy per Coulomb',describe:describeSource,draw:sourceDrop},
  sensor:{title:'From LDR Divider to Relay Switching',describe:describeSensor,draw:lightDivider},
  lamp:{title:'Steady Filament Heating & Nonlinear Resistance',describe:describeLamp,draw:filament},
  analogOhm:{title:'Ohmmeter Shunting & Coil Deflection',describe:describeOhm,draw:ohmBranches}
};

return {instrumentInsights};
})();
