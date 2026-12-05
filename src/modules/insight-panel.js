modules["insight-panel.js"]=(()=>{
const {mountProbeRoom}=modules["probe-room.js"];
const {electricInsights}=modules["insight-electric.js"];
const {microInsights}=modules["insight-micro.js"];
const {mechanicsInsights}=modules["insight-mechanics.js"];
const {opticalInsights}=modules["insight-optics.js"];
const {forceInsights}=modules["insight-forces.js"];
const {instrumentInsights}=modules["insight-instruments.js"];

const models={...electricInsights,...microInsights,...mechanicsInsights,...opticalInsights,...forceInsights,...instrumentInsights};
function makeInsightPanel(root){
  const overview=root.querySelector('.insight-body'),deep=root.querySelector('#lawProbePanel');
  const caption=root.querySelector('[data-insight-title]'),desc=overview.querySelector('p'),svg=overview.querySelector('svg');
  const probe=overview.querySelector('input'),position=overview.querySelector('output'),probeRow=probe.parentNode;
  const first=root.querySelector('#lawOverview'),second=root.querySelector('#lawInvestigate');
  let id='',spec=null,params=null,sample=null,last=-Infinity,detail=false,room=null,visible=true;
  function paint(){
    if(!visible||detail||!spec||!root.open||root.hidden||!params||!sample)return;
    last=performance.now();
    const y=probe.valueAsNumber;position.value=y.toFixed(2)+' mm';
    const group=svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg','g');
    spec.draw(group,params,sample,y);svg.replaceChildren(group);
    desc.textContent=spec.describe(params,sample,y);
  }
  function switchView(deeper,key){
    detail=deeper;overview.hidden=deeper;deep.hidden=!deeper;
    first.setAttribute('aria-pressed',String(!deeper));second.setAttribute('aria-pressed',String(deeper));
    if(!visible||!root.open){room?.hide();return;}
    if(!deeper){room?.hide();paint();return;}
    if(!room){room=mountProbeRoom(deep);room.select(id);}
    room.update(params,sample,false);room.open(key);
  }
  first.onclick=()=>switchView(false);second.onclick=()=>switchView(true);
  root.addEventListener('toggle',()=>switchView(detail));probe.addEventListener('input',paint);
  return {
    select(lab){
      id=lab;root.open=false;spec=models[id];root.hidden=!spec;params=sample=null;
      svg.replaceChildren();desc.textContent='';last=-Infinity;probe.value=0;room?.select(id);switchView(false);
      if(spec){caption.textContent=spec.title;svg.setAttribute('aria-label',spec.title+', schematic diagram');probeRow.hidden=!spec.screenProbe;}
    },
    openProbe(key){root.open=true;switchView(true,key);second.focus({preventScroll:true});root.scrollIntoView({block:'start'});},
    visible(show){if(show===visible)return;visible=show;switchView(detail);},
    update(p,s,inMotion){
      params=p;sample=s;
      if(!visible||!root.open)return;
      if(detail){room?.update(p,s,inMotion);}
      else if(!inMotion||performance.now()-last>=120)paint();
    }
  };
}

return {makeInsightPanel};
})();
