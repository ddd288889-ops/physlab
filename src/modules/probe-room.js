modules["probe-room.js"]=(()=>{
const {openLabDialog}=modules["lab-dialog.js"];
const {lawProbes, probeReferences, probeNumber, probeTick}=modules["probe-catalog.js"];
const {gxPapers}=modules["gx-papers.js"];
const {mark, line, label}=modules["insight-draw.js"];

const ns='http://www.w3.org/2000/svg';
const unitLabel=(value,unit)=>probeNumber(value)+(unit?' '+unit:'');
const tickCount=c=>Math.round((c.max-c.min)/c.step);
const left=71,right=524,top=31,bottom=166;
function pointsFor(spec,p,s,options){
  const c=spec.control,total=tickCount(c),n=Math.min(66,total);
  return Array.from({length:n+1},(_,i)=>{
    const x=probeTick(c,Math.round(i*total/n));return {x,y:spec.observe(p,s,x,options).value};
  });
}
function plot(group,c,read,points,x,reference){
  const ys=[...points.map(pt=>pt.y),read.value];if(reference)ys.push(reference.value);
  const hi=Math.max(...ys),lo=Math.min(...ys),pad=hi===lo?Math.max(Math.abs(hi)*.08,1e-9):(hi-lo)*.06;
  const y0=lo-pad,y1=hi+pad,px=v=>left+(v-c.min)/(c.max-c.min)*(right-left),py=v=>bottom-(v-y0)/(y1-y0)*(bottom-top);
  label(group,left,19,read.label+(read.unit?' / '+read.unit:''),{'font-size':15});
  for(let i=0;i<3;i++){
    const v=lo+(hi-lo)*i/2;if(i&&lo===hi)continue;
    line(group,left,py(v),right,py(v),{stroke:'#ced7cc','stroke-width':1});
    label(group,left-8,py(v)+4,probeNumber(v),{'text-anchor':'end','font-size':12});
  }
  line(group,left,top,left,bottom);line(group,left,bottom,right,bottom);
  for(const pt of points)mark(group,'circle',{cx:px(pt.x),cy:py(pt.y),r:points.length<15?3.4:2,fill:'#286c5d'});
  if(reference)mark(group,'circle',{cx:px(reference.x),cy:py(reference.value),r:8,stroke:'#356681','stroke-width':2.5,fill:'none'});
  mark(group,'circle',{cx:px(x),cy:py(read.value),r:5.5,fill:'#ab5232',stroke:'#fff','stroke-width':1.2});
  for(const v of [c.min,c.max])label(group,px(v),bottom+18,probeNumber(v),{'text-anchor':'middle','font-size':13});
  label(group,(left+right)/2,211,c.label+(c.unit?' / '+c.unit:''),{'text-anchor':'middle','font-size':15});
}
function mountProbeRoom(root){
  const doc=root.ownerDocument,$=id=>root.querySelector('#'+id);
  root.innerHTML=`<div class="lp-picker"><label for="lpMode">Probe Topic</label><select id="lpMode"></select></div>
  <h3 id="lpQuestion"></h3><div class="lp-bench"><div class="lp-pane"><div class="lp-tabs" role="group" aria-label="View mode"><button type="button" id="lpDiagram">Model Diagram</button><button type="button" id="lpCurve">Variable Curve</button><button type="button" id="lpExpand" aria-haspopup="dialog">Expand</button></div>
  <figure><svg id="lpSvg" viewBox="0 0 560 220" role="img" aria-describedby="lpExplain lpCaption"></svg><figcaption id="lpCaption"></figcaption></figure></div>
  <div class="lp-controls"><div class="lp-value"><span id="lpOutputLabel"></span><output id="lpReading" aria-live="off"></output></div>
  <div class="lp-control-label"><label for="lpRange" id="lpLabel"></label><output for="lpRange" id="lpX" aria-live="off"></output></div>
  <div class="lp-dial"><button type="button" id="lpMinus" aria-label="Decrease one step">−</button><input id="lpRange" type="range" aria-describedby="lpOutputLabel lpReading"><button type="button" id="lpPlus" aria-label="Increase one step">+</button></div>
  <section id="lpChoices" hidden><p id="lpPrediction"></p><div id="lpVariants"></div></section>
  <div class="lp-actions"><button type="button" id="lpHold">Mark as A</button><button type="button" id="lpReset">Reset</button></div><p id="lpCompare" hidden></p><button type="button" id="lpNote" hidden>Send to Inquiry Draft</button><small id="lpNoteStatus" role="status"></small></div></div>
  <p id="lpExplain"></p><details class="lp-conditions"><summary>Model Assumptions & Scope</summary><p id="lpCondition"></p></details>
  <div id="lpExams" class="lp-exams"></div><dialog id="lpDialog" aria-label="Expanded law diagram"><div><strong id="lpDialogTitle"></strong><button id="lpClose" type="button">Close</button></div><section class="lp-scroll"><svg id="lpLarge" viewBox="0 0 560 220" role="img" aria-describedby="lpLargeNote"></svg></section><p id="lpLargeNote"></p></dialog>`;
  const slider=$('lpRange'),select=$('lpMode'),fig=$('lpSvg'),dialog=$('lpDialog');
  let id='',mode=null,curve=false,reference=null,p=null,s=null,active=false,dirty=true,last=-Infinity,cache=null;
  let options={};
  function mountChoices(){
    const host=$('lpVariants');
    host.replaceChildren();
    options={};
    const hasChoices=Boolean(mode.options);
    $('lpChoices').hidden=!hasChoices;
    $('lpNote').hidden=!hasChoices;
    $('lpNoteStatus').textContent='';
    $('lpPrediction').textContent=mode.prediction||'';
    for(const choice of mode.options||[]){
      options[choice.key]=choice.initial;
      const field=doc.createElement('fieldset'),title=doc.createElement('legend');
      title.textContent=choice.label;field.append(title);
      choice.labels.forEach((name,index)=>{
        const button=doc.createElement('button');
        button.type='button';button.textContent=name;
        button.setAttribute('aria-pressed',String(index===choice.initial));
        button.onclick=()=>{
          options[choice.key]=index;
          Array.from(field.querySelectorAll('button')).forEach((other,i)=>other.setAttribute('aria-pressed',String(i===index)));
          cache=null;paint();
        };
        field.append(button);
      });
      host.append(field);
    }
    const examTitle=$('lpExams').querySelector('h4');
    if(examTitle)examTitle.hidden=true;
  }
  function snapshotText(state,x,read){
    const setup=mode.options.map(group=>group.labels[options[group.key]]).join(', ');
    const time=mode.independent?'':', bench t = '+probeNumber(state.s.t)+' s, T½ = '+probeNumber(state.p.halfLife)+' s';
    return setup+', '+mode.control.label+' '+unitLabel(x,mode.control.unit)+time+'. '+read.explain;
  }
  function modeChange(key){
    mode=lawProbes[id].find(m=>m.id===key)||lawProbes[id][0];
    select.value=mode.id;mountChoices();const c=mode.control;
    slider.min=c.min;slider.max=c.max;slider.step=c.step;slider.value=c.start;
    reference=null;cache=null;dirty=true;
    $('lpLabel').textContent=c.label;$('lpQuestion').textContent=mode.question;$('lpCondition').textContent=mode.condition;
    if(active)paint();
  }
  function setMode(idMode){
    $('lpDiagram').setAttribute('aria-pressed',String(!curve));$('lpCurve').setAttribute('aria-pressed',String(curve));
    if(idMode)modeChange(idMode);else if(active)paint();
  }
  function paint(){
    if(!active||!mode||!p||!s)return;
    last=performance.now();dirty=false;
    const state=reference||{p,s},x=slider.valueAsNumber,c=mode.control,read=mode.observe(state.p,state.s,x,options);
    const group=doc.createElementNS(ns,'g');
    if(curve){
      if(!cache||cache.p!==state.p||cache.s!==state.s)cache={p:state.p,s:state.s,points:pointsFor(mode,state.p,state.s,options)};
      plot(group,c,read,cache.points,x,reference);
    }else mode.draw(group,state.p,state.s,x,options);
    fig.replaceChildren(group);fig.setAttribute('aria-label',mode.title+', '+(curve?'variable curve':'model diagram'));
    $('lpOutputLabel').textContent=read.label;$('lpReading').textContent=unitLabel(read.value,read.unit);
    $('lpX').textContent=unitLabel(x,c.unit);slider.setAttribute('aria-valuetext',unitLabel(x,c.unit));
    $('lpMinus').disabled=x<=c.min;$('lpPlus').disabled=x>=c.max;
    $('lpExplain').textContent=read.explain;
    const caption=mode.independent?'Independent hydrogen model':reference?'Bench conditions locked':'Synced with current bench';
    $('lpCaption').textContent=caption+(!mode.independent&&Number.isFinite(state.s.t)?' · t = '+probeNumber(state.s.t)+' s':'')+(curve?' · Model samples, solid copper dot = current'+(reference?', open ring = A':''):' · Diagram scale per model notes');
    $('lpCompare').hidden=!reference;
    $('lpHold').textContent=reference?'Clear A':'Mark as A';
    $('lpHold').setAttribute('aria-pressed',String(Boolean(reference)));
    if(reference)$('lpCompare').textContent='A: '+unitLabel(reference.x,c.unit)+' → '+unitLabel(reference.value,read.unit)+'  |  B − A: '+unitLabel(read.value-reference.value,read.unit);
    if(dialog.open)copyLarge();
  }
  function copyLarge(){
    $('lpLarge').replaceChildren(fig.firstElementChild.cloneNode(true));
    $('lpLarge').setAttribute('aria-label',fig.getAttribute('aria-label'));$('lpDialogTitle').textContent=mode.title;
    $('lpLargeNote').textContent=$('lpX').textContent+' · '+$('lpOutputLabel').textContent+' '+$('lpReading').textContent+'. '+$('lpExplain').textContent;
  }
  slider.oninput=paint;
  $('lpMinus').onclick=()=>{slider.stepDown();paint();};$('lpPlus').onclick=()=>{slider.stepUp();paint();};
  $('lpReset').onclick=()=>modeChange(mode.id);
  $('lpHold').onclick=()=>{
    if(!p||!s)return;
    if(reference)reference=null;
    else{
      const x=slider.valueAsNumber;
      const read=mode.observe(p,s,x,options);
      reference={p:{...p},s:{...s},x,value:read.value,description:mode.options?snapshotText({p,s},x,read):''};
    }
    cache=null;paint();
  };
  $('lpNote').onclick=()=>{
    if(!active||!mode.options||!p||!s)return;
    const state=reference||{p,s},x=slider.valueAsNumber,read=mode.observe(state.p,state.s,x,options);
    const current=snapshotText(state,x,read);
    const detail={lab:id,text:mode.title+'. '+(reference?'A: '+reference.description+' B: ':'')+current,status:''};
    const panel=doc.querySelector('.classroom-inquiry');
    if(panel)panel.dispatchEvent(new CustomEvent('physlab-observation',{detail}));
    $('lpNoteStatus').textContent=detail.status||'Inquiry sheet is not ready yet.';
  };
  select.onchange=()=>modeChange(select.value);
  $('lpDiagram').onclick=()=>{curve=false;setMode();};$('lpCurve').onclick=()=>{curve=true;setMode();};
  fig.addEventListener('click',event=>{
    if(!curve||!fig.getScreenCTM())return;
    const point=fig.createSVGPoint();point.x=event.clientX;point.y=event.clientY;
    const position=point.matrixTransform(fig.getScreenCTM().inverse());
    if(position.x<left||position.x>right||position.y<top||position.y>bottom)return;
    const c=mode.control;slider.value=probeTick(c,Math.round((position.x-left)/(right-left)*tickCount(c)));
    paint();
  });
  $('lpExpand').onclick=()=>{if(!fig.firstElementChild)return;copyLarge();openLabDialog(dialog);};
  $('lpClose').onclick=()=>dialog.close();
  function exams(){const box=$('lpExams');if(box){box.hidden=true;box.replaceChildren();}}
  return {
    select(lab){
      id=lab;active=false;p=s=null;curve=false;reference=null;cache=null;last=-Infinity;
      if(dialog.open)dialog.close();
      select.replaceChildren(...lawProbes[id].map(m=>new Option(m.title,m.id)));
      modeChange(lawProbes[id][0].id);setMode();exams();
    },
    open(key){active=true;if(key&&key!==mode.id)modeChange(key);else if(dirty||!reference)paint();},
    hide(){active=false;if(dialog.open)dialog.close();},
    update(params,sample,moving){
      p=params;s=sample;dirty=true;
      if(active&&!reference&&(!moving||(!mode.independent&&performance.now()-last>=180)))paint();
    }
  };
}

return {mountProbeRoom};
})();
