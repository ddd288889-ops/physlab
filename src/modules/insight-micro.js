modules["insight-micro.js"]=(()=>{
// Static statistical illustrations. The clock is read exclusively from the corresponding experiment sample.
const {line, arrow, mark, label}=modules["insight-draw.js"];

const ink='#233b36', pine='#286957', copper='#98552e', ochre='#906823', muted='#535f59';
const mint='#d6e6dc', pale='#e4dbca', ivory='#faf7ed', indigo='#695782';
const frame=(svg,x,y,w,h,fill,stroke='none',radius=0)=>mark(svg,'rect',{x,y,width:w,height:h,fill,stroke,rx:radius});
const dot=(svg,x,y,r,fill,stroke='none')=>mark(svg,'circle',{cx:x,cy:y,r,fill,stroke});
const txt=(svg,x,y,value,fill=ink,size=14,anchor='start')=>label(svg,x,y,value,{fill,'font-size':size,'text-anchor':anchor});
const rule=(svg,x1,y1,x2,y2,color,width=1)=>line(svg,x1,y1,x2,y2,{stroke:color,'stroke-width':width});
const fmt=(n,d)=>Number(n).toFixed(d);

function relativeBar(svg,y,title,ratio,max,color){
  const x=302,w=236;
  txt(svg,x,y,title);
  txt(svg,x+w,y,fmt(ratio,2)+'×',color,15,'end');
  frame(svg,x,y+9,w,9,pale,'none',4);
  frame(svg,x,y+9,w*Math.min(1,ratio/max),9,color,'none',4);
  const one=x+w/max;
  rule(svg,one,y+5,one,y+22,ink);
}

const particles=[
  [.10,.22], [.36,.17], [.63,.28], [.85,.16], [.20,.47], [.46,.52],
  [.72,.57], [.91,.71], [.12,.77], [.33,.82], [.57,.75], [.80,.89]
];
function gasState(p,s,constantVolume){
  const temperature=constantVolume?s.kelvin:p.temp;
  const volume=constantVolume?p.volume:s.totalVolume;
  const speed=Math.sqrt(temperature/300);
  return {temperature,volume,speed,impacts:400/volume*speed};
}
function drawGas(svg,p,s,constantVolume){
  const g=gasState(p,s,constantVolume);
  txt(svg,16,21,constantVolume?'Isochoric gas schematic':'Gas cylinder schematic');
  txt(svg,16,44,'Total volume '+fmt(g.volume,0)+' mL',muted);
  const left=20,top=56,height=91;
  const innerWidth=237*g.volume/900;
  frame(svg,left,top,constantVolume?innerWidth+3:244,height,ivory,pale,5);
  frame(svg,left+1,top+1,innerWidth,height-2,mint);
  const wall=left+1+innerWidth;
  if(!constantVolume){
    rule(svg,wall+3,top+height/2,267,top+height/2,muted,4);
    frame(svg,wall-2,top+3,5,height-6,ink,'none',2);
  }else{
    frame(svg,wall-2,top,4,height,ink);
  }
  const dotsWidth=innerWidth-14;
  for(const [i,[px,py]] of particles.entries()){
    const x=left+7+px*dotsWidth, y=top+7+py*(height-30);
    if(i===1||i===4||i===7||i===10){
      // Directions of four sample velocities; lengths encode the temperature scale.
      const dx=(px>.65?-1:1)*10*g.speed,dy=(py>.65?-1:1)*8*g.speed;
      arrow(svg,x,y,x+dx,y+dy,{stroke:copper,'stroke-width':1.5});
    }
    dot(svg,x,y,3.4,pine);
  }
  const bounce=wall-3;
  arrow(svg,bounce-19,126,bounce,134,{stroke:indigo,'stroke-width':1.6});
  arrow(svg,bounce,134,bounce-19,142,{stroke:indigo,'stroke-width':1.6});
  txt(svg,16,171,'Arrows: sample speeds (illustrative)',muted,13);
  txt(svg,16,192,'Purple: one wall impact before & after',indigo,13);
  txt(svg,302,21,'Relative microscopic changes');
  relativeBar(svg,52,'Typical thermal speed',g.speed,1.35,pine);
  relativeBar(svg,108,'Wall impact rate / area',g.impacts,2.5,copper);
  txt(svg,302,166,'Tick = baseline at 300 K, 400 mL',muted,13);
}

function photonPacket(svg,x,y,frequency){
  // Draw a schematic packet, compressed longitudinally when frequency increases.
  const dx=59,dy=42,dist=Math.hypot(dx,dy),cycles=1.1+frequency*.20;
  let path='';
  for(let i=0;i<=42;i++){
    const f=i/42,amp=Math.sin(Math.PI*f)*Math.sin(2*Math.PI*cycles*f)*3.3;
    const px=x+dx*f-dy/dist*amp,py=y+dy*f+dx/dist*amp;
    path+=(i?' L':'M')+fmt(px,2)+' '+fmt(py,2);
  }
  mark(svg,'path',{d:path,stroke:ochre,'stroke-width':2,fill:'none'});
  arrow(svg,x+dx-1,y+dy-1,x+dx+7,y+dy+5,{stroke:ochre,'stroke-width':1.8});
}
function drawPhoto(svg,p,s){
  const photon=.4135667696*p.frequency,emission=s.energy>0;
  txt(svg,16,21,'Light striking a metal surface');
  txt(svg,16,44,'Incident photons',ochre);
  frame(svg,16,112,248,42,'#d8dcda');
  rule(svg,16,112,264,112,ink,2);
  txt(svg,28,139,'Metal',muted);
  const count=1+Math.floor((p.flux-1)/7);
  for(let i=0;i<count;i++)photonPacket(svg,30+16*i,65,p.frequency);
  if(emission){
    const rise=16+Math.sqrt(s.energy)*12;
    arrow(svg,126,110,169,110-rise,{stroke:pine,'stroke-width':2.2});
    dot(svg,172,108-rise,5,pine);
    txt(svg,177,104-rise,'Photoelectron',pine);
  }else{
    txt(svg,126,93,'Below threshold',muted);
  }
  txt(svg,16,176,'Photon flux '+fmt(p.flux,0)+' × 10¹²/s',muted,13);
  txt(svg,298,21,'Energy of one photon');
  const left=302,width=224,pos=e=>left+width*e/5;
  txt(svg,left,48,'hν = '+fmt(photon,2)+' eV',ochre);
  frame(svg,left,61,width,13,pale,'none',3);
  frame(svg,left,61,width*Math.min(photon,p.work)/5,13,ochre);
  if(emission)frame(svg,pos(p.work),61,width*s.energy/5,13,pine);
  rule(svg,pos(p.work),55,pos(p.work),79,ink,2);
  for(let e=0;e<=5;e++){
    rule(svg,pos(e),79,pos(e),84,muted);
    txt(svg,pos(e),100,String(e),muted,12,'middle');
  }
  txt(svg,298,126,'Black line: work function '+fmt(p.work,2)+' eV');
  txt(svg,298,151,emission?'Max kinetic energy '+fmt(s.energy,2)+' eV':'No photoelectrons emitted',emission?pine:muted);
  txt(svg,298,176,'Saturation current '+fmt(s.current,3)+' μA',muted,13);
}

function molecule(svg,x,y,tilt,height){
  // Carboxyl head meets water; a bent hydrophobic tail extends into the air.
  const path='M'+x+' '+(y-2)+' l'+(tilt-2)+' '+(-height*.35)+' l5 '+(-height*.26)+' l'+(tilt-2)+' '+(-height*.39);
  mark(svg,'path',{d:path,fill:'none',stroke:copper,'stroke-width':3.3,'stroke-linecap':'round','stroke-linejoin':'round'});
  dot(svg,x,y,4.8,pine);
}
function drawOil(svg,p,s){
  const progress=p.filmProgress??100,settled=progress>=100;
  txt(svg,16,21,'Top view of oil film on water');
  frame(svg,16,38,227,111,'#dce9e5','#a7bcb2',8);
  // Area varies as the square of the patch's linear extent. The perimeter is illustrative.
  const radius=47*Math.sqrt(s.area/480),cx=127,cy=93;
  let outline='';
  for(let i=0;i<=60;i++){
    const a=2*Math.PI*i/60,r=radius*(1+.07*Math.sin(3*a)+.045*Math.cos(5*a));
    outline+=(i?' L':'M')+fmt(cx+1.26*r*Math.cos(a),2)+' '+fmt(cy+r*Math.sin(a),2);
  }
  mark(svg,'path',{d:outline+' Z',fill:'#d7b985',stroke:copper,'stroke-width':1.6});
  dot(svg,cx,cy,2.1,ink);
  rule(svg,cx+4,cy,241,cy,muted);
  rule(svg,241,cy,263,66,muted);
  txt(svg,16,174,'Area '+fmt(s.area,1)+' cm²',muted);
  txt(svg,278,21,'Zoomed water-surface profile');
  frame(svg,278,111,262,38,'#dce9e5');
  rule(svg,278,111,540,111,pine,1.4);
  txt(svg,525,138,'Water',pine,14,'end');
  if(settled){
    for(let i=0;i<10;i++)molecule(svg,296+19*i,111,-1,40);
    const x=506;
    rule(svg,x,72,x,111,ink);
    rule(svg,x-5,72,x+5,72,ink);
    rule(svg,x-5,111,x+5,111,ink);
    txt(svg,280,54,'Hydrophilic heads on water, tails up',muted,13);
    txt(svg,278,174,'Monolayer thickness '+fmt(s.diameter,2)+' nm',pine);
  }else{
    // A patch contains aggregated oil before spreading. No molecular thickness can yet be inferred.
    const spread=progress/100;
    const width=55+115*spread;
    mark(svg,'path',{d:'M302 111 Q'+(302+width*.25)+' '+(39+40*spread)+' '+(302+width*.57)+' '+(72+25*spread)+' Q'+(302+width*.83)+' '+(77+21*spread)+' '+(302+width)+' 111 Z',fill:'#d8b982',stroke:copper,'stroke-width':1.6});
    for(let i=0;i<3;i++)molecule(svg,365+width*.5+i*14,111,2,22);
    txt(svg,280,54,'Oil drop still spreading',copper,13);
    txt(svg,278,174,'Estimate V/S once spread flat',muted);
  }
}

function drawDecay(svg,p,s){
  const f=s.fraction/100;
  txt(svg,16,21,'Expected sample fraction');
  for(let i=0;i<64;i++){
    const occupied=((i*37)%64+.5)/64<f;
    dot(svg,27+(i%8)*24,43+Math.floor(i/8)*13.5,4.4,occupied?pine:'#d4cec1');
  }
  dot(svg,23,162,4.4,pine);
  txt(svg,35,167,'Parent',ink,13);
  dot(svg,115,162,4.4,'#d4cec1');
  txt(svg,127,167,'Decayed',muted,13);
  txt(svg,255,21,'Single-nucleus chance & activity');
  txt(svg,255,54,'Decay chance per nucleus in next 1 s',muted,13);
  const chance=1-2**(-1/p.halfLife);
  frame(svg,255,65,214,10,pale,'none',4);
  frame(svg,255,65,214*chance,10,copper,'none',4);
  txt(svg,535,76,fmt(100*chance,1)+'%',copper,15,'end');
  txt(svg,255,109,'Expected activity '+fmt(s.activity,2)+' Bq',pine);
  txt(svg,255,134,'Half-life '+fmt(p.halfLife,1)+' s · '+fmt(s.fraction,1)+'% left',muted,13);
  txt(svg,255,166,'Individual decay times are unpredictable.',muted,13);
}

const microInsights={
  boyle:{
    title:'How Gas Collisions Create Pressure',
    describe(p,s){
      const g=gasState(p,s,false);
      return 'Relative to the same gas at 300 K and 400 mL, wall impact rate per unit area is '+fmt(g.impacts,2)+'×. Current absolute pressure is '+fmt(s.pressure,2)+' kPa; under isothermal compression, average impulse per impact stays constant.';
    },
    draw(svg,p,s){drawGas(svg,p,s,false);}
  },
  isochoric:{
    title:'How Heating Changes Wall Collisions',
    describe(p,s){
      const g=gasState(p,s,true),energy=1.5*8.617333262e-2*g.temperature;
      return 'At '+fmt(g.temperature,2)+' K, average translational kinetic energy per molecule is about '+fmt(energy,1)+' meV. Isochoric heating increases both wall impact rate and average impulse per hit, bringing pressure to '+fmt(s.pressure,2)+' kPa.';
    },
    draw(svg,p,s){drawGas(svg,p,s,true);}
  },
  photoelectric:{
    title:'How One Photon\'s Energy Splits',
    describe(p,s){
      const hf=.4135667696*p.frequency;
      return s.energy>0
        ? 'Each photon carries '+fmt(hf,2)+' eV; after subtracting the work function, a photoelectron gains up to '+fmt(s.energy,2)+' eV. Raising photon flux at fixed frequency increases saturation current while max kinetic energy stays constant.'
        : 'Photon energy is '+fmt(hf,2)+' eV vs. work function '+fmt(p.work,2)+' eV—below threshold. In this single-photon model, increasing photon flux still yields no photocurrent.';
    },
    draw:drawPhoto
  },
  oilFilm:{
    title:'From Water-Surface Area to Molecular Scale',
    describe(p,s){
      const v=fmt(s.volume,3)+' μL',a=fmt(s.area,1)+' cm²';
      return (p.filmProgress??100)>=100
        ? 'Pure oleic acid volume '+v+', spread area '+a+'. Under a packed-monolayer model, V/S = '+fmt(s.diameter,2)+' nm estimates molecular size normal to the film; molecules are shown magnified.'
        : 'Pure oleic acid volume '+v+', current patch covers '+a+'. Because the oil has not yet spread into a uniform monolayer, V/S does not yet represent molecular size.';
    },
    draw:drawOil
  },
  decay:{
    title:'Single-Nucleus Randomness & Bulk Half-Life',
    describe(p,s){
      return 'Starting from '+p.initial+' parent nuclei, at '+fmt(s.t,2)+' s the expected remaining count is '+fmt(s.remaining,1)+'. The 64 dots show only the bulk fraction; each surviving nucleus has a 50% decay chance over the next half-life.';
    },
    draw:drawDecay
  }
};

return {microInsights};
})();
