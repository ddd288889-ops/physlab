modules["probe-micro.js"]=(()=>{
const {mark, line, arrow, label}=modules["insight-draw.js"];

const ink='#2e473f',jade='#29735b',copper='#995c31',blue='#38698b',muted='#63716a',grid='#b9c9bc';
const k=1.380649e-23,NA=6.02214076e23,mN2=.028/NA,e=1.602176634e-19;
const n3=n=>Number(n.toPrecision(3)).toString().replace('-','−');
const t=(g,x,y,value,col=ink,anchor='middle',size=16)=>label(g,x,y,value,{fill:col,'text-anchor':anchor,'font-size':size});
const l=(g,x1,y1,x2,y2,col=ink,width=2)=>line(g,x1,y1,x2,y2,{stroke:col,'stroke-width':width});
const a=(g,x1,y1,x2,y2,col=jade)=>arrow(g,x1,y1,x2,y2,{stroke:col,'stroke-width':2.5});
const rect=(g,x,y,width,height,fill='none',stroke=ink)=>mark(g,'rect',{x,y,width,height,rx:3,fill,stroke,'stroke-width':1.6});
const disk=(g,cx,cy,r,fill)=>mark(g,'circle',{cx,cy,r,fill});
const poly=(g,points,col=ink,width=2)=>mark(g,'polyline',{points:points.map(p=>p.join(',')).join(' '),fill:'none',stroke:col,'stroke-width':width,'stroke-linejoin':'round'});
const control=(label,unit,min,max,step,start)=>({label,unit,min,max,step,start});
const read=(label,unit,value,explain)=>({label,unit,value,explain});
function bar(g,x,y,width,height,f,col){
  rect(g,x,y,width,height,'#edf2eb',grid);
  if(f>0)rect(g,x,y,width*Math.min(1,f),height,col,col);
}
const filmBias={
  id:'film-boundary',title:'Slightly Miscounting Grid Squares',question:'For the same drop of oleic acid, if too many outer squares are counted, which way does thickness bias?',
  control:control('Relative area estimate bias','%',-20,20,1,0),
  condition:'Keeps oleic acid volume and spreading progress fixed, varying only counted area. Average thickness approximates molecular extent along the film normal only once fully spread.',
  observe(p,s,x){const area=s.area*(1+x/100);return read('Equivalent film thickness','nm',1e4*s.volume/area,
    'Same volume '+n3(s.volume)+' μL; area shifts from '+n3(s.area)+' to '+n3(area)+' cm². '+((p.filmProgress??100)<100?'Film is still spreading.':'Assumes a closely packed monolayer.'));},
  draw(g,p,s,x){
    t(g,146,28,'Top view · grid count',ink,'middle',15);t(g,409,28,'Same volume · zoomed profile',ink,'middle',15);
    for(let i=0;i<9;i++){l(g,42+24*i,48,42+24*i,176,grid,1);if(i<6)l(g,42,52+i*24,234,52+i*24,grid,1);}
    const base=19+35*Math.sqrt(s.area/480);
    for(const [r,c,dash] of [[base,jade,''],[base*Math.sqrt(1+x/100),copper,'5 3']])
      mark(g,'circle',{cx:143,cy:112,r,stroke:c,'stroke-width':2.8,'stroke-dasharray':dash||'none',fill:'none'});
    const height=39/(1+x/100),width=116*(1+x/100);
    rect(g,406-width/2,138-height,width,height,'#e5cba9',copper);l(g,299,138,521,138,blue);t(g,405,174,n3(filmBias.observe(p,s,x).value)+' nm',copper);
    t(g,145,205,'Solid: model edge · Dashed: estimate',muted,'middle',13);
    t(g,410,205,'Thickness magnified relatively',muted,'middle',13);
  }
};
function impactRate(p,s){
  // Equilibrium molecules crossing unit area from one side: J = n <v>/4.
  const density=.01*NA/(s.totalVolume*1e-6);
  return density*Math.sqrt(k*p.temp/(2*Math.PI*mN2));
}
const wallWindow={
  id:'wall-window',title:'Counting Collisions on a Piston Patch',question:'After compressing the gas, how many impacts hit the same patch in 1 ns on average?',
  control:control('Microscopic patch area','nm²',5,120,5,40),
  condition:'Sealed 0.010 mol ideal N₂ in thermal equilibrium; wall impact flux J = (N/V)⟨v⟩/4. Area is a microscopic sampling patch; tubing dead volume is included in total volume.',
  observe(p,s,x){return read('Expected impacts in 1 ns','impacts',impactRate(p,s)*x*1e-27,
    'Total volume '+n3(s.totalVolume)+' mL, absolute pressure '+n3(s.pressure)+' kPa. At constant temperature, wall impact flux scales in proportion to pressure.');},
  draw(g,p,s,x){
    t(g,146,29,'Gas layer near piston wall',ink,'middle',15);t(g,412,29,'Zoomed sampling patch',ink,'middle',15);
    rect(g,35,52,199,110,'#e2efea',grid);l(g,233,49,233,166,ink,4);
    const density=400/s.totalVolume;
    for(let i=0;i<Math.round(12*density);i++){const u=49+(i*37)%161,v=64+(i*23)%84;disk(g,u,v,3.7,jade);if(i%3===0)a(g,u,v,u+12,v-5,blue);}
    const side=Math.sqrt(x/120)*90;rect(g,333,51,157,114,'#edf1e8',grid);rect(g,412-side/2,108-side/2,side,side,'#dabd95',copper);
    t(g,145,193,'Density N/V varies with piston',muted,'middle',13);t(g,412,193,'Patch '+n3(x)+' nm² · 1 ns',copper,'middle',14);
  }
};
const wallImpulse={
  id:'wall-impulse',title:'Impulse of a Single Wall Collision',question:'When heating a sealed gas, what impulse does a molecule at a fixed multiple of thermal speed impart to the wall?',
  control:control('Normal speed / thermal component','×',.25,2,.05,1),
  condition:'Nitrogen molecule near 28 u (M = 28 g/mol). Rigid stationary wall with elastic specular reflection; thermal speed component is √(kT/m).',
  observe(p,s,x){const u=x*Math.sqrt(k*s.kelvin/mN2);return read('Normal impulse on wall','10⁻²³ N·s',2*mN2*u*1e23,
    'Normal velocity '+n3(u)+' m/s reverses while tangential momentum stays unchanged. The panel reading of '+n3(s.pressure)+' kPa comes from accumulating all molecular impulses over time.');},
  draw(g,p,s,x){
    t(g,146,28,'Single elastic impact',ink,'middle',15);t(g,418,28,'Normal impulse on wall',ink,'middle',15);
    l(g,223,50,223,168,ink,5);const v=x*Math.sqrt(s.kelvin/423.15),dx=36+53*v;
    a(g,223-dx,62,220,108,blue);a(g,220,108,223-dx,154,jade);disk(g,213,108,5,copper);
    const impulse=wallImpulse.observe(p,s,x).value;
    a(g,326,110,326+6.8*impulse,110,copper);t(g,410,157,n3(impulse)+' × 10⁻²³ N·s',copper);
    t(g,146,194,'Blue: incident · Green: reflected',muted,'middle',13);t(g,414,194,'Normal to wall',muted,'middle',14);
  }
};
const retarding={
  id:'stopping-barrier',title:'Retarding Field as an Energy Barrier',question:'Can the fastest photoelectrons reach a collector biased at a retarding potential?',
  control:control('Collector retarding voltage','V',0,4,.05,.5),
  condition:'Uniform retarding field between parallel plates; tracks only one electron emitted along the normal with maximum initial kinetic energy. Real electrons span a range of energies and angles.',
  observe(p,s,x){const K=s.energy;return read('Max remaining K at collector','eV',Math.max(0,K-x),
    K<=0?'Incident light cannot eject photoelectrons with positive kinetic energy.':x>K?'Fastest electrons turn back between plates; value is 0.':Math.abs(K-x)<1e-10?'Exactly at the barrier; final kinetic energy is 0.':'Electron clears a '+n3(x)+' eV barrier; bench stopping potential is '+n3(s.stopping)+' V.');},
  draw(g,p,s,x){
    t(g,279,29,'Cathode → Retarding field → Collector',ink,'middle',15);
    const L=76,R=463,yy=108;rect(g,L-9,66,9,83,'#d6b68c',copper);rect(g,R,66,9,83,'#c1d3d2',blue);
    poly(g,[[L-5,149],[L-5,157],[260,157]],muted,1.4);
    poly(g,[[R+5,149],[R+5,157],[278,157]],muted,1.4);
    l(g,260,147,260,167,copper);l(g,278,152,278,162,blue);
    for(let j=0;j<4;j++){const px=115+j*85;a(g,px,75,px+x*9,75,blue);}
    if(s.energy>0){const f=x>0?Math.min(1,s.energy/x):1,stop=L+(R-L)*f;if(stop>L+3)a(g,L+3,yy,stop,yy,jade);
      if(f<1)a(g,stop,132,Math.max(L+2,stop-52),132,copper);disk(g,stop,yy,4.5,copper);}
    else t(g,270,119,'No photoelectrons emitted',muted,'middle',15);
    t(g,L,176,'Cathode',ink,'middle',14);t(g,R,176,'Collector',ink,'middle',14);t(g,277,203,'Max K₀ = '+n3(s.energy)+' eV  ·  Barrier = '+n3(x)+' eV',muted,'middle',14);
  }
};
const quantumCounts={
  id:'photon-counting',title:'Counting Photoelectrons in a Short Gate',question:'Above threshold, does doubling exposure time change the mean count or each electron\'s energy?',
  control:control('Counting gate width','ps',1,20,1,5),
  condition:'Assumes exactly ΦΔt incident photons in the gate, each independently producing a collected electron with 10% probability under saturation; probability is zero below threshold.',
  observe(p,s,x){const N=p.flux*x,q=s.energy>0?.1:0;
    return read('Expected collected electrons','e⁻',N*q,'Incident photons: '+N+'; count std. dev.: '+n3(Math.sqrt(N*q*(1-q)))+'. Saturation current '+n3(s.current)+' μA reflects the same expectation.');},
  draw(g,p,s,x){
    const N=p.flux*x,q=s.energy>0?.1:0,E=N*q,sd=Math.sqrt(N*q*(1-q));
    t(g,276,29,'Photons & electrons in a short gate',ink,'middle',15);
    t(g,72,79,'Photons',blue,'middle',14);bar(g,127,60,350,19,N/400,blue);
    t(g,72,127,'Mean e⁻',copper,'middle',14);bar(g,127,108,350,19,E/400,copper);
    const end=127+350*E/400,d=350*sd/400;l(g,Math.max(127,end-d),143,Math.min(477,end+d),143,ink,2);
    disk(g,end,143,3,ink);t(g,280,178,'Shared scale · Full scale = 400',muted,'middle',14);t(g,280,204,'Bar marks mean ± 1 SD, not a guaranteed outcome',muted,'middle',13);
  }
};
const decayWindow={
  id:'decay-window',title:'From Instantaneous Activity to Window Counts',question:'Does multiplying initial activity by gate duration overestimate total decays over a window?',
  control:control('Counting window from now','s',.1,12,.1,2),
  condition:'Parent nuclei decay independently with the same half-life; ideal 100%-efficiency counter counting parents only. Plot and reading give expected values.',
  observe(p,s,x){const probability=-Math.expm1(-Math.LN2*x/p.halfLife);
    return read('Expected decays in window','decays',s.remaining*probability,
      'Single-nucleus decay probability in this window is '+n3(100*probability)+'%. Multiplying initial activity by duration gives '+n3(s.activity*x)+', ignoring falling activity.');},
  draw(g,p,s,x){const T=p.halfLife,A=s.activity,points=[],yf=t=>141-90*2**(-t/T),xf=t=>59+435*t/12;
    t(g,275,29,'Shaded area = expected window counts',ink,'middle',15);l(g,59,144,500,144,ink);l(g,59,144,59,43,ink);
    for(let i=0;i<=50;i++)points.push([xf(x*i/50),yf(x*i/50)]);
    if(A>0){mark(g,'polygon',{points:[[59,141],...points,[xf(x),141]].map(q=>q.join(',')).join(' '),fill:'#c2d8c8'});const theory=[];for(let j=0;j<=80;j++)theory.push([xf(12*j/80),yf(12*j/80)]);poly(g,theory,jade);l(g,59,51,xf(x),51,copper,2);}
    l(g,xf(x),46,xf(x),145,blue,2);t(g,77,168,'Now',ink,'middle',14);t(g,466,168,'+12 s',ink,'middle',14);t(g,278,202,'Green: relative activity · Start = '+n3(A)+' Bq',muted,'middle',14);
  }
};
const resolution={
  id:'unresolved-width',title:'Can Two Different Widths Read the Same?',question:'If a second workpiece is wider by half a division, can every tool tell them apart?',
  control:control('Extra width of test piece','div',0,1,.05,.5),
  condition:'Examines quantization loss when rounding to whole divisions only. On the main bench, rulers and micrometers also allow estimating one extra digit.',
  observe(p,s,x){const trueB=p.width+x*s.resolution;
    const B=Number((Math.floor(trueB/s.resolution+.5+1e-9)*s.resolution).toFixed(4));
    const A=Math.floor(p.width/s.resolution+.5+1e-9)*s.resolution;
    return read('Rounded reading difference','mm',Number((B-A).toFixed(4)), 'True width difference '+n3(x*s.resolution)+' mm; original rounds to '+n3(A)+' mm, test piece rounds to '+n3(B)+' mm.');},
  draw(g,p,s,x){const q=s.resolution,A=Math.floor(p.width/q+.5+1e-9)*q,center=266,step=142,offset=(p.width-A)/q;
    const pos=f=>center+step*f;
    t(g,275,28,'Zoomed ticks around original reading',ink,'middle',15);
    l(g,77,108,497,108,ink);for(let i=-1;i<=1;i++){l(g,pos(i),99,pos(i),117,ink);t(g,pos(i),139,n3(A+i*q));}
    for(const f of [-.5,.5,1.5])l(g,pos(f),83,pos(f),122,grid,1);
    a(g,pos(offset),49,pos(offset),97,jade);a(g,pos(offset+x),167,pos(offset+x),121,copper);
    t(g,151,201,'Green: original true width',jade,'middle',14);t(g,394,201,'Copper: test true width',copper,'middle',14);
  }
};
const leads={
  id:'series-lead',title:'Adding Lead Contact Resistance',question:'When extra series resistance appears at the leads, how does true coil current change?',
  control:control('Total extra lead resistance','Ω',0,100,1,25),
  condition:'Contact resistance sits in series with the test loop while holding the current zero-knob setting and battery fixed; all ranges share a 10 μA coil. Reports actual coil branch current.',
  observe(p,s,x){const R=s.internal+(p.connection===2?p.external:0)+x/1000;
    const Ig=p.connection===0?0:10*(p.battery/R)/s.fullScaleCurrent;
    return read('Coil current with lead resistance','μA',Ig,
      p.connection===0?'Leads are open; added series resistance cannot create loop current.':'Original coil current '+n3(s.coilCurrent)+' μA; adding '+x+' Ω brings total loop resistance to '+n3(R)+' kΩ.');},
  draw(g,p,s,x){t(g,278,29,'Equivalent series loop & coil shunt',ink,'middle',15);const left=55,right=491;
    l(g,left,90,101,90);rect(g,101,78,94,24,'#d5e3d6');t(g,148,96,'Internal eq.',ink,'middle',13);l(g,195,90,243,90);
    const w=21+.72*x;rect(g,243,78,w,24,'#e4c9a7',copper);l(g,243+w,90,right,90);t(g,277,66,x+' Ω',copper);
    l(g,right,90,right,151);l(g,left,90,left,151);l(g,left,151,185,151);l(g,324,151,right,151);
    if(p.connection===0){l(g,185,151,291,127,copper);disk(g,324,151,3,ink);}else if(p.connection===1)l(g,185,151,324,151);else rect(g,185,139,139,24,'#dae4ed',blue);
    t(g,272,189,['Leads open','Leads shorted','Unknown R = '+n3(p.external)+' kΩ'][p.connection],muted,'middle',14);
    t(g,149,120,'Battery & coil',muted,'middle',12);
  }
};
const scaleWindow={
  id:'ohms-per-division',title:'Sliding a 1-Division Window on the Ω Scale',question:'Does one division of pointer deflection span the same resistance at both ends of the dial?',
  control:control('Window center on current scale','div',1,29,1,15),
  condition:'Inspects resistance spanned by n ± 0.5 divisions along the nominal scale (0 div = ∞, 30 div = 0 Ω). Window moves independently of the bench pointer.',
  observe(p,s,n){const R=u=>1.5*s.multiplier*(30/u-1);
    return read('Resistance spanned by 1 div','kΩ',R(n-.5)-R(n+.5), 'This window spans '+n3(R(n+.5))+' to '+n3(R(n-.5))+' kΩ; live pointer is at '+n3(s.divisions)+' div.');},
  draw(g,p,s,n){const X=u=>54+u*15;const pos=X(n);t(g,277,27,'Linear current ticks · Reversed Ω scale',ink,'middle',15);
    rect(g,pos-7.5,59,15,76,'#e6cba8',copper);l(g,X(0),110,X(30),110);
    for(let i=0;i<=30;i++){l(g,X(i),i%5?101:93,X(i),111,ink,1);if(i%5===0)t(g,X(i),133,i);}
    for(const [i,key] of [[0,'∞'],[15,n3(1.5*s.multiplier)+' kΩ'],[30,'0 Ω']])t(g,X(i),62,key,i===15?copper:jade);
    a(g,X(Math.min(s.divisions,30.9)),173,X(Math.min(s.divisions,30.9)),141,blue);
    t(g,275,201,'Copper: 1-div window · Blue: live needle',muted,'middle',14);
  }
};
const microProbes={oilFilm:[filmBias],boyle:[wallWindow],isochoric:[wallImpulse],photoelectric:[retarding,quantumCounts],decay:[decayWindow],lengthTools:[resolution],analogOhm:[leads,scaleWindow]};

return {microProbes};
})();
