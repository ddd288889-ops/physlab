modules["guangxi.js"]=(()=>({
  gxRelated:()=>[],
  showGuangxi:()=>{},
  focusQuestion:()=>{},
  canonicalNumber:()=>"",
  queryParts:s=>({year:null,number:"",terms:String(s||"").trim().toLowerCase().split(/\s+/).filter(Boolean)})
}))();
