modules["credits.js"]=(()=>{
const {paperReferences}=modules["gx-paper-references.js"];

const cc0='https://creativecommons.org/publicdomain/zero/1.0/';
const recordings=[
  ['Small_Flashlight_Click_on_01.wav','Rudmer_Rotteveel',457458,'Rotary detents and mechanical clicks'],
  ['Light Switch On Off.flac','qubodup',183994,'Switch toggles and relay contacts'],
  ['water drop','florianreichelt',683102,'Liquid droplet surface impacts'],
  ['Copper and Metal pieces dropping on hardwood surface','Rvgerxini',477435,'Metallic hardware contact'],
  ['Marbles_Rolling on wooden floor 2.wav','KaleidacousticsAudio',629002,'Sphere rolling and collisions']
];
const designReferences=[
  {
    name:'Ray Optics Simulation',author:'Ray Optics Simulation Authors & Contributors',license:'Apache-2.0',
    revision:'ricktu288/ray-optics/blob/361e367480c0d65eb35344e7b4022d163aa22d08',
    file:'src/core/sceneObjs/other/Detector.js#L315-L331',licenseFile:'LICENSE',
    lesson:'Detectors accumulate optical power across spatial bins. PhysLab’s double-slit detector spatially averages continuous interference intensity so learners can compare idealized dark fringes with finite aperture windows.'
  },{
    name:'myPhysicsLab',author:'Erik Neumann',license:'Apache-2.0',
    revision:'myphysicslab/myphysicslab/blob/4b0bb8e1fa3b00889bb20dfa0d238674ac2e0b3c',
    file:'src/lab/graph/EnergyBarGraph.ts#L212-L219',licenseFile:'LICENSE',
    lesson:'Displays individual energy components alongside total energy on a shared scale. PhysLab lets learners shift the zero-potential reference plane to compare initial and instantaneous mechanical energy directly.'
  },{
    name:'CircuitJS1',author:'Paul Falstad & Iain Sharp',license:'GPL-2.0-or-later (pedagogical study only; zero code copied)',
    revision:'sharpie7/circuitjs1/blob/dd47cf43a1baa91e2d6ae0f5884ccf0f589989bf',
    file:'src/com/lushprojects/circuitjs1/client/Scope.java#L108-L128',licenseFile:'COPYING.txt',
    lesson:'Oscilloscope views track signal extrema across time windows. PhysLab marks illuminance threshold crossings and relay closure intervals along a shared timeline to analyze switching duty cycles.'
  },{
    name:'Lab · MD2D',author:'Concord Consortium',license:'MIT',
    revision:'concord-consortium/lab/blob/79ef76bbc0f8cae65b8593a7ada969878c580305',
    file:'src/lab/models/md2d/models/engine/md2d.js#L1198-L1214',licenseFile:'LICENSE',
    lesson:'Molecular collisions transfer impulse to wall pressure probes. PhysLab connects expected wall impact counts to ideal-gas relations and illustrates pressure through elastic momentum transfer.'
  }
];

function mountCredits(root){
  const doc=root.ownerDocument;
  function el(tag,body){
    const result=doc.createElement(tag);
    if(body)result.textContent=body;
    return result;
  }
  function link(caption,url){
    const a=el('a',caption);
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function card(title){
    const article=el('article');article.className='card credit-card';article.append(el('h2',title));return article;
  }
  const copyright=card('Open-Source License & Attribution');
  copyright.append(
    el('h3','MIT License'),
    el('p','© 2026 PhysLab Global. Released under the MIT License. This self-contained offline edition includes 31 interactive 3D physics laboratory apparatuses, 19 concept visualization rigs, studio-rendered reference plates, a real-time physics simulation engine, synchronized acoustic synthesis, and an accessible interface built for classrooms and independent learners worldwide.'),
    el('h3','Permitted Use & Educational Scope'),
    el('p','Permission is granted under the MIT License to use, copy, modify, merge, publish, and distribute this software for classroom demonstrations, pre-lab preparation, offline self-study, and open educational development, provided that the copyright notice and permission notice remain included in copies. Digital simulations complement—rather than replace—hands-on laboratory work.'),
    el('h3','Third-Party Assets & Font Licensing'),
    el('p','Five field-recorded instrument audio clips are embedded under the CC0 1.0 Universal Public Domain Dedication. Open-source physics teaching projects consulted for measurement pedagogy and visual representation are attributed below, and bundled font license terms appear at the bottom of this page.')
  );
  const own=card('Technical Architecture & Craft');
  own.append(
    el('h3','3D Apparatus Modeling & Studio Renders'),
    el('p','All 31 laboratory apparatuses and 19 concept demonstration rigs were modeled in Blender. Catalog photography and close-up component plates are studio-rendered directly from these precision models.'),
    el('h3','Physics Models & Quantitative Readouts'),
    el('p','Physical laws, standard SI units, and symbolic notation follow international physics conventions. Interactive graphs, vector overlays, and instrument dials compute directly from each apparatus’s governing equations, with model assumptions documented in every Lab Guide.'),
    el('h3','Offline-First Single-File Design'),
    el('p','PhysLab Global runs entirely offline in modern desktop and mobile browsers with zero network requests, accounts, or tracking. All lab records and progress stay strictly on your local device and can be exported anytime as CSV or JSON backups.')
  );
  const sound=card('Field-Recorded Instrument Audio');
  sound.append(el('p','The following five Freesound recordings are included under CC0 1.0 and trimmed into seven 22.05 kHz mono PCM clips—separating switch make/break clicks and sphere roll/impact cues. All remaining sound effects are procedurally synthesized in Web Audio.'));
  const list=el('ul');
  for(const [title,author,id,use] of recordings){
    const li=el('li');li.append(link(title,'https://freesound.org/people/'+author+'/sounds/'+id+'/'),doc.createTextNode(' · '+author+' · '+use+' · '),link('CC0 1.0',cc0));list.append(li);
  }
  sound.append(list);
  const research=card('Open-Source Physics References');
  research.append(el('p','The pinned open-source revisions below were studied for measurement methodology and visual pedagogy. PhysLab implements all equations, interfaces, and graphics independently. Each license link corresponds to the referenced repository.'));
  for(const item of designReferences){
    const prefix='https://github.com/'+item.revision+'/';
    const source=el('p');
    source.append(doc.createTextNode(item.author+' · '),link('Reference Implementation',prefix+item.file),doc.createTextNode(' · '),link(item.license,prefix+item.licenseFile));
    research.append(el('h3',item.name),el('p',item.lesson),source);
  }
  const sections=[copyright,own,research,sound];
  const refs=Object.entries(paperReferences||{});
  if(refs.length){
    const bibliography=card('External Reference Archive');
    bibliography.append(el('p','Opening external reference links requires an internet connection and opens in a new tab. All experiments, readouts, graphs, and exports work fully offline.'));
    const years=el('div');years.className='credit-years';
    for(const [year,source] of refs){const a=link(year,source.url);a.setAttribute('aria-label',year+' · '+source.title);years.append(a);}
    bibliography.append(years);
    sections.push(bibliography);
  }
  root.replaceChildren(...sections);
  const print=doc.getElementById('creditsPrint');
  if(print)print.onclick=()=>doc.defaultView.print();
}

return {mountCredits};
})();
