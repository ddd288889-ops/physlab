modules["insight-mechanics.js"]=(()=>{
const {arrow, label, line, mark}=modules["insight-draw.js"];

const teal='#236e60', copper='#a35d36', blue='#315d82', plum='#835b80';
const ink='#273f3b', muted='#516863', grid='#bdccc3';
const textStyle={fill:ink,'font-size':14,'font-weight':560,'text-anchor':'start'};
const small={...textStyle,fill:muted,'font-size':12.5,'font-weight':480};
const centered={...small,'text-anchor':'middle'};
const right={...textStyle,'text-anchor':'end'};
const number=v=>Math.abs(v)<1e-10?'0':String(Number(v.toPrecision(3))).replace('-','−');
const signed=v=>v>1e-10?'+'+number(v):number(v);
const joules=v=>number(v)+' J';
const total=xs=>xs.reduce((a,b)=>a+b,0);
const energyBar=(svg,y,values,budget,colors)=>{
  const left=86,width=440;
  mark(svg,'rect',{x:left,y,width,height:15,rx:3,fill:'#e1e8e1'});
  let x=left;
  values.forEach((value,i)=>{
    const w=budget>0?width*Math.max(0,value)/budget:0;
    if(w>.00001)mark(svg,'rect',{x,y,width:w,height:15,fill:colors[i]});
    x+=w;
  });
};
function energyView(svg,names,colors,initial,current,reference){
  const budget=total(initial);
  label(svg,24,22,'Energy / J',textStyle);
  label(svg,526,22,'Initial total '+joules(budget),right);
  label(svg,24,56,'Initial',small);energyBar(svg,44,initial,budget,colors);
  label(svg,24,91,'Current',small);energyBar(svg,79,current,budget,colors);
  const col=504/current.length;
  current.forEach((value,i)=>{
    const x=24+i*col;
    mark(svg,'rect',{x,y:116,width:10,height:10,rx:2,fill:colors[i]});
    label(svg,x+17,126,names[i],small);
    label(svg,x,151,joules(value),{...textStyle,'font-size':18,'font-weight':620});
  });
  line(svg,24,166,536,166,{stroke:grid,'stroke-width':1});
  label(svg,24,187,reference,small);
}
const oscillationEnergy=(title,potentialName,reference)=>({
  title,
  describe(p,s){return potentialName+' '+joules(s.potential)+', kinetic energy '+joules(s.kinetic)+', mechanical energy '+joules(s.kinetic+s.potential)+'.';},
  draw(svg,p,s){energyView(svg,[potentialName,'Kinetic energy'],[teal,copper],[s.potential+s.kinetic,0],[s.potential,s.kinetic],reference);}
});
function projectileKinetic(p,s){
  // The model supplies total kinetic energy; resolve it into orthogonal velocity components.
  const fraction=p.speed**2/(p.speed**2+s.velocity**2);
  return [s.kinetic*fraction,s.kinetic*(1-fraction)];
}
function waveParts(p,s){
  const phase=2*Math.PI*p.frequency*(s.t%s.period);
  const dy=2*Math.PI*p.frequency*p.amp*Math.cos(phase);
  return {phase,dy,flux:Math.cos(phase)**2};
}
const mechanicsInsights={
  pendulum:oscillationEnergy('Gravitational Potential & Kinetic Energy','Gravitational PE','Zero PE at lowest point. Bob mass = 0.100 kg.'),
  spring:oscillationEnergy('Kinetic & Effective Potential Energy','Effective PE','Zero at equilibrium; ½kx² combines spring elastic and gravitational PE.'),
  projectile:{
    title:'Energy Split in Projectile Motion',
    describe(p,s){const [horizontal,vertical]=projectileKinetic(p,s);return 'Horizontal KE '+joules(horizontal)+', vertical KE '+joules(vertical)+', gravitational PE '+joules(s.potential)+'.';},
    draw(svg,p,s){
      const [horizontal,vertical]=projectileKinetic(p,s);
      energyView(svg,['Gravitational PE','Horizontal KE','Vertical KE'],[teal,blue,copper],
        [s.potential+vertical,horizontal,0],[s.potential,horizontal,vertical],
        'Zero PE at ground. Air drag neglected; readings stop at impact.');
    }
  },
  mechanicalEnergy:{
    title:'Where Lost Potential Energy Goes',
    describe(p,s){return 'Drop '+number(s.drop)+' m, mechanical energy '+joules(s.energy)+', drag loss '+joules(Math.max(0,s.loss))+'.';},
    draw(svg,p,s){
      energyView(svg,['Gravitational PE','Kinetic energy','Drag loss'],[teal,copper,plum],
        [p.mass*p.gravity*p.height,0,0],[s.potential,s.kinetic,Math.max(0,s.loss)],
        'Zero PE at lowest level. Loss equals upward tape drag times drop distance.');
    }
  },
  momentum:{
    title:'How Two Carts Exchange Momentum',
    describe(p,s){return 'Green cart '+signed(s.p1)+', purple cart '+signed(s.p2)+', total '+signed(s.total)+' kg·m/s.';},
    draw(svg,p,s){
      const initial=p.firstMass*p.initial;
      // Include both post-impact momenta on a shared scale even before the impact.
      const postTwo=2*p.secondMass*initial/(p.firstMass+p.secondMass),postOne=initial-postTwo;
      const low=Math.min(0,postOne),high=Math.max(initial,postTwo),unit=285/(high-low),zero=120-low*unit;
      label(svg,24,22,'Rightward positive · kg·m/s',textStyle);
      label(svg,532,22,s.p2>0?'After impact':'Before impact',right);
      line(svg,zero,35,zero,145,{stroke:grid,'stroke-dasharray':'3 3'});
      const rows=[['Green',s.p1,initial,teal],['Purple',s.p2,0,plum],['Total',s.total,initial,ink]];
      rows.forEach(([name,value,start,color],i)=>{
        const y=55+i*38;
        label(svg,24,y+5,name,textStyle);
        line(svg,114,y,414,y,{stroke:grid,'stroke-width':1});
        const x0=zero+start*unit,x=zero+value*unit;
        if(Math.abs(value*unit)>.1)arrow(svg,zero,y,x,y,{stroke:color,'stroke-width':3.5});
        mark(svg,'circle',{cx:x0,cy:y,r:5,fill:'none',stroke:color,'stroke-width':1.8});
        label(svg,526,y+5,signed(value),{...right,fill:color});
      });
      label(svg,zero,157,'0',centered);
      label(svg,24,185,'Open rings mark pre-impact momentum; left arrow means rebound.',small);
    }
  },
  travelingWave:{
    title:'Particle Motion vs. Wave Energy Transport',
    describe(p,s){const {dy,flux}=waveParts(p,s);return 'Center displacement '+signed(s.displacement)+' cm, vertical velocity '+signed(dy)+' cm/s, relative energy flux '+number(flux)+'.';},
    draw(svg,p,s){
      const {phase,dy,flux}=waveParts(p,s),center=279,base=74,halfWidth=239;
      label(svg,24,21,'Amplitude '+number(p.amp)+' cm · Wavelength '+number(p.lambda)+' m',textStyle);
      label(svg,535,21,'Speed '+number(s.velocity)+' m/s',right);
      line(svg,35,base,523,base,{stroke:grid,'stroke-width':1});
      line(svg,center,32,center,119,{stroke:grid,'stroke-dasharray':'3 3'});
      const points=[];
      for(let j=0;j<=80;j++){
        const rel=(j-40)/40,x=center+halfWidth*rel,y=base-31*Math.sin(phase-2*Math.PI*rel);
        points.push(x.toFixed(1)+','+y.toFixed(1));
      }
      mark(svg,'polyline',{points:points.join(' '),fill:'none',stroke:blue,'stroke-width':2.5});
      const y=base-31*s.displacement/p.amp;
      if(Math.abs(dy)>.01)arrow(svg,center+12,y,center+12,y-22*Math.cos(phase),{stroke:copper,'stroke-width':2});
      mark(svg,'circle',{cx:center,cy:y,r:5.5,fill:copper,stroke:'#fff','stroke-width':1.5});
      label(svg,40,122,'−λ',centered);label(svg,center,122,'x = 0',centered);label(svg,519,122,'+λ',centered);
      label(svg,24,147,'Local energy flux',small);
      const x=138,width=200;
      mark(svg,'rect',{x,y:137,width,height:10,rx:3,fill:'#e0e8e2'});
      if(flux>1e-12)mark(svg,'rect',{x,y:137,width:width*flux,height:10,rx:3,fill:teal});
      label(svg,353,147,number(flux),textStyle);
      arrow(svg,397,143,512,143,{stroke:teal,'stroke-width':2.5});
      label(svg,24,177,'Ideal uniform string. Normalized local flux is cos²φ, flowing right.',small);
    }
  }
};

return {mechanicsInsights};
})();
