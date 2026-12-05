modules["motion-curves.js"]=(()=>{
// Additional y axes belong to the existing apparatus. A time-series axis can
// coexist with a force sweep without changing what the default graph measures.
const field=(key,label,symbol,unit,digits,hint='',read)=>({key,label,symbol,unit,digits,hint,read});
const note=(key,hint)=>({key,hint});
const energy=(name,reference)=>field('potential',name,'Eₚ','J',3,reference);
const kinetic=()=>field('kinetic','Kinetic Energy','Eₖ','J',3,'Sphere mass 0.100 kg');
const conserved=reference=>field('totalEnergy','Mechanical Energy','E','J',3,reference,s=>s.potential+s.kinetic);
const timeAlias=(key,source,label,symbol,unit,hint)=>({...field(key,label,symbol,unit,3,hint,s=>s[source]),domain:'time',recordKey:source});

const channels={
  pendulum:{
    notes:[note('displacement','Positive to the right')],
    extra:[field('velocity','Horizontal Velocity','vₓ','m/s',3,'Positive to the right'),kinetic(),energy('Gravitational PE','Sphere mass 0.100 kg, zero at lowest point'),conserved('Sphere mass 0.100 kg, PE = 0 at lowest point')]
  },
  projectile:{
    notes:[note('x','Positive along launch direction'),note('y','Zero at ground, positive upward'),note('velocity','Positive upward')],
    extra:[field('vx','Horizontal Velocity','vₓ','m/s',3,'Positive along launch direction'),kinetic(),energy('Gravitational PE','Sphere mass 0.100 kg, zero at ground'),conserved('Sphere mass 0.100 kg, PE = 0 at ground')]
  },
  spring:{
    notes:[note('displacement','Zero at equilibrium, positive downward'),note('velocity','Positive downward')],
    extra:[energy('Oscillation PE','Combined gravity and spring, zero at equilibrium'),conserved('PE = 0 at equilibrium')]
  },
  mechanicalEnergy:{
    notes:[note('height','Zero at ground, positive upward')],
    extra:[field('verticalVelocity','Vertical Velocity','vᵧ','m/s',3,'Positive upward',s=>-s.speed)]
  },
  newton:{
    extra:[timeAlias('timePosition','position','Position vs. Time','x','m','Positive down the track'),timeAlias('timeVelocity','speed','Velocity vs. Time','v','m/s','Positive down the track')]
  },
  momentum:{
    extra:[field('x1','Green Cart Position','x₁','m',3,'Zero at track center, positive to the right'),field('x2','Purple Cart Position','x₂','m',3,'Zero at track center, positive to the right'),
      field('v1','Green Cart Velocity','v₁','m/s',3,'Positive to the right'),field('v2','Purple Cart Velocity','v₂','m/s',3,'Positive to the right')]
  }
};
function setMotionCurves(catalog){
  for(const [id,spec] of Object.entries(channels)){
    const exp=catalog[id];
    const base=exp.metrics.map(m=>{
      const annotation=spec.notes?.find(it=>it.key===m.key);
      return annotation?{...m,...annotation}:m;
    });
    exp.graphMetrics=[...base,...spec.extra];
  }
}
function graphFields(exp){return exp.graphMetrics||exp.metrics;}
function graphField(exp,key){return graphFields(exp).find(f=>f.key===key)||exp.metrics[0];}
function graphSweep(exp,field,graphMode='time'){
  if(field?.domain==='time')return undefined;
  const key=exp.sweep??(graphMode==='time'?undefined:graphMode);
  return exp.params.find(p=>p.key===key);
}

return {setMotionCurves, graphFields, graphField, graphSweep};
})();
