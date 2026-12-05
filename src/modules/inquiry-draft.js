modules["inquiry-draft.js"]=(()=>{
const {validMeasurementContext}=modules["record-store.js"];
// Draft fields are separate so entering a prediction in one tab cannot overwrite
// an explanation saved in another. A and B are saved together as one comparison.
const temporary=new Map();
function inquiryDraft(lab){
  const prefix='physlab:inquiry:v1:'+lab+':';
  return {
    get(field){
      const key=prefix+field;
      if(temporary.has(key))return temporary.get(key);
      try{return window.localStorage.getItem(key);}catch{return null;}
    },
    set(field,value){
      const key=prefix+field;
      try{
        if(value===null)window.localStorage.removeItem(key);
        else window.localStorage.setItem(key,value);
        temporary.delete(key);return true;
      }catch{temporary.set(key,value);return false;}
    }
  };
}
function restoreComparison(text,lab,keys){
  try{
    const item=JSON.parse(text);
    if(!item||JSON.stringify(keys)!==JSON.stringify(item.keys))return [null,null];
    const valid=p=>p&&(!Object.hasOwn(p,'measurement')||validMeasurementContext(p.measurement))&&Number.isFinite(p.t)&&Number.isFinite(p.variableValue)
      &&Array.isArray(p.values)&&p.values.length===keys.length&&p.values.every(Number.isFinite)
      &&p.params&&lab.params.every(field=>Number.isFinite(p.params[field.key]));
    return valid(item.a)?[item.a,valid(item.b)?item.b:null]:[null,null];
  }catch{return [null,null];}
}

return {inquiryDraft, restoreComparison};
})();
