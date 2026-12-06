modules["knowledge-room.js"]=(()=>{
const {openLabDialog}=modules["lab-dialog.js"];
const {atomicTopicLink}=modules["atomic-probes.js"];
const {benchStepForTopic}=modules["bench-steps.js"];
const {mechanicsKnowledge}=modules["knowledge-mechanics.js"];
const {energyKnowledge}=modules["knowledge-energy.js"];
const {electricKnowledge}=modules["knowledge-electric.js"];
const {wavesKnowledge}=modules["knowledge-waves.js"];
const {magneticKnowledge}=modules["knowledge-magnetic.js"];
const {modernKnowledge}=modules["knowledge-modern.js"];
const {extensionKnowledge}=modules["knowledge-extensions.js"];
const {createScene3D}=modules["scene3d.js"];
const {rigNames, poseRig, makeRigOverlay}=modules["knowledge-rigs.js"];
const {operationNumber}=modules["question-operation.js"];
const {catalog}=modules["catalog.js"];

const microTopics=new Set(['modern-kelvin','modern-kinetic-pressure','modern-ideal-gas','modern-isothermal','modern-isochoric','modern-phase-change','modern-isobaric']);
const curriculum=['Core Physics I','Core Physics II','Core Physics III','Elective Physics I','Elective Physics II','Elective Physics III','Optics & Waves Track','Electromagnetism Track','Modern Physics Track'];
const ns='http://www.w3.org/2000/svg';
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\u0300-\u036f\u20d0-\u20ff^]/g,'').replace(/[\s·⋅×*=(),/]/g,'').replaceAll('ω','omega').replaceAll('λ','lambda').replaceAll('μ','mu').replaceAll('ρ','rho').replaceAll('π','pi').replaceAll('θ','theta').replaceAll('δ','delta');
function knowledgeTopics(){
  return [...mechanicsKnowledge,...energyKnowledge,...electricKnowledge,...wavesKnowledge,...magneticKnowledge,...modernKnowledge,...extensionKnowledge];
}
function chapters(list){return [...new Set(list.map(t=>t.chapter))];}
function mountKnowledge(root){
  const doc=root.ownerDocument,topics=knowledgeTopics(),byId=new Map(topics.map(t=>[t.id,t]));
  const corpus=new Map(topics.map(t=>[t.id,{
    title:norm(t.name),formula:norm(t.formula),
    text:norm([t.name,t.formula,t.terms,t.chapter,t.book,t.spec.axis,t.spec.out].join(' '))
  }]));
  root.innerHTML=`<header class="kn-title"><h1>Knowledge &amp; Formulas</h1><p>Choose a concept, vary the conditions, and watch how the formula responds on the apparatus.</p></header>
    <div class="kn-filters"><label class="kn-search"><span>Search concepts or formulas</span><input id="knSearch" type="search" aria-controls="knResults" placeholder="e.g. Newton's Second Law, F=ma, interference"></label><label><span>Module</span><select id="knBook"></select></label><label><span>Chapter</span><select id="knChapter"></select></label></div>
    <div class="kn-layout"><aside class="kn-index"><div class="kn-list-head"><button type="button" id="knListToggle" aria-expanded="false" aria-controls="knResults">Select Concept</button><div id="knCount" role="status"></div><button type="button" id="knClear" hidden>Clear Filters</button></div><div id="knResults" aria-label="Concept directory"></div></aside>
    <article class="kn-work" id="knWork"><div class="kn-heading"><div><p id="knPath"></p><h2 id="knTopic" tabindex="-1"></h2></div><button type="button" id="knProject" class="sub-button">Projector Mode</button></div>
      <p class="kn-observe" id="knPrompt"></p>
      <div class="kn-instrument"><div class="kn-machine"><div class="kn-stage"><canvas id="knCanvas" tabindex="0" aria-label="3D physics model; drag to orbit, arrow keys to rotate"></canvas><span id="knRigLabel"></span><div class="kn-camera"><button type="button" id="knZoomOut" aria-label="Zoom out 3D model">−</button><button type="button" id="knZoomIn" aria-label="Zoom in 3D model">+</button><button type="button" id="knHome">Front View</button></div><div id="knModelStatus" hidden role="status"></div></div><p id="knRigNote"></p></div>
       <section class="kn-control"><h3 id="knFormula"></h3><div class="kn-setpoint"><label for="knInput" id="knAxis"></label><span id="knValue"></span></div><div class="kn-knob"><button type="button" id="knMinus" aria-label="Decrease one step">−</button><div class="kn-travel"><input type="range" id="knInput" aria-describedby="knScale"><div class="kn-reference-track" aria-hidden="true"><i id="knReferenceTick" hidden>A</i></div></div><button type="button" id="knPlus" aria-label="Increase one step">+</button></div><div class="kn-scale" id="knScale"><span id="knMin"></span><span id="knStep"></span><span id="knMax"></span></div><div class="kn-reading" id="knOutput" role="status"><span id="knOutputName"></span><strong id="knOutputValue"></strong></div>
       <div class="kn-buttons"><button type="button" id="knCapture">Mark A</button><button type="button" id="knReset">Reset</button></div><div id="knDelta" hidden><div><b id="knRefLabel"></b><span id="knRefValues"></span></div><div><b>B − A</b><span id="knDifference"></span></div></div></section></div>
      <section class="kn-diagrams"><div class="kn-diagramhead"><h3>Schematic Diagram</h3><div id="knSteps" role="group" aria-label="Investigation steps"></div></div><p id="knInstruction"></p><div class="kn-figures"><figure id="knFigA" hidden><svg role="img" viewBox="0 0 480 200"></svg><figcaption>Condition A</figcaption></figure><figure id="knFigB"><svg role="img" viewBox="0 0 480 200"></svg><figcaption hidden>Current Condition B</figcaption></figure></div></section>
      <details class="kn-details" id="knDetails"><summary>Symbols, Units &amp; Validity Conditions</summary><dl><dt>Symbols &amp; Units</dt><dd id="knTerms"></dd><dt>Validity Conditions</dt><dd id="knCondition"></dd></dl></details>
      <div id="knLinks"></div><small class="kn-credit">© 2026 PhysLab · Original Teaching Models</small></article><p id="knEmpty" hidden>No matching concepts found. Try another physical quantity or clear the filters.</p></div>
      <dialog id="knDialog" aria-label="Classroom Projection"><div id="knProjected"></div></dialog>`;
  const $=id=>root.querySelector('#'+id);
  const canvas=$('knCanvas'),studio=$('knWork'),dialog=$('knDialog'),slot=studio.parentNode;
  const scene=createScene3D(canvas),query=$('knSearch'),book=$('knBook'),chapter=$('knChapter'),list=$('knResults'),range=$('knInput');
  let topic=null,lastTopicId='',reference=null,phase=0,filter='',rigType='',rigRequest=null,overlay=null,visible=true;
  const history=new Map(),stageNames=['Setup','Operate','Compare'];
  function node(tag,text,cls){const n=doc.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
  function option(text,value){const n=node('option',text);n.value=value;return n;}
  function button(text,callback){const b=node('button',text);b.type='button';b.onclick=callback;return b;}
  const books=[...new Set([...curriculum,...topics.map(t=>t.book)])].filter(name=>topics.some(t=>t.book===name));
  function populateBooks(){
    const available=filter?books.filter(b=>topics.some(t=>t.book===b&&t.lab===filter)):books;
    book.replaceChildren(option('All Modules',''),...available.map(t=>option(t,t)));
  }
  function populateChapters(){
    const rows=topics.filter(t=>(!filter||t.lab===filter)&&(!book.value||t.book===book.value));
    chapter.replaceChildren(option('All Chapters',''),...chapters(rows).map(t=>option(t,t)));
  }
  function diagram(where,x,y,which,ref){
    const svg=$(where).querySelector('svg'),g=doc.createElementNS(ns,'g');topic.operation.draw(g,x,y,topic.spec,which,ref);
    const output=y===null?topic.spec.noReading:operationNumber(y);
    svg.setAttribute('aria-label',topic.name+' · '+stageNames[which]+' · '+topic.spec.axis+' '+operationNumber(x)+', '+topic.spec.out+' '+output);
    svg.replaceChildren(g);
  }
  const steps=stageNames.map((name,i)=>button(name,()=>{
    if(i===2&&!reference){const x=topic.spec.start;reference={x,y:topic.spec.calc(x),initial:true};}
    phase=i;paint();
  }));
  $('knSteps').append(...steps);
  function drawRig(x,y){
    if(!visible||rigRequest||!scene.ready||!topic||rigType!==topic.rig.type)return;
    const raw=topic.rig.pose(x,y,topic.spec);
    scene.render({type:topic.rig.type,a:raw.a,b:raw.b},{},poseRig,{annotations:false,grid:false,instant:true,overlay});
  }
  function paint(){
    if(!topic)return;
    const spec=topic.spec,x=range.valueAsNumber,y=spec.calc(x),fmt=operationNumber,compare=Boolean(reference&&phase===2);
    history.set(topic.id,{x,reference,phase});
    steps.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===phase)));
    $('knInstruction').textContent=topic.operation.steps[phase];
    $('knValue').textContent=fmt(x);range.setAttribute('aria-valuetext',spec.axis+' '+fmt(x));
    $('knOutputValue').textContent=y===null?spec.noReading:fmt(y);
    $('knMinus').disabled=x<=spec.min;$('knPlus').disabled=x>=spec.max;
    $('knDelta').hidden=!reference;
    $('knCapture').textContent=reference?'Update A':'Mark A';
    $('knReferenceTick').hidden=!reference;
    if(reference){
      $('knReferenceTick').style.left=(100*(reference.x-spec.min)/(spec.max-spec.min))+'%';
      $('knRefLabel').textContent=reference.initial?'A · Initial':'A · Saved';
      const value=reference.y===null?spec.noReading:fmt(reference.y);
      $('knRefValues').textContent=spec.axis+' '+fmt(reference.x)+' · '+spec.out+' '+value;
      $('knDifference').textContent=y===null||reference.y===null?'No comparable reading':spec.out+' '+fmt(y-reference.y);
    }
    $('knFigA').hidden=!compare;
    const captionB=$('knFigB').querySelector('figcaption');captionB.hidden=!compare;
    if(compare){
      $('knFigA').querySelector('figcaption').textContent='Condition A · '+spec.axis+' '+fmt(reference.x);
      captionB.textContent='Condition B · '+spec.axis+' '+fmt(x);
    }
    if(compare)diagram('knFigA',reference.x,reference.y,2,reference);
    diagram('knFigB',x,y,phase,reference);drawRig(x,y);
  }
  function links(){
    const box=$('knLinks');box.replaceChildren();
    if(microTopics.has(topic.id)){
      const phase=topic.id==='modern-phase-change',b=button(phase?'Observe Melting & Boiling':'Observe Molecular Collisions & Speed Distribution',()=>{});
      b.dataset.thermalMode=phase?'phase':'gas';b.dataset.lab=topic.lab==='boyle'?'boyle':'isochoric';b.dataset.fromKnowledge=topic.id;box.append(b);
    }
    if(topic.lab&&catalog[topic.lab]){
      const step=benchStepForTopic(topic.id);
      const b=button(step?'Lab Bench · '+step.name:'Open Lab · '+catalog[topic.lab].name,()=>{});
      b.dataset.lab=topic.lab;b.dataset.fromKnowledge=topic.id;
      if(step)b.dataset.benchStep=topic.id;
      box.append(b);
    }
    const atomic=atomicTopicLink(topic.id);
    if(atomic){
      const b=button(atomic.mode.title,()=>{});
      b.dataset.lab=atomic.lab;b.dataset.lawMode=atomic.mode.id;b.dataset.fromKnowledge=topic.id;
      box.append(b);
    }
    const teacher=button('Teaching Guide',()=>{});teacher.dataset.nav='teacher';box.append(teacher);
  }
  function loadRig(type){
    if(rigType===type&&(rigRequest||scene.ready))return;
    rigType=type;
    const status=$('knModelStatus');
    status.hidden=false;status.textContent='Assembling apparatus...';canvas.setAttribute('aria-busy','true');
    const request=scene.select('knowledge-'+type);
    rigRequest=request;
    request.then(ready=>{
      if(rigRequest!==request)return;
      rigRequest=null;status.hidden=ready;canvas.setAttribute('aria-busy','false');
      if(!ready){rigType='';status.textContent='3D apparatus failed to load; you can still use the schematic diagram below.';return;}
      if(visible&&topic){scene.resize();drawRig(range.valueAsNumber,topic.spec.calc(range.valueAsNumber));}
    });
  }
  function toggleDirectory(open){
    root.classList.toggle('kn-list-open',open);
    $('knListToggle').setAttribute('aria-expanded',String(open));
  }
  const topicButtons=new Map(),sectionHeads=new Map();
  let currentTopicBtn=null,catalogDomOrder=false;
  const baseFragment=doc.createDocumentFragment();
  let initSection='';
  for(const t of topics){
    const key=t.book+' · '+t.chapter;
    if(key!==initSection){
      const h=node('h3',key);
      sectionHeads.set(key,h);
      baseFragment.append(h);
      initSection=key;
    }
    const b=button(t.name,()=>choose(t.id,true));
    b.dataset.topic=t.id;
    topicButtons.set(t.id,{btn:b,section:key});
    baseFragment.append(b);
  }
  list.replaceChildren(baseFragment);
  catalogDomOrder=true;
  function choose(id,focus=false){
    const item=byId.get(id);if(!item)return;
    const saved=history.get(id);
    topic=item;lastTopicId=id;reference=saved?.reference??null;phase=saved?.phase??0;studio.hidden=false;$('knEmpty').hidden=true;
    $('knPath').textContent=item.book+' / '+item.chapter;$('knTopic').textContent=item.name;
    $('knPrompt').textContent=item.observe;
    const formula=$('knFormula');
    formula.textContent='';
    for(const relation of item.formula.match(/[^;\uff1b]+[;\uff1b]?/g)||[]){
      const span=doc.createElement('span');
      span.textContent=relation;
      formula.append(span);
    }
    $('knAxis').textContent=item.spec.axis;$('knOutputName').textContent=item.spec.out+' ';$('knTerms').textContent=Array.isArray(item.terms)?item.terms.join(' · '):item.terms;$('knCondition').textContent=item.condition;
    $('knMin').textContent=operationNumber(item.spec.min);$('knMax').textContent=operationNumber(item.spec.max);
    $('knStep').textContent='Step '+operationNumber(item.spec.step);
    $('knRigLabel').textContent=rigNames[item.rig.type];$('knRigNote').textContent=item.rig.note;
    $('knDetails').open=false;range.min=item.spec.min;range.max=item.spec.max;range.step=item.spec.step;range.value=saved?.x??item.spec.start;
    if(currentTopicBtn)currentTopicBtn.removeAttribute('aria-current');
    currentTopicBtn=topicButtons.get(id)?.btn||null;
    if(currentTopicBtn)currentTopicBtn.setAttribute('aria-current','true');
    overlay=makeRigOverlay(item);links();loadRig(item.rig.type);
    if(focus){toggleDirectory(false);$('knTopic').focus({preventScroll:true});if($('knListToggle').offsetWidth)studio.scrollIntoView({block:'start'});}
    paint();
  }
  function filterList(prefer='',bestMatch=false){
    const phrase=norm(query.value),words=query.value.trim().split(/\s+/).map(norm).filter(Boolean);
    const rows=topics.filter(t=>{
      const entry=corpus.get(t.id);
      return (!book.value||t.book===book.value)&&(!chapter.value||t.chapter===chapter.value)&&(!filter||t.lab===filter)
        &&(!phrase||entry.text.includes(phrase)||words.every(w=>entry.text.includes(w)));
    });
    if(phrase){
      const relevance=t=>{
        const entry=corpus.get(t.id);
        if(entry.title===phrase)return 0;
        if(entry.title.includes(phrase)||entry.formula.includes(phrase))return 1;
        return 2;
      };
      rows.sort((a,b)=>relevance(a)-relevance(b));
      const fragment=doc.createDocumentFragment();
      let section='';
      for(const t of rows){
        const key=t.book+' · '+t.chapter;
        if(key!==section){fragment.append(node('h3',key));section=key;}
        const {btn}=topicButtons.get(t.id);
        btn.hidden=false;
        fragment.append(btn);
      }
      list.replaceChildren(fragment);
      catalogDomOrder=false;
    }else{
      if(!catalogDomOrder){
        const fragment=doc.createDocumentFragment();
        let prev='';
        for(const t of topics){
          const key=t.book+' · '+t.chapter;
          if(key!==prev){fragment.append(sectionHeads.get(key));prev=key;}
          fragment.append(topicButtons.get(t.id).btn);
        }
        list.replaceChildren(fragment);
        catalogDomOrder=true;
      }
      const matchIds=new Set(rows.map(t=>t.id));
      const shownSections=new Set();
      for(const t of topics){
        const {btn,section}=topicButtons.get(t.id);
        const show=matchIds.has(t.id);
        if(btn.hidden===show)btn.hidden=!show;
        if(show)shownSections.add(section);
      }
      for(const [key,head] of sectionHeads){
        const show=shownSections.has(key);
        if(head.hidden===show)head.hidden=!show;
      }
    }
    $('knClear').hidden=!(query.value||book.value||chapter.value||filter);
    $('knCount').dataset.scoped=String(Boolean(filter));
    $('knCount').textContent=(filter?catalog[filter].name+' · ':'')+rows.length+(rows.length===1?' model':' models');
    $('knListToggle').textContent='Select Concept ('+rows.length+')';
    if(!rows.length){topic=null;studio.hidden=true;$('knEmpty').hidden=false;return;}
    const target=rows.find(t=>t.id===prefer)||(!bestMatch&&rows.find(t=>t.id===lastTopicId))||rows[0];
    if(target!==topic)choose(target.id);
  }
  function clearFilters(lab=''){
    filter=lab;query.value='';populateBooks();populateChapters();
  }
  $('knClear').onclick=()=>{clearFilters();filterList();query.focus();};
  function operate(){if(phase===0)phase=1;paint();}
  range.oninput=operate;
  $('knPlus').onclick=()=>{range.stepUp();operate();};$('knMinus').onclick=()=>{range.stepDown();operate();};
  $('knCapture').onclick=()=>{const x=range.valueAsNumber;reference={x,y:topic.spec.calc(x)};phase=2;paint();};
  $('knReset').onclick=()=>{range.value=topic.spec.start;reference=null;phase=0;scene.resetView(false);paint();};
  $('knZoomIn').onclick=()=>scene.setZoom(scene.getView().zoom*1.25);
  $('knZoomOut').onclick=()=>scene.setZoom(scene.getView().zoom/1.25);
  $('knHome').onclick=()=>scene.resetView(true);
  canvas.onkeydown=e=>{const dirs={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,9],ArrowDown:[0,-9]};if(dirs[e.key]){e.preventDefault();scene.orbitBy(...dirs[e.key]);}};
  const project=$('knProject');
  project.setAttribute('aria-haspopup','dialog');
  function restoreWork(){
    if(studio.parentNode!==slot){
      slot.insertBefore(studio,$('knEmpty'));
      project.textContent='Projector Mode';
    }
  }
  function closeProjection(){
    if(!dialog.open)return;
    // The browser restores the element focused before showModal(). Put that same
    // button back in the page before closing so it is outside the hidden dialog.
    restoreWork();
    dialog.close();
    if(visible){project.focus({preventScroll:true});scene.resize();}
  }
  dialog.onkeydown=event=>{
    if(event.key!=='Escape'||event.isComposing)return;
    event.preventDefault();event.stopPropagation();
    closeProjection();
  };
  dialog.oncancel=event=>{event.preventDefault();closeProjection();};
  project.onclick=()=>{
    if(dialog.open){closeProjection();return;}
    project.focus({preventScroll:true});
    openLabDialog(dialog);
    $('knProjected').append(studio);project.textContent='Exit Projector';
    project.focus({preventScroll:true});scene.resize();
  };
  dialog.onclose=()=>{
    if(dialog.open)return;
    restoreWork();
    if(visible&&(doc.activeElement===doc.body||dialog.contains(doc.activeElement))){
      project.focus({preventScroll:true});
    }
  };
  $('knListToggle').onclick=()=>toggleDirectory(!root.classList.contains('kn-list-open'));
  const search=()=>{const searching=Boolean(query.value.trim());toggleDirectory(searching);filterList('',searching);};
  query.oninput=e=>{if(!e.isComposing)search();};
  query.oncompositionend=search;
  query.onkeydown=e=>{
    if(e.isComposing||e.keyCode===229)return;
    const first=list.querySelector('button:not([hidden])');
    if(!first)return;
    if(e.key==='Enter'){e.preventDefault();choose(first.dataset.topic,true);}
    if(e.key==='ArrowDown'){e.preventDefault();toggleDirectory(true);first.focus();}
  };
  list.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();toggleDirectory(false);query.focus();return;}
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
    const buttons=[...list.querySelectorAll('button:not([hidden])')],i=buttons.indexOf(e.target);
    if(i>=0){e.preventDefault();buttons[Math.max(0,Math.min(buttons.length-1,i+(e.key==='ArrowDown'?1:-1)))].focus();}
  };
  book.onchange=()=>{populateChapters();toggleDirectory(true);filterList();};
  chapter.onchange=()=>{toggleDirectory(true);filterList();};
  doc.addEventListener('visibilitychange',()=>{
    scene.setActive(visible&&!doc.hidden);
    if(visible&&!doc.hidden&&topic)drawRig(range.valueAsNumber,topic.spec.calc(range.valueAsNumber));
  });
  populateBooks();populateChapters();filterList();
  return {
    forLab(id){clearFilters(id);toggleDirectory(true);filterList();},
    show(id){
      visible=true;scene.setActive(!doc.hidden);
      if(id&&topic?.id!==id){
        if(!topicButtons.get(id)||topicButtons.get(id).btn.hidden||!topicButtons.get(id).btn.isConnected)clearFilters();
        filterList(id);
      }
      if(topic){
        scene.resize();drawRig(range.valueAsNumber,topic.spec.calc(range.valueAsNumber));
        if(id){$('knTopic').focus({preventScroll:true});if($('knListToggle').offsetWidth)studio.scrollIntoView({block:'start'});}
      }
    },
    hide(){visible=false;scene.setActive(false,true);closeProjection();}
  };
}

return {knowledgeTopics, mountKnowledge};
})();
