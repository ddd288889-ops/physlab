modules["state-share.js"]=(()=>{
const {validExperimentTime}=modules["catalog.js"];
const {validMeasurementContext}=modules["record-store.js"];
function showStateShare(showModal,getState,restore,catalog){
  showModal('Copy or Load Lab State','<label for="stateTextBox">Lab State Code</label><textarea id="stateTextBox" rows="6" spellcheck="false"></textarea><p>Share this code with classmates to reproduce the current parameters and timestamp. To load a state, paste a received code above.</p><div class="exam-choices"><button type="button" id="copyState">Copy Code</button><button type="button" id="readState">Load State</button></div><p role="status" id="stateFeedback"></p>');
  const area=document.getElementById('stateTextBox'),feedback=document.getElementById('stateFeedback');
  area.value=JSON.stringify({format:'PhysLab/1',...getState()});
  document.getElementById('copyState').onclick=async()=>{
    area.focus();area.select();
    try{await navigator.clipboard.writeText(area.value);feedback.textContent='Copied.';}
    catch{feedback.textContent='Code selected; use your system copy shortcut.';}
  };
  document.getElementById('readState').onclick=async()=>{
    try{
      if(area.value.length>6000)throw Error();
      const x=JSON.parse(area.value);
      if(x?.format!=='PhysLab/1'||(Object.hasOwn(x,'measurement')&&!validMeasurementContext(x.measurement))||!Object.hasOwn(catalog,x.kind)||!validExperimentTime(x.t)||!x.params||typeof x.params!=='object'||Array.isArray(x.params))throw Error();
      const exp=catalog[x.kind],params=Object.fromEntries(exp.params.map(p=>[p.key,p.default]));
      if(Object.keys(x.params).some(key=>!Object.hasOwn(params,key)))throw Error();
      for(const raw of exp.params){
        const value=x.params[raw.key]??raw.default;
        const spec={...raw,...exp.paramBounds?.(raw.key,params)};
        if(!Number.isFinite(value)||value<spec.min-1e-8||value>spec.max+1e-8||
           Math.abs((value-spec.min)/spec.step-Math.round((value-spec.min)/spec.step))>1e-5)throw Error();
        params[raw.key]=value;
      }
      await restore({kind:x.kind,params,t:x.t,ohmZeroed:x.ohmZeroed===true,measurement:x.measurement});
    }catch{feedback.textContent='Unable to load. Check that the full state code, ranges, timestamp, and step increments are valid.';}
  };
}

return {showStateShare};
})();
