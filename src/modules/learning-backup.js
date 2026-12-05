modules["learning-backup.js"]=(()=>{
const {validMeasurementContext}=modules["record-store.js"];
const {catalog, requiredIds}=modules["catalog.js"];
const {foundation}=modules["mock-foundation.js"];
const {advanced}=modules["mock-advanced.js"];
const {prediction}=modules["mock-prediction.js"];
const {mockAttemptStore}=modules["mock-attempt-store.js"];
const {inquiryDraft, restoreComparison}=modules["inquiry-draft.js"];
const {validCircuitSnapshot}=modules["circuit-bench.js"];
const {validFringeRecord}=modules["fringe-eyepiece.js"];
const {thermalSnapshotValid}=modules["thermal-microphysics.js"];
const {createFunMarks,funMarkKey}=modules["record-store.js"];

const papers={foundation,advanced,prediction};
const draftFields=['prediction','reasoning','pair'];
const steps=['measurement','check'];
const format='PhysLab.Learning';
const maxBytes=24*1024*1024;
const own=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const string=value=>typeof value==='string';
const clock=value=>Number.isSafeInteger(value)&&value>=0&&value<=8640000000000000;

function requireData(condition){
  if(!condition)throw Error('The learning data in this file is incomplete or invalid. Please select a PhysLab learning backup file.');
}
function keysIn(item,keys){
  return object(item)&&Object.keys(item).every(key=>keys.includes(key));
}
function validCell(cell){
  return keysIn(cell,['key','label','value','unit'])&&string(cell.label)&&string(cell.unit)
    &&(!own(cell,'key')||string(cell.key))&&(string(cell.value)||Number.isFinite(cell.value));
}
function validatePair(text,lab){
  requireData(string(text));
  const pair=JSON.parse(text);
  requireData(keysIn(pair,['keys','a','b'])&&Array.isArray(pair.keys)&&pair.keys.length>0
    &&pair.keys.every(k=>lab.metrics.some(m=>m.key===k))&&new Set(pair.keys).size===pair.keys.length);
  const fields=lab.params.map(p=>p.key);
  for(const point of [pair.a,pair.b]){
    if(point===null)continue;
    requireData(keysIn(point,['params','t','values','variableValue','measurement'])&&point.t>=0
      &&(!own(point,'measurement')||validMeasurementContext(point.measurement))
      &&keysIn(point.params,lab===catalog.analogOhm?[...fields,'_zeroed','_knob']:fields)
      &&(!own(point.params,'_zeroed')||typeof point.params._zeroed==='boolean')
      &&(!own(point.params,'_knob')||point.params._knob===null||
        (Number.isFinite(point.params._knob)&&point.params._knob>=0&&point.params._knob<=1)));
  }
  const [a,b]=restoreComparison(text,lab,pair.keys);
  requireData(a&&(pair.b===null||b));
}
function validWorkshop(kind,workshop){
  if(!keysIn(workshop,['type','data']))return false;
  if((kind==='boyle'||kind==='isochoric')&&workshop.type==='thermal')return thermalSnapshotValid(workshop.data);
  if(kind==='emf'&&workshop.type==='circuit')return validCircuitSnapshot(workshop.data);
  if(kind==='doubleSlit'&&workshop.type==='fringe')return validFringeRecord(workshop.data);
  return false;
}
function validPaper(state,paper){
  if(!keysIn(state,['started','submitted','updated','answers','marks','changes'])||
    !clock(state.started)||state.started===0||!clock(state.updated)||state.updated<state.started||
    !clock(state.submitted)||state.submitted&&(state.submitted<state.started||state.submitted>state.updated))return false;
  const ids=paper.questions.map((_,i)=>String(i));
  if(!keysIn(state.answers,ids)||!keysIn(state.marks,ids)||!object(state.changes))return false;
  for(const [i,answer] of Object.entries(state.answers)){
    const q=paper.questions[i];
    if(!string(answer))return false;
    if(q.options&&([...answer].some(c=>!'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0,q.options.length).includes(c))
      ||new Set(answer).size!==answer.length||(q.points===4&&answer.length>1)))return false;
  }
  return Object.entries(state.marks).every(([i,mark])=>state.submitted&&!paper.questions[i].options
    &&Number.isInteger(mark)&&mark>=0&&mark<=paper.questions[i].points)
    &&Object.entries(state.changes).every(([key,stamp])=>/^[am](0|[1-9]\d*)$/.test(key)&&ids.includes(key.slice(1))
      &&(key[0]!=='m'||(state.submitted&&!paper.questions[key.slice(1)].options))&&clock(stamp)&&stamp>0&&stamp<=state.updated);
}

function validateLearningBackup(data){
  if(data?.format!==format||data?.version!==1)throw Error('Please select a PhysLab Learning Backup (version 1) JSON file.');
  requireData(keysIn(data,['format','version','created','records','progress','drafts','papers','fun'])&&clock(data.created)&&Array.isArray(data.records));
  const ids=new Set();
  for(const row of data.records){
    requireData(keysIn(row,['id','kind','created','t','source','params','metrics','ohmZeroed','workshop','measurement'])
      &&(!own(row,'measurement')||validMeasurementContext(row.measurement))
      &&string(row.id)&&row.id.length>0&&row.id.length<=256&&!ids.has(row.id)
      &&own(catalog,row.kind)&&Number.isFinite(row.t)&&row.t>=0&&clock(row.created)
      &&(!own(row,'source')||string(row.source))&&(!own(row,'ohmZeroed')||typeof row.ohmZeroed==='boolean')
      &&Array.isArray(row.params)&&row.params.every(validCell)&&Array.isArray(row.metrics)&&row.metrics.every(validCell));
    if(own(row,'workshop'))requireData(validWorkshop(row.kind,row.workshop));
    ids.add(row.id);
  }
  requireData(keysIn(data.progress,[...requiredIds])&&keysIn(data.drafts,Object.keys(catalog))&&keysIn(data.papers,Object.keys(papers)));
  for(const state of Object.values(data.progress)){
    requireData(keysIn(state,steps)&&Object.values(state).every(v=>typeof v==='boolean'));
  }
  for(const [id,state] of Object.entries(data.drafts)){
    requireData(keysIn(state,draftFields));
    for(const [field,text] of Object.entries(state)){
      if(field==='pair')validatePair(text,catalog[id]);
      else requireData(string(text)&&text.length<=1000);
    }
  }
  for(const [id,state] of Object.entries(data.papers))requireData(validPaper(state,papers[id]));
  if(own(data,'fun')){
    const labIds=Object.keys(catalog);
    requireData(keysIn(data.fun,['badges','quizzes'])
      &&(!own(data.fun,'badges')||(keysIn(data.fun.badges,labIds)&&Object.values(data.fun.badges).every(v=>typeof v==='boolean')))
      &&(!own(data.fun,'quizzes')||(keysIn(data.fun.quizzes,labIds)&&Object.values(data.fun.quizzes).every(v=>typeof v==='boolean'))));
  }
  return data;
}

function collectLearningBackup(win,options){
  const data={format,version:1,created:Date.now(),records:options.getRecords(),progress:{},drafts:{},papers:{}};
  const progress=options.getProgress();
  for(const id of requiredIds){
    const row=progress[id];
    if(row?.measurement||row?.check)data.progress[id]={measurement:row.measurement===true,check:row.check===true};
  }
  for(const id of Object.keys(catalog)){
    const draft=inquiryDraft(id);
    const fields={};
    for(const name of draftFields){
      const value=draft.get(name);
      if(value)fields[name]=value;
    }
    if(Object.keys(fields).length)data.drafts[id]=fields;
  }
  const store=mockAttemptStore(win,papers);
  for(const id of Object.keys(papers)){
    const {state}=store.read(id);
    if(state.started)data.papers[id]=state;
  }
  try{
    const parsedFun=options.readFunMarks?.()??createFunMarks(()=>win.localStorage,Object.keys(catalog)).read();
    if(object(parsedFun)){
      const badges={},quizzes={};
      for(const id of Object.keys(catalog)){
        if(parsedFun.badges?.[id]===true)badges[id]=true;
        if(parsedFun.quizzes?.[id]===true)quizzes[id]=true;
      }
      if(Object.keys(badges).length||Object.keys(quizzes).length)data.fun={badges,quizzes};
    }
  }catch{}
  // Persisted JSON omits optional fields whose value is undefined in an unsaved in-memory row.
  return validateLearningBackup(JSON.parse(JSON.stringify(data)));
}

function planLearningRestore(win,options,data){
  validateLearningBackup(data);
  const storage=win.localStorage;
  const changes=[];
  const counts={records:0,progress:0,drafts:0,papers:0,fun:0};
  let keptPapers=0;
  function add(group,key,before,after,draft){
    if(before===after)return;
    changes.push({key,before,after,draft});counts[group]++;
  }
  const existing=new Set(options.getRecords().map(row=>row.id));
  // Legacy records share one array. Reread IDs so a save made in another tab is visible immediately.
  const legacy=key=>{
    const text=storage.getItem(key);
    try{return JSON.parse(text);}catch{return null;}
  };
  const old=legacy('physlab:measurements:v1');
  if(Array.isArray(old))for(const row of old)if(row&&string(row.id))existing.add(row.id);
  for(const row of data.records){
    const key='physlab:measurement:v2:'+row.id,before=storage.getItem(key);
    if(before===null&&!existing.has(row.id))add('records',key,before,JSON.stringify(row));
  }
  const progress=options.getProgress();
  const legacyProgress=legacy('physlab:practice:v1')||{};
  for(const [id,entry] of Object.entries(data.progress)){
    for(const step of steps){
      if(!entry[step]||progress[id]?.[step]||legacyProgress[id]?.[step])continue;
      const key='physlab:practice:v1:'+id+':'+step;
      add('progress',key,storage.getItem(key),'1');
    }
  }
  for(const [id,fields] of Object.entries(data.drafts)){
    const draft=inquiryDraft(id);
    for(const [field,text] of Object.entries(fields)){
      const key='physlab:inquiry:v1:'+id+':'+field,before=storage.getItem(key);
      if(!before&&!draft.get(field)&&text)add('drafts',key,before,text,{id,field});
    }
  }
  const attempts=mockAttemptStore(win,papers);
  for(const [id,incoming] of Object.entries(data.papers)){
    const key=attempts.prefix+id,before=storage.getItem(key),current=attempts.read(id).state;
    // Distinct starts can be genuinely different attempts. Never discard work on this device.
    if(current.started&&current.started!==incoming.started){keptPapers++;continue;}
    const merged=attempts.read(id,JSON.stringify(incoming)).state;
    const next=JSON.stringify(merged);
    if(next!==JSON.stringify(current)||before===null)add('papers',key,before,next);
  }
  if(data.fun){
    const saved=createFunMarks(()=>storage,Object.keys(catalog)).read();
    for(const group of ['badges','quizzes'])for(const [id,value] of Object.entries(data.fun[group]||{})){
      if(!value||saved[group][id])continue;
      const key=funMarkKey(group,id);
      add('fun',key,storage.getItem(key),'1');
    }
  }
  return {changes,counts,keptPapers};
}

function commitLearningRestore(win,plan){
  const storage=win.localStorage,applied=[];
  try{
    for(const change of plan.changes){
      if(storage.getItem(change.key)!==change.before)throw Error('Another tab just updated your records; please preview again.');
      storage.setItem(change.key,change.after);
      applied.push(change);
      if(storage.getItem(change.key)!==change.after)throw Error('Unable to verify the written data.');
    }
  }catch(error){
    let complete=true;
    for(const change of applied.reverse()){
      try{
        if(storage.getItem(change.key)!==change.after)continue;
        if(change.before===null)storage.removeItem(change.key);
        else storage.setItem(change.key,change.before);
        if(storage.getItem(change.key)!==change.before)complete=false;
      }catch{complete=false;}
    }
    if(!complete)throw Error('Import was interrupted and some items may have been written. Keep your backup file and preview again to finish merging.');
    throw Error('Import did not complete and changes were rolled back. Check browser storage space and close other editing tabs.');
  }
  for(const change of applied){
    if(change.draft)inquiryDraft(change.draft.id).set(change.draft.field,change.after);
    if(false){
      // Storage events are native only in *other* windows; update the current view as well.
      win.dispatchEvent(new win.StorageEvent('storage',{storageArea:storage,key:change.key,newValue:change.after,oldValue:change.before}));
    }
  }
}

function summary(plan){
  const n=plan.counts;
  const parts=[n.records+(n.records===1?' measurement':' measurements'),n.progress+(n.progress===1?' progress item':' progress items'),n.drafts+(n.drafts===1?' inquiry draft':' inquiry drafts')];
  if(n.fun)parts.push(n.fun+(n.fun===1?' badge/quiz item':' badge/quiz items'));
  return parts.join(', ');
}

function downloadLearningBackup(root,options){
  const win=root.ownerDocument.defaultView;
  const data=collectLearningBackup(win,options);
  const blob=new Blob([JSON.stringify(data)],{type:'application/json'});
  if(blob.size>maxBytes)throw Error('Backup exceeds 24 MB. Please export measurement CSVs in smaller batches first.');
  const url=win.URL.createObjectURL(blob),link=root.ownerDocument.createElement('a');
  link.href=url;link.download='PhysLab-Learning-Backup-'+new Date(data.created).toISOString().slice(0,10)+'.json';
  root.append(link);link.click();link.remove();
  root.ownerDocument.dispatchEvent(new Event("physlab:backup-generated"));
  win.setTimeout(()=>win.URL.revokeObjectURL(url),3000);
  return 'Backup created with '+data.records.length+(data.records.length===1?' measurement':' measurements')+' and '+Object.keys(data.drafts).length+(Object.keys(data.drafts).length===1?' lab inquiry draft':' lab inquiry drafts')+'. Please save the downloaded JSON file.';
}

function mountLearningBackup(root,options){
  const win=root.ownerDocument.defaultView;
  root.classList.add('learning-backup');
  root.innerHTML='<details><summary>Learning Backup & Transfer</summary><div class="learning-backup-body"><p>Save your lab records, core lab progress, and inquiry drafts into a single file to continue on another computer.</p><div class="learning-backup-tools"><button type="button" class="sub-button" data-backup-save>Export Learning Backup</button><label class="sub-button learning-backup-file">Choose Backup File<input type="file" accept=".json,application/json" data-backup-file></label></div><p role="status" aria-live="polite" data-backup-status></p><div hidden data-backup-confirm><p>Measurements with matching IDs and existing local inquiry drafts are preserved.</p><button type="button" class="sub-button" data-backup-apply>Confirm Merge</button> <button type="button" class="sub-button" data-backup-cancel>Cancel</button></div></div></details>';
  const el=name=>root.querySelector('[data-backup-'+name+']');
  const status=el('status'),confirm=el('confirm'),fileInput=el('file');
  let pending=null,generation=0;
  function clear(){
    generation++;pending=null;confirm.hidden=true;fileInput.value='';
  }
  el('save').onclick=()=>{
    try{status.textContent=downloadLearningBackup(root,options);}
    catch(error){status.textContent='Unable to export. '+error.message;}
  };
  fileInput.onchange=async()=>{
    const file=fileInput.files[0],token=++generation;
    pending=null;confirm.hidden=true;status.textContent='';
    if(!file)return;
    try{
      if(!file.size||file.size>maxBytes)throw Error('Please select a non-empty learning backup smaller than 24 MB.');
      const data=validateLearningBackup(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));
      if(token!==generation)return;
      const plan=planLearningRestore(win,options,data);
      if(plan.changes.length){pending=data;confirm.hidden=false;}
      status.textContent='Ready to merge '+summary(plan)+'. '+(pending?'Review and confirm below.':'Nothing new to import on this device.');
    }catch(error){
      if(token===generation)status.textContent=error instanceof SyntaxError?'Unable to preview. File is not a valid JSON learning backup.':'Unable to preview. '+error.message;
    }finally{if(token===generation)fileInput.value='';}
  };
  el('cancel').onclick=()=>{clear();status.textContent='Import canceled.';};
  el('apply').onclick=()=>{
    if(!pending)return;
    try{
      const plan=planLearningRestore(win,options,pending);
      commitLearningRestore(win,plan);clear();
      status.textContent='Merge complete. Imported '+summary(plan)+'.';
      options.onRestored?.();
    }catch(error){status.textContent=error.message;}
  };
}

return {validateLearningBackup, collectLearningBackup, planLearningRestore, commitLearningRestore, mountLearningBackup, downloadLearningBackup};
})();
