modules["atomic-probes.js"]=(()=>{
const {mark, line, label, arrow}=modules["insight-draw.js"];
const {hydrogenLine, spectralSeries, nuclearChannels, decayPopulation}=modules["atomic-models.js"];

const nfmt=(n,k)=>Number(n.toFixed(k));
const rect=(g,x,y,width,height,fill,rx=0)=>mark(g,'rect',{x,y,width,height,fill,rx});
const ink='#243738',brass='#a35b29',green='#235f59';
// An sRGB monitor cannot reproduce spectral primaries; hue cues are approximate.
const swatches=[[380,91,49,115],[420,109,63,185],[455,65,86,204],[480,47,162,210],
  [500,47,180,158],[530,86,185,81],[560,171,194,75],[580,224,199,72],
  [600,235,156,64],[625,215,84,57],[660,182,55,53],[705,127,47,51],[780,72,37,46]];
function visibleColor(wavelength){
  const hi=swatches.findIndex(k=>k[0]>=wavelength);
  const right=swatches[hi<0?swatches.length-1:hi],left=swatches[Math.max(0,hi-1)];
  const f=(wavelength-left[0])/(right[0]-left[0]||1);
  return 'rgb('+[1,2,3].map(i=>Math.round(left[i]+(right[i]-left[i])*f)).join(',')+')';
}
function spectrum(p,s,order,options={}){
  return hydrogenLine(options.series??1,order,options.direction===1);
}
function spectralDiagram(g,p,s,order,options={}){
  const h=spectrum(p,s,order,options),absorb=options.direction===1;
  const levelY=n=>166-121*(1/h.lower**2-1/n**2)/(1/h.lower**2-1/(h.lower+4)**2);
  label(g,19,22,'Hydrogen levels / eV',{'font-size':15});
  label(g,279,22,absorb?'Absorption · dark line on continuum':'Emission · bright line on dark',{'font-size':14});
  for(let n=h.lower;n<=h.lower+4;n++){
    const y=levelY(n),selected=n===h.from||n===h.to;
    line(g,26,y,223,y,{stroke:selected?green:'#abbab7','stroke-width':selected?2.4:1});
    if(selected)label(g,26,y+14,'n = '+n+'  '+nfmt(-13.5983/n**2,2),{'font-size':12});
  }
  const start=levelY(h.from),end=levelY(h.to);
  arrow(g,206,start,206,end,{stroke:brass,'stroke-width':3});
  label(g,24,202,(absorb?'Absorb':'Emit')+'  '+h.from+' → '+h.to+'  '+nfmt(h.energy,4)+' eV',{'font-size':15});
  // A visible-band ruler plus a dedicated UV/IR detector for invisible lines.
  const x0=280,width=251;
  rect(g,x0-3,62,width+6,72,'#172023',5);
  if(absorb){
    for(let j=0;j<40;j++)rect(g,x0+width*j/40,71,width/40+.3,53,visibleColor(385+10*j));
  }
  if(h.band==='Visible'){
    const pos=x0+width*(h.wavelength-380)/400;
    if(!absorb)rect(g,pos-4,71,8,53,visibleColor(h.wavelength));
    rect(g,pos-1.3,71,2.6,53,absorb?'#172023':'#f6ece0');
    line(g,pos,136,pos,145,{stroke:brass,'stroke-width':2});
  }
  label(g,x0,157,'380',{'font-size':12});
  label(g,x0+width,157,'780 nm',{'font-size':12,'text-anchor':'end'});
  label(g,x0,186,h.band==='Visible'?'Visible spectrum window':'Outside visible window',{'font-size':14});
  label(g,x0,207,h.band+' detector  '+nfmt(h.wavelength,2)+' nm',{'font-size':14,fill:green});
}
const hydrogenProbe={
  id:'hydrogen-spectrum',title:'Hydrogen Absorption & Emission Lines',question:'For transitions back and forth between the same pair of levels, do bright and dark lines shift position?',
  condition:'Dilute atomic hydrogen, neglecting fine structure, line width, recoil, and external fields; λ is in vacuum. The absorption diagram shows continuum light transmitted through gas containing atoms in the initial state, displaying only the selected line. Treated separately from the metal photoelectric bench.',
  independent:true,
  control:{label:'Line index (up from lower level)',unit:'',min:1,max:4,step:1,start:1},
  options:[
    {key:'series',label:'Series',labels:spectralSeries.map(s=>s.name),initial:1},
    {key:'direction',label:'Transition',labels:['Emission','Absorption'],initial:0}
  ],
  prediction:'Pick a bright line and click Mark as A, then switch to Absorption to check B − A.',
  observe(p,s,x,opts={}){
    const h=spectrum(p,s,x,opts);
    return {label:'Vacuum wavelength',value:h.wavelength,unit:'nm',
      explain:'n = '+h.from+' → '+h.to+'; |ΔE| = '+nfmt(h.energy,4)+' eV, ν = '+nfmt(h.frequency/1e12,2)+' THz, λ = hc/|ΔE|. '+(h.band==='Visible'?'Approximate hue is shown in the visible band.':'This line lies in the '+h.band+' band; detector reading shown.')};
  },draw:spectralDiagram
};

function population(p,s,x,options={}){
  return decayPopulation(p.initial,s.t/p.halfLife+x,(options.sample??0)+1);
}
function channelText(c){
  return c.parent+' → '+c.daughter+' + '+c.products;
}
function nuclearDiagram(g,p,s,x,options={}){
  const c=nuclearChannels[options.channel??0],counts=population(p,s,x,options);
  for(const [left,name,z,n] of [[19,c.parent,c.z,c.a-c.z],[295,c.daughter,c.dz,c.da-c.dz]]){
    rect(g,left,18,243,91,'#e8eeeb',6);
    label(g,left+12,45,name,{'font-size':23,fill:ink});
    label(g,left+12,68,'Protons '+z+'  Neutrons '+n,{'font-size':14});
    const unit=211/(z+n);rect(g,left+12,82,z*unit,9,green);rect(g,left+12+z*unit,82,n*unit,9,'#a99470');
  }
  arrow(g,266,65,291,65);
  label(g,21,132,c.kind+'  '+channelText(c),{'font-size':15});
  const width=516,mother=width*counts.parent/p.initial;
  rect(g,21,151,width,18,'#a38a63',3);
  if(mother>0)rect(g,21,151,mother,18,green,3);
  const expectedX=21+width*counts.expected/p.initial;
  line(g,expectedX,145,expectedX,177,{stroke:'#172929','stroke-width':2,'stroke-dasharray':'3 2'});
  label(g,21,199,'Parent '+counts.parent+'  Daughter '+counts.daughter,{'font-size':15});
  label(g,537,199,'Dashed · Expected parent '+nfmt(counts.expected,1),{'font-size':14,'text-anchor':'end'});
}
const nuclideProbe={
  id:'nuclide-sample',title:'How Parent Nuclei Become Daughters',question:'After one half-life, does a sample always retain exactly half of its parent nuclei?',
  condition:'Independent, memoryless single-step decay. Each parent draws an exponential lifetime, reproducible when rewinding the same sample. The three nuclides illustrate nuclear structure and emitted particles; the bench T½ is a scaled demo timescale rather than their real half-lives.',
  control:{label:'Extra time after bench',unit:'half-lives',min:0,max:4,step:.05,start:0},
  options:[{key:'channel',label:'Decay channel',labels:['α','β⁻','γ'],initial:0},
    {key:'sample',label:'Sample',labels:['Sample 1','Sample 2','Sample 3'],initial:0}],
  prediction:'Pause the bench and advance 1 half-life; hold time fixed, switch samples, and compare expected vs. actual counts.',
  observe(p,s,x,opts={}){
    const c=nuclearChannels[opts.channel??0],counts=population(p,s,x,opts);
    return {label:'Remaining parent count',value:counts.parent,unit:'nuclei',
      explain:'From '+p.initial+' initial nuclei over '+nfmt(counts.elapsed,3)+' half-lives: expected parents = '+nfmt(counts.expected,2)+', actual = '+counts.parent+'; daughters formed = '+counts.daughter+'. '+channelText(c)+'. '+c.detail};
  },draw:nuclearDiagram
};
function atomicTopicLink(topic){
  if(['modern-hydrogen-line','modern-ionization'].includes(topic))return {lab:'photoelectric',mode:hydrogenProbe};
  if(['modern-decay-types','modern-half-life','modern-isotopes'].includes(topic))return {lab:'decay',mode:nuclideProbe};
  return null;
}

return {hydrogenProbe, nuclideProbe, atomicTopicLink};
})();
