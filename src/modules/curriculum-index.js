modules["curriculum-index.js"]=(()=>{
/* Stable mappings follow the six teaching modules. A lab can be relevant to two chapters. */
const outline=[
  ['Core Physics I',[
    ['Describing Motion','Mechanics','instantVelocity'],['Uniformly Accelerated Linear Motion','Mechanics','instantVelocity'],
    ['Interactions & Forces','Mechanics','hooke forceAddition friction'],['Newton’s Laws of Motion','Mechanics','newton'],
    ['Measurement & Physical Units','Measurement & Instruments','lengthTools','Cross-Chapter Skills']]],
  ['Core Physics II',[
    ['Projectile Motion','Mechanics','projectile'],['Circular Motion','Mechanics','centripetal'],['Gravitation & Orbital Mechanics','Mechanics',''],
    ['Conservation of Mechanical Energy','Mechanics','mechanicalEnergy']]],
  ['Core Physics III',[
    ['Electrostatics & Applications','Electricity & Magnetism',''],['Electric Potential & Energy','Electricity & Magnetism','capacitor'],
    ['Electric Circuits & Applications','Electricity & Magnetism','resistivity lengthTools multimeter analogOhm lamp'],
    ['Electrical Energy & Conservation','Electricity & Magnetism','emf lamp'],['Introduction to Electromagnetic Induction & Waves','Electricity & Magnetism','induction']]],
  ['Elective Physics I',[
    ['Conservation of Momentum','Mechanics','momentum'],['Mechanical Oscillations','Mechanics','spring pendulum'],['Mechanical Waves','Optics & Waves','travelingWave'],
    ['Optics','Optics & Waves','refraction totalReflection doubleSlit diffraction']]],
  ['Elective Physics II',[
    ['Ampere & Lorentz Forces','Electricity & Magnetism',''],['Electromagnetic Induction','Electricity & Magnetism','induction'],['Alternating Current','Electricity & Magnetism','transformer'],
    ['Electromagnetic Oscillations & Waves','Electricity & Magnetism',''],['Sensors & Automation','Electricity & Magnetism','sensor']]],
  ['Elective Physics III',[
    ['Kinetic Molecular Theory','Thermodynamics','oilFilm'],['Gases, Solids & Liquids','Thermodynamics','boyle isochoric'],
    ['Laws of Thermodynamics','Thermodynamics',''],['Atomic Structure & Wave-Particle Duality','Modern Physics','photoelectric'],['Atomic Nuclei & Particles','Modern Physics','decay']]]
];
const merged={
  'Limits of Newtonian Mechanics & Relativity':'Gravitation & Orbital Mechanics',
  'Curvilinear Motion & Universal Gravitation':'Gravitation & Orbital Mechanics',
  'Energy & Sustainable Development':'Electrical Energy & Conservation'
};
const enrichment={'Thin-Lens Imaging (Enrichment)':'Optics & Waves'};
const optionalBooks=new Set(['Optics & Waves Track','Electromagnetism Track','Modern Physics Track']);
function makeCurriculum(topics,catalog){
  const chapters=new Map(),labPaths=new Map(),topicPaths=new Map();
  function chapter(book,title,subject,labs=[],scope='Textbook Chapter'){
    const key=book+' / '+title;
    if(!chapters.has(key))chapters.set(key,{key,book,title,subject,scope,labs,topics:[]});
    return chapters.get(key);
  }
  for(const [book,sections] of outline){
    for(const [title,subject,labString,scope] of sections){
      const labs=labString.split(' ').filter(Boolean);
      const path=chapter(book,title,subject,labs,scope);
      for(const id of labs){
        if(!labPaths.has(id))labPaths.set(id,[]);
        labPaths.get(id).push(path);
      }
    }
  }
  for(const topic of topics){
    const title=merged[topic.chapter]||topic.chapter;
    const optional=optionalBooks.has(topic.book)||Object.prototype.hasOwnProperty.call(enrichment,title);
    const path=chapter(topic.book,title,enrichment[title]||catalog[topic.lab]?.category||'Interdisciplinary',[],optional?'Enrichment':'Textbook Chapter');
    path.topics.push(topic);
    topicPaths.set(topic.id,path);
  }
  const bookOrder=[...outline.map(([book])=>book),'Optics & Waves Track','Electromagnetism Track','Modern Physics Track'];
  const rank=book=>{const i=bookOrder.indexOf(book);return i<0?99:i;};
  const ordered=[...chapters.values()].sort((a,b)=>rank(a.book)-rank(b.book));
  return {chapters:ordered,labPaths,topicPaths};
}
function knowledgeMatches(topic,path,{course,category,chapter,words},required){
  if(chapter&&path.key!==chapter||category&&path.subject!==category)return false;
  if(course==='required'&&!required.has(topic.lab)||course==='core'&&!topic.book.startsWith('Core')||
     course==='elective'&&(!topic.book.startsWith('Elective')||path.scope==='Enrichment')||course==='extended'&&path.scope!=='Enrichment')return false;
  const haystack=[topic.name,topic.formula,topic.chapter,path.key,topic.terms,topic.spec.axis,topic.spec.out].flat().join(' ').normalize('NFKC').toLowerCase();
  return words.every(word=>haystack.includes(word));
}
function exportCurriculum(index,catalog,titles,required){
  const rows=[['Tier','Entry Name','Curriculum Location','Scope','Controllable Quantities','Measured Quantities','Linked Lab or Concept','Entry ID']];
  for(const [id,e] of Object.entries(catalog)){
    const paths=index.labPaths.get(id)||[];
    const related=index.chapters.flatMap(c=>c.topics.filter(t=>t.lab===id).map(t=>t.name));
    rows.push(['A · Interactive Lab Bench',titles[id]||e.name,paths.map(p=>p.key).join('; '),required.has(id)?'Required Lab':'Extended Lab',e.params.map(p=>p.label).join(', '),e.metrics.map(m=>m.label).join(', '),related.join('; '),id]);
  }
  for(const path of index.chapters){
    for(const t of path.topics)rows.push(['B · Interactive Concept Model',t.name,path.key,path.scope,t.spec.axis,t.spec.out,titles[t.lab]||catalog[t.lab]?.name||'',t.id]);
  }
  const csv=rows.map(row=>row.map(value=>'"'+String(value).replace(/"/g,'""')+'"').join(',')).join('\r\n');
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  link.href=url;link.download='PhysLab-Curriculum-Coverage.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}

return {makeCurriculum, knowledgeMatches, exportCurriculum};
})();
